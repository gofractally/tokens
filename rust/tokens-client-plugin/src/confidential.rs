//! Wallet-side orchestration only. The receive seed, openings and proof
//! witnesses never leave Vault. Public conversion legs settle atomically.
use super::*;

// VerifyRange owns its evidence and can only attach it to the transaction
// the caller has open. The broker authenticates the caller and the app.
mod verifier {
    psibase_client_plugin::interface! {
        pub trait Api = "verify-range" {
            fn attach(digest: Vec<u8>, proof: Vec<u8>);
        }
    }
}
use tokens_ct_ledger::{Payment, ACCEPT, CANCEL, RECLAIM};
use tokens_ct_wire::{Evidence, Figures, Refused, Request};

// A different binary gets a different sealing key. Use the hash for both
// the site filename and Vault's shared-module check, even on our own site.
const MODULE: &str = include_str!("confidential.sha256");

pub(super) fn request(user: AccountNumber, token: u32) -> Result<Request> {
    let chain = host::chain();
    let bad = || Error::new("Unknown network identity.");
    if chain.len() != 64 || !chain.is_ascii() {
        return Err(bad());
    }
    let mut chain_id = [0; 32];
    for (i, byte) in chain_id.iter_mut().enumerate() {
        *byte = u8::from_str_radix(&chain[i * 2..i * 2 + 2], 16).map_err(|_| bad())?;
    }
    Ok(Request {
        chain: chain_id,
        owner: user.value,
        app: tokens::SERVICE.value,
        token,
        ..Default::default()
    })
}

async fn funds(user: AccountNumber, token: u32) -> Result<Request> {
    let mut req = request(user, token)?;
    req.snapshot = ct_query::snapshot(user, token).await?;
    Ok(req)
}

fn revision(req: &Request) -> Result<u64> {
    req.snapshot
        .balance
        .as_ref()
        .map(|b| b.revision)
        .ok_or_else(|| Error::new("Enable confidential transfers first."))
}

fn invalid() -> Error {
    Error::new("Invalid confidential balance response from Vault.")
}

async fn run(method: &str, req: &Request) -> Result<host::SealedAnswer> {
    let records = match (&req.snapshot.balance, method) {
        (None, "enable") => Vec::new(),
        (Some(row), _) if row.vault.len() == 61 => vec![row.vault.clone()],
        _ => return Err(Error::new("Enable confidential transfers first.")),
    };
    let hash = MODULE.trim();
    let answer =
        host::sealed_run_shared("tokens", hash, hash, method, records, psio::to_pssz(req)).await?;
    if answer.declined != 0 {
        return Err(Error::new(Refused::explain(answer.declined)));
    }
    if answer.sealed.len() != usize::from(method == "enable") {
        return Err(invalid());
    }
    Ok(answer)
}

// Always open the current balance. Pending payments and history share
// individual display amounts, never the balance or inputs to a spend.
async fn display(user: AccountNumber, req: &Request) -> Result<(u64, BTreeMap<u64, u64>)> {
    let snap = &req.snapshot;
    if snap.balance.is_none() {
        return Ok((0, BTreeMap::new()));
    }
    if snap.incoming.is_empty() && snap.outgoing.is_empty() && snap.returns.is_empty() {
        let (amount, _): Figures =
            psio::from_pssz(&run("read", req).await?.result).map_err(|_| invalid())?;
        return Ok((amount, BTreeMap::new()));
    }
    let mut details = private_details::Details::acquire(user).await?;
    let mut todo = request(user, req.token)?;
    todo.snapshot = snap.clone();
    let snapshot = &mut todo.snapshot;
    let mut notes = BTreeMap::new();
    for queue in [
        &mut snapshot.incoming,
        &mut snapshot.outgoing,
        &mut snapshot.returns,
    ] {
        queue.retain(|p| {
            if let Some(value) = details.amount(p) {
                notes.insert(p.id, value);
                false
            } else {
                true
            }
        });
    }
    let (amount, values): Figures =
        psio::from_pssz(&run("read", &todo).await?.result).map_err(|_| invalid())?;
    let fresh: BTreeMap<_, _> = values.into_iter().collect();
    let snapshot = &todo.snapshot;
    for p in snapshot
        .incoming
        .iter()
        .chain(&snapshot.outgoing)
        .chain(&snapshot.returns)
    {
        if let Some(&units) = fresh.get(&p.id) {
            details.remember(p, units);
            notes.insert(p.id, units);
        }
    }
    memos::unchanged(user)?;
    Ok((amount, notes))
}

pub async fn balance(user: AccountNumber, token: u32) -> Result<api::CtBalance> {
    let req = funds(user, token).await?;
    let snapshot = &req.snapshot;
    let (amount, notes) = display(user, &req).await?;
    let precision = known_token(token).await?.precision;
    let decimal = |amount| tokens_core::decimal::format(amount, precision);
    let rows = |ps: &[Payment]| {
        ps.iter()
            .map(|p| {
                let other = if p.trustee == user.value {
                    p.beneficiary
                } else {
                    p.trustee
                };
                let note = notes.get(&p.id);
                api::CtPayment {
                    id: p.id,
                    other: AccountNumber::new(other).to_string(),
                    valid: note.is_some(),
                    amount: note.map(|n| decimal(*n)).unwrap_or_default(),
                }
            })
            .collect()
    };
    Ok(api::CtBalance {
        enabled: snapshot.balance.is_some(),
        amount: decimal(amount),
        incoming: rows(&snapshot.incoming),
        outgoing: rows(&snapshot.outgoing),
        returns: rows(&snapshot.returns),
    })
}

fn add(tx: &mut host::Transaction, action: psibase::Action) {
    tx.add(action.method.to_string(), action.rawData.to_vec());
}
async fn submit(tx: host::Transaction, title: &str) -> Result<Receipt> {
    let request = state::request_asked(title.to_string()).await?;
    let receipt = finished(request, tx.submit().await, Some(done(title.into(), &[]))).await?;
    crate::live::announce_private();
    Ok(receipt)
}
async fn single(action: psibase::Action, title: &str) -> Result<Receipt> {
    let mut tx = host::transaction();
    add(&mut tx, action);
    submit(tx, title).await
}

pub async fn enable(user: AccountNumber, token: u32) -> Result<Receipt> {
    let answer = run("enable", &request(user, token)?).await?;
    let key: Vec<u8> = psio::from_pssz(&answer.result).map_err(|_| invalid())?;
    let vault = answer.sealed.into_iter().next().ok_or_else(invalid)?;
    if key.len() != 33 || vault.len() != 61 {
        return Err(invalid());
    }
    single(
        Service::pack().ctEnable(token, key, vault),
        "Enable confidential transfers",
    )
    .await
}
/// Both parties can take from this public staging address. On a normal
/// conversion it exists only between two actions of one transaction.
fn public_leg(
    user: AccountNumber,
    token: u32,
    units: u64,
    deposit: bool,
    message: Memo,
) -> Result<psibase::Action> {
    let own = Address::own(user);
    let held = Address {
        trustee: tokens_ct_service::SERVICE,
        beneficiary: user,
        kind: Kind(tokens_ct_ledger::STAGING),
        tag: Tag::NONE,
    };
    let (from, to, terms) = if deposit {
        (own, held, Terms(tokens_ct_ledger::TERMS))
    } else {
        (held, own, Terms::NONE)
    };
    let action = Service::pack().transfer(
        token,
        from,
        to,
        Quantity::new(units),
        message,
        vec![],
        TransferFlags::NONE,
        terms,
    );
    Ok(action)
}

pub async fn deposit(
    user: AccountNumber,
    token: u32,
    amount: String,
    text: String,
    public: bool,
) -> Result<Receipt> {
    let units = units_of(&amount, known_token(token).await?.precision)?;
    let mut req = funds(user, token).await?;
    let rev = revision(&req)?;
    req.amount = units;
    let sealed = psio::from_pssz(&run("deposit", &req).await?.result).map_err(|_| invalid())?;
    let mut tx = host::transaction();
    let (message, sidecar) = memos::public_leg(user, token, user, "", text, public).await?;
    if let Some(record) = sidecar {
        add(&mut tx, record);
    }
    add(&mut tx, public_leg(user, token, units, true, message)?);
    add(
        &mut tx,
        Service::pack().ctDeposit(token, rev, units, sealed),
    );
    submit(tx, "Move funds to confidential balance").await
}
pub async fn send(
    user: AccountNumber,
    token: u32,
    to: String,
    amount: String,
    text: String,
    public: bool,
) -> Result<Receipt> {
    let recipient = crate::names::typed(&to).await?;
    debit(user, token, Some((recipient, to)), amount, text, public).await
}
pub async fn withdraw(
    user: AccountNumber,
    token: u32,
    amount: String,
    text: String,
    public: bool,
) -> Result<Receipt> {
    debit(user, token, None, amount, text, public).await
}
async fn debit(
    user: AccountNumber,
    token: u32,
    to: Option<(AccountNumber, String)>,
    amount: String,
    text: String,
    public: bool,
) -> Result<Receipt> {
    let units = units_of(&amount, known_token(token).await?.precision)?;
    let mut req = funds(user, token).await?;
    revision(&req)?;
    req.amount = units;
    if let Some(&(receiver, _)) = to.as_ref() {
        if receiver == user {
            return Err(Error::new("Choose a different account."));
        }
        req.recipient = receiver.value;
        req.key = ct_query::key(receiver, token).await?;
        if req.key.len() != 33 {
            return Err(Error::new(
                "This recipient has not enabled confidential transfers.",
            ));
        }
    }
    let method = if to.is_some() { "send" } else { "withdraw" };
    let (change, digest, proof): Evidence =
        psio::from_pssz(&run(method, &req).await?.result).map_err(|_| invalid())?;
    let (action, conversion) = if let Some((receiver, name)) = &to {
        let message =
            memos::prepare(user, token, *receiver, name, &change.payment, text, public).await?;
        (Service::pack().ctSend(change, message), None)
    } else {
        let memo = memos::public_leg(user, token, user, "", text, public).await?;
        (Service::pack().ctDebit(change), Some(memo))
    };
    memos::unchanged(user)?;
    let title = if to.is_none() {
        "Move funds to public balance"
    } else {
        "Send confidential payment"
    };
    let tx = host::open_transaction().await?;
    let prepared = async {
        tx.add(action.method.to_string(), action.rawData.to_vec())
            .await?;
        if let Some((message, sidecar)) = conversion {
            if let Some(record) = sidecar {
                tx.add(record.method.to_string(), record.rawData.to_vec())
                    .await?;
            }
            let release = public_leg(user, token, units, false, message)?;
            tx.add(release.method.to_string(), release.rawData.to_vec())
                .await?;
        }
        verifier::api::Proxy(Remote::new("verify-range").timeout(30_000))
            .attach(digest.to_vec(), proof)
            .await?;
        state::request_asked(title.into()).await
    }
    .await;
    let request = match prepared {
        Ok(request) => request,
        Err(error) => {
            tx.drop().await?;
            return Err(error);
        }
    };
    let receipt = finished(request, tx.submit().await, Some(done(title.into(), &[]))).await?;
    crate::live::announce_private();
    Ok(receipt)
}

pub async fn decline(_: AccountNumber, token: u32, id: u64) -> Result<Receipt> {
    single(
        Service::pack().ctDecline(token, id),
        "Decline confidential payment",
    )
    .await
}
pub async fn accept(user: AccountNumber, token: u32, id: u64) -> Result<Receipt> {
    settle(user, token, id, ACCEPT, "Accept confidential payment").await
}
pub async fn cancel(user: AccountNumber, token: u32, id: u64) -> Result<Receipt> {
    settle(user, token, id, CANCEL, "Cancel confidential payment").await
}
pub async fn reclaim(user: AccountNumber, token: u32, id: u64) -> Result<Receipt> {
    settle(user, token, id, RECLAIM, "Recover declined payment").await
}

async fn settle(user: AccountNumber, token: u32, id: u64, how: u8, title: &str) -> Result<Receipt> {
    let mut req = funds(user, token).await?;
    let rev = revision(&req)?;
    req.payment = id;
    req.how = how;
    let sealed = psio::from_pssz(&run("settle", &req).await?.result).map_err(|_| invalid())?;
    single(Service::pack().ctSettle(token, id, how, rev, sealed), title).await
}

/// Reopen the original payment notes with the same pinned module. Only the
/// read call sees this read-only subset. Settlement always uses the live queues.
pub(super) async fn historical<'a>(
    user: AccountNumber,
    token: u32,
    notes: impl Iterator<Item = &'a Payment>,
) -> Result<BTreeMap<u64, u64>> {
    let mut req = funds(user, token).await?;
    req.snapshot.incoming.clear();
    req.snapshot.outgoing.clear();
    req.snapshot.returns.clear();
    for note in notes {
        if note.token != token || note.returned {
            return Err(invalid());
        }
        if note.trustee == user.value {
            req.snapshot.outgoing.push(note.clone());
        } else if note.beneficiary == user.value {
            req.snapshot.incoming.push(note.clone());
        } else {
            return Err(invalid());
        }
    }
    let (_, values): Figures =
        psio::from_pssz(&run("read", &req).await?.result).map_err(|_| invalid())?;
    Ok(values.into_iter().collect())
}

//! Memos use the host's app-scoped key directory, independent of the
//! hash-pinned balance module. Never persist an opened memo or a box key.
use super::*;
use host::{AppKey, DecapItem};
use key_directory_client_api as directory;
use psibase_app_keys as keys;
use tokens_ct_ledger::TransferMemo;
use zeroize::Zeroizing;

mod contacts {
    psibase_client_plugin::interface! {
        pub trait Api = "contacts" {
            fn pick() -> String;
        }
    }
}

pub async fn pick() -> Result<String> {
    own_view_only()?;
    let me = signed_in()?;
    let who = contacts::api::Proxy(Remote::new("contacts").timeout(0))
        .pick()
        .await?;
    if !who.is_empty() {
        crate::names::typed(&who).await?;
    }
    unchanged(me)?;
    Ok(who)
}

pub fn unchanged(me: AccountNumber) -> Result<()> {
    if signed_in()? != me {
        return Err(Error::new("The account changed. Nothing was sent."));
    }
    Ok(())
}

const OWN: u8 = 3;
const OWN_LABEL: &str = "memo";
pub const HIDDEN: &str = "Encrypted memo";
pub const UNAVAILABLE: &str = "Memo unavailable";
const PREFIX: &str = "🔒 memo #";

fn private_error() -> Error {
    Error::new("Could not encrypt this memo. Nothing was sent.")
}

fn random<const N: usize>() -> Result<[u8; N]> {
    let mut bytes = [0; N];
    getrandom::getrandom(&mut bytes).map_err(|_| private_error())?;
    if bytes == [0; N] {
        return Err(private_error());
    }
    Ok(bytes)
}

// A private payment is named by its commitment. A public transfer has an
// opaque tag naming both boxes. The context also binds the counterparty.
pub fn context(token: u32, from: u64, to: u64, reference: &[u8]) -> Vec<u8> {
    psio::to_pssz(&(
        b"tokens/memo/v1".to_vec(),
        token,
        from,
        to,
        reference.to_vec(),
    ))
}

pub fn reference(text: &str) -> Option<u64> {
    let tag = text.strip_prefix(PREFIX)?;
    let value: u64 = tag.parse().ok()?;
    (value > 0 && tag == value.to_string()).then_some(value)
}

pub async fn prepare(
    from: AccountNumber,
    token: u32,
    to: AccountNumber,
    name: &str,
    reference: &[u8],
    text: String,
    public: bool,
) -> Result<TransferMemo> {
    logic::check_memo(&text)?;
    if text.is_empty() || public {
        if self::reference(&text).is_some() {
            return Err(Error::new("This label is reserved for encrypted memos."));
        }
        return Ok(TransferMemo {
            public: text,
            ..Default::default()
        });
    }
    let text = Zeroizing::new(text);
    let ctx = context(token, from.value, to.value, reference);
    let scope = keys::Scope {
        chain_id: confidential::request(from, token)?.chain,
        app: tokens::SERVICE.value,
        account: from.value,
    };
    let receiver = if to == from {
        Vec::new()
    } else {
        let app = host::service();
        let key = directory::api::Proxy(Remote::new(directory::SERVICE))
            .key_of(name.trim().to_string(), app.clone())
            .await?;
        if key.account != name.trim() || key.app != app || key.unremembered {
            return Err(private_error());
        }
        match key.state {
            directory::key_state::KEY => {}
            directory::key_state::CHANGED => return Err(Error::new("The recipient’s encryption key changed. Review it before sending.")),
            _ => return Err(Error::new("The recipient has no encryption key. Remove the memo or explicitly mark it public.")),
        }
        let seed = Zeroizing::new(random::<32>()?);
        let sealed = match key.kind {
            directory::key_kind::EXTENDED => {
                key.seal_child(token as u64, &scope.chain_id, &ctx, text.as_bytes(), &seed)
            }
            directory::key_kind::FIRST_CONTACT | directory::key_kind::PLAIN => {
                key.seal(&scope.chain_id, &ctx, text.as_bytes(), &seed)
            }
            _ => return Err(private_error()),
        }
        .map_err(|_| private_error())?;
        psio::to_pssz(&(key.kind, sealed))
    };
    let own = host::app_pub(OWN_LABEL).await?;
    let own = own.as_slice().try_into().map_err(|_| private_error())?;
    let seed = Zeroizing::new(random::<32>()?);
    let sealed =
        keys::seal_to(own, &scope, &ctx, text.as_bytes(), &seed).map_err(|_| private_error())?;
    unchanged(from)?;
    Ok(TransferMemo {
        sender: psio::to_pssz(&(OWN, sealed)),
        receiver,
        public: String::new(),
    })
}

/// The token's public Memo field is too small for even two empty envelopes.
/// Add the encrypted sidecar and the public transfer in one transaction.
pub async fn public_leg(
    from: AccountNumber,
    token: u32,
    to: AccountNumber,
    name: &str,
    text: String,
    public: bool,
) -> Result<(Memo, Option<psibase::Action>)> {
    if text.is_empty() || public {
        if reference(&text).is_some() {
            return Err(Error::new("This label is reserved for encrypted memos."));
        }
        return Ok((memo(&text)?, None));
    }
    let tag = u64::from_le_bytes(random()?);
    let boxed = prepare(from, token, to, name, &tag.to_le_bytes(), text, false).await?;
    let action = Service::pack().ctMemo(token, to, tag, boxed.sender, boxed.receiver);
    Ok((memo(&format!("{PREFIX}{tag}"))?, Some(action)))
}

pub struct ToOpen {
    pub index: usize,
    pub token: u32,
    pub own: bool,
    pub context: Vec<u8>,
    pub sealed: Vec<u8>,
}

pub async fn open_all(items: Vec<ToOpen>) -> BTreeMap<usize, String> {
    let mut batches = BTreeMap::<(u8, u32), Vec<(usize, DecapItem, Vec<u8>)>>::new();
    for item in items {
        let Ok((kind, sealed)) = psio::from_pssz::<(u8, Vec<u8>)>(&item.sealed) else {
            continue;
        };
        if item.own != (kind == OWN) {
            continue;
        }
        let Ok((eph, body)) = keys::split_sealed(&sealed) else {
            continue;
        };
        let selector = if kind == directory::key_kind::EXTENDED {
            item.token
        } else {
            0
        };
        batches.entry((kind, selector)).or_default().push((
            item.index,
            DecapItem {
                eph: eph.to_vec(),
                context: item.context,
            },
            body.to_vec(),
        ));
    }
    let mut opened = BTreeMap::new();
    for ((kind, selector), entries) in batches {
        let key = match kind {
            OWN => AppKey::plain(OWN_LABEL),
            directory::key_kind::FIRST_CONTACT => AppKey::first_contact(),
            directory::key_kind::PLAIN => AppKey::plain("enc"),
            directory::key_kind::EXTENDED => AppKey::child("enc", selector as u64),
            _ => continue,
        };
        for batch in entries.chunks(host::MAX_APP_ITEMS) {
            let requests = batch.iter().map(|(_, req, _)| req.clone()).collect();
            let Ok(secrets) = host::app_decap(key.clone(), Vec::new(), requests).await else {
                continue;
            };
            let secrets = Zeroizing::new(secrets);
            if secrets.len() != batch.len() {
                continue;
            }
            for ((index, req, body), secret) in batch.iter().zip(secrets.iter()) {
                let Some(raw) = directory::open_box(secret, &req.context, body) else {
                    continue;
                };
                if let Ok(text) = String::from_utf8(raw) {
                    if logic::check_memo(&text).is_ok() {
                        opened.insert(*index, text);
                    }
                }
            }
        }
    }
    opened
}

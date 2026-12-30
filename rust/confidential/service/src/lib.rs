//! Optional ledger. The public reserve is the service's own address in Tokens.
//! One live registration per (account, token), one row per unsettled payment.
use psibase::{AccountNumber, Table};
use tokens_ct_ledger::{Balance, Snapshot, PAGE};

/// The named r-tokens export in network.json authenticates private reads.
pub const TOKENS_QUERY: AccountNumber = psibase::account!("tokens+1");

// A local declaration keeps the extension independent of the platform SDK.
mod refresh {
    #[allow(non_snake_case, unused_variables)]
    #[psibase::service(name = "tokens", dispatch = false)]
    pub mod service {
        use psibase::AccountNumber;

        #[action]
        fn privateChanged(token_id: u32, from: AccountNumber, to: AccountNumber) {
            unimplemented!()
        }
    }
}

#[psibase::service_tables]
pub mod tables {
    use tokens_ct_ledger::{Balance, Payment, TransferMemo};

    #[table(name = "WalletTable", index = 0)]
    #[derive(
        Clone,
        Debug,
        psio::PsszPack,
        psio::PsszUnpack,
        psio::PsszView,
        psio::ToPsszSchema,
        psio::JsonText,
        psio::Serde,
    )]
    pub struct Wallet {
        pub owner: u64,
        pub token: u32,
        pub key: Vec<u8>,
        pub revision: u64,
        pub point: [u8; 32],
        pub sealed: Vec<u8>,
        pub vault: Vec<u8>,
    }
    impl From<Balance> for Wallet {
        fn from(value: Balance) -> Self {
            let Balance {
                owner,
                token,
                key,
                revision,
                point,
                sealed,
                vault,
            } = value;
            Self {
                owner,
                token,
                key,
                revision,
                point,
                sealed,
                vault,
            }
        }
    }
    impl From<Wallet> for Balance {
        fn from(value: Wallet) -> Self {
            let Wallet {
                owner,
                token,
                key,
                revision,
                point,
                sealed,
                vault,
            } = value;
            Self {
                owner,
                token,
                key,
                revision,
                point,
                sealed,
                vault,
            }
        }
    }

    impl Wallet {
        #[primary_key]
        fn pk(&self) -> (u64, u32) {
            (self.owner, self.token)
        }
    }

    #[table(name = "PendingTable", index = 1)]
    #[derive(
        Clone,
        Debug,
        psio::PsszPack,
        psio::PsszUnpack,
        psio::PsszView,
        psio::ToPsszSchema,
        psio::JsonText,
        psio::Serde,
    )]
    pub struct Pending {
        pub id: u64,
        pub token: u32,
        pub trustee: u64,
        pub beneficiary: u64,
        pub point: [u8; 32],
        pub sender_note: Vec<u8>,
        pub receiver_note: Vec<u8>,
        pub returned: bool,
    }
    impl From<Payment> for Pending {
        fn from(value: Payment) -> Self {
            let Payment {
                id,
                token,
                trustee,
                beneficiary,
                point,
                sender_note,
                receiver_note,
                returned,
            } = value;
            Self {
                id,
                token,
                trustee,
                beneficiary,
                point,
                sender_note,
                receiver_note,
                returned,
            }
        }
    }
    impl From<Pending> for Payment {
        fn from(value: Pending) -> Self {
            let Pending {
                id,
                token,
                trustee,
                beneficiary,
                point,
                sender_note,
                receiver_note,
                returned,
            } = value;
            Self {
                id,
                token,
                trustee,
                beneficiary,
                point,
                sender_note,
                receiver_note,
                returned,
            }
        }
    }

    impl Pending {
        #[primary_key]
        fn pk(&self) -> (u32, u64) {
            (self.token, self.id)
        }
        #[secondary_key(1)]
        fn incoming(&self) -> (u64, u32, bool, u64) {
            (self.beneficiary, self.token, self.returned, self.id)
        }
        #[secondary_key(2)]
        fn sent(&self) -> (u64, u32, bool, u64) {
            (self.trustee, self.token, self.returned, self.id)
        }
    }

    #[table(name = "SequenceTable", index = 2)]
    #[derive(
        Clone,
        Debug,
        Default,
        psio::PsszPack,
        psio::PsszUnpack,
        psio::PsszView,
        psio::ToPsszSchema,
        psio::JsonText,
        psio::Serde,
    )]
    pub struct Sequence {
        #[primary_key]
        pub token: u32,
        pub last: u64,
    }
    /// One immutable sort key per payment. While live, the payment notes
    /// live only in Pending. On resolution those notes move into this row.
    #[table(name = "HistoryTable", index = 3)]
    #[derive(
        Clone,
        Debug,
        psio::PsszPack,
        psio::PsszUnpack,
        psio::PsszView,
        psio::ToPsszSchema,
        psio::JsonText,
        psio::Serde,
    )]
    pub struct History {
        pub seq: u64,
        pub updated: u64,
        pub status: u8,
        pub token: u32,
        pub id: u64,
        pub trustee: u64,
        pub beneficiary: u64,
        pub point: [u8; 32],
        pub sender_note: Vec<u8>,
        pub receiver_note: Vec<u8>,
        pub memo: TransferMemo,
    }

    impl History {
        #[primary_key]
        fn pk(&self) -> (u32, u64) {
            (self.token, self.id)
        }
        #[secondary_key(1)]
        fn sender(&self) -> (u64, u64) {
            (self.trustee, self.seq)
        }
        #[secondary_key(2)]
        fn receiver(&self) -> (u64, u64) {
            (self.beneficiary, self.seq)
        }
        #[secondary_key(3)]
        fn sender_token(&self) -> (u64, u32, u64) {
            (self.trustee, self.token, self.seq)
        }
        #[secondary_key(4)]
        fn receiver_token(&self) -> (u64, u32, u64) {
            (self.beneficiary, self.token, self.seq)
        }
    }

    /// Public transfers already have a history sequence and amount. Only
    /// the two opaque memo capsules need storage here.
    #[table(name = "TransferMemoTable", index = 4)]
    #[derive(
        Clone,
        Debug,
        psio::PsszPack,
        psio::PsszUnpack,
        psio::PsszView,
        psio::ToPsszSchema,
        psio::JsonText,
        psio::Serde,
    )]
    pub struct MemoRow {
        pub from: u64,
        pub token: u32,
        pub tag: u64,
        pub to: u64,
        pub sender: Vec<u8>,
        pub receiver: Vec<u8>,
    }

    impl MemoRow {
        #[primary_key]
        fn pk(&self) -> (u64, u32, u64) {
            (self.from, self.token, self.tag)
        }
    }
}

fn wallet(owner: AccountNumber, token: u32) -> Option<Balance> {
    tables::WalletTable::with_service(SERVICE)
        .get_index_pk()
        .get(&(owner.value, token))
        .map(Into::into)
}

/// Bounded reads by exact role and token. Drop the unrelated party's envelope.
fn snapshot(owner: AccountNumber, token: u32) -> Snapshot {
    let pending = tables::PendingTable::with_service(SERVICE);
    let range =
        |returned| (owner.value, token, returned, 0)..=(owner.value, token, returned, u64::MAX);
    let sent = |flag| {
        pending
            .get_index_sent()
            .range(range(flag))
            .take(PAGE)
            .map(|mut p| {
                p.receiver_note.clear();
                p.into()
            })
            .collect()
    };
    Snapshot {
        balance: wallet(owner, token),
        incoming: pending
            .get_index_incoming()
            .range(range(false))
            .take(PAGE)
            .map(|mut p| {
                p.sender_note.clear();
                p.into()
            })
            .collect(),
        outgoing: sent(false),
        returns: sent(true),
    }
}

pub fn staging(owner: AccountNumber) -> psibase::services::tokens::Address {
    use psibase::services::tokens::{Address, Kind};
    Address::held(SERVICE, owner, Kind(tokens_ct_ledger::STAGING))
}

#[psibase::service(name = "tokens-ct", tables = "tables")]
pub mod service {
    use crate::{staging, tables::*};
    use psibase::services::{token_types::Quantity, tokens, transact};
    use psibase::*;
    use tokens_ct_ledger::{
        check_memo_envelope, Balance, Debit, HistoryEntry, HistoryPage, Payment, TransferMemo,
        DECLINED, PAGE, PENDING, STAGING, TERMS,
    };

    fn checked<T>(value: Result<T, &'static str>) -> T {
        value.unwrap_or_else(|e| abort_message(e))
    }
    fn must(ok: bool, msg: &str) {
        if !ok {
            abort_message(msg)
        }
    }
    fn current(owner: AccountNumber, token: u32) -> Balance {
        crate::wallet(owner, token)
            .unwrap_or_else(|| abort_message("enable confidential transfers first"))
    }
    fn put(row: Balance, other: AccountNumber) {
        let owner = AccountNumber::new(row.owner);
        let token = row.token;
        WalletTable::new().put(&Wallet::from(row)).unwrap();
        crate::refresh::Wrapper::call().privateChanged(token, owner, other);
    }

    /// The authenticated Tokens query service may request a scoped snapshot.
    /// The independent ledger owns its tables and returns only this account's
    /// pending payments, notes and balance, all PSSZ encoded.
    #[action]
    fn read_wallet(owner: AccountNumber, token: u32) -> Vec<u8> {
        must(
            get_sender() == crate::TOKENS_QUERY,
            "only the Tokens query service may read wallets",
        );
        psio::to_pssz(&crate::snapshot(owner, token))
    }

    /// Anyone can look up a receive key. No capsule or balance is exposed.
    #[action]
    fn receive_key(owner: AccountNumber, token: u32) -> Vec<u8> {
        crate::wallet(owner, token)
            .map(|row| row.key)
            .unwrap_or_default()
    }

    // Seek both party indexes directly at the cursor. No other accounts
    // or tokens are scanned. The lookahead is one row per index.
    fn history_page(
        owner: u64,
        first: u32,
        sent: impl Iterator<Item = History>,
        received: impl Iterator<Item = History>,
    ) -> HistoryPage {
        let mut page = HistoryPage::default();
        let mut sent = sent.peekable();
        let mut received = received.peekable();
        while page.rows.len() < first as usize {
            let record = match (sent.peek(), received.peek()) {
                (Some(a), Some(b)) if a.seq > b.seq => sent.next(),
                (_, Some(_)) => received.next(),
                (Some(_), None) => sent.next(),
                (None, None) => break,
            }
            .unwrap();
            let p = if record.status == PENDING {
                pending(record.token, record.id).into()
            } else {
                Payment {
                    token: record.token,
                    id: record.id,
                    trustee: record.trustee,
                    beneficiary: record.beneficiary,
                    point: record.point,
                    sender_note: record.sender_note,
                    receiver_note: record.receiver_note,
                    returned: false,
                }
            };
            page.rows.push(checked(HistoryEntry::for_reader(
                owner,
                record.seq,
                record.updated,
                record.status,
                p,
                record.memo,
            )));
        }
        page.more = sent.peek().is_some() || received.peek().is_some();
        page
    }

    #[action]
    fn read_history(
        owner: AccountNumber,
        token: Option<u32>,
        before: Option<u64>,
        first: u32,
    ) -> Vec<u8> {
        must(
            get_sender() == crate::TOKENS_QUERY,
            "only the Tokens query service may read history",
        );
        must(
            first > 0 && first as usize <= PAGE,
            "invalid history page size",
        );
        let table = HistoryTable::read();
        let end = before.unwrap_or(u64::MAX);
        let who = owner.value;
        let page = if let Some(token) = token {
            let range = (who, token, 0)..(who, token, end);
            history_page(
                who,
                first,
                table.get_index_sender_token().range(range.clone()).rev(),
                table.get_index_receiver_token().range(range).rev(),
            )
        } else {
            let range = (who, 0)..(who, end);
            history_page(
                who,
                first,
                table.get_index_sender().range(range.clone()).rev(),
                table.get_index_receiver().range(range).rev(),
            )
        };
        psio::to_pssz(&page)
    }

    #[action]
    fn read_memo(user: AccountNumber, token: u32, from: AccountNumber, tag: u64) -> Vec<u8> {
        must(
            get_sender() == crate::TOKENS_QUERY,
            "only the Tokens query service may read memos",
        );
        match TransferMemoTable::read()
            .get_index_pk()
            .get(&(from.value, token, tag))
        {
            Some(m) if user.value == m.from => m.sender,
            Some(m) if user.value == m.to => m.receiver,
            _ => Vec::new(),
        }
    }

    #[action]
    fn memo(
        from: AccountNumber,
        token: u32,
        to: AccountNumber,
        tag: u64,
        sender: Vec<u8>,
        receiver: Vec<u8>,
    ) {
        require_tokens();
        must(
            tag != 0 && from.value != 0 && to.value != 0,
            "invalid transfer memo reference",
        );
        checked(check_memo_envelope(&sender));
        if to == from {
            must(
                receiver.is_empty(),
                "a self transfer needs only one memo capsule",
            );
        } else {
            checked(check_memo_envelope(&receiver));
        }
        let table = TransferMemoTable::new();
        must(
            table
                .get_index_pk()
                .get(&(from.value, token, tag))
                .is_none(),
            "transfer memo tag already used",
        );
        table
            .put(&MemoRow {
                from: from.value,
                token,
                tag,
                to: to.value,
                sender,
                receiver,
            })
            .unwrap();
    }

    // The actor never comes from the plugin. Each Tokens forwarding action
    // stamps get_sender(), and only that service may supply the actor here.
    fn require_tokens() {
        must(
            get_sender() == tokens::SERVICE,
            "only Tokens may supply the actor",
        );
    }

    // The canonical checker establishes which claim may debit a wallet.
    fn verifier() -> Checksum256 {
        checker_hash(account!("verify-range")).unwrap_or_else(|| {
            abort_message("install VerifyRange before using confidential balances")
        })
    }

    #[action]
    fn enable(who: AccountNumber, token: u32, key: Vec<u8>, vault: Vec<u8>) {
        require_tokens();
        verifier();
        let mut row = checked(Balance::register(who.value, token, key));
        must(vault.len() == 61, "invalid Vault seed capsule size");
        row.vault = vault;
        must(crate::wallet(who, token).is_none(), "already enabled");
        let api = tokens::Wrapper::call();
        let t = api
            .getToken(token)
            .unwrap_or_else(|| abort_message("unknown token"));
        // Only immutable, unproxied tokens without issuer visibility are eligible.
        // The service must never bypass a token issuer's rights over its holders.
        let required = tokens::TokenSettings::UNRECALLABLE
            | tokens::TokenSettings::UNFREEZABLE
            | tokens::TokenSettings::UNCANCELLABLE;
        let eligible = t.flags.0 & required.0 == required.0
            && t.flags.0 & tokens::TokenSettings::ISSUER_SEES_ALL.0 == 0
            && t.may_proxy.0 == 0
            && t.cancelled == 0;
        must(eligible, "token must permanently disable recall, freeze and cancellation, with no issuer visibility or proxies");
        let seq = SequenceTable::new();
        if seq.get_index_pk().get(&token).is_none() {
            api.accept(token);
            api.setOffer(token, tokens::Kind(STAGING), Some(tokens::Terms(TERMS)));
            seq.put(&Sequence { token, last: 0 }).unwrap();
        }
        put(row, who)
    }

    /// Uses a beneficiary-specific staging address. Only funds already there
    /// can enter the reserve. Aborting rolls back both public and private legs.
    fn reserve(owner: AccountNumber, token: u32, amount: u64, deposit: bool) {
        let pool = tokens::Address::own(get_service());
        let held = staging(owner);
        let api = tokens::Wrapper::call();
        let before = api.getEscrow(token, pool).amount.value;
        let (from, to, expected) = if deposit {
            (held, pool, before.checked_add(amount))
        } else {
            (pool, held, before.checked_sub(amount))
        };
        let expected = expected.unwrap_or_else(|| abort_message("reserve amount out of bounds"));
        api.transfer(
            token,
            from,
            to,
            Quantity::new(amount),
            Memo::new(String::new()).unwrap(),
            vec![],
            tokens::TransferFlags::NONE,
            tokens::Terms::NONE,
        );
        must(
            api.getEscrow(token, pool).amount.value == expected,
            "reserve transfer did not settle",
        )
    }

    #[action]
    fn deposit(owner: AccountNumber, token: u32, revision: u64, amount: u64, sealed: Vec<u8>) {
        require_tokens();
        verifier();
        let next = checked(current(owner, token).deposit(revision, amount, sealed));
        reserve(owner, token, amount, true);
        put(next, owner)
    }

    fn verified(statement: &commitment_proof::Claim) -> bool {
        let code = verifier();
        let expected = statement.digest();
        transact::Wrapper::call()
            .getTransaction()
            .claims
            .iter()
            .any(|c| c.verifier == code && c.rawData[..] == expected)
    }

    #[action]
    fn debit(owner: AccountNumber, change: Debit) {
        require_tokens();
        spend(owner, change, TransferMemo::default())
    }

    #[action]
    fn send(owner: AccountNumber, change: Debit, memo: TransferMemo) {
        require_tokens();
        must(
            change.withdrawal == 0,
            "a private send cannot withdraw funds",
        );
        checked(memo.check());
        spend(owner, change, memo)
    }

    fn spend(owner: AccountNumber, change: Debit, memo: TransferMemo) {
        let token = change.token;
        let old = current(owner, token);
        let amount = change.withdrawal;
        let other = if amount == 0 {
            AccountNumber::new(change.to)
        } else {
            owner
        };
        let id = if amount == 0 {
            must(
                current(other, token).key == change.receive_key,
                "receive key changed",
            );
            let counters = SequenceTable::new();
            let mut counter = counters.get_index_pk().get(&token).unwrap();
            counter.last = counter
                .last
                .checked_add(1)
                .unwrap_or_else(|| abort_message("escrow numbers exhausted"));
            counters.put(&counter).unwrap();
            counter.last
        } else {
            0
        };
        let (next, payment) = checked(old.debit(change, id, verified));
        if let Some(row) = payment {
            let seq = get_sequence();

            HistoryTable::new()
                .put(&History {
                    seq,
                    updated: seq,
                    status: PENDING,
                    token: row.token,
                    id: row.id,
                    trustee: row.trustee,
                    beneficiary: row.beneficiary,
                    point: row.point,
                    sender_note: vec![],
                    receiver_note: vec![],
                    memo,
                })
                .unwrap();
            PendingTable::new().put(&Pending::from(row)).unwrap();
        } else {
            reserve(owner, token, amount, false)
        }
        put(next, other)
    }

    fn pending(token: u32, id: u64) -> Pending {
        PendingTable::read()
            .get_index_pk()
            .get(&(token, id))
            .unwrap_or_else(|| abort_message("payment already settled or absent"))
    }

    // Preserve both original notes when an offer leaves the pending
    // queue. A prior decline already archived the recipient's copy.
    fn record_outcome(p: Payment, status: u8) {
        let updated = get_sequence();
        let table = HistoryTable::new();
        let record = match table.get_index_pk().get(&(p.token, p.id)) {
            Some(mut entry) => {
                if entry.status == PENDING {
                    entry.sender_note = p.sender_note;
                    entry.receiver_note = p.receiver_note;
                }
                entry.updated = updated;
                entry.status = status;
                entry
            }
            // Pre-upgrade offers have no send sequence or memo. Index
            // their first observed transition without changing the escrow.
            None => History {
                seq: updated,
                updated,
                status,
                token: p.token,
                id: p.id,
                trustee: p.trustee,
                beneficiary: p.beneficiary,
                point: p.point,
                sender_note: p.sender_note,
                receiver_note: p.receiver_note,
                memo: TransferMemo::default(),
            },
        };
        table.put(&record).unwrap();
    }

    #[action]
    fn decline(who: AccountNumber, token: u32, id: u64) {
        require_tokens();
        let mut p: Payment = pending(token, id).into();
        let original = p.clone();
        checked(p.decline(who.value));
        record_outcome(original, DECLINED);
        let trustee = AccountNumber::new(p.trustee);
        PendingTable::new().put(&Pending::from(p)).unwrap();
        crate::refresh::Wrapper::call().privateChanged(token, who, trustee);
    }

    #[action]
    fn settle(who: AccountNumber, token: u32, id: u64, how: u8, revision: u64, sealed: Vec<u8>) {
        require_tokens();
        let p = pending(token, id);
        let other = if who.value == p.trustee {
            p.beneficiary
        } else {
            p.trustee
        };
        let p: Payment = p.into();
        let next = checked(current(who, token).settle(revision, &p, how, sealed));
        record_outcome(p, how);
        PendingTable::new().erase(&(token, id));
        put(next, AccountNumber::new(other))
    }
}

#[cfg(all(test, target_family = "wasm"))]
mod tests;

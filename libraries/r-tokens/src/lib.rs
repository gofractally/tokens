//! Call-only interface for Ex's paginated transfer reads.
//! Copied from Tokens/query-service/src/lib.rs at the pinned platform revision.
//! dispatch = false creates typed callers without a second service entry point.
#![allow(non_snake_case)]

/// ONE TRANSFER, as `transfersOf` and `transfersIn` answer it to a
/// party's own services: its log entry, with its number.
#[derive(
    Debug,
    Clone,
    PartialEq,
    Eq,
    psio::PsszPack,
    psio::PsszUnpack,
    psio::PsszView,
    psio::ToPsszSchema,
    psio::JsonText,
    psio::Serde,
)]
pub struct TransferRecord {
    /// The transfer's number: its id and its place in history. Its high
    /// 32 bits are the time of its block in seconds (`Seq::seconds`).
    pub seq: psibase::services::tokens::Seq,
    /// The token that moved.
    pub token_id: u32,
    /// The address the funds left.
    pub from: psibase::services::tokens::Address,
    /// The address the funds are at after the movement (the temporary
    /// escrow, where the transfer waits).
    pub to: psibase::services::tokens::Address,
    /// What moved, in the token's smallest unit.
    pub amount: u64,
    /// The transfer's flags (128: the issuer's own account of a movement
    /// in books it keeps).
    pub flags: psibase::services::tokens::TransferFlags,
    /// The account whose act it was.
    pub by: psibase::AccountNumber,
    /// The transfer's memo; at most 80 bytes.
    pub memo: String,
    /// The pjson the transfer carried; at most 256 bytes.
    pub data: Vec<u8>,
}

/// A page of `transfersIn`.
#[derive(
    Debug,
    Clone,
    PartialEq,
    Eq,
    psio::PsszPack,
    psio::PsszUnpack,
    psio::PsszView,
    psio::ToPsszSchema,
    psio::JsonText,
    psio::Serde,
)]
pub struct TransferPage {
    /// The party's transfers before `before`, newest first, at most
    /// `limit`.
    pub transfers: Vec<TransferRecord>,
    /// The number of the last entry READ (answered or left out): the
    /// `before` of the next call. `Seq::NONE` (0) where nothing was read.
    pub last: psibase::services::tokens::Seq,
    /// Whether the party has more entries before `last`.
    pub more: bool,
}

#[psibase::service(name = "tokens+1", dispatch = false)]
#[allow(unused_variables)]
mod service {
    use psibase::{AccountNumber, services::tokens::Seq};

    #[action]
    fn transfersIn(
        party: AccountNumber,
        token_id: Option<u32>,
        counterparty: Option<AccountNumber>,
        before: Seq,
        limit: u32,
    ) -> crate::TransferPage {
        unimplemented!()
    }
}

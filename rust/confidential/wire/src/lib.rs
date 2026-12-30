//! Public PSSZ arguments and responses of Tokens' sealed module.
use tokens_ct_ledger::{Debit, Snapshot};

#[derive(Default, psio::PsszPack, psio::PsszUnpack)]
pub struct Request {
    pub chain: [u8; 32],
    pub owner: u64,
    pub app: u64,
    pub token: u32,
    pub snapshot: Snapshot,
    pub amount: u64,
    pub recipient: u64,
    pub key: Vec<u8>,
    pub payment: u64,
    pub how: u8,
}
pub type Figures = (u64, Vec<(u64, u64)>);
pub type Evidence = (Debit, [u8; 32], Vec<u8>);

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum Refused {
    Input = 1,
    Key,
    Balance,
    Funds,
    Offer,
    Proof,
    Entropy,
}
impl Refused {
    pub fn explain(code: u32) -> &'static str {
        match code {
            1 => "The confidential transfer request is invalid.",
            2 => "Unlock the Vault used to enable this balance.",
            3 => "Cannot verify the encrypted balance.",
            4 => "Check the amount and your confidential balance.",
            5 => "This payment is unavailable or unreadable.",
            6 => "Could not prepare the confidential transfer proof.",
            7 => "Vault could not obtain secure randomness.",
            _ => "Vault declined the confidential transfer request.",
        }
    }
}

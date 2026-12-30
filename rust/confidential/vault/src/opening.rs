//! Local openings and encryption. No history scan or stored session key.
use commitment_proof::{add_blinds, commit, sub_blinds, Blind, Point, ZERO};
use psibase_app_keys::{box_open, seal_to, split_sealed, Scope};
use tokens_ct_ledger::{Balance, Payment};
use zeroize::{Zeroize, Zeroizing};

pub type Result<T> = core::result::Result<T, &'static str>;

#[derive(psio::PsszPack, psio::PsszUnpack)]
#[psio(definition_will_not_change)]
pub struct Opening {
    pub value: u64,
    pub blind: Blind,
}
impl Drop for Opening {
    fn drop(&mut self) {
        self.value.zeroize();
        self.blind.zeroize();
    }
}

impl Opening {
    pub fn known(value: u64) -> Self {
        Self { value, blind: ZERO }
    }
    pub fn point(&self) -> Result<Point> {
        commit(self.value, self.blind).ok_or("invalid opening")
    }
    pub fn plus(&self, other: &Self) -> Result<Self> {
        Ok(Self {
            value: self
                .value
                .checked_add(other.value)
                .ok_or("quantity overflow")?,
            blind: add_blinds(self.blind, other.blind).ok_or("invalid credit")?,
        })
    }
    pub fn minus(&self, other: &Self) -> Result<Self> {
        if other.value == 0 {
            return Err("zero payment");
        }
        Ok(Self {
            value: self
                .value
                .checked_sub(other.value)
                .ok_or("insufficient private balance")?,
            blind: sub_blinds(self.blind, other.blind).ok_or("invalid debit")?,
        })
    }
    pub fn seal(
        &self,
        key: &[u8],
        scope: &Scope,
        context: &[u8],
        random: [u8; 32],
    ) -> Result<Vec<u8>> {
        let ephemeral = Zeroizing::new(random);
        let key = key.try_into().map_err(|_| "no receive key")?;
        let bytes = Zeroizing::new(psio::to_pssz(self));
        seal_to(key, scope, context, &bytes, &ephemeral).map_err(|_| "cannot seal the opening")
    }
    pub fn open(note: &[u8], secret: &[u8], context: &[u8], expected: Point) -> Result<Self> {
        let (_, bytes) = split_sealed(note).map_err(|_| "invalid envelope")?;
        let secret = secret.try_into().map_err(|_| "invalid vault response")?;
        let raw = Zeroizing::new(
            box_open(secret, context, bytes).map_err(|_| "could not open the envelope")?,
        );
        let opened: Self = psio::from_pssz(&raw).map_err(|_| "invalid opening")?;
        if opened.point()? != expected {
            return Err("amount does not match commitment");
        }
        Ok(opened)
    }
}

pub fn balance_context(token: u32, revision: u64, point: Point) -> Vec<u8> {
    psio::to_pssz(&(b"tokens/balance/v1".to_vec(), token, revision, point))
}
pub fn note_context(token: u32, from: u64, to: u64, point: Point) -> Vec<u8> {
    psio::to_pssz(&(b"tokens/payment/v1".to_vec(), token, from, to, point))
}

/// A malformed incoming note never disables the other vault requests.
pub struct Envelope<'a> {
    pub note: &'a [u8],
    pub context: Vec<u8>,
    pub point: Point,
}
impl<'a> Envelope<'a> {
    pub fn balance(row: &'a Balance) -> Self {
        Self {
            note: &row.sealed,
            context: balance_context(row.token, row.revision, row.point),
            point: row.point,
        }
    }
    pub fn payment(p: &'a Payment, owner: u64) -> Self {
        Self {
            note: if owner == p.trustee {
                &p.sender_note
            } else {
                &p.receiver_note
            },
            context: note_context(p.token, p.trustee, p.beneficiary, p.point),
            point: p.point,
        }
    }
    pub fn eph(&self) -> Option<Vec<u8>> {
        Some(split_sealed(self.note).ok()?.0.to_vec())
    }
    pub fn open(&self, secret: &[u8]) -> Result<Opening> {
        Opening::open(self.note, secret, &self.context, self.point)
    }
}

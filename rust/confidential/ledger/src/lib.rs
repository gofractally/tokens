//! Binary actions and transition rules shared by the wallet and service.
use commitment_proof::{add, explicit, Claim, Point, ZERO};
use sha2::{Digest, Sha256};

pub type Result<T> = core::result::Result<T, &'static str>;
pub const PAGE: usize = 25;
pub const ACCEPT: u8 = 1;
pub const CANCEL: u8 = 2;
pub const RECLAIM: u8 = 3;
pub const STAGING: u8 = 16;
pub const TERMS: u8 = 3;

macro_rules! row {
    ($name:ident { $($field:ident : $ty:ty),* $(,)? }) => {
        #[derive(Clone, Debug, Default, PartialEq, Eq, psio::PsszPack, psio::PsszUnpack,
            psio::PsszView, psio::ToPsszSchema, psio::JsonText, psio::Serde)]
        pub struct $name { $(pub $field: $ty),* }
    };
}

row! { Balance {
    owner: u64, token: u32, key: Vec<u8>, revision: u64, point: Point, sealed: Vec<u8>, vault: Vec<u8>
}}
row! { Payment {
    id: u64, token: u32, trustee: u64, beneficiary: u64, point: Point,
    sender_note: Vec<u8>, receiver_note: Vec<u8>, returned: bool
}}
row! { Snapshot {
    balance: Option<Balance>, incoming: Vec<Payment>, outgoing: Vec<Payment>, returns: Vec<Payment>
}}
row! { Debit {
    token: u32, revision: u64, to: u64, receive_key: Vec<u8>, withdrawal: u64, payment: Point, new: Point,
    sealed: Vec<u8>, sender_note: Vec<u8>, receiver_note: Vec<u8>
}}

mod history;
pub use history::*;

fn envelope(bytes: &[u8]) -> Result<()> {
    if !(40..=160).contains(&bytes.len()) {
        return Err("invalid encrypted opening size");
    }
    Ok(())
}

impl Balance {
    pub fn register(owner: u64, token: u32, key: Vec<u8>) -> Result<Self> {
        if owner == 0 || key.len() != 33 || !matches!(key[0], 2 | 3) {
            return Err("invalid receive key");
        }
        Ok(Self {
            owner,
            token,
            key,
            ..Self::default()
        })
    }

    fn replace(&self, revision: u64, point: Point, sealed: Vec<u8>) -> Result<Self> {
        if revision != self.revision {
            return Err("balance changed, refresh before spending");
        }
        envelope(&sealed)?;
        Ok(Self {
            point,
            sealed,
            revision: revision.checked_add(1).ok_or("revision exhausted")?,
            ..self.clone()
        })
    }

    pub fn deposit(&self, revision: u64, amount: u64, sealed: Vec<u8>) -> Result<Self> {
        if amount == 0 {
            return Err("zero deposit");
        }
        self.replace(
            revision,
            add(self.point, explicit(amount)).ok_or("invalid balance")?,
            sealed,
        )
    }

    /// Reconstruct the exact claim from the authenticated account's current row.
    pub fn claim(&self, change: &Debit) -> Result<Claim> {
        if self.token != change.token || self.revision != change.revision {
            return Err("stale or unrelated balance");
        }
        envelope(&change.sealed)?;
        if change.withdrawal == 0 {
            if change.receive_key.len() != 33
                || change.to == 0
                || change.to == self.owner
                || change.payment == ZERO
            {
                return Err("invalid payment");
            }
            envelope(&change.sender_note)?;
            envelope(&change.receiver_note)?;
        } else if !change.receive_key.is_empty()
            || change.to != 0
            || !change.sender_note.is_empty()
            || !change.receiver_note.is_empty()
        {
            return Err("withdrawals return to the owner");
        }
        let context = Sha256::new()
            .chain_update(b"psibase/tokens-ct/debit/v1")
            .chain_update(self.owner.to_le_bytes())
            .chain_update(psio::to_pssz(change))
            .finalize()
            .into();
        Ok(Claim {
            context,
            old: self.point,
            payment: change.payment,
            new: change.new,
            withdrawal: change.withdrawal,
        })
    }

    pub fn debit(
        &self,
        change: Debit,
        id: u64,
        verified: impl FnOnce(&Claim) -> bool,
    ) -> Result<(Self, Option<Payment>)> {
        let statement = self.claim(&change)?;
        if !verified(&statement) {
            return Err("missing verified commitment transition");
        }
        let offer = if change.withdrawal == 0 {
            if id == 0 {
                return Err("missing escrow number");
            }
            Some(Payment {
                id,
                token: self.token,
                trustee: self.owner,
                beneficiary: change.to,
                point: change.payment,
                sender_note: change.sender_note,
                receiver_note: change.receiver_note,
                returned: false,
            })
        } else {
            None
        };
        Ok((
            self.replace(change.revision, change.new, change.sealed)?,
            offer,
        ))
    }

    /// Consume the whole pending commitment. Never take a user-supplied credit.
    pub fn settle(
        &self,
        revision: u64,
        payment: &Payment,
        how: u8,
        sealed: Vec<u8>,
    ) -> Result<Self> {
        if self.token != payment.token || !payment.can_settle(self.owner, how) {
            return Err("not authorized to settle this escrow");
        }
        self.replace(
            revision,
            add(self.point, payment.point).ok_or("invalid escrow")?,
            sealed,
        )
    }
}

impl Payment {
    pub fn can_settle(&self, caller: u64, how: u8) -> bool {
        match how {
            ACCEPT => !self.returned && self.beneficiary == caller,
            CANCEL => !self.returned && self.trustee == caller,
            RECLAIM => self.returned && self.trustee == caller,
            _ => false,
        }
    }
    pub fn decline(&mut self, caller: u64) -> Result<()> {
        if !self.can_settle(caller, ACCEPT) {
            return Err("not a pending payment to this account");
        }
        self.returned = true;
        self.receiver_note.clear();
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wallet_snapshot_preserves_the_vault_capsule_through_updates() {
        let mut row = Balance::register(1, 42, vec![2; 33]).unwrap();
        row.vault = vec![33; 61];
        assert!(row.sealed.is_empty());
        let funded = row.deposit(0, 10, vec![1; 89]).unwrap();
        let payment = Payment {
            id: 1,
            token: 42,
            trustee: 2,
            beneficiary: 1,
            point: explicit(3),
            sender_note: vec![],
            receiver_note: vec![5; 89],
            returned: false,
        };
        assert!(funded.settle(0, &payment, ACCEPT, vec![3; 89]).is_err());
        let settled = funded.settle(1, &payment, ACCEPT, vec![3; 89]).unwrap();
        let snapshot = Snapshot {
            balance: Some(settled),
            ..Snapshot::default()
        };
        let restored = psio::from_pssz::<Snapshot>(&psio::to_pssz(&snapshot)).unwrap();
        let balance = restored.balance.unwrap();
        assert_eq!(balance.point, explicit(13));
        assert_eq!(balance.revision, 2);
        assert_eq!(balance.sealed, vec![3; 89]);
        assert_eq!(balance.vault, row.vault);
    }

    #[test]
    fn return_is_sender_only_and_drops_the_receiver_note() {
        let mut p = Payment {
            trustee: 1,
            beneficiary: 2,
            receiver_note: vec![4; 89],
            sender_note: vec![7; 89],
            ..Payment::default()
        };
        assert!(p.can_settle(1, CANCEL));
        assert!(p.can_settle(2, ACCEPT));
        assert!(p.decline(1).is_err());
        assert!(p.decline(3).is_err());
        p.decline(2).unwrap();
        assert!(p.receiver_note.is_empty());
        assert_eq!(p.sender_note, vec![7; 89]);
        assert!(!p.can_settle(1, CANCEL));
        assert!(!p.can_settle(2, ACCEPT));
        assert!(!p.can_settle(2, RECLAIM));
        assert!(p.can_settle(1, RECLAIM));
    }
}

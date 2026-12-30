//! History reuses the original payment notes, so settling a payment never
//! requires the sender to create another opening. No clear amount is stored.
use super::*;

pub const PENDING: u8 = 0;
pub const DECLINED: u8 = 4;
pub const MAX_PUBLIC_MEMO: usize = 80;
pub const MAX_SEALED_MEMO: usize = 512;

row! { TransferMemo {
    public: String, sender: Vec<u8>, receiver: Vec<u8>
}}
row! { HistoryEntry {
    seq: u64, timestamp: u32, updated: u64, status: u8,
    payment: Payment, public_memo: String, sealed_memo: Vec<u8>
}}
row! { HistoryPage {
    rows: Vec<HistoryEntry>, more: bool
}}

pub fn check_memo_envelope(value: &[u8]) -> Result<()> {
    if !(40..=MAX_SEALED_MEMO).contains(&value.len()) {
        return Err("invalid encrypted memo size");
    }
    Ok(())
}

impl TransferMemo {
    /// An empty memo, a public memo, or one encrypted copy per party.
    pub fn check(&self) -> Result<()> {
        if self.public.len() > MAX_PUBLIC_MEMO {
            return Err("public memo exceeds 80 bytes");
        }
        if self.sender.is_empty() && self.receiver.is_empty() {
            return Ok(());
        }
        if !self.public.is_empty() {
            return Err("a memo cannot be both public and encrypted");
        }
        check_memo_envelope(&self.sender)?;
        check_memo_envelope(&self.receiver)
    }
}

impl HistoryEntry {
    /// The offer's notes retain their original context. The state of this
    /// historical transfer is carried by status, independently of live escrow.
    pub fn for_reader(
        owner: u64,
        seq: u64,
        updated: u64,
        status: u8,
        mut payment: Payment,
        memo: TransferMemo,
    ) -> Result<Self> {
        let sealed_memo = if owner == payment.trustee {
            payment.receiver_note.clear();
            memo.sender
        } else if owner == payment.beneficiary {
            payment.sender_note.clear();
            memo.receiver
        } else {
            return Err("history belongs to another account");
        };
        payment.returned = false;
        Ok(Self {
            seq,
            timestamp: (seq >> 32) as u32,
            updated,
            status,
            payment,
            public_memo: memo.public,
            sealed_memo,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn public_and_sealed_memos_are_mutually_exclusive_and_bounded() {
        let mut memo = TransferMemo::default();
        assert!(memo.check().is_ok());
        memo.public = "é".repeat(40);
        assert!(memo.check().is_ok());
        memo.public.push('!');
        assert!(memo.check().is_err());
        memo.public = "visible".into();
        memo.sender = vec![1; 64];
        memo.receiver = vec![2; 64];
        assert!(memo.check().is_err());
        memo.public.clear();
        assert!(memo.check().is_ok());
        for size in [0, 39, MAX_SEALED_MEMO + 1] {
            memo.sender = vec![3; size];
            assert!(memo.check().is_err());
        }
        memo.sender = vec![4; MAX_SEALED_MEMO];
        assert!(memo.check().is_ok());
        memo.receiver.clear();
        assert!(memo.check().is_err());
    }

    #[test]
    fn each_party_gets_only_their_own_payment_and_memo_capsules() {
        let payment = Payment {
            trustee: 1,
            beneficiary: 2,
            sender_note: vec![1; 89],
            receiver_note: vec![2; 89],
            returned: true,
            ..Default::default()
        };
        let memo = TransferMemo {
            public: String::new(),
            sender: vec![3; 90],
            receiver: vec![4; 90],
        };
        let seq = (123u64 << 32) | 7;
        let read = |who| {
            HistoryEntry::for_reader(who, seq, seq + 1, RECLAIM, payment.clone(), memo.clone())
        };
        let from = read(1).unwrap();
        let to = read(2).unwrap();
        assert_eq!(from.timestamp, 123);
        assert_eq!(from.status, RECLAIM);
        assert!(!to.payment.returned);
        assert_eq!(from.payment.sender_note, payment.sender_note);
        assert!(from.payment.receiver_note.is_empty());
        assert_eq!(to.payment.receiver_note, payment.receiver_note);
        assert!(to.payment.sender_note.is_empty());
        assert_eq!(from.sealed_memo, memo.sender);
        assert_eq!(to.sealed_memo, memo.receiver);
        assert!(read(3).is_err());
        let page = HistoryPage {
            rows: vec![from],
            more: true,
        };
        assert_eq!(
            psio::from_pssz::<HistoryPage>(&psio::to_pssz(&page)).unwrap(),
            page
        );
    }
}

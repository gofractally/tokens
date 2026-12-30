use super::*;
use commitment_proof::verify_evidence;

struct Account {
    req: Request,
    record: Vec<u8>,
}

impl Account {
    fn new(owner: u64) -> Self {
        let mut req = Request {
            owner,
            app: 312,
            chain: [8; 32],
            token: 1,
            ..Default::default()
        };
        let mut input = vec![0; 4];
        input.extend(psio::to_pssz(&req));
        let out = dispatch(b"enable", &input).unwrap();
        assert_eq!(&out[..8], &[1, 0, 0, 0, 32, 0, 0, 0]);
        let key = psio::from_pssz(&out[40..]).unwrap();
        req.snapshot.balance = Some(Balance::register(owner, req.token, key).unwrap());
        Self {
            req,
            record: out[..40].to_vec(),
        }
    }
    fn row(&self) -> &Balance {
        self.req.snapshot.balance.as_ref().unwrap()
    }
    fn run(&self, method: &[u8]) -> Result<Vec<u8>> {
        let mut input = self.record.clone();
        input.extend(psio::to_pssz(&self.req));
        let answer = dispatch(method, &input)?;
        assert_eq!(&answer[..4], &[0; 4]);
        Ok(answer[4..].to_vec())
    }
    fn figures(&self) -> Figures {
        psio::from_pssz(&self.run(b"read").unwrap()).unwrap()
    }
    fn deposit(&mut self, amount: u64) {
        self.req.amount = amount;
        let sealed = psio::from_pssz(&self.run(b"deposit").unwrap()).unwrap();
        self.req.snapshot.balance = Some(
            self.row()
                .deposit(self.row().revision, amount, sealed)
                .unwrap(),
        );
    }
    fn debit(&mut self, to: Option<&Account>, amount: u64) -> Option<Payment> {
        self.req.amount = amount;
        let method: &[u8] = if let Some(other) = to {
            self.req.key = other.row().key.clone();
            self.req.recipient = other.req.owner;
            b"send"
        } else {
            b"withdraw"
        };
        let (change, digest, proof): Evidence =
            psio::from_pssz(&self.run(method).unwrap()).unwrap();
        assert_eq!(change.withdrawal, if to.is_some() { 0 } else { amount });
        assert_eq!(proof.len(), 872);
        assert!(verify_evidence(&digest, &proof));
        let (next, offer) = self
            .row()
            .debit(change, 7, |claim| claim.digest() == digest)
            .unwrap();
        self.req.snapshot.balance = Some(next);
        offer
    }
}

#[test]
fn offline_recipient_and_withdrawal() {
    let mut a = Account::new(1);
    let mut b = Account::new(2);
    a.deposit(100);
    let offer = a.debit(Some(&b), 37).unwrap();
    a.req.snapshot.outgoing.push(offer.clone());
    assert_eq!(a.figures(), (63, vec![(7, 37)]));
    b.req.snapshot.incoming.push(offer.clone());
    assert_eq!(b.figures(), (0, vec![(7, 37)]));
    b.req.payment = 7;
    b.req.how = ACCEPT;
    let sealed = psio::from_pssz(&b.run(b"settle").unwrap()).unwrap();
    b.req.snapshot.balance = Some(b.row().settle(0, &offer, ACCEPT, sealed).unwrap());
    b.req.snapshot.incoming.clear();
    assert_eq!(b.figures(), (37, vec![]));
    assert!(b.debit(None, 37).is_none());
    assert_eq!(b.figures(), (0, vec![]));
}

#[test]
fn fixed_opening_and_refusals() {
    assert_eq!(psio::to_pssz(&Opening::known(1)).len(), 40);
    let mut a = Account::new(1);
    a.deposit(2);
    a.req.amount = 3;
    assert_eq!(a.run(b"withdraw"), Err(Fail::Funds));
    let b = Account::new(2);
    let original = std::mem::replace(&mut a.record, b.record);
    assert_eq!(a.run(b"read"), Err(Fail::Key));
    a.record = original;
    a.req.snapshot.balance.as_mut().unwrap().sealed[40] ^= 1;
    assert_eq!(a.run(b"read"), Err(Fail::Balance));
    assert_eq!(dispatch(b"read", &[]), Err(Fail::Input));
    assert_eq!(dispatch(b"enable", &a.record), Err(Fail::Input));
}

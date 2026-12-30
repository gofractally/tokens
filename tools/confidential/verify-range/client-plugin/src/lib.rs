//! A caller opens a transaction, adds its action, asks this plugin to
//! attach evidence and submits its own transaction. The broker determines
//! the caller and transaction. Only the network verifier checks the proof.

use commitment_proof::{Claim, PROOF_SIZE, STATEMENT_SIZE};
use psibase_client_plugin::{envelope, host, interface, Error, Result};

const SERVICE: &str = "verify-range";

interface! {
    pub trait Api = "verify-range" {
        fn login(user: String, service: String, chain: String);
        /// Attach the 32-byte digest and statement plus range proof to the
        /// caller's open transaction. Returns no transaction handle.
        fn attach(digest: Vec<u8>, proof: Vec<u8>);
    }
}

struct VerifyRange;

fn validate(digest: &[u8], proof: &[u8]) -> Result<()> {
    if digest.len() != 32 || proof.len() != STATEMENT_SIZE + PROOF_SIZE {
        return Err(Error::new("Invalid range claim or evidence length."));
    }
    let claim = Claim::decode(&proof[..STATEMENT_SIZE])
        .ok_or_else(|| Error::new("Invalid range statement."))?;
    if claim.digest() != digest {
        return Err(Error::new("The digest does not match the range statement."));
    }
    Ok(())
}

impl ApiHandler for VerifyRange {
    async fn login(&self, _user: String, _service: String, _chain: String) -> Result<()> {
        Ok(())
    }

    async fn attach(&self, digest: Vec<u8>, proof: Vec<u8>) -> Result<()> {
        let sender = host::sender();
        if !envelope::valid_app(&sender)
            || matches!(
                sender.as_str(),
                envelope::HOST | envelope::VIEWS | envelope::VAULT | SERVICE
            )
        {
            return Err(Error::new("Only another plugin can attach range evidence."));
        }
        validate(&digest, &proof)?;
        host::join_callers_transaction()
            .await?
            .evidence(SERVICE, digest, proof)
            .await
    }
}

psibase_client_plugin::export! {
    interfaces: [api::Tag],
    tables: [],
    dispatch: |m: psibase_client_plugin::Incoming| async move {
        api_dispatch(&VerifyRange, &m.method, &m.body).await
    },
}

#[cfg(test)]
mod tests {
    use super::*;
    use envelope::{Envelope, ERROR, HOST, OK};
    use psibase_client_plugin::rt::testing as broker;

    fn packet() -> (Vec<u8>, Vec<u8>) {
        // The adapter checks framing and statement identity. Proof validity
        // is checked by the verify service, independently of the plugin.
        let claim = Claim::decode(&[7; STATEMENT_SIZE]).unwrap();
        (claim.digest().to_vec(), claim.evidence(&[3; PROOF_SIZE]))
    }

    fn only_message() -> Envelope {
        let mut out = broker::sent();
        assert_eq!(out.len(), 1);
        out.pop().unwrap()
    }

    fn request(caller: &str, data: (Vec<u8>, Vec<u8>)) -> Envelope {
        broker::reset();
        broker::login(__dispatcher, "alice", SERVICE, "local");
        broker::request(__dispatcher, caller, 41, "attach", psio::to_pssz(&data));
        only_message()
    }

    #[test]
    fn only_other_plugins_can_attach() {
        for address in [
            HOST,
            "wallet/view",
            "verify-range/view",
            SERVICE,
            "vault",
            "",
        ] {
            assert_eq!(request(address, packet()).method, ERROR);
        }
    }

    #[test]
    fn enforces_lengths_and_digest_before_joining() {
        let (digest, proof) = packet();
        assert_eq!((digest.len(), proof.len()), (32, 872));
        for size in [0, 31, 33] {
            let mut wrong = digest.clone();
            wrong.resize(size, 0);
            assert_eq!(request("payments", (wrong, proof.clone())).method, ERROR);
        }
        for size in [0, 871, 873] {
            let mut wrong = proof.clone();
            wrong.resize(size, 0);
            assert_eq!(request("payments", (digest.clone(), wrong)).method, ERROR);
        }
        let mut changed = proof;
        changed[0] ^= 1;
        assert_eq!(request("payments", (digest, changed)).method, ERROR);
    }

    #[test]
    fn requires_an_open_transaction() {
        let ask = request("payments", packet());
        assert_eq!(ask.method, "tx_callers");
        broker::reply(__dispatcher, ask.request, OK, psio::to_pssz(&None::<u64>));
        assert_eq!(only_message().method, ERROR);
    }

    #[test]
    fn attaches_only_to_the_transaction_supplied_by_the_host() {
        let (claim, proof) = packet();
        let ask = request("payments", (claim.clone(), proof.clone()));
        assert_eq!(ask.to, HOST);
        assert_eq!(ask.method, "tx_callers");
        assert_eq!(ask.on_behalf_of, Some(41));
        broker::reply(__dispatcher, ask.request, OK, psio::to_pssz(&Some(103u64)));
        let prove = only_message();
        assert_eq!(prove.to, HOST);
        assert_eq!(prove.method, "tx_prove");
        assert_eq!(prove.on_behalf_of, Some(41));
        let attach: host::api::args::tx_prove = psio::from_pssz(&prove.body).unwrap();
        assert_eq!(attach.handle, 103);
        assert_eq!(
            attach.evidence,
            vec![host::Evidence {
                verify_service: SERVICE.into(),
                claim,
                proof,
            }]
        );
        broker::reply(__dispatcher, prove.request, OK, vec![]);
        let result = only_message();
        assert_eq!(result.method, OK);
        assert_eq!(result.in_reply_to, Some(41));
        assert!(result.body.is_empty());
        assert_eq!(broker::waits(), 0);
    }
}

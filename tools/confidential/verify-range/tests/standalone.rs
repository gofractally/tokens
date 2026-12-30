#![cfg(target_family = "wasm")]

use commitment_proof::{blind, commit, sub, Claim, ZERO};
use psibase::{account, claim_gas, Action, Chain, MethodNumber, SignedTransaction, Transaction};

#[test]
fn standalone_claims() -> Result<(), psibase::Error> {
    let chain = Chain::new();
    chain.boot_with(
        &Chain::test_registry(),
        &["Minimal".into(), "Nop".into(), "VerifyRange".into()],
    )?;
    let verifier = chain.code_hash_of(account!("verify-range")).unwrap();
    assert!(chain.code_hash_of(account!("tokens")).is_none());
    let sender = account!("alice");
    chain.new_account(sender)?;
    chain.start_block();
    let pair = chain.signing_head().unwrap().pair();
    let budget = claim_gas::budget(pair, &[700_000_000 + 8 * claim_gas::page(pair.setup)]).unwrap();

    for withdrawal in [0, 7] {
        let old_blind = blind([11; 64]);
        let payment_blind = if withdrawal == 0 {
            blind([22; 64])
        } else {
            ZERO
        };
        let old = commit(13, old_blind).unwrap();
        let payment = commit(7, payment_blind).unwrap();
        let claim = Claim {
            context: [42; 32],
            old,
            payment,
            new: sub(old, payment).unwrap(),
            withdrawal,
        };
        let proof = claim
            .prove(13, old_blind, 7, payment_blind, [33; 32])
            .unwrap();
        let evidence = claim.evidence(&proof);
        let mut trx = Transaction {
            tapos: Default::default(),
            actions: vec![Action {
                sender,
                service: account!("nop"),
                method: MethodNumber::from("check"),
                rawData: vec![],
            }],
            claims: vec![psibase::Claim {
                verifier,
                rawData: claim.digest().to_vec(),
            }],
        };
        chain.fill_tapos(&mut trx, 10);
        trx.tapos.claimBudget = budget;
        let push = |proof| {
            chain.push(&SignedTransaction {
                transaction: psio::pssz::Nested::new(&trx).unwrap(),
                proofs: vec![proof],
                subjectiveData: None,
            })
        };
        let mut altered = evidence.clone();
        let index = altered.len() - 32;
        altered[index] ^= 1;
        push(altered).match_error("invalid commitment transition proof")?;
        push(evidence).ok()?;
    }
    Ok(())
}

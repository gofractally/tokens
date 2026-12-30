//! Native, single-threaded timings with synthetic test openings.
//! Each operation includes generator setup. The RNG seed here is test data.
use commitment_proof::{blind, commit, sub, verify_evidence, Claim, ZERO};
use std::{
    hint::black_box,
    time::{Duration, Instant},
};

fn median(mut samples: Vec<Duration>) -> f64 {
    samples.sort_unstable();
    samples[samples.len() / 2].as_secs_f64() * 1000.0
}

fn main() {
    for (kind, withdrawal) in [("private", 0), ("public", 37)] {
        let old_blind = blind([17; 64]);
        let payment_blind = if withdrawal == 0 {
            blind([23; 64])
        } else {
            ZERO
        };
        let old = commit(97, old_blind).unwrap();
        let payment = commit(37, payment_blind).unwrap();
        let claim = Claim {
            context: [42; 32],
            old,
            payment,
            new: sub(old, payment).unwrap(),
            withdrawal,
        };
        let mut prove = Vec::new();
        let mut verify = Vec::new();
        let mut proof_bytes = 0;
        let mut evidence_bytes = 0;
        for i in 0..21 {
            let t = Instant::now();
            let proof = black_box(
                claim
                    .prove(97, old_blind, 37, payment_blind, [i; 32])
                    .unwrap(),
            );
            prove.push(t.elapsed());
            let evidence = claim.evidence(&proof);
            let digest = claim.digest();
            let t = Instant::now();
            assert!(verify_evidence(black_box(&digest), black_box(&evidence)));
            verify.push(t.elapsed());
            proof_bytes = proof.len();
            evidence_bytes = evidence.len();
        }
        println!("{kind} debit: {proof_bytes} proof bytes, {evidence_bytes} evidence bytes, 32 claim bytes, median {:.3} ms prove / {:.3} ms verify (n=21)", median(prove), median(verify));
    }
}

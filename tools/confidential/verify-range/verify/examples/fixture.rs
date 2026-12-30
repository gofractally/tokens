//! Emit the PSSZ that the node passes to a verifier. Uses synthetic test openings.
use commitment_proof::{blind, commit, sub, Claim, ZERO};
use std::{env, fs, path::PathBuf};
fn main() {
    let dir = PathBuf::from(env::args().nth(1).unwrap());
    for (name, withdrawal) in [("send", 0), ("withdraw", 48)] {
        let old_blind = blind([1; 64]);
        let payment_blind = if withdrawal == 0 {
            blind([2; 64])
        } else {
            ZERO
        };
        let old = commit(100, old_blind).unwrap();
        let payment = commit(48, payment_blind).unwrap();
        let claim = Claim {
            context: [42; 32],
            old,
            payment,
            new: sub(old, payment).unwrap(),
            withdrawal,
        };
        let proof = claim
            .prove(100, old_blind, 48, payment_blind, [123; 32])
            .unwrap();
        let action = psibase::make_verify(
            &[1; 32],
            &psibase::Claim {
                verifier: [3; 32],
                rawData: claim.digest().to_vec(),
            },
            &claim.evidence(&proof),
        );
        fs::write(dir.join(format!("{name}.pssz")), &action.rawData[32..]).unwrap();
        fs::write(dir.join("method"), action.method.value.to_string()).unwrap();
    }
}

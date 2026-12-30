use commitment_proof::*;

const OLD: u64 = 97;
const AMOUNT: u64 = 37;

fn statement(value: u64, amount: u64, public: bool) -> (Claim, Blind, Blind) {
    let old_blind = blind([11; 64]);
    let payment_blind = if public { ZERO } else { blind([22; 64]) };
    let old = commit(value, old_blind).unwrap();
    let payment = commit(amount, payment_blind).unwrap();
    (
        Claim {
            context: [42; 32],
            old,
            payment,
            new: sub(old, payment).unwrap(),
            withdrawal: if public { amount } else { 0 },
        },
        old_blind,
        payment_blind,
    )
}

#[test]
fn commitments_and_blindings_add_and_subtract_exactly() {
    let (claim, old, payment) = statement(OLD, AMOUNT, false);
    let remaining = sub_blinds(old, payment).unwrap();
    assert_eq!(commit(OLD - AMOUNT, remaining), Some(claim.new));
    assert_eq!(add_blinds(remaining, payment), Some(old));
    assert_eq!(add(claim.new, claim.payment), Some(claim.old));
    assert_eq!(sub(claim.old, claim.old), Some(ZERO));
    assert_eq!(explicit(0), ZERO);
    assert_eq!(add(claim.old, explicit(1)), commit(OLD + 1, old));
    assert_eq!(commit(u64::MAX, ZERO), Some(explicit(u64::MAX)));
    assert_eq!(add([255; 32], ZERO), None);
    assert_eq!(sub(ZERO, [255; 32]), None);
    assert_eq!(commit(OLD, [255; 32]), None);
    assert_eq!(add_blinds([255; 32], ZERO), None);
    assert_eq!(sub_blinds(ZERO, [255; 32]), None);
}

#[test]
fn statement_is_fixed_width_and_strict() {
    let (claim, ..) = statement(OLD, AMOUNT, true);
    let bytes = claim.encode();
    assert_eq!(bytes.len(), 136);
    assert_eq!(&bytes[128..], AMOUNT.to_le_bytes());
    assert_eq!(Claim::decode(&bytes), Some(claim));
    assert_eq!(Claim::decode(&bytes[..135]), None);
    assert_eq!(Claim::decode(&claim.evidence(&[0])), None);
    assert!(!verify_evidence(&claim.digest(), &bytes[..135]));
    assert!(!verify_evidence(&claim.digest(), &bytes));
    assert!(!claim.verify(&[0; PROOF_SIZE]));
}

#[cfg(feature = "prover")]
mod range {
    use super::*;

    fn prove(value: u64, amount: u64, public: bool) -> (Claim, Vec<u8>) {
        let (claim, old, payment) = statement(value, amount, public);
        let proof = claim.prove(value, old, amount, payment, [3; 32]).unwrap();
        assert_eq!(proof.len(), 736);
        (claim, proof)
    }

    #[test]
    fn private_and_public_debits_are_deterministically_verifiable() {
        for public in [false, true] {
            for (value, amount) in [(OLD, AMOUNT), (1, 1), (u64::MAX, 1), (u64::MAX, u64::MAX)] {
                let (claim, proof) = prove(value, amount, public);
                assert!(claim.verify(&proof));
                let evidence = claim.evidence(&proof);
                assert_eq!(evidence.len(), 872);
                assert!(verify_evidence(&claim.digest(), &evidence));
            }
        }
    }

    #[test]
    fn exact_public_full_debit_can_leave_the_identity() {
        let amount = 5;
        let claim = Claim {
            context: [1; 32],
            old: explicit(amount),
            payment: explicit(amount),
            new: ZERO,
            withdrawal: amount,
        };
        let proof = claim.prove(amount, ZERO, amount, ZERO, [5; 32]).unwrap();
        assert!(claim.verify(&proof));
    }

    #[test]
    fn reject_inconsistent_or_missing_openings() {
        for public in [false, true] {
            let (claim, old, payment) = statement(OLD, AMOUNT, public);
            for (value, old, amount, payment) in [
                (OLD, old, 0, payment),
                (OLD, old, OLD + 1, payment),
                (OLD + 1, old, AMOUNT, payment),
                (OLD, ZERO, AMOUNT, payment),
                (OLD, old, AMOUNT, blind([33; 64])),
                (OLD, old, AMOUNT + 1, payment),
            ] {
                assert_eq!(claim.prove(value, old, amount, payment, [3; 32]), None);
            }
        }
    }

    #[test]
    fn reject_bad_lengths_malformed_encodings_and_modified_proofs() {
        for public in [false, true] {
            let (claim, proof) = prove(OLD, AMOUNT, public);
            let digest = claim.digest();
            let evidence = claim.evidence(&proof);
            assert!(!verify_evidence(&digest[..31], &evidence));
            assert!(!verify_evidence(&ZERO, &evidence));
            assert!(!verify_evidence(&digest, &evidence[..evidence.len() - 1]));
            assert!(!verify_evidence(
                &digest,
                &[evidence.as_slice(), &[1]].concat()
            ));
            for index in [0, 32, 64, 96, 128, STATEMENT_SIZE, evidence.len() - 32] {
                let mut modified = evidence.clone();
                modified[index] ^= 1;
                assert!(!verify_evidence(&digest, &modified));
            }
            assert!(!claim.verify(&vec![255; proof.len()]));
        }
    }

    #[test]
    fn reject_substituted_operation_even_with_a_fresh_digest() {
        for public in [false, true] {
            let (claim, proof) = prove(OLD, AMOUNT, public);
            let changed = Claim {
                old: add(claim.old, explicit(1)).unwrap(),
                payment: add(claim.payment, explicit(1)).unwrap(),
                withdrawal: if public { AMOUNT + 1 } else { 0 },
                ..claim
            };
            for bad in [
                Claim {
                    context: [7; 32],
                    ..claim
                },
                Claim {
                    payment: [255; 32],
                    ..claim
                },
                Claim { old: ZERO, ..claim },
                Claim { new: ZERO, ..claim },
                Claim {
                    withdrawal: AMOUNT + 1,
                    ..claim
                },
                changed,
            ] {
                assert!(!verify_evidence(&bad.digest(), &bad.evidence(&proof)));
            }
        }
    }
}

#[test]
fn version_one_claim_digest_has_stable_domain_and_field_order() {
    let claim = Claim {
        context: [1; 32],
        old: [2; 32],
        payment: [3; 32],
        new: [4; 32],
        withdrawal: 0x0807060504030201,
    };
    assert_eq!(
        claim.digest(),
        [
            0x60, 0x48, 0x7c, 0x4a, 0x78, 0x6b, 0x94, 0xe8, 0x1d, 0x27, 0x32, 0x8b, 0x5b, 0x2a,
            0xf9, 0xe6, 0x25, 0x02, 0xe6, 0x48, 0x31, 0x9c, 0xcf, 0xa9, 0xaf, 0x8c, 0x31, 0x0c,
            0x72, 0xa1, 0x5c, 0xf4,
        ]
    );
}

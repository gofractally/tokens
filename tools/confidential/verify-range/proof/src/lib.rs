//! Fixed-width, application-independent proofs of Ristretto commitment transitions.
//!
//! A verified statement proves conservation and bounds. It does not name an
//! authority. The ledger must independently authenticate the sender, check the
//! old balance and revision, and reconstruct the complete operation context.

use bulletproofs::{BulletproofGens, PedersenGens, RangeProof};
use curve25519_dalek::{
    constants::RISTRETTO_BASEPOINT_POINT,
    ristretto::{CompressedRistretto, RistrettoPoint},
    scalar::Scalar,
};
use merlin::Transcript;
use rand_chacha::{rand_core::SeedableRng, ChaCha20Rng};
use sha2::{Digest, Sha256};
use zeroize::Zeroizing;

pub type Point = [u8; 32];
pub type Blind = [u8; 32];
pub const ZERO: Point = [0; 32];

fn scalar(blind: Blind) -> Option<Scalar> {
    Scalar::from_canonical_bytes(blind).into()
}

fn point(bytes: Point) -> Option<RistrettoPoint> {
    CompressedRistretto(bytes).decompress()
}

/// Reduce 64 fresh, uniformly random secret bytes to a canonical blinding.
pub fn blind(seed: [u8; 64]) -> Blind {
    Scalar::from_bytes_mod_order_wide(&Zeroizing::new(seed)).to_bytes()
}

pub fn commit(value: u64, blind: Blind) -> Option<Point> {
    let blinding = Zeroizing::new(scalar(blind)?);
    Some(
        PedersenGens::default()
            .commit(Scalar::from(value), *blinding)
            .compress()
            .to_bytes(),
    )
}

pub fn explicit(amount: u64) -> Point {
    (Scalar::from(amount) * RISTRETTO_BASEPOINT_POINT)
        .compress()
        .to_bytes()
}

pub fn add(a: Point, b: Point) -> Option<Point> {
    Some((point(a)? + point(b)?).compress().to_bytes())
}

pub fn sub(a: Point, b: Point) -> Option<Point> {
    Some((point(a)? - point(b)?).compress().to_bytes())
}

pub fn add_blinds(a: Blind, b: Blind) -> Option<Blind> {
    Some((scalar(a)? + scalar(b)?).to_bytes())
}

pub fn sub_blinds(a: Blind, b: Blind) -> Option<Blind> {
    Some((scalar(a)? - scalar(b)?).to_bytes())
}

const BITS: usize = 64;
pub const STATEMENT_SIZE: usize = 4 * 32 + 8;
pub const PROOF_SIZE: usize = 736;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Claim {
    /// Digest of the ledger's complete, versioned action context.
    pub context: [u8; 32],
    pub old: Point,
    pub payment: Point,
    pub new: Point,
    /// Zero for a private transfer. Otherwise the exact public withdrawal.
    pub withdrawal: u64,
}

impl Claim {
    pub fn encode(&self) -> [u8; STATEMENT_SIZE] {
        let mut bytes = [0; STATEMENT_SIZE];
        bytes[..32].copy_from_slice(&self.context);
        bytes[32..64].copy_from_slice(&self.old);
        bytes[64..96].copy_from_slice(&self.payment);
        bytes[96..128].copy_from_slice(&self.new);
        bytes[128..].copy_from_slice(&self.withdrawal.to_le_bytes());
        bytes
    }

    pub fn decode(bytes: &[u8]) -> Option<Self> {
        let bytes: &[u8; STATEMENT_SIZE] = bytes.try_into().ok()?;
        Some(Self {
            context: bytes[..32].try_into().ok()?,
            old: bytes[32..64].try_into().ok()?,
            payment: bytes[64..96].try_into().ok()?,
            new: bytes[96..128].try_into().ok()?,
            withdrawal: u64::from_le_bytes(bytes[128..].try_into().ok()?),
        })
    }

    /// The exact 32 bytes carried in the verifier claim's rawData.
    pub fn digest(&self) -> [u8; 32] {
        Sha256::new()
            .chain_update(b"psibase/commitment-transition/claim/v1")
            .chain_update(self.encode())
            .finalize()
            .into()
    }

    pub fn evidence(&self, proof: &[u8]) -> Vec<u8> {
        let mut result = Vec::with_capacity(STATEMENT_SIZE + proof.len());
        result.extend_from_slice(&self.encode());
        result.extend_from_slice(proof);
        result
    }

    fn transcript(&self) -> Transcript {
        let mut transcript = Transcript::new(b"psibase/commitment-transition/range/v1");
        transcript.append_message(b"statement", &self.encode());
        transcript
    }

    fn targets(&self) -> Option<[CompressedRistretto; 2]> {
        let payment = point(self.payment)?;
        if point(self.old)? - payment != point(self.new)? {
            return None;
        }
        if self.withdrawal != 0 && self.payment != explicit(self.withdrawal) {
            return None;
        }

        // Both modes aggregate two ranges. Dalek's single-range check exceeds
        // the default eight-page memory limit for Psibase verifiers.
        Some([
            CompressedRistretto(self.new),
            (payment - RISTRETTO_BASEPOINT_POINT).compress(),
        ])
    }

    pub fn verify(&self, proof: &[u8]) -> bool {
        if proof.len() != PROOF_SIZE {
            return false;
        }
        let (Ok(range), Some(targets)) = (RangeProof::from_bytes(proof), self.targets()) else {
            return false;
        };

        // Consensus needs a deterministic batch coefficient. Bind every proof
        // byte before deriving it, separately from the range-proof transcript.
        let mut batch = Transcript::new(b"psibase/commitment-transition/verify-batch/v1");
        batch.append_message(b"statement", &self.encode());
        batch.append_message(b"proof", proof);
        let mut seed = [0; 32];
        batch.challenge_bytes(b"batch-seed", &mut seed);
        range
            .verify_multiple_with_rng(
                &BulletproofGens::new(BITS, targets.len()),
                &PedersenGens::default(),
                &mut self.transcript(),
                &targets,
                BITS,
                &mut ChaCha20Rng::from_seed(seed),
            )
            .is_ok()
    }

    /// Pass fresh secret entropy from the client CSPRNG for every proof.
    /// A public withdrawal uses a zero payment blinding.
    #[cfg(feature = "prover")]
    pub fn prove(
        &self,
        old_value: u64,
        old_blind: Blind,
        amount: u64,
        payment_blind: Blind,
        entropy: [u8; 32],
    ) -> Option<Vec<u8>> {
        let balance = old_value.checked_sub(amount)?;
        let positive = amount.checked_sub(1)?;
        if self.withdrawal != 0 && (self.withdrawal != amount || payment_blind != ZERO) {
            return None;
        }
        let targets = self.targets()?;
        let values = Zeroizing::new([balance, positive]);
        let blindings = Zeroizing::new([
            scalar(sub_blinds(old_blind, payment_blind)?)?,
            scalar(payment_blind)?,
        ]);
        let mut transcript = self.transcript();
        let mut rng = transcript
            .build_rng()
            .rekey_with_witness_bytes(b"old-value", &old_value.to_le_bytes())
            .rekey_with_witness_bytes(b"old-blind", &old_blind)
            .rekey_with_witness_bytes(b"amount", &amount.to_le_bytes())
            .rekey_with_witness_bytes(b"payment-blind", &payment_blind)
            .finalize(&mut ChaCha20Rng::from_seed(entropy));
        let (range, commitments) = RangeProof::prove_multiple_with_rng(
            &BulletproofGens::new(BITS, targets.len()),
            &PedersenGens::default(),
            &mut transcript,
            &values[..],
            &blindings[..],
            BITS,
            &mut rng,
        )
        .ok()?;
        (targets == commitments.as_slice()).then(|| range.to_bytes())
    }
}

/// Validate a verifier claim and its full statement and proof.
pub fn verify_evidence(raw_data: &[u8], evidence: &[u8]) -> bool {
    let Some((statement, proof)) = evidence.split_at_checked(STATEMENT_SIZE) else {
        return false;
    };
    let Some(claim) = Claim::decode(statement) else {
        return false;
    };
    raw_data == claim.digest() && claim.verify(proof)
}

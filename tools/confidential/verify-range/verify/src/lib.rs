//! Verifies a commitment transition, never authorization.
//! Transaction signatures and action-to-statement binding are checked separately.

#[allow(non_snake_case, unused_variables)]
#[psibase::service(name = "verify-range")]
pub mod service {
    use psibase::*;

    #[action]
    fn verifySys(transactionHash: Checksum256, claim: Claim, proof: Vec<u8>) -> bool {
        if !commitment_proof::verify_evidence(&claim.rawData, &proof) {
            abort_message("invalid commitment transition proof")
        }
        true
    }
}

# VerifyRange

Install `VerifyRange.psi` once. Its only service is `verify-range`. Any application
can use the checker by its installed code hash. The checker has no accounts of
its own to manage, no tables, wallet access or application dependencies.

## Statement and evidence

The shared `commitment-proof` crate uses [Bulletproofs 5](https://docs.rs/bulletproofs/5.0.0/bulletproofs/struct.RangeProof.html)
over Ristretto255 with the library's default Pedersen generators.
The client enables the crate's `prover` feature. Production provers supply
fresh secret entropy from a CSPRNG for each blinding and proof.

The caller sets `claim.verifier` to the installed verifier code hash and
`claim.rawData` to `statement.digest()`. The 32-byte digest is SHA-256 over
the ASCII bytes of `psibase/commitment-transition/claim/v1` followed by the
fixed-width statement.

| Field | Bytes | Encoding |
| --- | ---: | --- |
| context | 32 | Caller-defined digest of the exact operation |
| old | 32 | Compressed Ristretto commitment |
| payment | 32 | Compressed Ristretto commitment |
| new | 32 | Compressed Ristretto commitment |
| withdrawal | 8 | Little-endian unsigned amount, zero for a private debit |

The corresponding transaction proof is `statement.evidence(&proof)`, the
136-byte statement followed by one 736-byte aggregated proof. The PSSZ
`verifySys` arguments occupy 988 bytes. Verification makes no service calls.

The checker requires `old = new + payment`. It proves two 64-bit ranges in
order, the remaining value and the payment value minus one. If the public
amount is nonzero, the payment must also equal its explicit, unblinded
commitment. The caller must start with a valid bounded old balance and
preserve the supply bound on credits. All points must decode canonically.

The range proof's [Merlin transcript](https://merlin.cool/use/protocol.html)
commits to the complete statement. A separate verifier transcript commits to
the statement and every proof byte before deriving the library's batching
randomness. All validators get the same result without host entropy.

## Application responsibilities

A range proof does not authorize an action. Applications must authenticate
the account, enforce their debit and credit rules, check the current state
and reject reused revisions. Reconstruct the statement from the current
state and the authorized action and require a matching claim under the
expected verifier code hash. Include a versioned application and operation
domain, asset, parties, revision and the exact payload in the context.
Bind the chain as well if replay between deployments is a concern.

The claim binds the operation independently of the transaction header. A
wallet can add the transaction's own signatures and finalize its header
after proving. Values and blindings for later recovery, encryption and
recipient acceptance are outside this verifier's responsibilities.

## Reproduction

Run from `packages/user/VerifyRange` with the matching Psibase SDK and
`PSIBASE_DATADIR` pointing at its data directory. The Psibase test boots
`Minimal`, `Nop` and `VerifyRange` on an isolated chain. It submits a
valid and an altered proof of each type.

```sh
host="$(rustc -vV | awk '/^host: /{print $2}')"
cargo test --release --target "$host" -p commitment-proof --features prover
cargo psibase test -p verify-range-pkg
verify/tools/measure.sh
```

To measure an existing package, pass its path to `measure.sh`. The script
runs the native benchmark with 21 synthetic proofs per mode, then tests
the packaged Wasm under Psizam's claim admission and gas schedule. It uses
the node's pinned engine in a separate build under the Cargo target directory.
The reported gas includes one setup and every allocated page at the default
rate. These are measurements of specific fixtures. Other proofs, compiler
versions and chain settings can change the result.

## Resource measurements

The Psibase 0.29.0 release build on Apple silicon produced a 136,201-byte
module. `wasm-objdump` reported two initial pages, a 65,536-byte stack, and
an end offset of 87,611 for initialized data. Both fixtures used six pages
of the eight permitted by default, and wrote 15,592 bytes of stack. The
generator vectors and multiscalar arithmetic require more than a single
page. The 988-byte action makes no nested service calls.

| Fixture | Metered units | Gas with default setup and pages |
| --- | ---: | ---: |
| Private debit | 557,514,588 | 560,014,588 |
| Public debit | 564,520,257 | 567,020,257 |

A single-range public debit was smaller on the wire but required 12 pages
in the library's small-batch verifier. The shared two-range encoding fits
the unmodified limit. The integration test provisions 700 million units
plus eight pages and one setup using the signing head's prices.

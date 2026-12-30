# VerifyRange

The `VerifyRange` package installs a single service named `verify-range`.
It holds no ledger state and has no package dependency on Tokens. The
[service documentation](verify/README.md) defines the fixed-width claim and
proof formats and describes what a calling service must check.

## Build as an independent Psibase package

Use a disposable source copy of Psibase with PSIO present. Copy this directory
to `packages/user/VerifyRange`. In `packages/user/Cargo.toml` append these paths
to the existing `workspace.members` array.

```toml
"VerifyRange",
"VerifyRange/proof",
"VerifyRange/verify",
```

Add the following line to the existing `[workspace.dependencies]` section.

```toml
commitment-proof = { path = "VerifyRange/proof" }
```

From `packages/user`, with the matching Rust tools on your path and
`PSIBASE_DATADIR` set to the test package distribution, run the following.

```sh
cargo-psibase package --psitest "$(command -v psitest-rs)" -p verify-range-pkg
cargo-psibase test --psitest "$(command -v psitest-rs)" -p verify-range-pkg
```

The standalone test boots an isolated chain with the minimal platform, Nop
and VerifyRange. It checks that Tokens is absent. The proof crate also
builds independently from `proof/Cargo.toml`. Only client software that needs
to prepare proofs should enable its `prover` feature.

This is experimental software for local testing. It has not undergone an
independent production review.

## Add the standard evidence plugin

The service-only package suffices for the standalone verifier tests. For a wallet that uses proof evidence, also run the following with a fresh output directory. The platform path is the staged Psibase source tree with PSIO and the updated user workspace lock.

```sh
client-plugin/build "$WORK" "$BARE_PSI" "$OUT"
```

The script builds the PSSZ plugin, runs its tests and produces `$OUT/VerifyRange.psi`. It leaves the verifier WASM, service flags and server unchanged. Files serves the compressed plugin. The plugin attaches evidence to the calling plugin's open transaction and cannot submit it. Use the installed service code hash when matching a trusted signer measurement.

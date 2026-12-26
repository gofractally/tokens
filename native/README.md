# Native Tokens tests

Use **Tests → Run all** in PsiDE for the browser suites and the 110 Rust ledger tests. The browser compiles the ledger from `rust/tokens-core/src`, using the in-memory ledger and the same Rust assertions as Cargo. A separate scratch build keeps the test module out of the deployable site.

The optional suites here exercise the Rust client, caller permissions, CLI, compatibility component, terms and chain services. They use Python 3.12 or newer, Git, Rustup and the [same platform revisions](../legacy/README.md) as the compatibility build. The helper exports those revisions for their Cargo manifests, lockfile, host interfaces and support crates. It stages the Tokens code, queries, tests and fixtures from this checkout in a temporary workspace. It leaves your Git checkouts unchanged.

## Run host tests

From the repository root, use existing Psibase and PSIO Git checkouts that contain the pinned revisions. If PSIO lives at `external/psio` inside Psibase, omit `--psio`. To start with fresh checkouts, follow the Git fetch commands in the [compatibility build guide](../legacy/README.md).

```sh
rustup toolchain install 1.100.0 --profile minimal --target wasm32-wasip1
python3 native/test.py --psibase /path/to/psibase --psio /path/to/psio
```

Cargo compiles for the host platform. The 110 ledger tests overlap with PsiDE. The optional event replay case needs a recording from a live node and is filtered out by default. Supply `--recording /path/to/capture.json` to include it. The terms crate also contains one ignored documentation example.

## Run service tests

Install the matching Psibase SDK with its base packages, Cargo extension, CLI and tester. Use the binary paths for that installation. Some SDKs name the tester `psitest`.

```sh
python3 native/test.py --psibase /path/to/psibase --psio /path/to/psio \
  --chain --cargo-psibase /path/to/bin/cargo-psibase --psitest /path/to/bin/psitest-rs
```

This builds the service and query Wasm, the terms service, the test issuer services under `native/test-issuers` and the test module. The tester runs on disposable chains and exercises the linked client plugin with its test host. Browser rendering and installation in Home are separate checks. The test issuers are excluded from the deployable PsiDE project.

To reuse compiled dependencies, set **CARGO_TARGET_DIR** to a build directory outside this checkout. Once the pinned dependencies are cached, set **CARGO_NET_OFFLINE=true** for offline Cargo runs.

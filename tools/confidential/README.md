# Confidential wallet release

This branch was tested on Psibase `cae8958ca4c7be3f7c32f4cd45cd2516906ecef2` with PSIO `c9504032f069cdb49c6d6b7f6cf6a7add4a0413d`. Use Rust 1.100.0 with wasm32-wasip1 and wasm32-unknown-unknown, Python 3.12+, Git, rsync, Brotli, Node 22 and the PsiDK profile pinned in `pside.lock`. The Rust node, psitest and cargo-psibase must match that platform. No C++ node is needed.

The multi-package release uses Cargo for Rust and the installed PsiDK browser tools for the UI. The root PsiDE project alone does not supply VerifyRange or install all the packages. Never replace this release with a plain older Tokens build while confidential balances are outstanding.

## Build

This review branch carries the [independent VerifyRange source](verify-range/), including its evidence plugin, and the [generic Transact signer patch](signer/). VerifyRange still builds and installs separately. The signer uses an empty policy unless the operator configures a reviewed measurement. The included measurement is specific to the local test build.

Set `PSIDK_HOME` to the SDK installation containing the matching `profiles` directory. From the repository root, set the source paths before following the service guide.

```sh
export TOKENS="$PWD"
export VERIFY_RANGE="$TOKENS/tools/confidential/verify-range"
```

### Psinet integration

The existing Psinet single-app packaging path does not assemble this release. Before pinning it, include the ledger, verifier, sealed module, updated query schema, CLI and signer in the network build. Preserve the platform's chain-selected billing service when integrating the Tokens query and client. The standalone source still assumes the legacy resource service for refueling. For personal notes and history reuse, check the deployed Supervisor and Vault support for `app_seal` and `app_open`. The local test deployment has these operations.

Start with [the service guide](SERVICES.md). Keep the original installed Tokens package as the base so the unrelated site, issuer terms, listing, old sealed modules and legacy plugin are retained. Work in a disposable source tree. Use the same variables throughout. Use a new build output directory for each release.

The network metadata names `r-tokens`. It is the only query service authorized to request a private snapshot. If changing the export, update the corresponding account and service entries and run `python3 tools/confidential/roles.py --write`. This refreshes the two required Rust literals. Rebuild and upgrade the query, ledger and Tokens together. Staging rejects mismatched bindings. Changing a binding also requires a matching network package layout and migration of the original query server. An export does not grant another app the right to act as the user.

After compiling and collecting the services, run from this repository.

```sh
export RUSTUP_TOOLCHAIN=1.100.0
python3 -B tools/confidential/test_roles.py
python3 -B tools/confidential/stage-clients.py "$WORK/packages/user" "$VERIFY_RANGE"
cp tools/confidential/workspace.lock "$WORK/packages/user/Cargo.lock"
(
  cd "$WORK/packages/user"
  cargo build --release --locked --target wasm32-wasip1 --target-dir "$BUILD/clients" \
    -p tokens-client-plugin -p tokens-cli-view
)
tools/confidential/build-vault "$WORK" "$VERIFY_RANGE" "$BUILD/sealed"
node tools/confidential/build-web.mjs "$BUILD/web"
mkdir -p "$BUILD/release"
python3 -B tools/confidential/package-client.py "$BUILD/services/Tokens.psi" \
  "$BUILD/web" "$BUILD/clients/wasm32-wasip1/release" "$BUILD/sealed/client/sealed" \
  "$BUILD/release/Tokens.psi"
"$VERIFY_RANGE/client-plugin/build" "$WORK" "$BUILD/services/VerifyRange.psi" "$BUILD/adapter"
cp "$BUILD/adapter/VerifyRange.psi" "$BUILD/services/TokensConfidential.psi" "$BUILD/release/"
```

The final VerifyRange package must contain its evidence plugin. The raw service package alone cannot attach a proof. The plugin joins the caller's open transaction, attaches evidence under its own account and returns. Only Tokens submits. No transaction handle crosses the plugin boundary. The separate ledger accepts mutations through seven typed calls from Tokens. It uses the authenticated caller stamped by Tokens. No numeric subaccount rule or general UI delegation is needed.

The sealed module's SHA-256 is pinned in `rust/tokens-client-plugin/src/confidential.sha256`. Preserve the exact module and existing site files for every deployed version. Rebuilding with a different compiler or dependency graph can change the hash. A hash change needs a deliberate Vault migration plan before release. The open wallet returns amounts to its own authorized view. Secret keys and plaintext openings stay inside Vault.

The browser's Transact admin signer needs a trusted measurement for the exact installed evidence checker hash. Measure the final package using VerifyRange's `verify/tools/measure.sh` in the staged workspace. Verify the stored code hash independently. The signer uses the full hash, chain prices and standard rounding. Measurements are benchmarks, not upper bounds. The declared proof budget can be billed. Preserve the existing permissions and validate the live signer before enabling deposits.

Install the measured signer and plugin-equipped VerifyRange, then the final Tokens and TokensConfidential packages together using the operator's upgrade workflow. Check service hashes, served site bytes and published PQL schema before testing. Keep original packages and chain backups. Replacing a client does not reverse an on-chain transfer.

## Tests

Run `tools/confidential/test-web` for isolated UI cases. This stages the web tests without the worker-based contract suite. Run [the native tests](../../native/README.md) for the client, terminal and ledger. Run the two dedicated Rust psitest suites from [SERVICES.md](SERVICES.md) for the verifier and confidential ledger. The sealed build itself runs the Vault unit tests.

For the local Nifty fixture only, set `PSIBASE_TESTS` to the absolute directory containing the shared Psinet `names.mjs` and `home-walk/lib.mjs` test harness. It needs Playwright and Chromium. Use `PSIBASE_CA` for its development CA directory. Optionally set `CT_SHOTS` to an output directory to save the two disposable wallets' screens. The test creates two accounts and spends only their welcome funds.

```sh
node tools/confidential/test-home.mjs 8797 --exercise-disposable --with-contacts
node tools/confidential/test-registration.mjs 8797 --exercise-disposable
node tools/confidential/test-registration.mjs 8797 --exercise-disposable --missing-module
```

Registration tests use fresh browser profiles. The default test checks a second tab. The outage test intercepts the module request in the disposable browser and checks that a status read does not retry registration. Both start at the PSI deep link with auto-accept off and leave the welcome payment untouched.

The Home test checks private addresses through Receive, Request, a link opened by the other account, and direct input in Send. The wallet binds a confidentiality flag to each address. A personal balance has identical trustee and beneficiary, kind 0 and tag 0. Inter-account transfers require matching privacy settings. Self-transfers require opposite settings. The wallet never converts a tagged holding or trustee escrow into a personal balance. The public ledger address and the existing per-account, per-token confidential balance stay unchanged. The shared `private:` prefix is a wallet convention. A malformed link never falls back to a public send.

Omit `--with-contacts` for a direct account entry. The full test adds a disposable contact, chooses it in the Contacts picker and verifies the destination. It also covers enabling the wallets, moving funds in, hiding and reopening a balance, sending to an offline recipient, acceptance, decline and reclaim, cancellation, reloads, withdrawal and exact reconciliation. It checks the encrypted sender memo in both wallets, the public opt-in, and personal note isolation and deletion. Reloads reuse the same Vault roots. Cross-device recovery and native psicl interoperability require separate tests.

## Transfer history and notes

The wallet merges the public token history and the user's confidential history by transfer sequence. Public conversions keep one visible row. Each private payment has a stable sequence as it moves from pending to accepted, canceled, declined or reclaimed. Older private payments already removed before history was installed cannot be reconstructed. Private details open on demand. Decrypted amounts and messages stay out of persistent history caches.

The list keeps its masked LiveQuery for each loaded page, including when private details are visible. Only pages with private payments or encrypted memos open an additional sensitive query. The displayed rows take amounts and memos from a matching token and sequence while disclosed. The masked pages keep the transfer status, order and pagination. Hiding removes sensitive fields on the same render and stops the sensitive subscriptions without a cache timeout. The Home test watches the original rows for replacement, loading placeholders, residual private text and layout shifts during disclosure.

The Rust client plugin keeps up to 2,048 opened payment amounts and 2,048 memos in memory. History and pending payments share the amounts. A status change alone can reuse a payment. Changing its token, participants, identifier, commitment or encrypted note requires a fresh read. Encrypted memos are keyed by decryption context and envelope. Only successful results enter the cache. Eviction drops and zeroizes those cached values. Every balance read and every spend uses a fresh snapshot.

Each sensitive page with payment or memo work checks Vault access. On first use, Vault seals a constant marker bound to the application, chain and account. Subsequent reads must open that marker before reusing any result. A failed check clears the entries and uses the ordinary authenticated reads. Hosts without these operations run uncached. Changing account or chain and replacing the plugin also discard the entries. Vault does not notify the plugin of every lock. Hiding clears the display immediately, but a lock alone does not wipe plugin memory. Locking and reopening the same Vault between checks can reuse entries.

Sender messages and personal notes serve different purposes.

- The Send form encrypts a sender message using the same app-key primitives as the platform. A private payment carries the two envelopes. A public payment commits a reference and a sealed sidecar atomically because its ordinary memo field holds only 80 bytes. A conversion to yourself stores one envelope. Public memo requires explicit opt-in. Legacy public messages remain readable.
- The wallet submits no claim text. The PSSZ accept method takes the token, creditor and tag. There is no memo parameter.
- The own-view PSSZ methods `transfer_note` and `set_transfer_note` use a separate Vault-sealed row per account, token and transfer sequence in `shared/v1/TransferNotes`. A blank write erases it. Clients must use the same account, chain, Vault root and linked device set. Supervisor handles replication independently of chain history. The API never submits an action or calls the recipient. Notes do not follow a transfer to the other party.

### Verify linked-device notes

Run the paired-profile test against the same local Home, with Vault's stock test authenticator available under the platform source directory. The local RTC option configures the Home test fixture only. The wallet uses Supervisor's shared table API on both devices.

```sh
PSIBASE_TESTS=/absolute/path/to/tests PSIBASE_SRC=/absolute/path/to/psibase \
  node tools/confidential/test-devices.mjs 8797 --exercise-disposable --local-rtc
```

This uses a disposable test passkey shared by two isolated browser profiles. It leaves the welcome payment waiting, adds a note with Tokens closed on the second device, opens and edits the note through the second Vault, and checks that clearing it on the first device removes it on the second.

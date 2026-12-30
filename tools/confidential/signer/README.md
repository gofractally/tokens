# Transact signer review

[This patch](transact-admin.patch) targets Psibase
`cae8958ca4c7be3f7c32f4cd45cd2516906ecef2`. It changes only Transact's
admin component. The signer matches evidence claims by the complete stored
checker hash, uses `CheckNeed` and the signing head's prices, then selects the
smallest budget that fits. Signatures and unknown checkers keep the ordinary
allowance. The patch creates an **empty policy by default**.

## Apply in a disposable Psibase checkout

Use Bash. Keep `TOKENS`, `WORK` and `BUILD` from the
[service guide](../SERVICES.md). Set `SIGNER_SRC` to a separate clean
Psibase Git checkout with PSIO populated. The service staging tree has no Git
metadata. The patch has zero context lines, so verify the exact pin first.

```bash
set -euo pipefail
signer="$TOKENS/tools/confidential/signer"
cd "$SIGNER_SRC"
test "$(git rev-parse HEAD)" = cae8958ca4c7be3f7c32f4cd45cd2516906ecef2
git apply --check --index --unidiff-zero --whitespace=error "$signer/transact-admin.patch"
git apply --unidiff-zero --whitespace=error "$signer/transact-admin.patch"
policy=packages/system/Transact/plugin/admin/evidence-needs.pssz
test ! -s "$policy"
export RUSTUP_TOOLCHAIN=1.100.0
```

## Optional local fixture only

The [56-byte policy](fixture-evidence-needs.pssz) is specific to the tested
VerifyRange build. Skip this section to build the empty default. For a local
reproduction, stage VerifyRange in `$WORK/packages/user/VerifyRange` as in the
service guide. Set `VERIFY_PSI` to the absolute path of the final VerifyRange
package. Use the matching `psibase` executable.

```bash
mkdir -p "$BUILD/signer"
unzip -p "$VERIFY_PSI" service/verify-range.wasm > "$BUILD/signer/checker.wasm"
psibase code-hash --raw "$BUILD/signer/checker.wasm" > "$BUILD/signer/checker.hash"
head -c 32 "$signer/fixture-evidence-needs.pssz" | cmp - "$BUILD/signer/checker.hash"
CARGO_TARGET_DIR="$BUILD/signer/meter" \
  "$WORK/packages/user/VerifyRange/verify/tools/measure.sh" "$VERIFY_PSI"
```

Independently confirm the installed code hash is
`042b93238978affa48e2913a5f33910eda3707b894ffe3f2b23c663cafc7388f`.
The command above computes what the local deployment tool would store.
Compression can change that hash. Compare both valid runs with the fixture's
larger measurement of 564,520,257 metered units, zero nested calls and six
64 KiB pages. Use `units`, excluding setup and page charges. These examples
do not establish a worst-case bound. Only after confirming the hash and
reviewing the measurements, opt into this fixture before compiling.

```bash
cp "$signer/fixture-evidence-needs.pssz" "$policy"
```

For a different checker, supply a reviewed PSSZ `Vec<Measurement>` in
strictly increasing hash order. Each fixed row is the 32-byte stored hash
followed by `counted`, `called` and `pages` as little-endian `u64` values.
The signer embeds this table at build time.

## Test and build

Install `cargo-component`, the `wasm32-wasip1` target, `wasm-tools` and Brotli.
Set `TRANSACT_PSI` to the matching original Transact package.

```bash
export CARGO_TARGET_DIR="$BUILD/signer/target"
cargo test --locked --manifest-path packages/Cargo.toml -p transact-admin
(
  cd packages
  export CARGO_ENCODED_RUSTFLAGS="--remap-path-prefix=$HOME=/home$(printf '\037')--remap-path-prefix=$SIGNER_SRC=."
  cargo component build --locked --release -p transact-admin --target wasm32-wasip1
)
admin="$CARGO_TARGET_DIR/wasm32-wasip1/release/transact_admin.wasm"
wasm-tools validate "$admin"
unzip -p "$TRANSACT_PSI" site/transact/admin.wasm.br | brotli -dc > "$BUILD/signer/original.wasm"
wasm-tools component wit "$BUILD/signer/original.wasm" > "$BUILD/signer/original.wit"
wasm-tools component wit "$admin" | cmp - "$BUILD/signer/original.wit"
```

The fixture passed 31 admin tests, including both replay modes and refusal
without advancing a sequence. The component interface matched the original.
These steps leave the chain untouched.

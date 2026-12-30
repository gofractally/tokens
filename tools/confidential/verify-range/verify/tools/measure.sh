#!/usr/bin/env bash
# Run from anywhere in a Psibase source checkout. An optional argument names
# the exact VerifyRange.psi artifact to test instead of building a new one.
set -euo pipefail
package="$(cd "$(dirname "$0")/../.." && pwd)"
root="$(cd "$package/../../.." && pwd)"
host="$(rustc -vV | awk '/^host: /{print $2}')"
target="${CARGO_TARGET_DIR:-$root/packages/user/target}"
mkdir -p "$target"
export CARGO_TARGET_DIR="$(cd "$target" && pwd)"
if [[ $# -gt 0 ]]; then
    archive="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
else
    archive="$CARGO_TARGET_DIR/wasm32-wasip1/release/packages/VerifyRange.psi"
    (cd "$package" && cargo psibase package -p verify-range-pkg --target-dir "$CARGO_TARGET_DIR")
fi

work="$CARGO_TARGET_DIR/verify-range-meter"
mkdir -p "$work/src"
unzip -p "$archive" service/verify-range.wasm > "$work/service.wasm"
cd "$package"
cargo run --release --target "$host" -p verify-range --example fixture -- "$work"
cargo run --release --target "$host" -p commitment-proof --features prover --example measure

# Keep the consensus engine in a separate host build. It must not become a
# dependency of the service or the client library.
cp verify/tools/meter.rs "$work/src/main.rs"
cp "$root/rust/node/Cargo.lock" "$work/Cargo.lock"
cat > "$work/Cargo.toml" <<MANIFEST
[workspace]
[package]
name = "measure-proof"
version = "0.1.0"
edition = "2021"

[dependencies]
psizam = { path = "$root/rust/node/psizam", features = ["engine"] }

[profile.dev]
debug = 0
incremental = false
MANIFEST
cd "$root"
cargo run --manifest-path "$work/Cargo.toml" --target-dir "$work/target" -- "$work/service.wasm" "$work"

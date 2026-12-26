# Tokens compatibility plugin

Current Home apps use the client plugin built by PsiDE from [rust/tokens-client-plugin](../rust/tokens-client-plugin). A few older callers still request a WebAssembly component at `/plugin.wasm`. That interface uses the Component Model and WIT. It needs a separate adapter and binding generator.

A normal desktop build keeps the development kit’s pinned compatibility module. Changing the sources in this directory requires rebuilding that module separately and updating the kit’s pin. No precompiled component or generated bindings are committed here.

## Rebuild from the checkout

The helper uses Python 3.12 or later, Git, Rustup and Cargo Component 0.21.1. Use a scratch folder outside this checkout. On macOS or Linux, run these commands from the Tokens root.

```sh
rustup toolchain install 1.100.0 --profile minimal --target wasm32-wasip1
cargo +1.100.0 install cargo-component --version 0.21.1 --locked

scratch=$(mktemp -d)
git init -q "$scratch/psibase"
git -C "$scratch/psibase" fetch --depth 1 https://github.com/gofractally/psibase.git dcea9c728f779e3fd1c2b515b4c639d3470f5dba
git init -q "$scratch/psio"
git -C "$scratch/psio" fetch --depth 1 https://github.com/gofractally/psio.git c9504032f069cdb49c6d6b7f6cf6a7add4a0413d

python3 legacy/build.py --psibase "$scratch/psibase" --psio "$scratch/psio" "$scratch/plugin.wasm"
```

An existing Git checkout containing these commits also works. If PSIO lives at `external/psio` in the Psibase checkout, omit the `--psio` argument. After Cargo has cached its dependencies the build works with `CARGO_NET_OFFLINE=true`. To reuse Cargo’s compilation cache, set `CARGO_TARGET_DIR` outside this project.

The helper extracts both pinned commits in a disposable workspace for their Rust dependencies, host WIT files, workspace metadata and Cargo.lock. It replaces the platform copies of the Tokens service, core and plugin source trees with the files in this repository. The compatibility plugin shares `logic.rs` and `standing.rs` with the current client plugin and keeps its own `errors.rs` for the legacy error derive. Cargo Component generates bindings in the temporary workspace. The helper writes the uncompressed component to the new output file, prints its SHA-256 digest and leaves the Git checkouts unchanged.

With [wasm-tools](https://github.com/bytecodealliance/wasm-tools) installed, inspect the binary and its public interfaces with the commands below.

```sh
wasm-tools validate "$scratch/plugin.wasm"
wasm-tools component wit "$scratch/plugin.wasm"
```

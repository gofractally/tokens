"""Compile Tokens' compatibility component in a disposable Rust workspace."""
import argparse
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import tarfile
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
PSIBASE = "dcea9c728f779e3fd1c2b515b4c639d3470f5dba"
PSIO = "c9504032f069cdb49c6d6b7f6cf6a7add4a0413d"
RUST = "1.100.0"


def export(repo, revision, dest, *paths):
    """Take just the pinned platform files, independent of the current branch."""
    dest.mkdir(parents=True, exist_ok=True)
    archive = dest.parent / (revision + ".tar")
    subprocess.run(["git", "--no-replace-objects", "-C", repo, "archive",
                    "-o", archive, revision, *paths], check=True)
    with tarfile.open(archive) as files:
        files.extractall(dest, filter="data")
    archive.unlink()


def sources(temp, platform, psio, *, revision=PSIBASE):
    root = temp / "platform"
    # Only the compatibility snapshot still has an in-tree apps workspace.
    paths = ["packages", "rust", "external/psizam-artifact-codec", "APPS.toml"]
    if revision == PSIBASE:
        paths.append("apps")
    export(platform, revision, root, *paths)
    export(psio, PSIO, root / "external/psio", "rust")
    workspace = root / "packages/user"
    app = workspace / "Tokens"
    # Replace entire source directories so a local deletion cannot silently
    # fall back to a file from the platform snapshot.
    for target, source in [
        # Keep the WIT snapshot's service interface. Its pinned workspace
        # predates TokensConfidential. The native runner stages today's
        # service and its additional dependencies in a separate step.
        ("core/src", "rust/tokens-core/src"),
        ("plugin", "legacy/plugin"),
    ]:
        shutil.rmtree(app / target)
        shutil.copytree(ROOT / source, app / target)
    for filename in ("logic.rs", "standing.rs"):
        shutil.copyfile(ROOT / "rust/tokens-client-plugin/src" / filename,
                        app / "plugin/src" / filename)
    return workspace


def build_env(workspace):
    # Rust panic locations can include full local paths, even with strip=true.
    # Give the platform tree and compiler dependencies stable virtual names.
    cargo_home = Path(os.environ.get("CARGO_HOME", Path.home() / ".cargo")).resolve()
    sysroot = subprocess.check_output(
        ["rustc", "+" + RUST, "--print", "sysroot"], text=True
    ).strip()
    flags = [
        f"--remap-path-prefix={Path.home()}=/home/build",
        f"--remap-path-prefix={sysroot}=/rust",
        f"--remap-path-prefix={cargo_home}=/cargo",
        f"--remap-path-prefix={workspace.parents[1].resolve()}=/psibase",
    ]
    return {**os.environ, "CARGO_ENCODED_RUSTFLAGS": "\x1f".join(flags)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--psibase", required=True, type=Path, help="Psibase Git checkout")
    parser.add_argument("--psio", type=Path, help="PSIO Git checkout (default: PSIBASE/external/psio)")
    parser.add_argument("output", type=Path, help="New .wasm file outside the project")
    args = parser.parse_args()
    output = args.output.resolve()
    if output.is_relative_to(ROOT) or output.suffix != ".wasm" or output.exists():
        parser.error("choose a new .wasm file outside the Tokens project")
    with TemporaryDirectory(prefix="tokens-wit-") as scratch:
        temp = Path(scratch)
        workspace = sources(temp, args.psibase, args.psio or args.psibase / "external/psio")
        target = Path(os.environ.get("CARGO_TARGET_DIR", temp / "target")).resolve()
        subprocess.run(["cargo", "+" + RUST, "component", "build", "--release", "--locked",
                        "--target", "wasm32-wasip1", "--target-dir", target, "-p", "tokens-plugin"],
                       check=True, cwd=workspace, env=build_env(workspace))
        built = target / "wasm32-wasip1/release/tokens_plugin.wasm"
        data = built.read_bytes()
        if any(str(path).encode() in data for path in (temp.resolve(), Path.home())):
            raise ValueError("Local source paths remain in the component")
        if data[:8] != b"\0asm\x0d\0\x01\0":
            raise ValueError("Cargo did not emit a WebAssembly component")
        with output.open("xb") as stream:
            stream.write(data)
        print(hashlib.sha256(data).hexdigest(), output)


if __name__ == "__main__":
    main()

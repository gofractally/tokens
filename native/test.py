"""Run the standalone Tokens native tests with the pinned Psibase SDK workspace."""
import argparse
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
# Native client tests require the caller-transaction API in Psinet’s SDK.
# Keep the separate WIT component build on its compatibility snapshot.
PSIBASE = "cae8958ca4c7be3f7c32f4cd45cd2516906ecef2"
sdk = runpy.run_path(str(ROOT / "legacy/build.py"))


def replace(source, target):
    """Replace the complete subtree, including deletions in the checkout."""
    if target.exists():
        shutil.rmtree(target)
    shutil.copytree(source, target)


def stage(scratch, psibase, psio, verifier):
    workspace = sdk["sources"](scratch, psibase, psio, revision=PSIBASE)
    app = workspace / "Tokens"
    tools = ROOT / "tools/confidential"
    sys.path.insert(0, str(tools))
    try:
        runpy.run_path(str(tools / "stage-clients.py"))["stage"](workspace, verifier)
    finally:
        sys.path.pop(0)
    shutil.copyfile(tools / "workspace.lock", workspace / "Cargo.lock")
    replace(ROOT / "rust/terms/src", app / "terms-service/src")
    replace(HERE / "test-issuers", app / "test-issuers")
    # psitest links the plugin's test host. It does not exercise a website.
    for relative in ("ui/dist", "client-plugin/dist"):
        (app / relative).mkdir(exist_ok=True)
    return workspace


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--psibase", required=True, type=Path, help="Git checkout containing the pinned Psibase revision")
    parser.add_argument("--psio", type=Path, help="PSIO Git checkout, defaults to PSIBASE/external/psio")
    parser.add_argument("--verify-range", type=Path, default=os.environ.get("VERIFY_RANGE", ROOT / "tools/confidential/verify-range"),
                        help="VerifyRange source tree, defaults to VERIFY_RANGE or the bundled source")
    parser.add_argument("--chain", action="store_true", help="Run psitest service tests instead of host Rust tests")
    parser.add_argument("--cargo-psibase", default="cargo-psibase", help="Path to the Cargo extension for --chain")
    parser.add_argument("--psitest", default="psitest", help="Path to psitest or psitest-rs for --chain")
    parser.add_argument("--recording", type=Path, help="Optional live-event recording for the replay case")
    args = parser.parse_args()
    if not (args.verify_range / "client-plugin/Cargo.toml").is_file():
        parser.error("provide the VerifyRange sources with --verify-range")
    env = dict(os.environ, RUSTUP_TOOLCHAIN=sdk["RUST"])
    if args.recording and (args.chain or not args.recording.is_file()):
        parser.error("use an existing recording with the host tests")
    with TemporaryDirectory(prefix="tokens-native-") as tmp:
        scratch = Path(tmp)
        target = Path(env.get("CARGO_TARGET_DIR", scratch / "target")).resolve()
        if target.is_relative_to(ROOT):
            parser.error("choose CARGO_TARGET_DIR outside the Tokens checkout")
        workspace = stage(scratch, args.psibase, args.psio or args.psibase / "external/psio", args.verify_range.resolve())
        if args.chain:
            cargo = shutil.which(args.cargo_psibase)
            tester = shutil.which(args.psitest)
            if not cargo or not tester:
                parser.error("use --cargo-psibase and --psitest to select the installed tools")
            command = [Path(cargo).absolute(), "test", "--manifest-path", "Tokens/service/Cargo.toml",
                       "--target-dir", target, "--psitest", Path(tester).absolute()]
        else:
            rustc = subprocess.check_output(["rustc", "-vV"], env=env, text=True)
            host = next(line.split()[1] for line in rustc.splitlines() if line.startswith("host: "))
            command = ["cargo", "test", "--release", "--locked", "--target", host, "--target-dir", target,
                       "-p", "tokens-core", "-p", "tokens-plugin", "-p", "tokens-client-plugin",
                       "-p", "tokens-cli-view", "-p", "tokens-terms", "-p", "tokens-ct-ledger",
                       "-p", "r-tokens", "-p", "commitment-proof", "-p", "verify-range-client-plugin",
                       "--features", "commitment-proof/prover"]
            if args.recording:
                env["TOKENS_RECORDING"] = str(args.recording.resolve())
            else:
                # The legacy case silently passes without a capture. Exclude it explicitly.
                command.extend(["--", "--skip", "recorded_events_take_the_first_query_to_the_last"])
        subprocess.run(command, cwd=workspace, env=env, check=True)


if __name__ == "__main__":
    main()

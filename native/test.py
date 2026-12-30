"""Run the standalone Tokens native tests with the pinned Psibase SDK workspace."""
import argparse
import os
from pathlib import Path
import runpy
import shutil
import subprocess
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
# Native client tests require the caller-transaction API in Psinet’s SDK.
# Keep the separate WIT component build on its compatibility snapshot.
PSIBASE = "7bcb9f233ad3e6ac648e6627c89936587731245c"
sdk = runpy.run_path(str(ROOT / "legacy/build.py"))


def replace(source, target):
    """Replace the complete subtree, including deletions in the checkout."""
    if target.exists():
        shutil.rmtree(target)
    shutil.copytree(source, target)


def stage(scratch, psibase, psio, inputs):
    workspace = sdk["sources"](scratch, psibase, psio, revision=PSIBASE)
    app = workspace / "Tokens"
    for crate, target in [
        ("client-picture", "../ClientPicture"),
        ("r-tokens", "query-service"),
        ("tokens-client-plugin", "client-plugin"),
        ("tokens-client-api", "client-plugin/api"),
        ("tokens-cli-view", "cli-view"),
        ("tokens-terms", "terms"),
        ("terms", "terms-service"),
        ("ipfs-client-api", "../Ipfs/client-plugin/api"),
        ("profiles-client-api", "../Profiles/client-plugin/api"),
        ("xfiles-client-api", "../../local/XFiles/client/api"),
    ]:
        source = inputs.crate(crate)
        replace(source / "src", app / target / "src")
        for schema in ("schema.bin", "schema.graphql"):
            if (app / target / schema).exists():
                shutil.copyfile(source / schema, app / target / schema)

    # The aliases and query crate directory in Cargo differ from PsiDE.
    for target in ("client-plugin", "cli-view"):
        for path in (app / target / "src").rglob("*.rs"):
            body = path.read_text()
            adjusted = body.replace("local_tokens_client_api", "tokens_client_api").replace(
                "../../r-tokens/src/pages.rs", "../../query-service/src/pages.rs")
            if adjusted != body:
                path.write_text(adjusted)
        replace(HERE / target / "tests", app / target / "tests")
    shutil.copyfile(ROOT / "client-plugin/tests/view-cases.json", app / "client-plugin/tests/view-cases.json")
    replace(ROOT / "ui/src/queries", app / "ui/src/queries")
    replace(HERE / "test-issuers", app / "test-issuers")
    inputs.link(workspace, {
        "Tokens/service": ["tokens-service"],
        "Tokens/terms": ["tokens-service"],
        **{str(path.parent.relative_to(workspace)): ["tokens-service"]
           for path in (app / "test-issuers").glob("*/Cargo.toml")},
    })
    # psitest links the plugin's test host. It does not exercise a website.
    for relative in ("ui/dist", "client-plugin/dist"):
        (app / relative).mkdir(exist_ok=True)
    return workspace


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--psibase", required=True, type=Path, help="Git checkout containing the pinned Psibase revision")
    parser.add_argument("--psio", type=Path, help="PSIO Git checkout, defaults to PSIBASE/external/psio")
    parser.add_argument("--chain", action="store_true", help="Run psitest service tests instead of host Rust tests")
    parser.add_argument("--cargo-psibase", default="cargo-psibase", help="Path to the Cargo extension for --chain")
    parser.add_argument("--psitest", default="psitest", help="Path to psitest or psitest-rs for --chain")
    parser.add_argument("--recording", type=Path, help="Optional live-event recording for the replay case")
    parser.add_argument("--source", type=Path, help="Directory of provider CIDs or materialized library roots")
    parser.add_argument("--psidk", default="psidk", help="Path to the matching CID-aware SDK")
    parser.add_argument("--psinet", type=Path, help="Psinet checkout, defaults to PSIBASE/..")
    args = parser.parse_args()
    psinet = args.psinet or args.psibase.resolve().parent
    helper = psinet / "tools/native-workspace.py"
    if not helper.is_file():
        parser.error("Use --psinet to select the Psinet native test adapter")
    fixture = runpy.run_path(str(helper))["Fixture"]
    env = dict(os.environ, RUSTUP_TOOLCHAIN=sdk["RUST"])
    if args.recording and (args.chain or not args.recording.is_file()):
        parser.error("use an existing recording with the host tests")
    with TemporaryDirectory(prefix="tokens-native-") as tmp:
        scratch = Path(tmp)
        inputs = fixture(ROOT, scratch, args.psidk, args.source)
        target = Path(env.get("CARGO_TARGET_DIR", scratch / "target")).resolve()
        if target.is_relative_to(ROOT):
            parser.error("choose CARGO_TARGET_DIR outside the Tokens checkout")
        workspace = stage(scratch, args.psibase, args.psio or args.psibase / "external/psio", inputs)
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
                       "-p", "tokens-cli-view", "-p", "tokens-terms"]
            if args.recording:
                env["TOKENS_RECORDING"] = str(args.recording.resolve())
            else:
                # The legacy case silently passes without a capture. Exclude it explicitly.
                command.extend(["--", "--skip", "recorded_events_take_the_first_query_to_the_last"])
        subprocess.run(command, cwd=workspace, env=env, check=True)


if __name__ == "__main__":
    main()

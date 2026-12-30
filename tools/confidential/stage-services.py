"""Overlay Tokens in a disposable copy of Psibase's packages/user workspace."""
from pathlib import Path
import argparse
import shutil
from roles import bindings


def copy(source, destination):
    src, dst = source.resolve(), destination.resolve()
    if src == dst:
        return
    if not src.is_dir() or src in dst.parents or dst in src.parents:
        raise ValueError(f"invalid source and destination {source} -> {destination}")
    if destination.exists():
        shutil.rmtree(destination)
    shutil.copytree(source, destination, ignore=shutil.ignore_patterns("target", ".git"))


def stage(workspace, verifier):
    bindings()
    source = Path(__file__).resolve().parents[2] / "rust"
    tokens = workspace / "Tokens"
    if not (tokens / "query-service/Cargo.toml").is_file():
        raise ValueError("expected a disposable Psibase packages/user workspace")
    if (workspace.resolve().parents[1] / ".git").exists():
        raise ValueError("use a disposable source copy without Git metadata")
    copy(verifier, workspace / "VerifyRange")
    for package, target in [
        ("tokens", "service"),
        ("tokens-core", "core"),
        ("tokens-terms", "terms"),
        ("r-tokens", "query-service"),
    ]:
        copy(source / package / "src", tokens / target / "src")
    for package in ["ledger", "service", "src"]:
        copy(source / "confidential" / package, tokens / "confidential" / package)
    shutil.copyfile(source / "confidential/Cargo.toml", tokens / "confidential/Cargo.toml")
    shutil.copyfile(source / "r-tokens/confidential-schema.bin",
                    tokens / "query-service/confidential-schema.bin")
    manifest = workspace / "Cargo.toml"
    content = manifest.read_text()
    if '"VerifyRange/proof",' not in content:
        content = content.replace("members = [", """members = [
    "VerifyRange",
    "VerifyRange/proof",
    "VerifyRange/verify",
    "Tokens/confidential",
    "Tokens/confidential/service",
    "Tokens/confidential/ledger",""", 1)
        content = content.replace("[workspace.dependencies]", """[workspace.dependencies]
tokens-ct-ledger = { path = "Tokens/confidential/ledger" }
commitment-proof = { path = "VerifyRange/proof" }
sha2 = "0.10"
""", 1)
        manifest.write_text(content)
    for package, staged in [("tokens", "service"), ("r-tokens", "query-service")]:
        path = tokens / staged / "Cargo.toml"
        features = (source / package / "Cargo.toml").read_text().split("[features]")[1]
        body = path.read_text().split("[features]")[0].rstrip()
        if package == "tokens":
            # Build service-only artifacts. Preserve the deployed site when
            # repackaging the output. No legacy WIT plugin build is needed.
            body = body.replace('plugins = ["tokens-plugin"]', '')
            if "data = [" in body:
                body = body[:body.index('data = [')] + body[body.index('postinstall = ['):]
        path.write_text(body + '\n\n[features]\ndefault = ["confidential"]' + features)
    manifest = tokens / "Cargo.toml"
    manifest.write_text(''.join(line for line in manifest.read_text().splitlines(keepends=True)
                                if not line.startswith('tokens-plugin = ')))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workspace", type=Path, help="scratch copy of Psibase packages/user")
    parser.add_argument("verifier", type=Path, help="standalone VerifyRange source")
    args = parser.parse_args()
    stage(args.workspace, args.verifier)

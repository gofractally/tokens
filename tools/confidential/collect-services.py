"""Collect service WASMs, schemas and packages for the Tokens wallet builder."""
import argparse
import json
from pathlib import Path
import shutil
from zipfile import ZipFile
from roles import bindings


def locate(directory, package):
    candidates = [p for p in directory.glob(package + "*.psi")
                  if p.name == package + ".psi" or p.name.startswith(package + "-")]
    if len(candidates) != 1:
        raise ValueError(f"expected one {package} package in {directory}, found {candidates}")
    path = candidates[0]
    with ZipFile(path) as archive:
        if json.loads(archive.read("meta.json"))["name"] != package:
            raise ValueError(f"wrong package {path}")
    return path


def resolved_schema(service):
    """Expand compiler-assigned @N references so their renumbering is immaterial."""
    schema = service["schema"]
    types = {row["name"]: row["type"] for row in schema["types"]["types"]}

    def resolve(value):
        if isinstance(value, list):
            return [resolve(item) for item in value]
        if isinstance(value, dict):
            return {key: resolve(item) for key, item in value.items()}
        if isinstance(value, str) and value.startswith("@") and value in types:
            return resolve(types[value])
        return value

    named = {key: value for key, value in types.items() if not key.startswith("@")}
    return resolve({**service, "schema": {**schema, "types": named}})


def check_interface(original, generated):
    """Only the wallet actions and their parameter types extend Tokens."""
    file = "service/tokens.json"
    before, after = [resolved_schema(json.loads(pkg.read(file))) for pkg in (original, generated)]
    actions = after["schema"]["actions"]
    for name in ["ctEnable", "ctDeposit", "ctDebit", "ctSend", "ctMemo", "ctDecline", "ctSettle", "privateChanged"]:
        if name not in actions:
            raise ValueError(f"missing Tokens action {name}")
        if name not in before["schema"]["actions"]:
            del actions[name]
    for name in ["Debit", "TransferMemo"]:
        if name not in before["schema"]["types"]:
            after["schema"]["types"].pop(name)
    if before != after:
        raise ValueError("existing Tokens public interface or table layout changed")


def collect(directory, base, out):
    out.mkdir(parents=True, exist_ok=True)
    root = Path(__file__).resolve().parents[2]
    network = json.loads((root / "network.json").read_bytes())
    exports = bindings()
    query = exports["r-tokens"].replace("+", "/")
    names = {"tokens": "tokens", query: "tokens-query", "tokens-ct": "tokens-ct",
             "verify-range": "verify-range"}
    written = set()
    for name in ["Tokens", "TokensConfidential", "VerifyRange"]:
        package = locate(directory, name)
        destination = out / (name + ".psi")
        if name == "Tokens":
            # Preserve all deployed site files and the unrelated terms service.
            # The wallet builder replaces just the new UI and plugin afterward.
            if base.resolve() == destination.resolve():
                raise ValueError("choose an output directory outside the base package directory")
            with ZipFile(package) as generated, ZipFile(base) as original:
                if json.loads(generated.read("meta.json")) != json.loads(original.read("meta.json")):
                    raise ValueError("unexpected difference in Tokens package metadata")
                installed = json.loads(original.read("meta.json"))
                if installed["exports"] != network["exports"]:
                    raise ValueError("installed Tokens exports differ from network.json")
                check_interface(original, generated)
                changes = {"service/tokens.json", "service/tokens.wasm",
                           f"service/{query}.wasm", f"service/{query}.json",
                           f"service/{query}.query.graphql"}
                if not changes.issubset(original.namelist()) or not changes.issubset(generated.namelist()):
                    raise ValueError("missing service files for an expected export")
                with ZipFile(destination, "w") as archive:
                    for info in original.infolist():
                        source = generated if info.filename in changes else original
                        archive.writestr(info, source.read(info.filename))
        else:
            shutil.copyfile(package, destination)
        with ZipFile(destination) as archive:
            for service, dest in names.items():
                prefix = "service/" + service
                if prefix + ".wasm" in archive.namelist():
                    for extension in [".wasm", ".json"]:
                        (out / (dest + extension)).write_bytes(archive.read(prefix + extension))
                    written.add(dest)
                    if service == query:
                        (out / (dest + ".graphql")).write_bytes(archive.read(prefix + ".query.graphql"))
    for name in names.values():
        if name not in written:
            raise ValueError(f"missing {name} wasm")
    schema = Path(__file__).resolve().parents[2] / "rust/r-tokens/confidential-schema.bin"
    shutil.copyfile(schema, out / "schema.bin")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("packages", type=Path, help="cargo-psibase release/packages directory")
    parser.add_argument("base", type=Path, help="installed Tokens.psi with its site")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    collect(args.packages, args.base, args.output)

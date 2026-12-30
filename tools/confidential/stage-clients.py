"""Stage wallet and terminal sources in a disposable Psibase packages/user tree."""
from pathlib import Path
import argparse
import runpy
import shutil

services = runpy.run_path(str(Path(__file__).with_name("stage-services.py")))
copy = services["copy"]
root = Path(__file__).resolve().parents[2]


def stage(workspace, verifier):
    services["stage"](workspace, verifier)
    app = workspace / "Tokens"
    manifest = workspace / "Cargo.toml"
    content = manifest.read_text()
    for member in ("Tokens/confidential/wire", "VerifyRange/client-plugin"):
        entry = f'"{member}",'
        if entry not in content:
            content = content.replace("members = [", "members = [\n    " + entry, 1)
    manifest.write_text(content)
    copy(root / "rust/confidential/wire", app / "confidential/wire")
    for crate, target in [("tokens-client-plugin","client-plugin"), ("tokens-client-api","client-plugin/api"), ("tokens-cli-view","cli-view"),
                          ("ipfs-client-api","../Ipfs/client-plugin/api"), ("profiles-client-api","../Profiles/client-plugin/api"),
                          ("xfiles-client-api","../../local/XFiles/client/api")]:
        src = root / "rust" / crate
        dest = app / target
        copy(src / "src", dest / "src")
        for schema in ("schema.bin","schema.graphql"):
            if (src / schema).is_file():
                shutil.copyfile(src / schema, dest / schema)
        if target not in ("client-plugin", "cli-view"):
            continue
        for path in (dest / "src").rglob("*.rs"):
            text = path.read_text()
            for a,b in [("local_tokens_client_api","tokens_client_api"), ("../tokens-client-api/","../client-plugin/api/"), ("../r-tokens/","../query-service/")]:
                text = text.replace(a,b)
            path.write_text(text)
        manifest = dest / "Cargo.toml"
        content = manifest.read_text().split("# Tokens confidential dependencies")[0].rstrip()
        addition = (src / "Cargo.toml").read_text().split("psio-pql-macros =", 1)[1]
        # Bind to the directory API of this platform checkout. Its SERVICE
        # constant and key review rules select one directory for every app.
        addition = addition.replace('key-directory-client-api = { version = "*" }',
                                    'key-directory-client-api = { package = "key-roots-client-api", path = "../../KeyRoots/client-plugin/api" }')
        addition = addition.replace('psibase_app_keys = { version = "*" }', 'psibase_app_keys = { path = "../../../../rust/psibase_app_keys" }')
        addition = addition.replace('version = "*"', 'path = "../../../../external/psio/rust/psio-pql-macros"')
        if target == "client-plugin":
            addition += 'audit-faults = []\n'
        content = content.split("[dev-dependencies]")[0].rstrip()
        dev = 'psibase_broker = { path = "../../../../rust/psibase_broker" }\nanyhow = "1.0"\n' if target == "client-plugin" else 'serde_json.workspace = true\n'
        manifest.write_text(content + '\n# Tokens confidential dependencies\npsio-pql-macros =' + addition + '\n[dev-dependencies]\n' + dev)
        copy(root / "native" / target / "tests", dest / "tests")
    shutil.copyfile(root/"client-plugin/tests/view-cases.json", app/"client-plugin/tests/view-cases.json")
    copy(root/"ui/src/queries", app/"ui/src/queries")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workspace", type=Path)
    parser.add_argument("verifier", type=Path)
    args = parser.parse_args()
    stage(args.workspace, args.verifier)

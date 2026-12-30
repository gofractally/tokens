"""Add the wallet, terminal and hash-pinned Vault module to the service package."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import argparse
import hashlib
import json
import subprocess
import zipfile
from roles import bindings

root = Path(__file__).resolve().parents[2]
site = "site/tokens/"


def pack(base, web, client, sealed, output):
    with zipfile.ZipFile(base) as archive:
        meta = json.loads(archive.read("meta.json"))
        network = json.loads((root / "network.json").read_text())
        if meta != network:
            raise ValueError("Package metadata differs from network.json")
        exports = bindings()
        for role in ("tokens", "r-tokens"):
            account = exports[role]
            if account not in meta["services"] or account not in meta["accounts"]:
                raise ValueError("Undeclared service " + account)
            path = "service/" + account.replace("+", "/")
            schema = json.loads(archive.read(path + ".json"))["schema"]
            if schema["service"] != account or path + ".wasm" not in archive.namelist():
                raise ValueError("Misassigned service " + role)
        if json.loads(archive.read("service/tokens.json"))["server"] != exports["r-tokens"]:
            raise ValueError("HTTP server differs from the named query service")
        files = {k: archive.read(k) for k in archive.namelist()
                 if not k.startswith(site) or k.startswith((site+"listing/", site+"client/sealed/",site+"plugin.wasm"))}
    digest = (root / "rust/tokens-client-plugin/src/confidential.sha256").read_text().strip()
    module = sealed / (digest + ".wasm")
    if hashlib.sha256(module.read_bytes()).hexdigest() != digest:
        raise ValueError("Sealed module differs from the pinned digest")
    wasm = {
        "client/sealed/" + module.name: module,
        "client/client-plugin.wasm": client / "tokens_client_plugin.wasm",
        "cli/cli.wasm": client / "tokens_cli_view.wasm",
    }
    if digest.encode() not in wasm["client/client-plugin.wasm"].read_bytes():
        raise ValueError("Wallet plugin does not reference the sealed module")
    for path in wasm.values():
        if path.read_bytes()[:4] != b'\0asm':
            raise ValueError(f"Invalid WASM file {path}")
    assets = dict(wasm)
    for path in web.rglob("*"):
        if not path.is_file():
            continue
        key = path.relative_to(web).as_posix()
        if (path.is_symlink() or key.startswith(("listing/", "client/", "cli/", "plugin.wasm"))
                or key.endswith((".br", ".map"))):
            raise ValueError("Unexpected wallet web asset " + key)
        assets[key] = path
    required = {"_csp", "_spa", "index.html", "app.js", "approve.js", "approve.html"}
    if not required <= assets.keys():
        raise ValueError(f"Missing wallet files {required - assets.keys()}")

    def encode(item):
        key, path = item
        if key.startswith("_"):
            return site + key, path.read_bytes()
        return site + key + ".br", subprocess.check_output(["brotli","-q","9","-c",path])

    with ThreadPoolExecutor(max_workers=4) as pool:
        files.update(pool.map(encode, assets.items()))
    with zipfile.ZipFile(output.with_suffix(".tmp"), "w") as archive:
        for name, data in sorted(files.items()):
            archive.writestr(zipfile.ZipInfo(name), data)
    output.with_suffix(".tmp").replace(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for option in ("base", "web", "client", "sealed", "output"):
        parser.add_argument(option, type=Path)
    pack(**vars(parser.parse_args()))

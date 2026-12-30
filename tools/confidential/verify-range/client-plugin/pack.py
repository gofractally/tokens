"""Add the evidence adapter to a VerifyRange service package without rebuilding its verifier."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
from zipfile import ZipFile, ZipInfo


def package(base, plugin, output):
    if base.resolve() == output.resolve():
        raise ValueError("Choose a separate output file")
    with ZipFile(base) as archive:
        files = {path: archive.read(path) for path in archive.namelist()}
    meta = json.loads(files["meta.json"])
    service = json.loads(files["service/verify-range.json"])
    if (meta["name"] != "VerifyRange" or meta["services"] != ["verify-range"]
            or service["flags"] != ["isVerify"] or service["server"] is not None):
        raise ValueError("Expected the standalone verify-range verifier package")
    if not any(d["name"] == "Ipfs" for d in meta["depends"]):
        meta["depends"].append({"name": "Ipfs", "version": "^0.29.0"})
    files["meta.json"] = json.dumps(meta, separators=(",", ":")).encode()
    if plugin.read_bytes()[:8] != b"\0asm\x01\0\0\0":
        raise ValueError("Expected a client plugin WebAssembly module")
    # For an account without a registered HTTP server, HttpServer falls
    # through to the account's Files site. Keep the verifier server unset.
    path = "site/verify-range/client/client-plugin.wasm.br"
    files[path] = subprocess.check_output(["brotli", "-q", "9", "-c", plugin])
    tmp = output.with_suffix(".tmp")
    with ZipFile(tmp, "w") as archive:
        for name, data in sorted(files.items()):
            archive.writestr(ZipInfo(name), data)
    with ZipFile(tmp) as archive:
        for name in ("service/verify-range.json", "service/verify-range.wasm"):
            if archive.read(name) != files[name]:
                raise ValueError("Unexpected change in verifier service")
        if subprocess.check_output(["brotli", "-dc"], input=archive.read(path)) != plugin.read_bytes():
            raise ValueError("Client module differs after packaging")
    tmp.replace(output)
    print("Verifier SHA-256", hashlib.sha256(files["service/verify-range.wasm"]).hexdigest())
    print("Adapter SHA-256", hashlib.sha256(plugin.read_bytes()).hexdigest())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for field in ("base", "plugin", "output"):
        parser.add_argument(field, type=Path)
    package(**vars(parser.parse_args()))

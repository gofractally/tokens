"""Bind the two Rust literals required by Psibase's macros to the named export."""
import argparse
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]


def named_services(network):
    roles = {entry["name"]: entry["service"] for entry in network["exports"]}
    if len(roles) != len(network["exports"]):
        raise ValueError("Ambiguous service exports")
    if roles.get("tokens") != "tokens" or "r-tokens" not in roles:
        raise ValueError("Tokens and r-tokens must be exported")
    for name, account in roles.items():
        if account not in network["services"] or account not in network["accounts"]:
            raise ValueError("Undeclared service for " + name)
    query = roles["r-tokens"]
    if not re.fullmatch(r"[a-z][a-z0-9-]*(?:\+[1-9][0-9]{0,2})?", query):
        raise ValueError("Invalid query service account")
    if list(roles.values()).count(query) != 1:
        raise ValueError("The query role needs a dedicated service")
    return roles


def bindings(root=ROOT, write=False):
    roles = named_services(json.loads((root / "network.json").read_text()))
    role = roles["r-tokens"]
    # Both macros require a literal at expansion time. Keep editor builds and
    # the staged release in sync, and stop before building a stale binding.
    changes = {}
    for file, prefix, suffix in (
        ("r-tokens", '#[psibase::service(name = "', '", query = "Query")]'),
        ("confidential/service", 'pub const TOKENS_QUERY: AccountNumber = psibase::account!("', '");'),
    ):
        path = root / "rust" / file / "src/lib.rs"
        content = path.read_text()
        pattern = '^' + re.escape(prefix) + '[^"\\n]+' + re.escape(suffix) + '$'
        expected, count = re.subn(pattern, prefix + role + suffix, content, flags=re.M)
        if count != 1:
            raise ValueError(f"Expected a single query binding in {path}")
        if expected != content:
            changes[path] = expected
    if changes and not write:
        raise ValueError("Stale r-tokens binding. Run python3 tools/confidential/roles.py --write before rebuilding.")
    for path, content in changes.items():
        path.write_text(content)
    return roles


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="refresh literal bindings from network.json")
    print(bindings(write=parser.parse_args().write))

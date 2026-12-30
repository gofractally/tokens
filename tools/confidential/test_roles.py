from pathlib import Path
import json
import shutil
import tempfile
import unittest

from roles import ROOT, bindings, named_services


class RoleTests(unittest.TestCase):
    def setUp(self):
        self.meta = json.loads((ROOT / "network.json").read_text())
        self.query = named_services(self.meta)["r-tokens"]

    def test_named_query(self):
        self.assertEqual(bindings()["r-tokens"], self.query)

    def test_missing(self):
        self.meta["exports"] = [r for r in self.meta["exports"] if r["name"] != "r-tokens"]
        with self.assertRaises(ValueError):
            named_services(self.meta)

    def test_duplicate(self):
        self.meta["exports"].append({"name": "r-tokens", "service": "tokens"})
        with self.assertRaises(ValueError):
            named_services(self.meta)

    def test_undeclared(self):
        for key in ("accounts", "services"):
            with self.subTest(key=key), self.assertRaises(ValueError):
                named_services({**self.meta, key: [v for v in self.meta[key] if v != self.query]})

    def test_collision(self):
        self.meta["exports"].append({"name": "something-else", "service": self.query})
        with self.assertRaises(ValueError):
            named_services(self.meta)

    def test_move_query(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for package in ["r-tokens", "confidential/service"]:
                path = Path("rust") / package / "src/lib.rs"
                (root / path.parent).mkdir(parents=True)
                shutil.copyfile(ROOT / path, root / path)
            # Exercise a different valid binding without changing any actual service.
            new = "tokens+7" if self.query != "tokens+7" else "tokens+8"
            (root / "network.json").write_text(json.dumps(self.meta).replace(self.query, new))
            with self.assertRaisesRegex(ValueError, "Stale"):
                bindings(root)
            bindings(root, write=True)
            self.assertEqual(bindings(root)["r-tokens"], new)
            for code in root.rglob("lib.rs"):
                self.assertIn('"' + new + '"', code.read_text())


if __name__ == "__main__":
    unittest.main()

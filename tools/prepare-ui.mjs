// After editing a query or the plugin schema, regenerate with
// node tools/prepare-ui.mjs /path/to/PsiDE.app/Contents/Resources/lib/PsiDE
// Add --check to verify the committed sources without updating them.
// PsiDE itself compiles the checked-in modules. It never runs this script.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [kit, flag] = process.argv.slice(2);
if (!kit || (flag && flag !== "--check")) throw Error("Usage: node tools/prepare-ui.mjs PATH_TO_PSIDE_SDK [--check]");
const { loadSchema, prepareTyped } = await import(pathToFileURL(resolve(kit, "sdk/pql/pql-prepare.js")));
const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const schema = loadSchema(new Uint8Array(await readFile(new URL("rust/tokens-client-api/schema.bin", root))));
const output = new Map();
for (const file of (await readdir(new URL("ui/src/queries/", root))).sort()) {
    if (!file.endsWith(".graphql")) continue;
    const id = file.slice(0, -8);
    if (!/^[a-z][A-Za-z0-9]*$/.test(id)) throw Error("Use a lower camel case query name in " + file);
    const name = id[0].toUpperCase() + id.slice(1);
    const query = prepareTyped(schema, await read("ui/src/queries/" + file), { name });
    output.set(id + ".pql.ts", query.module);
}
if (!output.size) throw Error("Missing UI queries");
const generated = new URL("ui/src/generated/", root);
if (!flag) await mkdir(generated, { recursive: true });
for (const name of await readdir(generated)) {
    if (name.endsWith(".pql.ts") && !output.has(name)) throw Error("Remove obsolete ui/src/generated/" + name);
}
for (const [name, data] of output) {
    const destination = new URL(name, generated);
    if (flag) {
        if ((await readFile(destination, "utf8")) !== data) throw Error("Stale ui/src/generated/" + name);
    } else await writeFile(destination, data);
}
console.log(flag ? "Verified" : "Prepared", output.size, "Tokens queries.");

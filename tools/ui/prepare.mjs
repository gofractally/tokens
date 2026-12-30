// Optional maintenance task. PsiDE reads the committed sources and never
// evaluates this file. Run after changing the dependency list or Tailwind classes.
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const vendor = resolve(root, "ui/vendor");
const read = file => readFile(file, "utf8");
const check = process.argv.includes("--check");
async function output(path, data) {
    if (check) {
        if (await read(path) !== data) throw Error("Stale file " + path);
    } else {
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, data);
    }
}
const dependencies = JSON.parse(await read(resolve(here, "package.json"))).devDependencies;
const picks = {
    "dicebear--collection": 'export * as glass from "@dicebear/glass";export * as identicon from "@dicebear/identicon";',
    "dicebear--core": 'export {createAvatar} from "@dicebear/core";',
    "tanstack--react-query": 'export {QueryClient,QueryClientProvider,queryOptions,useQuery,useInfiniteQuery,useMutation,useQueryClient} from "@tanstack/react-query";',
    "react-router-dom": 'export {Link,MemoryRouter,NavLink,Navigate,Outlet,RouterProvider,createBrowserRouter,useLocation,useMatch,useNavigate,useParams,useSearchParams} from "react-router-dom";',
    "dayjs": 'export {default} from "dayjs";',
    "dayjs--plugin--localizedFormat": 'export {default} from "dayjs/plugin/localizedFormat";',
    "lucide-react": 'export {ArrowDown,ArrowLeftRight,ArrowUp,CheckIcon,ChevronDown,ChevronDownIcon,ChevronLeft,ChevronRightIcon,ChevronUpIcon,CircleIcon,Clock,Coins,Copy,Eye,EyeOff,GripVertical,House,Info,KeyRound,Landmark,List,LockKeyhole,LogIn,LogOut,Monitor,Moon,Pencil,Plus,Search,Settings,Sun,UserRound,Users,Wallet,X,XIcon} from "lucide-react";',
    "radix-ui": 'export * as AlertDialog from "@radix-ui/react-alert-dialog";export * as Slot from "@radix-ui/react-slot";',
    "sonner": 'export {Toaster,toast} from "sonner";',
    "class-variance-authority": 'export {cva} from "class-variance-authority";',
    "clsx": 'export {clsx} from "clsx";',
    "next-themes": 'export {useTheme} from "next-themes";',
    "tailwind-merge": 'export {twMerge} from "tailwind-merge";',
    "usehooks-ts": 'export {useLocalStorage} from "usehooks-ts";',
    "zod": 'export {z} from "zod";',
};
for (const dep of Object.keys(dependencies)) {
    if (!dep.startsWith("@radix-ui/") || dep === "@radix-ui/react-slot" || dep === "@radix-ui/react-alert-dialog") continue;
    picks[dep.slice(1).replace("/", "--")] = 'export * from "' + dep + '";';
}
const result = await build({
    absWorkingDir: here,
    entryPoints: Object.keys(picks).map(name => ({ in: "vendor:" + name, out: name })),
    plugins: [{
        name: "entries",
        setup(plugin) {
            plugin.onResolve({filter: /^vendor:/}, ({path}) => ({path: path.slice(7), namespace: "vendor"}));
            plugin.onLoad({filter: /.*/, namespace: "vendor"}, ({path}) => ({contents: picks[path], resolveDir: here}));
        },
    }],
    external: ["react", "react-dom"],
    format: "esm", platform: "browser", splitting: true, bundle: true,
    target: "es2022", minify: true, legalComments: "inline", write: false,
    outdir: vendor, outExtension: { ".js": ".mjs" }, metafile: true,
});
const generated = new Set();
for (const file of result.outputFiles) {
    generated.add(file.path);
    await output(file.path, file.text.replace(/^[ \t]+$/gm, ""));
}
for (const file of await readdir(vendor)) {
    if (file.endsWith(".mjs") && !generated.has(resolve(vendor, file))) {
        throw Error("Remove stale chunk " + file);
    }
}
const included = new Set(["tailwindcss", "@tailwindcss/forms", "tw-animate-css"]);
for (const file of Object.values(result.metafile.outputs)) {
    for (const [key, info] of Object.entries(file.inputs)) {
        if (!info.bytesInOutput || !key.startsWith("node_modules/")) continue;
        const parts = key.split("/");
        const at = parts.lastIndexOf("node_modules") + 1;
        included.add(parts.slice(1, at + (parts[at].startsWith("@") ? 2 : 1)).join("/"));
    }
}
const notices = [];
for (const name of [...included].sort()) {
    const path = resolve(here, "node_modules", name);
    const meta = JSON.parse(await read(resolve(path, "package.json")));
    const file = (await readdir(path)).find(f => /^licen[cs]e(\.|$)/i.test(f));
    if (!file) throw Error("Provide license notice for " + name);
    notices.push(meta.name + "@" + meta.version + "\n" + (await read(resolve(path, file))).replaceAll("\r\n", "\n").trim());
}
await output(resolve(root, "site/DEPENDENCIES.txt"), notices.join("\n\n") + "\n");
const early = await build({
    absWorkingDir: here, entryPoints: ["../../ui/common/preferences.ts"],
    bundle: true, format: "iife", globalName: "psibasePreferences",
    target: "es2022", minify: true, write: false,
});
await output(resolve(root, "site/preferences.js"), early.outputFiles[0].text);
const sources = [];
for (const folder of ["ui/src", "ui/shared", "site"]) {
    const dir = resolve(root, folder);
    for (const file of (await readdir(dir, {recursive: true})).sort()) {
        if (!/\.(?:tsx?|html)$/.test(file) || file.endsWith(".pql.ts")) continue;
        sources.push({content: await read(resolve(dir, file)), extension: extname(file).slice(1)});
    }
}
const compiler = await compile(await read(resolve(here, "theme.css")), { base: here, onDependency() {} });
const candidates = new Scanner({}).scanFiles(sources).sort();
await output(resolve(root, "ui/shared/styles/globals.css"), compiler.build(candidates));
console.log(check ? "Verified" : "Prepared", generated.size, "browser modules, license notices, preferences and theme.");

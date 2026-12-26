// PsiDE compiles the checkout's tokens-core library with cfg(test), then
// exposes each ordinary Rust #[test] function in a disposable Wasm module.
// The names are available during discovery before rustc runs.
import { suite } from "./spec";

const names = "site/ledger-tests.wasm";
const artifacts = (globalThis as typeof globalThis & {
    __psideArtifacts?: Record<string, Uint8Array<ArrayBuffer>>;
}).__psideArtifacts;
const catalog = artifacts?.[names + ".json"];
if (!catalog) throw new Error("Open this checkout in PsiDE with Rust test worker support.");
const cases: [string, string][] = JSON.parse(new TextDecoder().decode(catalog));
const groups = new Map<string, ReturnType<typeof suite>>();
let moduleUnderTest: Promise<WebAssembly.Module> | undefined;

// Each case gets a fresh address space. No files, environment or access
// to Home. The only output captured is the assertion message on a panic.
async function runCase(symbol: string) {
    const wasm = await (moduleUnderTest ??= WebAssembly.compile(artifacts![names]));
    let memory: WebAssembly.Memory;
    let output = "";
    const wasi = {
        environ_sizes_get(count: number, bytes: number) {
            const view = new DataView(memory.buffer);
            view.setUint32(count, 0, true);
            view.setUint32(bytes, 0, true);
            return 0;
        },
        environ_get() { return 0; },
        fd_prestat_get() { return 8; },
        fd_prestat_dir_name() { return 8; },
        fd_write(fd: number, ptr: number, len: number, written: number) {
            if (fd !== 1 && fd !== 2) return 8;
            const view = new DataView(memory.buffer);
            let total = 0;
            for (let i = 0; i < len; i++) {
                const base = view.getUint32(ptr + i * 8, true);
                const n = view.getUint32(ptr + i * 8 + 4, true);
                const limit = Math.min(n, 1500 - output.length);
                if (limit > 0) output += new TextDecoder().decode(new Uint8Array(memory.buffer, base, limit));
                total += n;
            }
            view.setUint32(written, total, true);
            return 0;
        },
        proc_exit(code: number) { throw new Error("Rust test exited with status " + code); },
    };
    const instance = await WebAssembly.instantiate(wasm, { wasi_snapshot_preview1: wasi });
    memory = instance.exports.memory as WebAssembly.Memory;
    const initialize = instance.exports._initialize;
    if (typeof initialize === "function") initialize();
    const test = instance.exports[symbol];
    if (typeof test !== "function") throw new Error("Missing Rust test " + symbol);
    try {
        return test();
    } catch (error) {
        throw new Error(output.trim() || String(error));
    }
}
for (const [file, name] of cases) {
    if (!groups.has(file)) groups.set(file, suite("Ledger / " + file));
    const { it, expect } = groups.get(file)!;
    it(name.replaceAll("_", " "), async () => {
        expect(await runCase("pside_test:" + file + ":" + name)).toBeUndefined();
    });
}

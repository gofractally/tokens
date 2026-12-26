import fixtures from "./fixtures.json";
export function fixture(name: keyof typeof fixtures) {
    const value = fixtures[name];
    if (!value) throw Error("Missing query fixture " + name);
    return Uint8Array.from(atob(value), c => c.charCodeAt(0));
}
export const hex = (bytes: Uint8Array) =>
    Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");

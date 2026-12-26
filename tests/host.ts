import {active,session} from "./approve/host";
type Item = { block: number; pending: boolean; followed: boolean; answer: Uint8Array };
type Opened = { query: Uint8Array; onItem: (item: Item) => void; onEnd?: (error?: string) => void; stopped: boolean };
export const lib = {
    opened: [] as { query: Uint8Array; onItem: (item: { block: number; pending: boolean; followed: boolean; answer: Uint8Array }) => void; onEnd?: (error?: string) => void; stopped: boolean }[],
    sessions: new Set<() => void>(),
    unreachable: undefined as string | undefined,
};
export const clientPlugin = () => {
        if (active) return session.clientPlugin();
        if (lib.unreachable) throw new Error(lib.unreachable);
        return {
            live: (query: Uint8Array, onItem: (item: Item) => void, onEnd?: (error?: string) => void) => {
                if (lib.unreachable) throw new Error(lib.unreachable);
                const one: Opened = { query, onItem, onEnd, stopped: false };
                lib.opened.push(one);
                return () => void (one.stopped = true);
            },
            onSession: (handler: () => void) => {
                lib.sessions.add(handler);
                return () => void lib.sessions.delete(handler);
            },
        };
    };
export const { account, dock } = session;
export const proxyUrl = (service: string, path: string) => "/proxy/" + service + path;
export const brandingNotAsked = () => false;
export const useBranding = () => ({});
export const toast = {success: () => undefined, error: () => undefined};
export const window = {location: new URL("https://tokens.test.invalid/")};

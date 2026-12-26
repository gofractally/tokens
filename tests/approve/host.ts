// Test doubles from the approval suite, scoped to its own module instance.
import {clock, setTimeout, clearTimeout} from "../clock";
export const framed = () => true;
export const leaveTo = () => {};
export let active = false;
export let document: Document;
export let window: Window;
let epoch = 0;
export const performance = {now: () => clock.now()};
export const Date = {now: () => epoch + clock.now()};
export function begin(value: number, doc: unknown, win: unknown) {
    epoch = value;
    document = doc as Document;
    window = win as Window;
    active = true;
}
export function end() {
    active = false;
}
function every(ms: number, work: () => unknown) {
    const tick = () => { work(); id = setTimeout(tick, ms); };
    let id = setTimeout(tick, ms);
    return () => clearTimeout(id);
}
import type { Live } from "../../ui/src/lib/live";

type Opened = { name: string; variables: unknown; user: string | null; tell: () => void; state: Live<unknown>; retried: number; stopped: boolean };
export const WAITING: Live<unknown> = { data: undefined, error: undefined, block: 0, followed: false };
export const approval = {
    /** Every live query the page opened, in order. */
    opened: [] as { name: string; variables: unknown; user: string | null; tell: () => void; state: { data: unknown; error: string | undefined; block: number; followed: boolean }; retried: number; stopped: boolean }[],
    /** What each query holds when it is opened, by its name. */
    answers: {} as Record<string, unknown>,
    /** Every call the page made of the plugin, by any way: [method, ...]. */
    calls: [] as string[],
    /** Every other question the page asked (who the host is entered as, the session). */
    asked: [] as string[],
};

export const session = (() => {
    const state = { status: "ready", user: "alice" };
    const call = (method: string) => {
        approval.calls.push(method);
        return Promise.reject(new Error("no call is expected"));
    };
    return {
        clientPlugin: () => ({
            state: () => state,
            onState: (handler: (s: typeof state) => void) => (handler(state), () => {}),
            onSession: () => () => {},
            session: () => (approval.asked.push("session"), Promise.resolve({ accounts: ["alice"] })),
            call,
            callAs: (_user: string | null, method: string) => call(method),
            on: (event: string) => (approval.asked.push(`on ${event}`), () => {}),
        }),
        account: {
            refresh: () => (approval.asked.push("whoami"), Promise.resolve("alice")),
            switchTo: () => Promise.resolve(),
            callAs: (_user: string | null, _app: string, method: string) => call(method),
        },
        dock: {
            visible: () => true,
            onVisibility: () => () => {},
            // (The library's own: `work` every `ms` while the page is shown.)
            every: (ms: number, work: () => unknown) => {
                return every(ms, work);
            },
        },
    };
})();

export const watchLive = (name: string, _query: unknown, variables: unknown, user: string | null, tell: () => void) => {
        const one: Opened = {
            name,
            variables,
            user,
            tell,
            state: { data: approval.answers[name], error: undefined, block: 40, followed: true },
            retried: 0,
            stopped: false,
        };
        if (approval.answers[name] === undefined) one.state = WAITING;
        approval.opened.push(one);
        return { read: () => one.state, retry: () => void one.retried++, stop: () => void (one.stopped = true) };
    };

// Manual clock for a page's local timers only. Never replace browser globals.
type Event = { at: number; run: () => void };
const pending = new Map<number, Event>();
let next = 1;
let now = 0;
let fake = false;

export function setTimeout(run: () => void, delay = 0) {
    if (!fake) return globalThis.setTimeout(run, delay);
    const id = next++;
    pending.set(id, {at: now + delay, run});
    return id;
}
export function clearTimeout(id: number) {
    if (!fake) globalThis.clearTimeout(id);
    pending.delete(id);
}
function advanceTimersByTime(ms: number) {
    const end = now + ms;
    for (let i = 0; i < 10000; i++) {
        const first = Array.from(pending).sort((a,b) => a[1].at - b[1].at)[0];
        if (!first || first[1].at > end) {
            now = end;
            return;
        }
        now = first[1].at;
        pending.delete(first[0]);
        first[1].run();
    }
    throw Error("Too many timers");
}
export const clock = {
    now: () => now,
    useFakeTimers() { pending.clear(); fake = true; now = 0; },
    useRealTimers() { pending.clear(); fake = false; },
    advanceTimersByTime,
    async advanceTimersByTimeAsync(ms: number) {
        await Promise.resolve();
        advanceTimersByTime(ms);
        await Promise.resolve();
    },
};

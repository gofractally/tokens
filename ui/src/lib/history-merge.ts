// Putting a freshly read first page of history in front of what is
// already shown, without reading the later pages again.

/**
 * A page of a list read newest first. A page may say more of itself (the
 * block it was read at), which is kept.
 */
type Page = { items: { cursor: string }[]; next: string };
type Pages<P> = { pages: P[]; pageParams: string[] };

// Entries contain scalars only. A cursor identifies the transfer, not its
// current status, amount visibility or the availability of a sealed memo.
const unchanged = (a: object, b: object) =>
    Object.keys(a).length === Object.keys(b).length &&
    Object.entries(a).every(([key, value]) => value === Reflect.get(b, key));

export function mergeHead<P extends Page>(
    old: Pages<P> | undefined,
    fresh: P,
): Pages<P> {
    if (!old || old.pages.length === 0) {
        return { pages: [fresh], pageParams: [""] };
    }
    const known = new Set(
        old.pages.flatMap((page) => page.items.map((item) => item.cursor)),
    );
    const added = fresh.items.filter((item) => !known.has(item.cursor));
    const updates = new Map(fresh.items.map((item) => [item.cursor, item]));
    let changed = false;
    const pages = old.pages.map((page) => {
        let replaced = false;
        const items = page.items.map((item) => {
            const update = updates.get(item.cursor);
            if (!update || unchanged(item, update)) return item;
            replaced = changed = true;
            return update;
        });
        return replaced ? { ...page, items } : page;
    });
    if (!changed && added.length === 0) return old;
    // A whole page of entries nobody has seen, and more behind it: what is
    // shown no longer joins up with the newest, so it starts over.
    if (added.length === fresh.items.length && fresh.next !== "") {
        return { pages: [fresh], pageParams: [""] };
    }
    const [first, ...rest] = pages;
    return {
        // What the fresh page says of itself, with the entries joined and
        // the older page's way on to what follows it.
        pages: [
            { ...fresh, items: [...added, ...first.items], next: first.next },
            ...rest,
        ],
        pageParams: old.pageParams,
    };
}

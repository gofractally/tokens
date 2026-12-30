import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "../../vendor/zod.mjs";

import { type HistoryData, type HistoryVariables, historyQuery } from "../generated/history.pql";
import { needsDisclosure, paymentStatus } from "../lib/activity";
import { mergeHead } from "../lib/history-merge";
import { numbered } from "../lib/live";
import { camel } from "../lib/plugin";
import { type Activity, type ActivityPage, zActivityPage } from "../lib/schemas";

import { useLiveQueries, useLiveQuery } from "./use-live-query";
import { useNamedTokens } from "./use-tokens";

export const HISTORY_PAGE_SIZE = 25;

/** A page of a history, as the plugin answers a list to a CALL (the issuer's page). */
const zHistory = z.object({
    edges: z.array(z.object({ node: z.unknown(), cursor: z.string() })),
    pageInfo: z
        .object({ hasNextPage: z.boolean(), endCursor: z.string() })
        .passthrough(),
    block: z.number().int().default(0),
});

/** The page argument of a history read by a call: `first` entries after `after`. */
export const historyFrom = (first: number, after: string) => ({
    first,
    after: after || null,
    last: null,
    before: null,
});

/** A page of history a call answered, as the pages hold one. */
export const activityPageOf = (said: unknown) => {
    const answer = zHistory.parse(said);
    return zActivityPage.parse({
        items: answer.edges.map((edge) => ({
            ...(camel(edge.node) as object),
            cursor: edge.cursor,
        })),
        next: answer.pageInfo.hasNextPage ? answer.pageInfo.endCursor : "",
        block: answer.block,
    });
};

/**
 * A page of history a LIVE QUERY answered, as the pages hold one. An
 * entry's cursor is its NUMBER (the transfer's sequence number: a 64-bit
 * number, exact): held here as its decimal digits, which is what names an
 * entry in the list, and given back to the plugin as the number it is.
 */
export const activityPageOfAnswer = (
    page: NonNullable<HistoryData["history"]>,
    block: number,
    reveal = false,
): ActivityPage =>
    zActivityPage.parse({
        items: page.edges.map((edge) => ({
            ...(numbered(edge.node) as object),
            ...(!reveal && paymentStatus(edge.node.kind) ? { amount: "", memo: "", sentMemo: "" } : {}),
            cursor: edge.cursor.toString(),
        })),
        next: page.pageInfo.hasNextPage ? (page.pageInfo.endCursor?.toString() ?? "") : "",
        block,
    });

/**
 * What the plugin answers of EVERY transfer of a token, for its issuer:
 * a page of them, or `kept` false where the token keeps no record of its
 * transfers (which is a state of the token, not a failure: the page is
 * then empty and nothing was asked of the node).
 */
export const tokenHistoryOf = (said: unknown) => {
    const answer = z.object({ kept: z.boolean(), rows: z.unknown() }).parse(said);
    return { kept: answer.kept, ...activityPageOf(answer.rows) };
};

/** Only open pages with something to decrypt. mergeHead can keep more
 * than a page of entries as newer transactions push older ones down. */
export function detailRequests(pages: readonly ActivityPage[], token: number): HistoryVariables[] {
    const requests: HistoryVariables[] = [];
    let after: bigint | null = null;
    for (const page of pages) {
        for (let i = 0; i < page.items.length; i += HISTORY_PAGE_SIZE) {
            const batch = page.items.slice(i, i + HISTORY_PAGE_SIZE);
            if (batch.some(needsDisclosure))
                requests.push({ token, first: HISTORY_PAGE_SIZE, after, reveal: true });
            after = BigInt(batch[batch.length - 1].cursor);
        }
        if (page.next) after = BigInt(page.next);
    }
    return requests;
}

export const detailKey = (item: Activity) => `${item.tokenId}/${item.cursor}`;

/** Details are a temporary view. Never merge them into paginated history,
 * whose entries and cursors survive closing the sensitive queries. */
export function disclosedRow(row: Activity, details: ReadonlyMap<string, Activity>): Activity {
    if (!needsDisclosure(row)) return row;
    const opened = details.get(detailKey(row));
    if (!opened || opened.kind !== row.kind || opened.waitingTag !== row.waitingTag ||
        opened.fromHolder !== row.fromHolder || opened.toHolder !== row.toHolder ||
        opened.fromOwner !== row.fromOwner || opened.toOwner !== row.toOwner) return row;
    const privatePayment = !!paymentStatus(row.kind);
    return {
        ...row,
        amount: privatePayment ? opened.amount : row.amount,
        memo: privatePayment || row.memo === "Encrypted memo" ? opened.memo : row.memo,
        sentMemo: privatePayment || row.sentMemo === "Encrypted memo" ? opened.sentMemo : row.sentMemo,
    };
}

/**
 * The user's history, newest first; `tokenId` 0 is every token.
 *
 * THE NEWEST PAGE IS A LIVE QUERY: the plugin answers it again when a
 * movement that names the user was taken, and nothing here asks again.
 * What a newer entry pushed off that page stays in the list (the list a
 * person is reading does not lose its end): the view joins each answer to
 * what it shows (`mergeHead`, by each entry's number). "Load more" opens
 * the page after the last entry shown (by its number), which is one more
 * query. A payment's state may change on any of the pages.
 *
 * `enabled` false holds the first question back (the list that shows it
 * waits for its own first paint: see useAfterPaint).
 */
export const useHistory = (user: string, tokenId: number, enabled = true, reveal = false) => {
    const read = (data: HistoryData, block: number) =>
        data.user === user && data.history ? activityPageOfAnswer(data.history, block) : undefined;
    const head = useLiveQuery(
        "history",
        historyQuery,
        enabled && user !== "" ? { token: tokenId, first: HISTORY_PAGE_SIZE, after: null, reveal: false } : undefined,
        user,
        read,
    );

    // What is shown of the newest entries, and the cursors after which an
    // older page was asked for; both are this list's alone, and start over
    // with another account or token. Only the masked answer lives here.
    const of = `${user}/${tokenId}`;
    const [shown, setShown] = useState<{ of: string; first: ActivityPage | undefined; older: string[] }>({
        of,
        first: undefined,
        older: [],
    });
    const fresh = head.data;
    useEffect(() => {
        setShown((was) => {
            const now = was.of === of ? was : { of, first: undefined, older: [] };
            if (fresh === undefined) return now;
            if (now.first === undefined) return { ...now, first: fresh };
            const joined = mergeHead({ pages: [now.first], pageParams: [""] }, fresh).pages[0];
            if (joined === now.first) return now;
            // (A whole page nobody has seen, with more behind it: what was
            // shown no longer joins up with the newest, and starts over.)
            return joined === fresh ? { of, first: fresh, older: [] } : { ...now, first: joined };
        });
    }, [of, fresh]);
    const current = shown.of === of;
    const first = current ? shown.first : undefined;
    const older = useMemo(() => (current ? shown.older : []), [shown, current]);

    const asked = useMemo(
        () => older.map((after) => ({ token: tokenId, first: HISTORY_PAGE_SIZE, after: BigInt(after), reveal: false })),
        [older, tokenId],
    );
    const later = useLiveQueries("history", historyQuery, asked, user, read);

    const pages = useMemo(() => {
        if (first === undefined) return undefined;
        const all = [first];
        for (const page of later) {
            if (page === undefined) break;
            all.push(page);
        }
        return all;
    }, [first, later]);
    // An entry may be of a token the wallet no longer mentions: its name
    // is read (one query for all of them), and the list drawn again.
    useNamedTokens(useMemo(() => (pages ?? []).flatMap((p) => p.items.map((i) => i.tokenId)), [pages]));

    // Toggle only the sensitive subscriptions. The public page, its
    // pagination and row keys do not depend on the disclosure switch.
    const requests = enabled && reveal && pages && head.data && !head.error
        ? detailRequests(pages, tokenId) : [];
    const opened = useLiveQueries("history", historyQuery, requests, user,
        (data, block) => data.user === user && data.history ? activityPageOfAnswer(data.history, block, true) : undefined,
        true, null);
    const details = new Map<string, Activity>();
    for (const page of opened) {
        for (const item of page?.items ?? []) details.set(detailKey(item), item);
    }

    const last = pages?.[pages.length - 1];
    const loading = pages !== undefined && pages.length < 1 + older.length;
    const fetchNextPage = useCallback(() => {
        if (!last || last.next === "" || loading) return;
        const after = last.next;
        setShown((was) => (was.of === of ? { ...was, older: [...was.older, after] } : was));
    }, [last, loading, of]);

    return {
        data: pages ? { pages } : undefined,
        details,
        detailError: opened.includes(null),
        isPending: pages === undefined && !head.isError,
        isError: pages === undefined && head.isError,
        error: head.error,
        refetch: head.refetch,
        hasNextPage: !!last && last.next !== "",
        isFetchingNextPage: loading,
        fetchNextPage,
    };
};

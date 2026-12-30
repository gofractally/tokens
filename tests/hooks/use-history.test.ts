import { suite } from "../spec";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HistoryDays } from "../../ui/src/components/activity-list";
import { readNote, saveNote } from "../../ui/src/components/transfer-note";
import { account } from "../host";
const { describe, expect, it, beforeEach, afterEach } = suite("hooks/use-history");

import cases from "../../client-plugin/tests/view-cases.json";
import { zPluginToken } from "../../ui/src/lib/groups";
import { activityPageOfAnswer, detailKey, detailRequests, disclosedRow, tokenHistoryOf } from "../../ui/src/hooks/use-history";
import { activityRows, describeActivity, paymentStatus } from "../../ui/src/lib/activity";
import { mergeHead } from "../../ui/src/lib/history-merge";

const FIGURES = cases.figures as unknown as { row: { token: object } }[];

// What the plugin answers of every transfer of a token, for its issuer
// (`token_history`): `kept` and a page of rows.
const NONE = {
    edges: [],
    pageInfo: {
        hasNextPage: false,
        hasPreviousPage: false,
        startCursor: "",
        endCursor: "",
    },
    block: 0,
};
const ROW = {
    kind: "transferred",
    token_id: 7,
    from_holder: "alice",
    from_owner: "alice",
    from_kind: 0,
    to_holder: "bob",
    to_owner: "bob",
    to_kind: 0,
    effect: "neither",
    amount: "5.00",
    memo: "",
    waiting_tag: "0",
    sent_memo: "",
    by: "alice",
    time: "2026-12-18T00:00:00Z",
};

describe("confidential transfers in the activity list", () => {
    const tag = 18000000000000000001n;
    const answer = (kind: string, memo = "book order") => ({
        edges: [{
            cursor: tag,
            node: {
                kind, tokenId: 7, fromHolder: "alice", fromOwner: "alice", fromKind: 0,
                toHolder: "bob", toOwner: "bob", toKind: 0, effect: "outgoing",
                amount: "54.30", memo, sentMemo: "", waitingTag: tag, time: ROW.time, by: "alice",
            },
        }],
        pageInfo: { hasNextPage: true, endCursor: tag },
    });
    const page = (kind: string, reveal = false) => activityPageOfAnswer(answer(kind), 31, reveal);

    it("holds neither private amount nor memo until this view requests them", () => {
        const privatePage = page("private-pending");
        expect(privatePage.items[0]).toMatchObject({
            waitingTag: tag.toString(), amount: "", memo: "", sentMemo: "",
        });
        expect(privatePage.next).toBe(tag.toString());
        expect(page("private-pending", true).items[0]).toMatchObject({ amount: "54.30", memo: "book order" });
        expect(page("transferred").items[0]).toMatchObject({ amount: "54.30", memo: "book order" });
        expect(activityPageOfAnswer(answer("transferred", "Encrypted memo"), 31).items[0].memo).toBe("Encrypted memo");
    });

    it("renders the status without leaking hidden amounts or memos into the page", () => {
        const item = page("private-pending", true).items[0];
        const draw = (reveal: boolean, amount = item.amount) => renderToStaticMarkup(createElement(HistoryDays, {
            user: "alice", tokenId: 7, reveal, items: [{ ...item, amount, sentMemo: "delivery date" }],
        }));
        const hidden = draw(false);
        expect(hidden).toContain("Pending");
        expect(hidden).toContain("Private transfer to bob");
        expect(hidden).toContain("Amount hidden");
        expect(hidden).not.toContain("54.30");
        expect(hidden).not.toContain("book order");
        expect(hidden).not.toContain("delivery date");
        expect(draw(true)).toContain("−54.30");
        expect(draw(true)).toContain("book order");
        expect(draw(true, "")).toContain("Unavailable");
    });

    it("keeps a masked row in place during disclosure and drops the overlay synchronously on hide", () => {
        const masked = page("private-accepted").items[0];
        const shown = page("private-accepted", true).items[0];
        const details = new Map([[detailKey(shown), shown]]);
        const draw = (reveal: boolean, ready: boolean) => renderToStaticMarkup(createElement(HistoryDays, {
            user: "alice", tokenId: 7, reveal, items: [masked], details: ready ? details : new Map(),
        }));
        for (const html of [draw(true, false), draw(false, true)]) {
            expect(html).toContain("Amount hidden");
            expect(html).toContain("Accepted");
            expect(html).not.toContain("Unavailable");
            expect(html).not.toContain("54.30");
            expect(html).not.toContain("book order");
        }
        expect(draw(true, true)).toContain("54.30");
        expect(draw(true, true)).toContain("book order");
        expect(masked).toMatchObject({ amount: "", memo: "" });
    });

    it("keeps the public status and only overlays the matching token, transfer and peer", () => {
        const masked = page("private-accepted").items[0];
        const opened = page("private-accepted", true).items[0];
        for (const differences of [{ tokenId: 8 }, { cursor: "9" }, { waitingTag: "8" },
            { kind: "private-pending" }, { fromHolder: "bob" }, { toOwner: "carol" }]) {
            const other = { ...opened, ...differences };
            expect(disclosedRow(masked, new Map([[detailKey(other), other]]))).toBe(masked);
        }
        const row = { ...masked, kind: "transferred", memo: "Encrypted memo", sentMemo: "Encrypted memo", amount: "2.00" };
        const detail = { ...row, amount: "99.00", memo: "memo", sentMemo: "sender" };
        expect(disclosedRow(row, new Map([[detailKey(row), detail]]))).toMatchObject({
            memo: "memo", sentMemo: "sender", amount: "2.00",
        });
        expect(row.memo).toBe("Encrypted memo");
    });

    it("opens only the pages needing details, preserving 64-bit pagination and live overflow", () => {
        const ordinary = page("transferred");
        const payment = page("private-pending");
        const redacted = activityPageOfAnswer(answer("transferred", "Encrypted memo"), 42);
        expect(detailRequests([ordinary], 7)).toEqual([]);
        expect(detailRequests([ordinary, payment], 7)).toEqual([
            { token: 7, first: 25, after: tag, reveal: true },
        ]);
        const items = Array.from({ length: 26 }, (_, i) => ({
            ...redacted.items[0], cursor: (tag - BigInt(i)).toString(),
        }));
        expect(detailRequests([{ ...redacted, items }], 0)).toEqual([
            { token: 0, first: 25, after: null, reveal: true },
            { token: 0, first: 25, after: tag - 24n, reveal: true },
        ]);
    });

    it("names the peer for both parties and labels every private state", () => {
        const item = page("private-accepted").items[0];
        expect(describeActivity(item, "alice")).toEqual({ title: "Private transfer to bob", effect: "out" });
        expect(describeActivity({ ...item, effect: "incoming" }, "bob")).toEqual({
            title: "Private transfer from alice", effect: "in",
        });
        for (const status of ["Pending", "Accepted", "Declined", "Canceled", "Reclaimed"]) {
            expect(paymentStatus("private-" + status.toLowerCase())).toBe(status);
        }
    });

    it("updates a transfer in place on re-answer even with no new cursor", () => {
        const older = page("private-pending", true);
        const accepted = page("private-accepted", true);
        const merged = mergeHead({ pages: [older], pageParams: [""] }, accepted);
        expect(merged.pages).toEqual([accepted]);
        expect(merged.pages[0].items).toHaveLength(1);
        const noMemo = activityPageOfAnswer(answer("private-accepted", "Memo unavailable"), 32, true);
        expect(mergeHead(merged, noMemo).pages[0].items[0].memo).toBe("Memo unavailable");
    });

    it("keeps only the latest status across pages without confusing public or other-token tags", () => {
        const pending = page("private-pending").items[0];
        const declined = { ...pending, cursor: "3", kind: "private-declined" };
        const reclaimed = { ...pending, cursor: "4", kind: "private-reclaimed" };
        const publicRow = { ...pending, cursor: "5", kind: "transferred" };
        const other = { ...pending, cursor: "6", tokenId: 8 };
        expect(activityRows([pending, declined, reclaimed, publicRow, other])).toEqual([reclaimed, publicRow, other]);
        expect(activityRows([reclaimed, declined, pending])).toEqual([reclaimed]);
    });

    it("shows the public amount once for each move between balances", () => {
        const deposit = page("private-deposit").items[0];
        const withdrawal = page("private-withdrawal").items[0];
        const staging = page("private-internal").items[0];
        expect(activityRows([staging, deposit, withdrawal, staging])).toEqual([deposit, withdrawal]);
        expect(deposit.amount).toBe("54.30");
        expect(withdrawal.amount).toBe("54.30");
        expect(describeActivity(deposit, "alice").title).toBe("Moved to confidential balance");
        expect(describeActivity(withdrawal, "alice").title).toBe("Moved to public balance");
    });
});

describe("private transfer annotations", () => {
    const original = account.callAs;
    const target = { user: "alice", token: 7, cursor: "18000000000000000001" };
    const calls: unknown[][] = [];
    let result: unknown;
    beforeEach(() => {
        calls.length = 0;
        result = undefined;
        account.callAs = async (...args: unknown[]) => {
            calls.push(args);
            if (result instanceof Error) throw result;
            return result;
        };
    });
    afterEach(() => { account.callAs = original; });

    it("offers a separate private note on each row without opening a note or prompting at render", () => {
        const item = tokenHistoryOf({
            kept: true,
            rows: { ...NONE, edges: [{ node: { ...ROW, memo: "sender memo" }, cursor: "19" }] },
        }).items[0];
        const html = renderToStaticMarkup(createElement(HistoryDays, {
            user: "alice", tokenId: 7, reveal: false,
            items: [item, { ...item, kind: "private-pending", cursor: "18" }],
        }));
        expect(html.match(/data-testid="transfer-note"/g)).toHaveLength(2);
        expect(html).toContain("Private note");
        expect(html).toContain("sender memo");
        expect(html).not.toContain("textarea");
        expect(calls).toHaveLength(0);
    });

    it("uses the account on screen and the exact sequence, reads again on reopen and clears with an empty string", async () => {
        result = "";
        expect(await readNote(target)).toBe("");
        result = true;
        expect(await saveNote(target, "ordered")).toBe(true);
        result = "edited elsewhere";
        expect(await readNote(target)).toBe("edited elsewhere");
        result = true;
        expect(await saveNote(target, "")).toBe(true);
        const args = { token: 7, seq: target.cursor };
        expect(calls).toEqual([
            ["alice", "tokens", "transfer_note", args],
            ["alice", "tokens", "set_transfer_note", { ...args, note: "ordered" }],
            ["alice", "tokens", "transfer_note", args],
            ["alice", "tokens", "set_transfer_note", { ...args, note: "" }],
        ]);
    });

    it("enforces 1024 UTF-8 bytes and never truncates or falls back to sending a memo", async () => {
        result = true;
        const exact = "🍎".repeat(256);
        expect(await saveNote({ ...target, cursor: "6" }, exact)).toBe(true);
        expect(await saveNote(target, exact + "x")).toBe(false);
        expect(await saveNote(target, "a\0b")).toBe(false);
        expect(calls).toEqual([["alice", "tokens", "set_transfer_note", { token: 7, seq: 6, note: exact }]]);
    });

    it("keeps an unavailable note distinct from an empty one and drops plugin error details", async () => {
        result = new Error("private plugin details");
        expect(await readNote(target)).toBeNull();
        expect(await saveNote(target, "draft")).toBe(false);
        result = false;
        expect(await readNote(target)).toBeNull();
        expect(await saveNote(target, "")).toBe(false);
        result = "x".repeat(1025);
        expect(await readNote(target)).toBeNull();
    });
});

describe("the record of every transfer of a token, for its issuer", () => {
    it("is no record, and no failure, where the token keeps none", () => {
        const said = tokenHistoryOf({ kept: false, rows: NONE });
        expect(said.kept).toBe(false);
        expect(said.items).toEqual([]);
        expect(said.next).toBe("");
    });

    it("is the page of transfers where the token keeps one", () => {
        const said = tokenHistoryOf({
            kept: true,
            rows: {
                ...NONE,
                edges: [{ node: ROW, cursor: "9" }],
                pageInfo: { ...NONE.pageInfo, hasNextPage: true, endCursor: "9" },
                block: 40,
            },
        });
        expect(said.kept).toBe(true);
        expect(said.items.map((item) => [item.cursor, item.toHolder, item.amount])).toEqual([["9", "bob", "5.00"]]);
        expect(said.next).toBe("9");
        expect(said.block).toBe(40);
    });

    it("is refused where the plugin does not say whether a record is kept", () => {
        expect(() => tokenHistoryOf(NONE)).toThrow();
    });

    it("a token says whether it keeps one, as the plugin wrote it", () => {
        const token = { ...FIGURES[0].row.token, icon: "" };
        expect(zPluginToken.parse({ ...token, keeps_history: true }).keepsHistory).toBe(true);
        expect(zPluginToken.parse({ ...token, keeps_history: false }).keepsHistory).toBe(false);
        const without: Record<string, unknown> = { ...token };
        delete without.keeps_history;
        expect(() => zPluginToken.parse(without)).toThrow();
    });
});

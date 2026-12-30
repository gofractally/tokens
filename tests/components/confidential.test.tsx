import { renderToStaticMarkup } from "react-dom/server";
import { account } from "../host";
import { suite } from "../spec";
import { type Balance, type Intent, paymentRoute, submit, transferFor, transfers } from "../../ui/src/lib/confidential";
import { MemoField } from "../../ui/src/components/memo-field";
import { SendSource } from "../../ui/src/components/send-balances";
import { supportsConfidential } from "../../ui/src/lib/issuer";
import Confidential, { Funds, Payments } from "../../ui/src/components/confidential";

const { afterEach, beforeEach, describe, expect, it } = suite("components/confidential");
const original = account.callAs;
const calls: unknown[][] = [];
let reply: unknown;
beforeEach(() => {
    calls.length = 0;
    reply = undefined;
    Object.assign(account, {
        callAs: async (...args: unknown[]) => {
            calls.push(args);
            if (reply instanceof Error) throw reply;
            return reply;
        },
    });
});
afterEach(() => { account.callAs = original; });

const sample = { user: "alice", token: 7, name: "alice.gold", showPrivate: false, onShowPrivateChange: () => {} };
const id = 18446744073709551615n;
const payment = { id, other: "bob", amount: "4.35", valid: true };
const funds: Balance = {
    enabled: true,
    amount: "7654.32",
    incoming: [payment],
    outgoing: [{ ...payment, id: 2n, other: "carol" }],
    returns: [{ ...payment, id: 3n, other: "doug" }],
};

const draw = (balance: Balance, busy = false) =>
    renderToStaticMarkup(<>
        <Funds {...sample} balance={balance} busy={busy} act={() => {}} />
        <Payments held="for" balance={balance} busy={busy} act={() => {}} />
        <Payments held="by" balance={balance} busy={busy} act={() => {}} />
    </>);

describe("the confidential balance", () => {
    it("offers registration only on compatible token policies", () => {
        const token = {
            unrecallable: true, unfreezable: true, uncancellable: true,
            cancelled: 0, issuerSeesAll: false, mayProxy: 0,
        };
        expect(supportsConfidential(token)).toBe(true);
        for (const conflict of [
            { unrecallable: false }, { unfreezable: false }, { uncancellable: false },
            { cancelled: 1 }, { issuerSeesAll: true }, { mayProxy: 1 },
        ]) {
            expect(supportsConfidential({ ...token, ...conflict })).toBe(false);
        }
    });

    it("starts hidden and does not touch the client until it is opened", () => {
        const page = renderToStaticMarkup(<Confidential {...sample} />);
        expect(page).toContain('aria-expanded="false"');
        expect(page).toContain("Show");
        expect(page).not.toContain("Private Send");
        expect(calls).toHaveLength(0);
    });

    it("explains disclosure and fuel before registration, without offering to spend", () => {
        const page = draw({ ...funds, enabled: false });
        expect(page).toContain("Enable confidential transfers");
        expect(page).toContain("The host can see both accounts");
        expect(page).toContain("more fuel");
        expect(page).not.toContain("Move out");
        expect(page).not.toContain("7,654.32");
        expect(page).not.toContain("@bob");
    });

    it("shows the precise available balance separately from waiting payments", () => {
        const page = draw(funds);
        expect(page).toContain("7,654.32 alice.gold");
        for (const word of ["Private Send", "Move in", "Move out"]) {
            expect(page).not.toContain(`>${word}</button>`);
        }
        for (const word of ["Accept", "Decline", "Cancel payment", "Reclaim"]) {
            expect(page).toContain(`>${word}</button>`);
        }
        for (const who of ["bob", "carol", "doug"]) {
            expect(page).toContain(`data-name="true">@${who}</b>`);
        }
        expect(page).not.toContain("href=");
        expect(draw(funds, true).match(/disabled=""/g)).toHaveLength(4);
    });

    it("can decline an unreadable envelope but cannot credit an unverified amount", () => {
        const page = draw({ ...funds, incoming: [{ ...payment, valid: false }], outgoing: [], returns: [] });
        expect(page).not.toContain("4.35");
        expect(page).toContain("Couldn’t verify");
        expect(page).toMatch(/disabled=""[^>]*>Accept<\/button>/);
        expect(page).not.toMatch(/disabled=""[^>]*>Decline<\/button>/);
    });
});

describe("one send form", () => {
    it("names the selected memo visibility beside the field and explains disclosure only when public", () => {
        for (const isPublic of [false, true]) {
            const html = renderToStaticMarkup(<MemoField id="send-memo" value="test" onChange={() => {}}
                visibility={{ isPublic, onChange: () => {} }} />);
            expect(html).toContain('aria-label="Memo visibility"');
            expect(html).toContain("Encrypted");
            expect(html).toContain("Public");
            expect(html).not.toContain("Public memo");
            expect(html.match(/checked=""/g)).toHaveLength(1);
            expect(html).toContain(isPublic ? 'checked="" value="public"' : 'checked="" value="encrypted"');
            expect(html.includes("The host and receiver can read this memo.")).toBe(isPublic);
        }
        for (const kind of ["deposit", "withdraw"] as const) {
            expect(transfers[kind].note).toContain("The host can see the amount moved.");
            expect(transfers[kind].note).not.toContain("Anyone");
        }
    });

    it("routes by the two addresses and preserves the recipient when privacy changes", () => {
        for (const [from, target, to, expected] of [
            [false, "bob", false, "public"], [false, "alice", true, "deposit"],
            [true, "alice", false, "withdraw"], [true, "bob", true, "send"],
        ] as const) {
            const route = paymentRoute("alice", target, from);
            expect(route.kind).toBe(expected);
            expect(route.recipient).toBe(target);
            expect(route.to.confidential).toBe(to);
            expect(transfers[expected]).toMatchObject({ privateSource: from, privateTarget: to });
        }
    });

    it("a pasted private address fixes the source and resolves to the exact account", () => {
        const route = paymentRoute("alice", "private:bob", false);
        expect(route).toMatchObject({ recipient: "bob", marked: true, kind: "send" });
        expect(route.to).toEqual({ trustee: "bob", beneficiary: "bob", kind: 0, tag: "0", confidential: true });
        const html = renderToStaticMarkup(<SendSource account="alice" confidential={route.from.confidential}
            fixed={route.marked} change={() => {}} />);
        expect(html).toContain('id="send-source"');
        expect(html).toContain('disabled=""');
        expect(html).toMatch(/value="confidential" selected=""/);
        expect(paymentRoute("alice", "private:alice", true).kind).toBe("deposit");
    });

    it("refuses cross-account conversions and never folds escrow addresses into an ordinary balance", () => {
        const { from, to } = paymentRoute("alice", "bob", true);
        expect(transferFor(from, from)).toBe(undefined);
        expect(transferFor(from, { ...to, confidential: false })).toBe(undefined);
        expect(transferFor({ ...from, confidential: false }, to)).toBe(undefined);
        for (const change of [{ kind: 16 }, { tag: "1" }, { beneficiary: "carol" }]) {
            expect(transferFor({ ...from, ...change }, to)).toBe(undefined);
            expect(transferFor(from, { ...to, ...change })).toBe(undefined);
        }
    });

    it("puts each waiting payment in the right custody group", () => {
        const rows = (held: "by" | "for") => renderToStaticMarkup(
            <Payments held={held} balance={funds} busy={false} act={() => {}} />,
        );
        expect(rows("for")).toContain("@bob");
        expect(rows("for")).not.toContain("@carol");
        expect(rows("by")).not.toContain("@bob");
        expect(rows("by")).toContain("@carol");
        expect(rows("by")).toContain("@doug");
    });

    it("explains a missing memo key without silently sending in public", async () => {
        reply = new Error("The recipient has no encryption key. Remove the memo or explicitly mark it public.");
        const result = await submit("alice", 7, { kind: "public", to: "bob", amount: "1.00", requireAck: false, memo: "Order details" });
        expect(result.ok).toBe(false);
        expect(result.message).toContain("no encryption key");
        expect(result.message).not.toContain("Order details");
        expect(calls).toHaveLength(1);
        expect(calls[0][2]).toBe("send");
    });
    it("passes the empty memo and its default visibility on public transfers", async () => {
        reply = { transaction: "public-tx" };
        const result = await submit("alice", 7, { kind: "public", to: "bob", amount: "1.00", requireAck: true });
        expect(result.ok).toBe(true);
        expect(calls).toEqual([["alice", "tokens", "send", {
            token: 7, to: "bob", amount: "1.00", memo: "", require_ack: true, public_memo: false,
        }]]);
    });
    for (const [move, method, fields] of [
        [{ kind: "public", to: "bob", requireAck: true }, "send", { to: "bob", require_ack: true }],
        [{ kind: "send", to: "bob" }, "ct_send", { to: "bob" }],
        [{ kind: "deposit" }, "ct_deposit", {}],
        [{ kind: "withdraw" }, "ct_withdraw", {}],
    ] as const) {
        it(`encrypts by default and requires an explicit public memo for ${method}`, async () => {
            const memo = "Lunch";
            const amount = "1.00";
            reply = { transaction: "applied" };
            const args = { token: 7, amount, memo, ...fields };
            for (const publicMemo of [undefined, true]) {
                const result = await submit("alice", 7, { ...move, amount, memo, publicMemo });
                expect(result.ok).toBe(true);
                expect(result.message).not.toContain(memo);
            }
            expect(calls).toEqual([
                ["alice", "tokens", method, { ...args, public_memo: false }],
                ["alice", "tokens", method, { ...args, public_memo: true }],
            ]);
        });
        it(`does not publish or log a memo if ${method} fails`, async () => {
            const memo = "Lunch";
            reply = new Error("Encryption failed for " + memo);
            const result = await submit("alice", 7, { ...move, amount: "1.00", memo });
            expect(result.ok).toBe(false);
            expect(result.message).not.toContain(memo);
            expect(calls).toHaveLength(1);
            expect(calls[0][2]).toBe(method);
        });
    }
});

describe("receiving key registration", () => {
    for (const [why, error, help] of [
        ["locked Vault", Object.assign(new Error("secret"), { code: "key-needed" }), "Unlock your Vault"],
        ["expired session", new Error("vault-apart: your keys are not set up on this page yet secret"), "Sign in to Home"],
        ["role", new Error("host: sealed_run_shared: Keys are not available while acting as secret"), "your own account"],
        ["missing module", new Error("refused: the node did not give tokens's sealed module (503) secret"), "Reload Tokens"],
        ["unavailable verifier", new Error("install VerifyRange secret"), "doesn’t support"],
        ["fuel", new Error("insufficient fuel secret"), "Check Fuel"],
        ["account switch", Object.assign(new Error("secret"), { name: "AccountChangedError" }), "account changed"],
    ] as const) {
        it("gives safe guidance for " + why, async () => {
            reply = error;
            const result = await submit("alice", 7, { kind: "enable" });
            expect(result.ok).toBe(false);
            expect(result.message).toContain(help);
            expect(result.message).not.toContain("secret");
            expect(result.checkRegistration).toBe(undefined);
            expect(calls).toEqual([["alice", "tokens", "ct_enable", { token: 7 }]]);
        });
    }

    it("requests a read after an ambiguous receipt or duplicate, never a second write", async () => {
        for (const problem of [undefined, {}, { transaction: false, block: 5 }, { transaction: "", block: -1 },
            new Error("unknown-outcome: secret"), new Error("already enabled secret")]) {
            reply = problem;
            calls.length = 0;
            const result = await submit("alice", 7, { kind: "enable" });
            expect(result).toMatchObject({ ok: false, checkRegistration: true });
            expect(result.message).not.toContain("secret");
            expect(result.message).not.toContain("waiting payments");
            expect(calls).toEqual([["alice", "tokens", "ct_enable", { token: 7 }]]);
        }
    });
});

describe("private intents", () => {
    const actions: [Intent, object][] = [
        [{ kind: "enable" }, { token: 7 }],
        [{ kind: "deposit", amount: "1.10" }, { token: 7, amount: "1.10", memo: "", public_memo: false }],
        [{ kind: "withdraw", amount: "8.70" }, { token: 7, amount: "8.70", memo: "", public_memo: false }],
        [{ kind: "send", to: "bob", amount: "4.35" }, { token: 7, to: "bob", amount: "4.35", memo: "", public_memo: false }],
        [{ kind: "accept", id }, { token: 7, id: id.toString() }],
        [{ kind: "decline", id }, { token: 7, id: id.toString() }],
        [{ kind: "cancel", id: 3n }, { token: 7, id: 3 }],
        [{ kind: "reclaim", id }, { token: 7, id: id.toString() }],
    ];
    for (const [intent, args] of actions) {
        it(`sends ${intent.kind} to this wallet bound to the account shown`, async () => {
            reply = { transaction: "ok", block: 96, text: "sensitive receipt" };
            const result = await submit("alice", 7, intent);
            expect(result.ok).toBe(true);
            expect(result.message).not.toContain("sensitive");
            expect(calls).toEqual([["alice", "tokens", `ct_${intent.kind}`, args]]);
        });
    }

    it("never echoes the amount or retries as a public transfer on failure", async () => {
        reply = new Error("4.35 could not be sent");
        const result = await submit("alice", 7, { kind: "send", to: "bob", amount: "4.35" });
        expect(result.ok).toBe(false);
        expect(result.message).not.toContain("4.35");
        expect(calls).toHaveLength(1);
        expect(calls[0][2]).toBe("ct_send");
    });

    it("accepts a browser receipt with the applied block and no transaction id", async () => {
        reply = { transaction: "", block: 5205 };
        expect((await submit("alice", 7, { kind: "enable" })).ok).toBe(true);
    });

    it("treats an empty receipt without an applied block as unconfirmed", async () => {
        reply = { transaction: "", block: 0 };
        expect((await submit("alice", 7, { kind: "enable" })).ok).toBe(false);
    });

    it("requires an applied transaction receipt", async () => {
        const result = await submit("alice", 7, { kind: "accept", id });
        expect(result.ok).toBe(false);
        expect(calls).toHaveLength(1);
    });

    it("explains when the recipient needs to opt in", async () => {
        reply = new Error("This recipient has not enabled confidential transfers.");
        const result = await submit("alice", 7, { kind: "send", to: "bob", amount: "4.35" });
        expect(result.ok).toBe(false);
        expect(result.message).toContain("enable confidential transfers");
        expect(calls).toHaveLength(1);
    });

    it("does not retry as another account", async () => {
        reply = Object.assign(new Error(), { name: "AccountChangedError" });
        const result = await submit("alice", 7, { kind: "send", to: "bob", amount: "4.35" });
        expect(result.ok).toBe(false);
        expect(result.message).toContain("account changed");
        expect(calls).toHaveLength(1);
    });
});

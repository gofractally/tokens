import type { ConfidentialData } from "../generated/confidential.pql";
import { tagArg } from "./addresses";
import { type AddressArg, commands, give, isAccountChanged, ownAddress } from "./commands";
import { privateAccount } from "./request-link";
import { callWalletAs } from "./plugin";

export type Balance = NonNullable<ConfidentialData["confidential"]>;
export type Payment = Balance["incoming"][number];
export type Settle = "accept" | "decline" | "cancel" | "reclaim";
/** Changing balances moves the user's own funds. Only equal balance
 * types can pay a different account. None of this form belongs in a URL. */
export const transfers = {
    public: {
        label: "Send",
        note: "The host can see both accounts and the amount.",
        privateSource: false,
        privateTarget: false,
    },
    send: {
        label: "Private Send",
        note: "The amount stays private. The host can see both accounts.",
        privateSource: true,
        privateTarget: true,
    },
    deposit: {
        label: "Move in",
        note: "Move tokens from your public balance to your confidential balance. The host can see the amount moved.",
        privateSource: false,
        privateTarget: true,
    },
    withdraw: {
        label: "Move out",
        note: "Move tokens from your confidential balance to your public balance. The host can see the amount moved.",
        privateSource: true,
        privateTarget: false,
    },
};
export type Transfer = keyof typeof transfers;
// Confidentiality belongs to the wallet endpoint. The ledger's kind/tag
// space belongs to issuers and trustees, including in an account's own name.
// Never strip a trustee, beneficiary, kind or tag to fit a different route.
export type WalletAddress = AddressArg & { confidential: boolean };

export function transferFor(from: WalletAddress, to: WalletAddress): Transfer | undefined {
    for (const address of [from, to]) {
        if (address.kind !== 0 || address.tag !== "0" || address.trustee !== address.beneficiary) return undefined;
    }
    const self = from.trustee === to.trustee;
    if (from.confidential === to.confidential)
        return self ? undefined : from.confidential ? "send" : "public";
    return self ? from.confidential ? "withdraw" : "deposit" : undefined;
}

/** A contact receives the same kind of funds. Choosing yourself moves
 * between your balances. A marked destination can only receive privately. */
export function paymentRoute(user: string, typed: string, usePrivate: boolean) {
    const marked = privateAccount(typed);
    const recipient = marked ?? typed;
    const self = recipient === user;
    const source = marked ? !self : usePrivate;
    const from = { ...ownAddress(user), confidential: source };
    const to = { ...ownAddress(recipient), confidential: self ? !source : source };
    return { from, to, recipient, self, marked: marked !== undefined, kind: transferFor(from, to) };
}

type Move = { amount: string; memo?: string; publicMemo?: boolean };
export type Intent =
    | { kind: "enable" }
    | ({ kind: "public"; to: string; requireAck: boolean } & Move)
    | ({ kind: "send"; to: string } & Move)
    | ({ kind: "deposit" | "withdraw" } & Move)
    | { kind: Settle; id: Payment["id"] };

export const complete = {
    enable: "Confidential transfers are on.",
    deposit: "Moved to your confidential balance.",
    withdraw: "Moved to your public balance.",
    public: "Sent",
    send: "Payment sent.",
    accept: "Added to your confidential balance.",
    decline: "Payment declined.",
    cancel: "Payment canceled.",
    reclaim: "Returned to your confidential balance.",
};

const safeReasons = new Map([
    ["The account changed. Nothing was sent.", "Your account changed. Nothing was sent."],
    ["Could not encrypt this memo. Nothing was sent.", "Couldn’t encrypt the memo. Nothing was sent."],
    ["Encrypted memos unavailable. Nothing was sent.", "Encrypted memos are unavailable. Nothing was sent."],
    ["This label is reserved for encrypted memos.", "Choose a different memo. This label is reserved for encrypted memos."],
    ["The recipient’s encryption key changed. Review it before sending.", "The recipient’s encryption key changed. Review it before sending."],
    ["The recipient has no encryption key. Remove the memo or explicitly mark it public.", "The recipient has no encryption key. Remove the memo or choose Public to send it unencrypted."],
    ["This recipient has not enabled confidential transfers.", "This recipient needs to enable confidential transfers first."],
    ["Choose a different account.", "Choose a different recipient account."],
    ["Check the amount and your confidential balance.", "Check the amount and your confidential balance."],
    ["This payment is unavailable or unreadable.", "This payment is no longer available or couldn’t be verified."],
    ["Unlock the Vault used to enable this balance.", "Unlock the Vault used to enable this balance."],
    ["Cannot verify the encrypted balance.", "Vault couldn’t verify this balance. No funds were sent."],
    ["Could not prepare the confidential transfer proof.", "Vault couldn’t prepare the proof. No funds were sent."],
    ["insufficient private balance", "Your confidential balance is too low."],
    ["Payment missing or unreadable.", "This payment is no longer available or couldn’t be verified."],
    ["Unlock the original wallet to read these funds.", "Unlock your original wallet to read these funds."],
]);

// The host may return a ClientPluginError code or carry the Vault failure
// in the plugin error text. Never echo raw plugin errors, module hashes,
// amounts, or the contents of an encrypted message in a notice.
export function vaultProblem(error: unknown): string | undefined {
    const code = (error as { code?: unknown } | null)?.code;
    const message = error instanceof Error ? error.message : "";
    if (code === "key-needed" || code === "locked" || /vault-locked:|your vault is (locked|not on this device)/i.test(message))
        return "Unlock your Vault with your passkey in Home, then try again.";
    if (/this browser keeps your vault apart/i.test(message))
        return "This browser can’t access your Vault here. Open Tokens in the browser profile where you set up your Vault.";
    if (code === "not-entered" || code === "session-ended" || /vault-apart:|keys are not set up on this page|not-signed-in:/i.test(message))
        return "Sign in to Home again with your passkey so Tokens can use your Vault.";
    if (/keys are not available while acting as/i.test(message))
        return "Switch from the role to your own account in Home to use your Vault.";
    if (/sealed_run(?:_shared)?:.*(not the build|not a sealed module)|invalid confidential balance response from vault/i.test(message))
        return "Vault couldn’t verify the confidential transfer module. Reload Tokens to get the current version.";
    if (/sealed_run(?:_shared)?:|sealed module|the vault could not be asked|no such method.*sealed_run/i.test(message))
        return "Tokens couldn’t run the confidential transfer module in Vault. Reload Tokens and check your connection.";
    return undefined;
}

export type Outcome = { ok: boolean; message: string; checkRegistration?: boolean };

function registrationFailure(error?: unknown): Outcome {
    const message = error instanceof Error ? error.message : "";
    if (/already enabled/i.test(message))
        return { ok: false, checkRegistration: true, message: "This token already has a receiving key. Check its status to open the balance." };
    if (/install VerifyRange|unknown token|token must permanently disable/i.test(message))
        return { ok: false, message: "This token or network doesn’t support confidential transfers." };
    if (/invalid receive key|invalid Vault seed capsule size/i.test(message))
        return { ok: false, message: "The network rejected the receiving key. Reload Tokens to get the current version." };
    if (/insufficient fuel|not enough fuel|out of fuel/i.test(message))
        return { ok: false, message: "There isn’t enough fuel to register a receiving key. Check Fuel in Home." };
    return {
        ok: false, checkRegistration: true,
        message: "Receiving key registration wasn’t confirmed. Check its status before trying again. Registration doesn’t move any tokens.",
    };
}

const unconfirmed = "Couldn’t confirm this transaction. Check your balances and waiting payments before trying again.";

// Keep transfer drafts and plaintext memos out of the mutation cache.
// Every command is bound to the displayed user. An encrypted memo never
// falls back to a method that would publish it.
function dispatch(user: string, token: number, intent: Intent) {
    if (intent.kind === "public") {
        const { to, amount, requireAck, memo, publicMemo } = intent;
        return give(user, commands.send, [token, to, amount, memo ?? "", requireAck, publicMemo === true]);
    }
    const method = `ct_${intent.kind}`;
    if ("id" in intent) return callWalletAs(user, method, { token, id: tagArg(intent.id.toString()) });
    if (intent.kind === "enable") return callWalletAs(user, method, { token });
    return callWalletAs(user, method, {
        token,
        ...(intent.kind === "send" ? { to: intent.to } : {}),
        amount: intent.amount,
        memo: intent.memo ?? "",
        public_memo: intent.publicMemo === true,
    });
}

export async function submit(user: string, token: number, intent: Intent): Promise<Outcome> {
    try {
        const receipt = await dispatch(user, token, intent) as { transaction?: unknown; block?: unknown } | null;
        // The browser Vault returns the applied block with an empty transaction id.
        const applied = typeof receipt?.block === "number" && Number.isSafeInteger(receipt.block) && receipt.block > 0;
        if (typeof receipt?.transaction !== "string" || (!receipt.transaction.trim() && !applied)) {
            return intent.kind === "enable" ? registrationFailure() : { ok: false, message: unconfirmed };
        }
        return { ok: true, message: complete[intent.kind] };
    } catch (error) {
        if (isAccountChanged(error)) return { ok: false, message: "Your account changed. Nothing was sent." };
        const safe = vaultProblem(error) ?? (error instanceof Error ? safeReasons.get(error.message) : undefined);
        if (safe) return { ok: false, message: safe };
        if (intent.kind === "enable") return registrationFailure(error);
        return {
            ok: false,
            message: intent.kind === "public" && !intent.memo && error instanceof Error
                ? error.message : unconfirmed,
        };
    }
}

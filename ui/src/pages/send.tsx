import { useEffect, useRef, useState } from "react";
import {
    Link,
    useLocation,
    useNavigate,
    useSearchParams,
} from "../../vendor/react-router-dom.mjs";

import { Info } from "../components/info";
import { MemoField, memoTooLong } from "../components/memo-field";
import { FormScreen } from "../components/screen";
import { SendSource } from "../components/send-balances";
import { PickContact, SendRecipient } from "../components/send-recipient";
import { TokenSelect } from "../components/token-select";

import { useConfidential } from "../hooks/use-confidential";
import { useIssuerKept } from "../hooks/use-issuer-kept";
import { useToken } from "../hooks/use-tokens";
import { useWallet } from "../hooks/use-wallet";
import { paymentRoute, submit, transfers } from "../lib/confidential";
import {
    formatAmount,
    isZero,
    normalizeAmount,
    notAnAmount,
    toUnits,
} from "../lib/decimal";
import { bridgeSendLink, elsewhere, isHere } from "../lib/host";
import { balancesKeptByIssuer, supportsConfidential } from "../lib/issuer";
import { TO_HINT, TO_WORDS, quietProps } from "../lib/quiet";
import { invalidDestination, parseRequest, privateAccount } from "../lib/request-link";
import {
    ACCOUNT_PATTERN,
    tokenName,
    tokenOf,
    waitingToClaim,
} from "../lib/wallet";

import { Alert, AlertDescription, AlertTitle } from "../../shared/shadcn/ui/alert";
import { Button } from "../../shared/shadcn/ui/button";
import { Input } from "../../shared/shadcn/ui/input";
import { Label } from "../../shared/shadcn/ui/label";
import { toast } from "../../shared/shadcn/ui/sonner";
import { Switch } from "../../shared/shadcn/ui/switch";

export const Send = () => {
    const { user } = useWallet();
    const location = useLocation();
    const [params] = useSearchParams();
    if (invalidDestination(params)) return (
        <FormScreen title="Send">
            <p role="alert">This payment link has an invalid or ambiguous address. Ask the recipient for a new link.</p>
            <Link className="underline" to="/send">Start a new payment</Link>
        </FormScreen>
    );
    return <SendForm key={JSON.stringify([user, location.key])} />;
};

function SendForm() {
    const { user, wallet } = useWallet();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const [request] = useState(() => parseRequest(searchParams));
    const fromLink = Object.keys(request).length > 0;
    const [to, setTo] = useState(request.to ?? "");
    const [preview, setPreview] = useState(request.to ?? "");
    const privateLink = !!privateAccount(request.to ?? "");
    const [privateSelected, setUsePrivate] = useState(privateLink);
    // A received link cannot open Vault or reveal balances on its own.
    const [confirmedLink, setConfirmedLink] = useState(!privateLink);
    const typed = to.trim();
    const abroad = elsewhere(typed);
    const away = abroad && !isHere(abroad.network) ? abroad : null;
    const route = paymentRoute(user, abroad && !away ? abroad.name : typed, privateSelected);
    const { recipient, self: own, marked, kind } = route;
    const privateSource = route.from.confidential;
    const confidential = privateSource || route.to.confidential;
    const { label, note } = transfers[kind ?? "public"];

    // A zero public balance can still have confidential funds. Only
    // opening a particular balance asks the Vault about those funds.
    const mine = wallet.balances.filter((b) => {
        if (!isZero(b.amount)) return true;
        const token = tokenOf(wallet, b.tokenId);
        return b.accepted && token && supportsConfidential(token);
    });
    const [tokenId, setTokenId] = useState<number | undefined>(() =>
        request.token ?? (typeof location.state?.token === "number" ? location.state.token :
            mine.length === 1 ? mine[0].tokenId : undefined));
    const [amount, setAmount] = useState(request.amount ?? "");
    const [memo, setMemo] = useState(request.memo ?? "");
    const [publicMemo, setPublicMemo] = useState(false);
    const [requireAck, setRequireAck] = useState(false);
    const [picking, setPicking] = useState(false);
    const [busy, setBusy] = useState(false);
    const active = useRef(false);
    const mounted = useRef(true);
    const [error, setError] = useState("");
    const [hidden, setHidden] = useState(false);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);
    useEffect(() => {
        if (!confidential && !memo) return;
        const hide = () => { if (document.hidden) setHidden(true); };
        hide();
        document.addEventListener("visibilitychange", hide);
        return () => document.removeEventListener("visibilitychange", hide);
    }, [confidential, memo]);

    // An issuer-kept token is not in the wallet's lists. The public
    // contract answers for it. Never substitute it for a private balance.
    const owned = mine.find((b) => b.tokenId === tokenId);
    const kept = useIssuerKept(user, owned || confidential ? undefined : tokenId)
        .find((k) => k.token.id === tokenId && balancesKeptByIssuer(k.token));
    const known = tokenId === undefined ? undefined : tokenOf(wallet, tokenId);
    const lookup = useToken(tokenId, confidential && !known);
    const token = known ?? kept?.token ?? lookup.data;
    const eligible = !!token && supportsConfidential(token);
    const ownRequest = own && request.to !== undefined && request.to === typed;
    const opened = useConfidential(user, confidential && eligible && !hidden && confirmedLink && !ownRequest ? tokenId : undefined);
    const balance = privateSource ? opened.balance?.amount : owned?.amount ?? kept?.amount;
    const precision = token?.precision;
    const holds = balance !== undefined && precision !== undefined;
    const choices = mine.map(({ tokenId, amount, accepted }) => ({ tokenId, amount, accepted }));
    if (!owned && token && (kept || (confidential && eligible))) {
        choices.push({ tokenId: token.id, amount: kept?.amount ?? "0", accepted: !!kept });
    }

    let toError: string | null = null;
    if (away && confidential) {
        toError = "Confidential transfers are only available on this network.";
    } else if (recipient !== "" && !away) {
        if (!ACCOUNT_PATTERN.test(recipient)) {
            toError = "That is not an account name.";
        } else if (ownRequest) {
            toError = "This is your own receive link. Start a new transfer to move your own funds.";
        } else if (own && !eligible && !lookup.isLoading) {
            toError = "This token doesn’t support transfers between your balances.";
        }
    }

    const normalized = holds ? normalizeAmount(amount, precision) : null;
    let amountError: string | null = null;
    if (holds && amount.trim() !== "") {
        if (normalized === null) {
            amountError = notAnAmount(amount, precision);
        } else if (isZero(normalized)) {
            amountError = "Enter more than zero.";
        } else if ((toUnits(normalized, precision) ?? 0n) > (toUnits(balance, precision) ?? 0n)) {
            amountError = `You have ${formatAmount(balance)}.`;
        }
    }

    const ready = !!kind && confirmedLink && !picking && !busy && !hidden && !away && tokenId !== undefined &&
        (!confidential || (eligible && opened.balance?.enabled)) &&
        normalized !== null && !amountError && !!recipient && !toError && !memoTooLong(memo);
    const bridgeLink = !confidential && away && tokenId !== undefined && normalized !== null && !amountError
        ? bridgeSendLink(away, tokenId, normalized)
        : null;

    function changeSource(next: boolean) {
        if (marked || next === privateSource) return;
        setUsePrivate(next);
        // Max and typed amounts must never cross a disclosure boundary.
        setAmount("");
        setPublicMemo(false);
        setError("");
    }

    function changeRecipient(next: string) {
        const nextRoute = paymentRoute(user, next.trim(), privateSelected);
        if (nextRoute.kind !== kind) setAmount("");
        // Editing out a private marker must not silently make a send public.
        if (nextRoute.marked) setUsePrivate(true);
        setTo(next);
        setPublicMemo(false);
        setError("");
    }

    async function pay() {
        if (active.current || !ready || !kind || tokenId === undefined || normalized === null) return;
        active.current = true;
        setBusy(true);
        setError("");
        const move = { amount: normalized, memo, publicMemo };
        try {
            const result = await submit(user, tokenId,
                kind === "public" ? { ...move, kind, to: recipient, requireAck } :
                kind === "send" ? { ...move, kind, to: recipient } : { ...move, kind });
            if (!mounted.current) return;
            if (!result.ok) {
                setError(result.message);
                return;
            }
            toast.success(result.message);
            navigate(`/token/${tokenId}`, { replace: true });
        } finally {
            active.current = false;
            if (mounted.current) setBusy(false);
        }
    }

    if (hidden) return (
        <FormScreen title="Send">
            <Button onClick={() => setHidden(false)}>Show transfer</Button>
        </FormScreen>
    );

    if (!confirmedLink) return (
        <FormScreen title="Private payment">
            <SendRecipient account={recipient} />
            <p className="text-muted-foreground text-sm">
                This link requests a confidential payment in {tokenName(request.token!)}.
                Open your balance to choose the amount. The host can see both accounts.
            </p>
            {toError ? <p role="alert">{toError}</p> :
                <Button onClick={() => setConfirmedLink(true)}>Use confidential balance</Button>}
            <Link className="ml-4 text-sm underline" to="/send">Cancel</Link>
        </FormScreen>
    );

    return (
        <FormScreen title="Send" lede={note}>
            {fromLink && !privateLink && (
                <Alert>
                    <AlertTitle>This is a payment request</AlertTitle>
                    <AlertDescription>
                        The link you opened filled in this form. Check who it pays and how much before you send.
                    </AlertDescription>
                </Alert>
            )}
            {!choices.length && !confidential ? (
                <div className="text-muted-foreground space-y-1 text-sm">
                    <p>You have no tokens to send yet.</p>
                    {[...new Set(wallet.pending.filter((p) => p.debitor === user).map((p) => p.tokenId))].map((id) => {
                        const line = waitingToClaim(wallet, user, id);
                        return line && (
                            <p key={id} data-testid="send-waiting-to-claim">
                                <Link to={`/token/${id}`} className="underline underline-offset-2">{tokenName(id)}</Link>
                                : {line}.
                            </p>
                        );
                    })}
                </div>
            ) : (
                <form onSubmit={(e) => { e.preventDefault(); void pay(); }}>
                    <fieldset disabled={busy || picking} className="min-w-0 space-y-4">
                        <div className={eligible || confidential ? "send-address grid gap-3" : ""}>
                            <div className="min-w-0 space-y-1.5">
                                <Label htmlFor="send-token">Token</Label>
                                <TokenSelect
                                    id="send-token"
                                    wallet={wallet}
                                    balances={privateLink ? choices.filter((t) => t.tokenId === tokenId) : choices}
                                    showAmounts={!privateSource && !eligible}
                                    value={choices.some((b) => b.tokenId === tokenId) ? tokenId : undefined}
                                    onChange={(id) => {
                                        if (privateLink) return;
                                        setTokenId(id);
                                        setPublicMemo(false);
                                        setAmount("");
                                        setError("");
                                    }}
                                />
                                {kept && tokenId !== undefined && (
                                    <p className="text-sm" data-testid="send-issuer-kept">
                                        {tokenName(tokenId)}: you have {formatAmount(kept.amount ?? "0")}, as its issuer’s contract answers.
                                    </p>
                                )}
                                {tokenId !== undefined && !holds && !privateSource && (
                                    <p className="text-destructive text-sm">
                                        You have no {tokenName(tokenId)}. Choose a token you hold.
                                    </p>
                                )}
                            </div>
                            {(eligible || confidential) && (
                                <SendSource account={user} confidential={privateSource} fixed={marked} change={changeSource} />
                            )}
                        </div>
                        {confidential && !ownRequest && (!eligible && !lookup.isLoading ? (
                            <p role="alert" className="text-destructive text-sm">Choose a token that supports confidential transfers.</p>
                        ) : opened.failed ? (
                            <div role="alert" className="text-sm">
                                {opened.problem ?? "Couldn’t open this balance. Check that your Vault is unlocked."}{" "}
                                <Button type="button" size="sm" variant="outline" onClick={opened.retry}>Try again</Button>
                            </div>
                        ) : !opened.balance ? (
                            <p role="status" className="text-muted-foreground text-sm">Opening your confidential balance…</p>
                        ) : !opened.balance.enabled ? (
                            <p className="text-sm">
                                <Link className="underline underline-offset-2" to={`/token/${tokenId}`}>Enable confidential transfers</Link>
                                {" "}in your token’s confidential balance first.
                            </p>
                        ) : null)}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <Label htmlFor="send-to">To</Label>
                                {!privateLink && <div className="flex items-center">
                                    {eligible && (
                                        <Button type="button" variant="ghost" size="sm" id="send-self"
                                            onClick={() => { changeRecipient(user); setPreview(user); }}>
                                            My account
                                        </Button>
                                    )}
                                    <PickContact
                                        user={user}
                                        pending={setPicking}
                                        pick={(name) => { changeRecipient(name); setPreview(name); }}
                                    />
                                </div>}
                            </div>
                            {/* Everything about the recipient goes above the field,
                                so browser suggestions cannot cover it. */}
                            {!toError && !away && (
                                <div id="send-to-says" className="text-muted-foreground text-sm">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        {own || (recipient && preview === typed) ? (
                                            <SendRecipient key={recipient} account={recipient} />
                                        ) : confidential ? (
                                            <span>Choose a contact or enter an address.</span>
                                        ) : <span>{TO_HINT}</span>}
                                        {(eligible || confidential) && (
                                            <span id="send-destination" data-confidential={route.to.confidential}
                                                className="bg-muted rounded-full px-2 py-1 text-xs font-medium">
                                                {route.to.confidential ? "Confidential" : "Public"}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )}
                            {toError && <p className="text-destructive text-sm">{toError}</p>}
                            {away && !confidential && (
                                <p className="text-muted-foreground flex items-center gap-1 text-sm" data-testid="send-other-network">
                                    <span><b>{away.name}</b> is on another network, <b>{away.network}</b>. The bridge takes it there.</span>
                                    <Info about="About sending to another network">
                                        Tokens sent to another network are held here by the bridge, and the same amount is made
                                        available to {away.name} there. You confirm on the bridge’s own screen, where you also
                                        see what it costs and how long it takes.
                                    </Info>
                                </p>
                            )}
                            <Input
                                value={to}
                                readOnly={privateLink}
                                onBlur={() => setPreview(typed)}
                                onChange={(e) => changeRecipient(e.target.value)}
                                aria-describedby={!toError && !away ? "send-to-says" : undefined}
                                {...quietProps(TO_WORDS)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex items-baseline justify-between">
                                <Label htmlFor="send-amount">Amount</Label>
                                {holds && (
                                    <span className="text-muted-foreground text-xs">You have {formatAmount(balance)}</span>
                                )}
                            </div>
                            <div className="flex gap-2">
                                <Input
                                    id="send-amount"
                                    value={amount}
                                    onChange={(e) => { setAmount(e.target.value); setError(""); }}
                                    inputMode="decimal"
                                    autoComplete="off"
                                    placeholder="0"
                                />
                                <Button type="button" variant="outline" disabled={!holds}
                                    onClick={() => holds && setAmount(balance)}>Max</Button>
                            </div>
                            {amountError && <p className="text-destructive text-sm">{amountError}</p>}
                        </div>
                        {(!away || confidential) && (
                            <>
                                <MemoField
                                    id="send-memo"
                                    value={memo}
                                    onChange={(text) => {
                                        setMemo(text);
                                        if (!text) setPublicMemo(false);
                                        setError("");
                                    }}
                                    visibility={{ isPublic: publicMemo, onChange: (next) => {
                                        setPublicMemo(next);
                                        setError("");
                                    } }}
                                />
                                {kind === "send" ? (
                                    <p className="text-muted-foreground text-sm">You can cancel until the recipient accepts.</p>
                                ) : !own && (
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="space-y-1">
                                            <Label htmlFor="send-require-ack">Wait for them to accept it</Label>
                                            <p className="text-muted-foreground text-sm">
                                                This payment waits even if they accept this token automatically.
                                            </p>
                                        </div>
                                        <Switch id="send-require-ack" checked={requireAck} onCheckedChange={setRequireAck} />
                                    </div>
                                )}
                            </>
                        )}
                        {error && <p className="text-destructive text-sm" role="alert">{error}</p>}
                        {busy && <p role="status" className="text-muted-foreground text-sm">Waiting for confirmation…</p>}
                        {away && !confidential ? (
                            <Button
                                asChild={bridgeLink !== null}
                                type="button"
                                disabled={bridgeLink === null}
                                className="w-full rounded-xl bg-indigo-500 text-white hover:bg-indigo-500/90"
                            >
                                {bridgeLink !== null ? (
                                    <a href={bridgeLink} data-testid="send-continue-bridge">Continue</a>
                                ) : "Continue"}
                            </Button>
                        ) : (
                            <Button type="submit" className="w-full rounded-xl bg-indigo-500 text-white hover:bg-indigo-500/90"
                                disabled={!ready}>
                                {label}
                            </Button>
                        )}
                    </fieldset>
                </form>
            )}
        </FormScreen>
    );
}

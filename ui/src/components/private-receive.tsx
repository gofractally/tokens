import { useEffect, useState } from "react";
import { Link } from "../../vendor/react-router-dom.mjs";

import { TokenSelect } from "./token-select";

import { useConfidential } from "../hooks/use-confidential";
import { useFoundToken } from "../hooks/use-tokens";
import { useWallet } from "../hooks/use-wallet";
import { appLink } from "../lib/host";
import { supportsConfidential } from "../lib/issuer";
import { buildRequestLink, privateAddress } from "../lib/request-link";
import type { TokenInfo } from "../lib/schemas";
import {
    ACCOUNT_PATTERN,
    TOKEN_NAME_PATTERN,
    listedBalances,
    notIssuersToken,
    tokenName,
    tokenOf,
} from "../lib/wallet";

import { CopyButton } from "../../shared/components/copy-button";
import { Button } from "../../shared/shadcn/ui/button";
import { Input } from "../../shared/shadcn/ui/input";
import { Label } from "../../shared/shadcn/ui/label";
import { Switch } from "../../shared/shadcn/ui/switch";

/** A recipient need not hold any public tokens. The same picker on both
 * pages accepts a listed token or looks up a token by number or name. */
export function useReceivingToken(
    page: "request" | "receive",
    confidential: boolean,
    initial?: number,
) {
    const { wallet } = useWallet();
    const id = page + "-token";
    const balances = listedBalances(wallet);
    const preset = initial ?? (page === "receive" && balances.length === 1
        ? balances[0].tokenId : undefined);
    // The list offers the user's own tokens. One chosen on another page
    // that is not among them (the user has none of it yet) is named in
    // the field below instead, by its number.
    const listed =
        preset !== undefined &&
        balances.some((b) => b.tokenId === preset);
    const [tokenId, setTokenId] = useState<number | undefined>(
        listed ? preset : undefined,
    );
    // A token the user does not hold yet is named by its number or by
    // what it is called, and looked up: the link carries the number.
    const [otherToken, setOtherToken] = useState(
        preset !== undefined && !listed ? `#${preset}` : "",
    );
    const other = otherToken.trim();
    const lookup = tokenId === undefined && (page === "request" || confidential);
    const found = useFoundToken(lookup ? other : "");
    const otherOk = other === "" || TOKEN_NAME_PATTERN.test(other);
    const token = tokenId ?? (otherOk ? found.data?.id : undefined);
    const otherError =
        tokenId !== undefined || other === ""
            ? null
            : !otherOk
              ? "Enter a token's number, or what it is called, like psi or alice.gold."
              : found.isError
                ? (notIssuersToken(found.error) ??
                  "That token could not be looked up.")
                : found.data === null
                  ? "There is no such token."
                  : null;
    const looking =
        tokenId === undefined && other !== "" && otherOk && found.isPending;

    const valid = otherError === null && !looking;
    const info = valid && token !== undefined
        ? tokenOf(wallet, token) ?? (found.data?.id === token ? found.data : undefined)
        : undefined;
    const field = (
        <div className="space-y-1.5">
            <Label htmlFor={id}>Token</Label>
            <TokenSelect
                id={id}
                wallet={wallet}
                value={tokenId}
                onChange={setTokenId}
                showAmounts={!confidential}
                noneLabel={confidential ? "Another token" : "Another token, or let them choose"}
            />
            {tokenId === undefined && (
                <Input
                    aria-label="Token name or number"
                    value={otherToken}
                    onChange={(e) => setOtherToken(e.target.value)}
                    placeholder={confidential ? "Token name or number" : "Token name or number (optional)"}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                />
            )}
            {otherError && (
                <p className="text-destructive text-sm">
                    {otherError}
                </p>
            )}
            {looking && <p role="status" className="text-muted-foreground text-sm">Looking up token…</p>}
            {tokenId === undefined && found.data && otherOk && (
                <p
                    className="text-muted-foreground text-sm"
                    data-testid={id + "-found"}
                >
                    {tokenName(found.data.id)}
                </p>
            )}
        </div>
    );
    return { token, info, valid, field };
}

export function PrivateSwitch({ id, checked, onChange }: {
    id: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) {
    return (
        <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
                <Label htmlFor={id}>Confidential payments only</Label>
                <p className="text-muted-foreground text-sm">
                    The amount stays private. The host can see both accounts.
                </p>
            </div>
            <Switch id={id} checked={checked} onCheckedChange={onChange} />
        </div>
    );
}

/** Mounted only after an explicit choice. A missing registration never
 * substitutes a public link. Stop the sensitive query while out of view. */
export function PrivateReceive({ user, token }: { user: string; token?: TokenInfo }) {
    const [paused, setPaused] = useState(() => typeof document !== "undefined" && document.hidden);
    useEffect(() => {
        const pause = () => { if (document.hidden) setPaused(true); };
        pause();
        document.addEventListener("visibilitychange", pause);
        return () => document.removeEventListener("visibilitychange", pause);
    }, []);
    if (!token) return <p className="text-muted-foreground text-sm">Choose a token for your private address.</p>;
    if (!supportsConfidential(token) || !ACCOUNT_PATTERN.test(user)) {
        return <p role="alert" className="text-sm">Confidential payments are unavailable for this token or account.</p>;
    }
    if (paused) {
        return <Button variant="outline" onClick={() => setPaused(false)}>Show private address</Button>;
    }
    return <RegisteredAddress key={token.id} user={user} token={token.id} />;
}

function RegisteredAddress({ user, token }: { user: string; token: number }) {
    const { balance, failed, problem, retry } = useConfidential(user, token);
    if (failed) {
        return (
            <div role="alert" className="space-y-2 text-sm">
                <p>{problem ?? "Couldn’t check your receiving key. Check that your Vault is unlocked."}</p>
                <Button size="sm" variant="outline" onClick={retry}>Try again</Button>
            </div>
        );
    }
    if (!balance) return <p role="status" className="text-sm">Checking your receiving key…</p>;
    if (!balance.enabled) {
        return (
            <p className="text-sm">
                <Link to={`/token/${token}`} className="font-semibold underline underline-offset-2">
                    Enable confidential transfers
                </Link>{" "}
                for {tokenName(token)} before sharing a private address.
            </p>
        );
    }
    const address = privateAddress(user);
    const link = buildRequestLink(appLink("home", "/@tokens"), { to: address, token });
    return (
        <>
            <div className="bg-muted space-y-3 rounded-2xl px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-lg wrap-anywhere" data-testid="private-address">
                        {address}
                    </span>
                    <CopyButton text={address} ariaLabel="Copy private address" />
                </div>
                <div className="flex items-center justify-between gap-2 border-t pt-3">
                    <a className="text-sm underline underline-offset-2 wrap-anywhere"
                        href={link} data-testid="private-link">{link}</a>
                    <CopyButton text={link} ariaLabel="Copy private link" />
                </div>
            </div>
            <p className="text-muted-foreground text-sm">
                Only private payments work with this address. The link selects {tokenName(token)}.
                The sender enters the amount and any memo. You accept each payment.
            </p>
        </>
    );
}

import { useState } from "react";
import { useLocation } from "../../vendor/react-router-dom.mjs";

import { MemoField, memoTooLong } from "../components/memo-field";
import { PrivateReceive, PrivateSwitch, useReceivingToken } from "../components/private-receive";
import { FormScreen } from "../components/screen";

import { useWallet } from "../hooks/use-wallet";
import {
    isZero,
    normalizeAmount,
    notAnAmount,
    plainAmount,
} from "../lib/decimal";
import { buildRequestLink } from "../lib/request-link";

import { CopyButton } from "../../shared/components/copy-button";
import { Input } from "../../shared/shadcn/ui/input";
import { Label } from "../../shared/shadcn/ui/label";

/**
 * Asking for a payment: a link to the payer's own wallet with the
 * transfer filled in. Nothing about it is on chain.
 */
export const Request = () => {
    const { user } = useWallet();
    return <RequestForm key={user} />;
};

function RequestForm() {
    const { user } = useWallet();
    const [confidential, setConfidential] = useState(false);
    const location = useLocation();
    const preset =
        typeof location.state?.token === "number"
            ? (location.state.token as number)
            : undefined;

    const { token, info, field, valid: tokenValid } = useReceivingToken("request", confidential, preset);
    const precision = info?.precision;
    const [amount, setAmount] = useState("");
    const [memo, setMemo] = useState("");

    // With a token whose decimal places are known, the amount is written
    // as that token writes it; otherwise it goes as typed, and the payer's
    // wallet checks it.
    const typed = amount.trim();
    let linkAmount: string | undefined;
    let amountError: string | null = null;
    if (typed !== "") {
        const normalized =
            precision === undefined
                ? plainAmount(typed)
                : normalizeAmount(typed, precision);
        if (normalized === null) {
            amountError = notAnAmount(typed, precision);
        } else if (isZero(normalized)) {
            amountError = "Enter more than zero.";
        } else {
            linkAmount = normalized;
        }
    }

    const valid =
        amountError === null &&
        tokenValid &&
        !memoTooLong(memo);
    const link = confidential ? "" : buildRequestLink(window.location.origin, {
        to: user,
        token,
        amount: linkAmount,
        memo: memo || undefined,
    });

    return (
        <FormScreen
            title="Request"
            lede={confidential
                ? "Share your private address and token. The link contains no amount or memo."
                : "Make a link that opens the payer's wallet with the transfer filled in. Everything you enter here is in the link, readable by whoever you share it with."}
        >
            <PrivateSwitch id="request-private" checked={confidential} onChange={setConfidential} />
            {field}
            {confidential ? (
                tokenValid && <PrivateReceive user={user} token={info} />
            ) : (
                <>
                    <div className="space-y-1.5">
                        <Label htmlFor="request-amount">
                            Amount (optional)
                        </Label>
                        <Input
                            id="request-amount"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            inputMode="decimal"
                            autoComplete="off"
                            placeholder="0"
                        />
                        {amountError && (
                            <p className="text-destructive text-sm">
                                {amountError}
                            </p>
                        )}
                    </div>
                    <MemoField
                        id="request-memo"
                        value={memo}
                        onChange={setMemo}
                    />
                    <div className="space-y-1.5">
                        <Label htmlFor="request-link">Link to share</Label>
                        {valid ? (
                            <div className="flex items-center gap-2">
                                <Input
                                    id="request-link"
                                    readOnly
                                    value={link}
                                    onFocus={(e) => e.target.select()}
                                    className="font-mono text-xs"
                                />
                                <CopyButton
                                    text={link}
                                    ariaLabel="Copy the payment link"
                                />
                            </div>
                        ) : (
                            <p className="text-muted-foreground text-sm">
                                Fix the fields above to get a link.
                            </p>
                        )}
                    </div>
                </>
            )}
        </FormScreen>
    );
}

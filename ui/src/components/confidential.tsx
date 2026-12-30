import { Eye, EyeOff, LockKeyhole } from "../../vendor/lucide-react.mjs";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { type BalanceRows, Said } from "./balance-groups";
import { useConfidential } from "../hooks/use-confidential";
import { complete, type Outcome, type Balance, type Intent, type Payment, type Settle, submit } from "../lib/confidential";
import { formatAmount } from "../lib/decimal";
import { Button } from "../../shared/shadcn/ui/button";

type Props = {
    user: string;
    token: number;
    name: string;
    showPrivate: boolean;
    onShowPrivateChange: (open: boolean) => void;
    children?: (rows: BalanceRows) => ReactNode;
};

const queues = [
    { list: "incoming", label: "From", actions: ["accept", "decline"] },
    { list: "outgoing", label: "To", actions: ["cancel"] },
    { list: "returns", label: "Returned by", actions: ["reclaim"] },
] as const;
const verbs: Record<Settle, string> = {
    accept: "Accept",
    decline: "Decline",
    cancel: "Cancel payment",
    reclaim: "Reclaim",
};

const Row = ({ payment, label, actions, busy, act }: {
    payment: Payment;
    label: string;
    actions: readonly Settle[];
    busy: boolean;
    act: (intent: Intent) => void;
}) => (
    <li className="flex flex-wrap items-center gap-2 border-t py-2.5 text-sm" data-testid="private-payment">
        <LockKeyhole className="text-muted-foreground size-4" aria-label="Confidential" />
        <div className="min-w-0 flex-1 basis-24 wrap-anywhere">
            {label}{" "}
            <Said text={`@${payment.other}`} names={[payment.other]} />
        </div>
        <div className="text-right">
            {payment.valid ? (
                <div className="font-semibold tabular-nums">{formatAmount(payment.amount)}</div>
            ) : (
                <div className="text-destructive text-xs">Couldn’t verify this amount.</div>
            )}
        </div>
        <div className="flex gap-2">
            {actions.map((kind) => (
                <Button
                    key={kind}
                    size="sm"
                    className="rounded-xl"
                    variant={kind === "accept" || kind === "reclaim" ? "default" : "outline"}
                    disabled={busy || (!payment.valid && kind !== "decline")}
                    onClick={() => act({ kind, id: payment.id })}
                >
                    {verbs[kind]}
                </Button>
            ))}
        </div>
    </li>
);

type Controls = {
    busy: boolean;
    act: (intent: Intent) => void;
};

// These are escrow rows, just like their public counterparts. Keep them in
// the trustee/beneficiary group and out of the public group's arithmetic.
export function Payments({ balance, held, busy, act }: Controls & {
    balance: Balance;
    held: "by" | "for";
}) {
    const shown = queues.filter(({ list }) => (list === "incoming") === (held === "for"));
    if (!balance.enabled || !shown.some(({ list }) => balance[list].length)) return null;
    return (
        <ul aria-label="Confidential payments" className="mt-1.5">
            {shown.map(({ list, label, actions }) =>
                balance[list].map((payment) => (
                    <Row key={`${list}:${payment.id}`} {...{ payment, label, actions, busy, act }} />
                )),
            )}
            {shown.some(({ list }) => balance[list].length >= 25) && (
                <li className="text-muted-foreground text-xs">Up to 25 payments of each kind are shown.</li>
            )}
        </ul>
    );
}

export function Funds({ balance, name, busy, act }: Controls & {
    balance: Balance;
    name: string;
}) {
    if (!balance.enabled) {
        return (
            <div className="space-y-3">
                <p className="text-muted-foreground text-[13px]">
                    Send and receive {name} with the amount hidden. The host can see both accounts
                    and the amount you move between your own balances. Confidential transfers use more fuel.
                </p>
                <p className="text-muted-foreground text-[13px]">
                    Your Vault will register a receiving key. Keep a backup of your Vault so you can recover your funds.
                </p>
                <Button className="rounded-xl" disabled={busy} onClick={() => act({ kind: "enable" })}>
                    Enable confidential transfers
                </Button>
            </div>
        );
    }
    return (
        <span className="text-lg font-semibold tabular-nums wrap-anywhere" data-testid="confidential-amount">
            {formatAmount(balance.amount)} {name}
        </span>
    );
}

function Open({ name, busy, act, query, registered, checking }: Props & {
    query: ReturnType<typeof useConfidential>;
    registered: boolean;
    checking: boolean;
    busy: boolean;
    act: (intent: Intent) => void;
}) {
    const { balance, failed, retry, problem } = query;
    return (
        <div className="space-y-3 pt-1">
            {failed ? (
                <div role="alert">
                    <p>{problem ?? "Couldn’t open your confidential balance. Check that your Vault is unlocked and this network supports confidential transfers."}</p>
                    <Button size="sm" variant="outline" className="mt-2 rounded-xl" onClick={retry}>
                        Try again
                    </Button>
                </div>
            ) : registered && !balance?.enabled ? (
                <Button variant="outline" onClick={retry}>Check registration</Button>
            ) : balance ? (
                <Funds {...{ name, balance, busy, act }} />
            ) : (
                <p role="status">{checking ? "Checking registration…" : "Opening your confidential balance…"}</p>
            )}
        </div>
    );
}

export default function Confidential(props: Props) {
    const { showPrivate: open, onShowPrivateChange: setOpen } = props;
    const query = useConfidential(props.user, open ? props.token : undefined);
    const [notice, setNotice] = useState<Outcome & { kind: Intent["kind"] }>();
    const [pending, setPending] = useState<Intent["kind"]>();
    const busy = pending !== undefined;
    const registered = notice?.kind === "enable" && notice.ok;
    const enabled = query.balance?.enabled === true;
    const active = useRef(false);
    async function act(intent: Intent) {
        if (active.current) return;
        active.current = true;
        setPending(intent.kind);
        setNotice(undefined);
        try {
            const result = await submit(props.user, props.token, intent);
            setNotice({ ...result, kind: intent.kind });
            // A lost receipt is not a reason to generate another key. Open
            // the existing account-bound LiveQuery anew. Never replay a write.
            if (result.checkRegistration) query.retry();
        } finally {
            active.current = false;
            setPending(undefined);
        }
    }
    // A usable balance is authoritative even if confirmation arrived
    // late, or another tab registered this account while this one waited.
    useEffect(() => {
        if (!open) {
            setNotice(undefined);
            return;
        }
        if (notice?.kind === "enable" && !notice.ok && enabled) {
            setNotice({ kind: "enable", ok: true, message: complete.enable });
            return;
        }
        if (!notice?.ok || (notice.kind === "enable" && !enabled)) return;
        const timer = window.setTimeout(() => setNotice(undefined), 6000);
        return () => window.clearTimeout(timer);
    }, [notice, open, enabled]);
    useEffect(() => {
        if (!open) return;
        const hide = () => { if (document.hidden) setOpen(false); };
        hide();
        document.addEventListener("visibilitychange", hide);
        return () => document.removeEventListener("visibilitychange", hide);
    }, [open, setOpen]);
    const balance = open && !query.failed ? query.balance : undefined;
    const summary = (
        <section aria-label="Confidential balance" className="mt-2 border-t pt-2 text-sm">
            <button
                type="button"
                aria-label={open ? "Confidential balance Hide" : "Confidential balance Show"}
                aria-expanded={open}
                className="flex min-h-8 w-full items-center gap-2 rounded-xl font-medium"
                onClick={() => setOpen(!open)}
            >
                <LockKeyhole className="size-4" aria-hidden />
                Confidential
                <span className="ml-auto" />
                {balance?.enabled && <Funds {...{ balance, name: props.name, busy, act }} />}
                <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
                    {open ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                    {open ? "Hide" : "Show"}
                </span>
            </button>
            {open && !balance?.enabled && <Open {...props} {...{ busy, act, query, registered }} checking={!!notice?.checkRegistration} />}
            {open && busy && <p role="status">{pending === "enable" ? "Registering your receiving key…" : "Waiting for confirmation…"}</p>}
            {open && notice && !(notice.kind === "enable" && (query.failed || (!notice.ok && enabled))) &&
                (!notice.checkRegistration || query.balance) && (
                <div className="space-y-2 pt-2">
                    <p role={notice.ok ? "status" : "alert"} className={notice.ok ? "text-muted-foreground" : "text-destructive"}>
                        {notice.message}
                    </p>
                    {notice.checkRegistration && (
                        <Button size="sm" variant="outline" onClick={query.retry}>Check registration</Button>
                    )}
                </div>
            )}
        </section>
    );
    if (!props.children) return summary;
    return props.children({
        yours: summary,
        heldForYou: balance?.enabled && balance.incoming.length > 0
            ? <Payments held="for" {...{ balance, busy, act }} /> : undefined,
        heldByYou: balance?.enabled && (balance.outgoing.length > 0 || balance.returns.length > 0)
            ? <Payments held="by" {...{ balance, busy, act }} /> : undefined,
    });
}

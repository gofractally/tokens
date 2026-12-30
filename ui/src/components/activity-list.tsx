import type { Activity, Wallet } from "../lib/schemas";

import { useCallback, useEffect, useState } from "react";
import dayjs from "../../vendor/dayjs.mjs";
import {
    ArrowDown,
    ArrowUp,
    Clock,
    Eye,
    EyeOff,
    Landmark,
    LockKeyhole,
    Pencil,
    Plus,
    X,
    type LucideIcon,
} from "../../vendor/lucide-react.mjs";
import { Link } from "../../vendor/react-router-dom.mjs";

import { useAfterPaint } from "../hooks/use-after-paint";
import { disclosedRow, useHistory } from "../hooks/use-history";
import { activityRows, describeActivity, needsDisclosure, paymentStatus } from "../lib/activity";
import { formatAmount } from "../lib/decimal";
import { tokenName } from "../lib/wallet";

import { cn } from "../../shared/lib/utils";
import { Button } from "../../shared/shadcn/ui/button";
import { Skeleton } from "../../shared/shadcn/ui/skeleton";
import { TransferNote } from "./transfer-note";

const EFFECT = {
    in: { sign: "+", className: "text-emerald-500" },
    out: { sign: "−", className: "" },
    none: { sign: "", className: "text-muted-foreground" },
} as const;

/** The sign of an entry: which way, or what kind of thing it was. */
const iconOf = (item: Activity, effect: "in" | "out" | "none"): LucideIcon => {
    if (item.kind === "private-pending") return Clock;
    if (paymentStatus(item.kind) || item.kind === "private-deposit") return LockKeyhole;
    if (item.kind === "minted") return Plus;
    if (item.kind === "burned" || item.kind === "taken") return X;
    if (effect === "in") return ArrowDown;
    if (effect === "out") return ArrowUp;
    if (item.kind === "credited" || item.kind === "debited") return Clock;
    return Landmark;
};

/** The day an entry belongs under: Today, Yesterday, or its date. */
export const dayOf = (time: string, now = dayjs()) => {
    const at = dayjs(time);
    if (!time || !at.isValid()) return "Time not known";
    if (at.isSame(now, "day")) return "Today";
    if (at.isSame(now.subtract(1, "day"), "day")) return "Yesterday";
    return at.format(at.isSame(now, "year") ? "D MMMM" : "D MMMM YYYY");
};

/**
 * The user's history, newest first, under the day it happened: of one
 * token on that token's screen, of every token (`tokenId` 0) on Activity.
 */
type Props = {
    user: string;
    wallet: Wallet;
    tokenId: number;
    /** Revealing or hiding a token balance also sets the history disclosure. */
    showPrivate?: boolean;
};

export const ActivityList = (props: Props) => (
    <History key={`${props.user}/${props.tokenId}`} {...props} />
);

const History = ({ user, tokenId, showPrivate = false }: Props) => {
    // The history control never opens a panel or starts a balance query
    // above the list. Explicit balance changes still set both together.
    const [visibility, setVisibility] = useState({ balance: showPrivate, reveal: showPrivate });
    const change = useCallback((reveal: boolean) => {
        setVisibility({ balance: showPrivate, reveal });
    }, [showPrivate]);
    const reveal = visibility.balance === showPrivate ? visibility.reveal : showPrivate;
    if (visibility.balance !== showPrivate) change(showPrivate);
    useEffect(() => {
        if (!reveal) return;
        const hide = () => { if (document.hidden) change(false); };
        hide();
        document.addEventListener("visibilitychange", hide);
        return () => document.removeEventListener("visibilitychange", hide);
    }, [reveal, change]);
    // Asked for once this list's place on the screen has been painted. On
    // a wide screen the first token's history is beside the balances, in
    // the render that first shows them: asked at once, it sometimes held
    // that first paint back by its whole round trip (two requests, about
    // 470 ms at 150 ms a request).
    const painted = useAfterPaint();
    const history = useHistory(user, tokenId, painted, reveal);
    const items = activityRows(history.data?.pages.flatMap((page) => page.items) ?? []);
    const toggle = items.some(needsDisclosure) && (
        <div className="flex justify-end px-3.5 pt-1.5">
            <button
                type="button"
                aria-pressed={reveal}
                data-testid="private-history"
                className="text-muted-foreground hover:text-foreground inline-flex min-h-8 items-center gap-1.5 rounded-xl text-sm font-medium"
                onClick={() => change(!reveal)}
            >
                {reveal ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                {reveal ? "Hide private details" : "Show private details"}
            </button>
        </div>
    );

    if (history.isPending) {
        return (
            <>
                {toggle}
                <div className="space-y-3 px-3.5 pt-3">
                    <Skeleton className="h-11 w-full" />
                    <Skeleton className="h-11 w-full" />
                    <Skeleton className="h-11 w-full" />
                </div>
            </>
        );
    }
    if (history.isError) {
        return (
            <div className="py-6 text-center">
                {toggle}
                <p className="text-sm">Your history could not be loaded.</p>
                <Button
                    variant="outline"
                    className="mt-3"
                    onClick={() => history.refetch()}
                >
                    Try again
                </Button>
            </div>
        );
    }
    if (items.length === 0 && !history.hasNextPage) {
        return (
            <>
                {toggle}
                <p className="text-muted-foreground px-6 py-8 text-center text-sm">
                    Nothing has happened here yet. What you send and receive will
                    be listed as it happens.
                </p>
            </>
        );
    }

    return (
        <div data-testid="history">
            {toggle}
            {history.detailError && (
                <p role="status" className="text-muted-foreground px-3.5 text-xs">
                    Some private details couldn’t be opened. Hide and show them to try again.
                </p>
            )}
            <HistoryDays details={history.details} items={items} user={user} tokenId={tokenId} reveal={reveal} />
            {history.hasNextPage && (
                <div className="pt-4 text-center">
                    <Button
                        variant="outline"
                        className="rounded-xl"
                        disabled={history.isFetchingNextPage}
                        onClick={() => history.fetchNextPage()}
                    >
                        {history.isFetchingNextPage ? "Loading" : "Load more"}
                    </Button>
                </div>
            )}
        </div>
    );
};

export const HistoryDays = ({
    items, user, tokenId, reveal, details,
}: Pick<Props, "user" | "tokenId"> & {
    items: Activity[];
    reveal: boolean;
    details?: ReadonlyMap<string, Activity>;
}) => {
    const [editing, setEditing] = useState<{ id: string; revealed: boolean }>();
    // Hiding must close an open note too, without remounting its siblings.
    if (editing?.revealed && !reveal) setEditing(undefined);
    const close = useCallback(() => setEditing(undefined), []);
    // The entries of each day together, in the order they came.
    const days: { day: string; items: Activity[] }[] = [];
    for (const item of items) {
        const day = dayOf(item.time);
        const last = days[days.length - 1];
        if (last && last.day === day) last.items.push(item);
        else days.push({ day, items: [item] });
    }

    return (
        <>
            {days.map(({ day, items: entries }, index) => (
                <div key={`${day}/${index}`}>
                    <div className="text-muted-foreground mx-3.5 mb-0.5 mt-2.5 text-[11px] font-medium uppercase tracking-wider">
                        {day}
                    </div>
                    <ul>
                        {entries.map((row) => {
                            const item = reveal && details ? disclosedRow(row, details) : row;
                            const text = describeActivity(item, user);
                            const effect = EFFECT[text.effect];
                            const Icon = iconOf(item, text.effect);
                            const status = paymentStatus(item.kind);
                            // A masked row remains masked until its own response
                            // arrives. Never flash "Unavailable" while waiting.
                            const hidden = status && (!reveal || (details && item === row));
                            const memo = !hidden && item.memo;
                            const sentMemo = !hidden && item.sentMemo;
                            const id = `${user}/${item.tokenId}/${item.cursor}`;
                            const expanded = editing?.id === id && (!editing.revealed || reveal);
                            return (
                                <li
                                    key={id}
                                    data-activity={item.kind}
                                    className="flex flex-wrap items-center gap-x-3 px-3.5 py-2.5"
                                >
                                    <span className="bg-muted flex size-[34px] shrink-0 items-center justify-center rounded-full">
                                        <Icon className="size-4" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="wrap-anywhere text-sm font-semibold">
                                            {text.title}
                                        </div>
                                        <div className="activity-meta text-muted-foreground flex gap-x-1.5 text-xs">
                                            {(status || memo || sentMemo) && (
                                                <span className="activity-message flex min-w-0 gap-x-1.5">
                                                    {status && (
                                                        <span className="shrink-0" data-testid="payment-status">
                                                            {status}
                                                        </span>
                                                    )}
                                                    {status && (memo || sentMemo) && <span>·</span>}
                                                    {sentMemo && (
                                                        <span className="truncate" title={sentMemo} data-testid="sent-memo">
                                                            “{sentMemo}”
                                                        </span>
                                                    )}
                                                    {sentMemo && memo && <span>·</span>}
                                                    {memo && (
                                                        <span className="truncate" title={memo} data-testid="memo">
                                                            {memo}
                                                        </span>
                                                    )}
                                                </span>
                                            )}
                                            {(status || memo || sentMemo) && <span className="activity-divider">·</span>}
                                            <span className="shrink-0">
                                                {item.time &&
                                                dayjs(item.time).isValid()
                                                    ? dayjs(item.time).format(
                                                          "LT",
                                                      )
                                                    : "Time not known"}
                                            </span>
                                            <button
                                                type="button"
                                                data-testid="transfer-note"
                                                aria-expanded={expanded}
                                                title="Add or edit your private note"
                                                aria-label="Private note"
                                                className="hover:text-foreground -my-1 inline-flex min-h-6 shrink-0 items-center gap-1 rounded-md font-medium"
                                                onClick={() => setEditing(expanded ? undefined : { id, revealed: reveal })}
                                            >
                                                <Pencil aria-hidden className="size-3" />
                                                <span>Private note</span>
                                            </button>
                                        </div>
                                    </div>
                                    <div className={cn("max-w-[45%] wrap-anywhere text-right", status && "activity-private-amount")}>
                                        <div
                                            className={cn(
                                                "text-sm font-semibold tabular-nums",
                                                effect.className,
                                            )}
                                        >
                                            {hidden ? (
                                                <span aria-label="Amount hidden">••••</span>
                                            ) : item.amount ? (
                                                <>{effect.sign}{formatAmount(item.amount)}</>
                                            ) : (
                                                <span className="text-muted-foreground text-xs font-normal">Unavailable</span>
                                            )}
                                        </div>
                                        {/* The amount's token, always: a
                                            link to the token where the
                                            list is of several. */}
                                        {tokenId === 0 ? (
                                            <Link
                                                to={`/token/${item.tokenId}`}
                                                className="text-muted-foreground text-xs hover:underline"
                                                data-testid="activity-token"
                                            >
                                                {tokenName(item.tokenId)}
                                            </Link>
                                        ) : (
                                            <span
                                                className="text-muted-foreground text-xs"
                                                data-testid="activity-token"
                                            >
                                                {tokenName(item.tokenId)}
                                            </span>
                                        )}
                                    </div>
                                    {expanded && (
                                        <TransferNote
                                            user={user}
                                            token={item.tokenId}
                                            cursor={item.cursor}
                                            close={close}
                                        />
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            ))}
        </>
    );
};

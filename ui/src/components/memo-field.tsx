import { LockKeyhole } from "../../vendor/lucide-react.mjs";
import { MAX_MEMO_BYTES, byteLength } from "../lib/decimal";

import { cn } from "../../shared/lib/utils";
import { Input } from "../../shared/shadcn/ui/input";
import { Label } from "../../shared/shadcn/ui/label";

type Visibility = {
    isPublic: boolean;
    onChange: (isPublic: boolean) => void;
};

interface Props {
    id: string;
    value: string;
    onChange: (value: string) => void;
    label?: string;
    /** Only payment commands that can actually encrypt offer this choice. */
    visibility?: Visibility;
}

export const memoTooLong = (memo: string) => byteLength(memo) > MAX_MEMO_BYTES;

function MemoVisibility({ id, isPublic, onChange }: Visibility & { id: string }) {
    return (
        <fieldset aria-label="Memo visibility" className="memo-visibility bg-muted inline-flex shrink-0 rounded-xl p-1">
            {[false, true].map((publish) => (
                <label key={String(publish)} className={cn(
                    "inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-medium",
                    publish === isPublic ? "bg-indigo-500 text-white shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}>
                    <input
                        className="sr-only"
                        type="radio"
                        name={id + "-visibility"}
                        value={publish ? "public" : "encrypted"}
                        checked={publish === isPublic}
                        onChange={() => onChange(publish)}
                    />
                    {!publish && <LockKeyhole className="size-3.5" aria-hidden />}
                    {publish ? "Public" : "Encrypted"}
                </label>
            ))}
        </fieldset>
    );
}

/** A memo with its length as the chain counts it. */
export const MemoField = ({
    id,
    value,
    onChange,
    visibility,
    label = "Memo (optional)",
}: Props) => {
    const used = byteLength(value);
    const count = (
        <span className={cn("shrink-0 text-xs tabular-nums", used > MAX_MEMO_BYTES ? "text-destructive" : "text-muted-foreground")}>
            {used} / {MAX_MEMO_BYTES}
        </span>
    );
    return (
        <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1">
                <Label htmlFor={id}>
                    {visibility && label === "Memo (optional)" ? (
                        <span>Memo <span className="memo-optional">(optional)</span></span>
                    ) : label}
                </Label>
                {visibility ? <MemoVisibility id={id} {...visibility} /> : count}
            </div>
            <Input
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                autoComplete="off"
                aria-describedby={visibility?.isPublic ? id + "-disclosure" : undefined}
            />
            {visibility && (value || visibility.isPublic) && (
                <div className="flex items-start justify-between gap-2">
                    <span className="text-muted-foreground text-xs" role="status" id={id + "-disclosure"}>
                        {visibility.isPublic && "The host and receiver can read this memo."}
                    </span>
                    {count}
                </div>
            )}
        </div>
    );
};

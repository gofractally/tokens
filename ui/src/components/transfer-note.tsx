import { useEffect, useId, useRef, useState } from "react";

import { Button } from "../../shared/shadcn/ui/button";
import { tagArg } from "../lib/addresses";
import { byteLength } from "../lib/decimal";
import { callWalletAs, walletPlugin } from "../lib/plugin";

const LIMIT = 1024;
const valid = (note: string) => !note.includes("\0") && byteLength(note) <= LIMIT;
type Transfer = { user: string; token: number; cursor: string };

// Each opening reads the current account's copy again so edits from other
// devices show up. No note enters a history row, browser cache or memo.
export async function readNote({ user, token, cursor }: Transfer): Promise<string | null> {
    try {
        const note = await callWalletAs(user, "transfer_note", { token, seq: tagArg(cursor) });
        return typeof note === "string" && valid(note) ? note : null;
    } catch {
        return null;
    }
}

export async function saveNote({ user, token, cursor }: Transfer, note: string): Promise<boolean> {
    if (!valid(note)) return false;
    try {
        return (await callWalletAs(user, "set_transfer_note", { token, seq: tagArg(cursor), note })) === true;
    } catch {
        return false;
    }
}

type Draft = { original: string; text: string; status?: "saving" | "failed" };

/** Mounted only while the person explicitly has this transfer's note open. */
export function TransferNote({ user, token, cursor, close }: Transfer & { close: () => void }) {
    const id = useId();
    const [draft, setDraft] = useState<Draft | null>();
    const [attempt, retry] = useState(0);
    const active = useRef(false);
    useEffect(() => {
        if (document.hidden) {
            close();
            return;
        }
        active.current = true;
        let current = true;
        const hide = () => { if (document.hidden) close(); };
        const stop = walletPlugin().onSession(close);
        document.addEventListener("visibilitychange", hide);
        window.addEventListener("pagehide", close);
        void readNote({ user, token, cursor }).then((note) => {
            if (current) setDraft(note === null ? null : { original: note, text: note });
        });
        return () => {
            current = active.current = false;
            document.removeEventListener("visibilitychange", hide);
            window.removeEventListener("pagehide", close);
            stop();
        };
    }, [user, token, cursor, close, attempt]);

    const used = byteLength(draft?.text ?? "");
    const saving = draft?.status === "saving";
    const clearing = !draft?.text.trim();
    const changed = draft && draft.original !== (clearing ? "" : draft.text);
    const invalid = used > LIMIT || !!draft?.text.includes("\0");
    const save = async () => {
        if (!draft || !changed || saving || invalid) return;
        setDraft({ ...draft, status: "saving" });
        const saved = await saveNote({ user, token, cursor }, clearing ? "" : draft.text);
        if (!active.current) return;
        if (saved) close();
        else setDraft({ ...draft, status: "failed" });
    };

    return (
        <div
            role="group"
            aria-label="Private note"
            className="bg-muted mt-2 basis-full space-y-2 rounded-xl p-3 text-sm"
            onKeyDown={(event) => {
                if (event.key === "Escape" && !event.nativeEvent.isComposing) close();
            }}
        >
            {draft ? (
                <>
                    <div className="flex items-baseline justify-between gap-2">
                        <label htmlFor={id} className="font-medium">{draft.original ? "Edit private note" : "Add private note"}</label>
                        <span className={used > LIMIT ? "text-destructive text-xs" : "text-muted-foreground text-xs"}>
                            {used} / {LIMIT} bytes
                        </span>
                    </div>
                    <textarea
                        id={id}
                        data-testid="transfer-note-text"
                        rows={3}
                        autoFocus
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        readOnly={saving}
                        aria-invalid={invalid}
                        placeholder="Only you can see this note."
                        className="bg-background border-input focus-visible:ring-ring w-full resize-y rounded-lg border p-2 focus-visible:ring-2"
                        value={draft.text}
                        onChange={(event) => setDraft({ original: draft.original, text: event.target.value })}
                    />
                    {draft.text.includes("\0") && <p role="alert">Remove the unsupported control character.</p>}
                    {draft.status === "failed" && <p role="alert">Couldn’t save this note. Try again.</p>}
                </>
            ) : draft === null ? (
                <p role="alert">Couldn’t open this note. Check that your Vault is unlocked.</p>
            ) : <p role="status">Opening private note…</p>}
            <div className="flex justify-end gap-2">
                <Button type="button" data-testid="transfer-note-cancel" variant="ghost" onClick={close}>
                    {saving ? "Hide" : "Cancel"}
                </Button>
                {draft === null && (
                    <Button type="button" onClick={() => { setDraft(undefined); retry((n) => n + 1); }}>
                        Try again
                    </Button>
                )}
                {draft && (
                    <Button
                        type="button"
                        data-testid="transfer-note-save"
                        disabled={!changed || invalid || saving}
                        onClick={save}
                    >
                        {saving ? "Saving…" : clearing && draft.original ? "Remove note" : "Save"}
                    </Button>
                )}
            </div>
        </div>
    );
}

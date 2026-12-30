import { type NeedsUser, needsUser } from "@psibase/common-lib";
import { useState } from "react";
import { Users } from "../../vendor/lucide-react.mjs";
import { Avatar } from "../../shared/components/avatar";
import { useProfile } from "../../shared/hooks/use-profile";
import { Button } from "../../shared/shadcn/ui/button";
import { callWalletAs, walletPlugin } from "../lib/plugin";
import { ACCOUNT_PATTERN } from "../lib/wallet";

/** Contacts shows the person's own address book and returns only the
 * account chosen. Whether on the dock or standalone, the picker cannot
 * send a payment or read the amount or memo. */
export function PickContact({ user, pick, pending }: {
    user: string;
    pick: (to: string) => void;
    pending: (busy: boolean) => void;
}) {
    const [need, setNeed] = useState<NeedsUser | null>(null);
    const [message, setMessage] = useState("");
    async function choose() {
        pending(true);
        setMessage("Opening Contacts…");
        try {
            const to = await callWalletAs(user, "pick_contact");
            if (typeof to !== "string" || !ACCOUNT_PATTERN.test(to)) {
                setMessage("No contact selected.");
                return;
            }
            setMessage("");
            pick(to);
        } catch (error) {
            const request = needsUser(error);
            setNeed(request);
            setMessage(request?.sentence ?? "No contact selected. Try again or enter the account below.");
        } finally {
            pending(false);
        }
    }
    return (
        <div className="min-w-0 text-right">
            <Button
                type="button"
                variant="ghost"
                size="sm"
                id="send-contact"
                onClick={() => need ? walletPlugin().proceed(need) : void choose()}
            >
                <Users className="size-4" aria-hidden />
                {need ? "Choose in Contacts" : "Contacts"}
            </Button>
            {message && <p role="status" className="text-muted-foreground text-xs">{message}</p>}
        </div>
    );
}

/** The actual destination stays visible even when a display name is set. */
export function SendRecipient({ account }: { account: string }) {
    const profile = useProfile(account);
    const card = profile.data?.profile;
    const display = card?.account === account ? card.displayName.trim() : "";
    return (
        <div className="flex min-w-0 items-center gap-2 text-sm" data-testid="send-recipient">
            <Avatar account={account} alt="" className="size-8 shrink-0" />
            <div className="min-w-0">
                {display && <p className="truncate font-medium"><bdi>{display}</bdi></p>}
                <p className="text-muted-foreground wrap-anywhere">@{account}</p>
            </div>
        </div>
    );
}

import { useEffect, useMemo, useState } from "react";

import { coinOf, readCoinImage } from "../lib/coin-images";
import type { TokenInfo } from "../lib/schemas";
import { tokenInitial } from "../lib/wallet";
import { cn } from "../../shared/lib/utils";

interface Props {
    tokenId: number;
    token?: Pick<TokenInfo, "id" | "issuer" | "name" | "icon">;
    /** The person accepted the token or is its issuer (`iconShownFor`). */
    accepted: boolean;
    size?: number;
    className?: string;
}

export const ICON_BOX = 36;

/** Tokens selects the registered image or requests the default from Accounts.
 * Keep the letter while waiting, offline or whenever the selection changes. */
export function TokenIcon({ tokenId, token, accepted, size = ICON_BOX, className }: Props) {
    const { issuer, name, icon } = token ?? {};
    const coin = useMemo(() => issuer && token?.id === tokenId
        ? coinOf({ id: tokenId, issuer, name: name ?? "", icon: icon ?? "" }, accepted)
        : undefined, [tokenId, token?.id, issuer, name, icon, accepted]);
    const [shown, show] = useState<{ coin: typeof coin; size: number; src?: string }>();
    useEffect(() => {
        if (!coin) return;
        let current = true;
        void readCoinImage(coin, size).then((src) => {
            if (current) show({ coin, size, src });
        });
        return () => { current = false; };
    }, [coin, size]);
    return <CoinFace tokenId={tokenId} size={size} className={className}
        src={shown && shown.coin === coin && shown.size === size ? shown.src : undefined} />;
}

/** Use the same image element and fixed box for both sources. */
export function CoinFace({ tokenId, size = ICON_BOX, className, src }: Pick<Props, "tokenId" | "size" | "className"> & { src?: string }) {
    const [failed, setFailed] = useState<string>();
    // Generated coins can have polygonal rims. Only round photos and initials.
    const generated = src && src !== failed && src.startsWith("data:image/svg+xml,");
    const base = cn("flex size-9 shrink-0 items-center justify-center", !generated && "rounded-full", className);
    if (src && src !== failed) {
        return (
            <img
                src={src}
                alt=""
                width={size}
                height={size}
                decoding="async"
                data-testid="token-icon-image"
                onError={() => setFailed(src)}
                className={cn(base, "object-cover")}
            />
        );
    }
    return (
        <span aria-hidden className={cn(base, "text-xs font-semibold text-white")}
            style={{ backgroundColor: `hsl(${(tokenId * 137) % 360} 55% 40%)` }}>
            {tokenInitial(tokenId) || tokenId}
        </span>
    );
}

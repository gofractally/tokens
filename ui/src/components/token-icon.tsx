import { useEffect, useMemo, useState } from "react";

import { type CoinFaceSource, coinOf, readCoinImage } from "../lib/coin-images";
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
    const [shown, show] = useState<{ coin: typeof coin; size: number; face?: CoinFaceSource }>();
    useEffect(() => {
        if (!coin) return;
        let current = true;
        void readCoinImage(coin, size).then((face) => {
            if (current) show({ coin, size, face });
        });
        return () => { current = false; };
    }, [coin, size]);
    return <CoinFace tokenId={tokenId} size={size} className={className}
        face={shown && shown.coin === coin && shown.size === size ? shown.face : undefined} />;
}

/** Only the picture is round. Leave the outer box open for polygonal rims. */
export function CoinFace({ tokenId, size = ICON_BOX, className, face }: Pick<Props, "tokenId" | "size" | "className"> & { face?: CoinFaceSource }) {
    const [failed, setFailed] = useState<string>();
    const [brokenRing, setBrokenRing] = useState<string>();
    const base = cn("flex size-9 shrink-0 items-center justify-center", className);
    if (face && face.src !== failed) {
        const { src } = face;
        const ring = face.ring?.src === brokenRing ? undefined : face.ring;
        const rounded = !src.startsWith("data:image/svg+xml,");
        const picture = (
            <img
                src={src}
                alt=""
                width={size}
                height={size}
                decoding="async"
                data-testid="token-icon-image"
                onError={() => setFailed(src)}
                className={cn(!ring && base, "object-cover", rounded && "rounded-full")}
                style={ring && { position: "absolute", width: ring.diameter, height: ring.diameter,
                    top: "50%", left: "50%", transform: "translate(-50%, -50%)" }}
            />
        );
        if (!ring) return picture;
        return (
            <span className={base} style={{ position: "relative" }}>
                <img src={ring.src} alt="" width={size} height={size} decoding="async"
                    style={{ width: "100%", height: "100%" }}
                    onError={() => setBrokenRing(ring.src)} />
                {picture}
            </span>
        );
    }
    return (
        <span aria-hidden className={cn(base, "rounded-full text-xs font-semibold text-white")}
            style={{ backgroundColor: `hsl(${(tokenId * 137) % 360} 55% 40%)` }}>
            {tokenInitial(tokenId) || tokenId}
        </span>
    );
}

import { useEffect, useMemo, useRef, useState } from "react";

import { type CoinBack, type CoinFaceSource, coinOf, readCoinBack, readCoinImage } from "../lib/coin-images";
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
    const front = shown && shown.coin === coin && shown.size === size ? shown.face : undefined;
    if (!front || !coin?.accepted) {
        return <CoinFace tokenId={tokenId} size={size} className={className} face={front} />;
    }
    return (
        <FlipCoin key={[tokenId, coin.issuer, coin.name, coin.icon, size].join(":")}
            tokenId={tokenId} issuer={coin.issuer} size={size} className={className} front={front} />
    );
}

/** The outer hit area stays still during rotation, including when edge-on.
 * Changing token, size or acceptance discards the back and any pending read. */
function FlipCoin({ tokenId, issuer, size, className, front }: {
    tokenId: number; issuer: string; size: number; className?: string; front: CoinFaceSource;
}) {
    const [back, setBack] = useState<CoinBack>();
    const [ready, setReady] = useState(false);
    const loading = useRef(false);
    const inspect = async () => {
        // The issuer may update its mark or rim while this wallet is open.
        if (loading.current) return;
        loading.current = true;
        const next = await readCoinBack({ id: tokenId, issuer, accepted: true }, size);
        loading.current = false;
        if (!next || next.face.src !== back?.face.src || next.face.ring?.src !== back.face.ring?.src) {
            setReady(false);
            setBack(next);
        }
    };
    const label = "Issued by @" + issuer + (back?.rim ? " · " + back.rim : "");
    return (
        <span className={cn("token-coin flex size-9 shrink-0 items-center justify-center", className)}
            role="img" aria-label={label} title={label} tabIndex={size >= 56 ? 0 : undefined}
            onPointerEnter={(e) => { if (e.pointerType !== "touch") void inspect(); }}
            onFocus={() => void inspect()}>
            <span className="token-coin-turn" data-ready={ready}>
                <span className="token-coin-front">
                    <CoinFace tokenId={tokenId} size={size} className="size-full" face={front} />
                </span>
                {back && (
                    <span className="token-coin-back" key={back.face.src + back.rim}>
                        <CoinFace tokenId={tokenId} size={size} className="size-full" face={back.face}
                            onLoaded={() => setReady(true)} onBroken={() => { setReady(false); setBack(undefined); }} />
                    </span>
                )}
            </span>
        </span>
    );
}

/** Only the picture is round. Leave the outer box open for polygonal rims. */
export function CoinFace({ tokenId, size = ICON_BOX, className, face, onLoaded, onBroken }:
    Pick<Props, "tokenId" | "size" | "className"> & {
        face?: CoinFaceSource; onLoaded?: () => void; onBroken?: () => void;
    }) {
    const [failed, setFailed] = useState<string>();
    const [brokenRing, setBrokenRing] = useState<string>();
    const base = cn("flex size-9 shrink-0 items-center justify-center", className);
    if (face && face.src !== failed) {
        const { src } = face;
        const ring = face.ring?.src === brokenRing ? undefined : face.ring;
        const rounded = !src.startsWith("data:image/svg+xml,");
        const loaded = (image: HTMLImageElement) => {
            if (onLoaded && (!ring || Array.from(image.parentElement!.querySelectorAll("img"))
                .every(img => img.complete && img.naturalWidth > 0))) onLoaded();
        };
        const picture = (
            <img
                src={src}
                alt=""
                width={size}
                height={size}
                decoding="async"
                data-testid={onLoaded ? "token-issuer-mark" : "token-icon-image"}
                onLoad={onLoaded && (e => loaded(e.currentTarget))}
                onError={() => { setFailed(src); onBroken?.(); }}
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
                    onLoad={onLoaded && (e => loaded(e.currentTarget))}
                    onError={() => { setBrokenRing(ring.src); onBroken?.(); }} />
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

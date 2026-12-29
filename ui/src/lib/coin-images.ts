import { iconAddress } from "./host";
import { callWallet } from "./plugin";
import type { TokenInfo } from "./schemas";

export type Coin = Pick<TokenInfo, "issuer" | "name" | "icon"> & { accepted: boolean };
export type CoinImage = { icon: string; svg: string; inside: number };
export type CoinFaceSource = { src: string; ring?: { src: string; diameter: string } };

/** Keep the issuer separate. The display label can already include the issuer. */
export const coinOf = (token: Pick<TokenInfo, "id" | "issuer" | "name" | "icon">, accepted: boolean): Coin => ({
    issuer: token.issuer,
    name: token.name || "#" + token.id,
    icon: token.icon,
    accepted,
});

/** The plugin only passes a CID. Only the page loads the picture, and only
 * after checking acceptance. Render the SVG as an image, never page markup. */
export function coinSource(coin: Coin, answer: CoinImage): CoinFaceSource | undefined {
    const svg = typeof answer.svg === "string" && answer.svg.startsWith("<svg ")
        ? "data:image/svg+xml," + encodeURIComponent(answer.svg) : undefined;
    if (coin.icon) {
        if (!coin.accepted || answer.icon !== coin.icon || !/^b[a-z2-7]{58}$/.test(coin.icon)) return;
        const src = iconAddress(coin.icon);
        const { inside } = answer;
        if (svg && Number.isInteger(inside) && inside > 0 && inside <= 10000) {
            return { src, ring: { src: svg, diameter: String(inside / 100) + "%" } };
        }
        return { src };
    }
    if (answer.icon === "" && svg) return { src: svg };
}

type Pending = { coin: Coin; result: Promise<CoinFaceSource | undefined>; done: (src?: CoinFaceSource) => void };
type Ask = (method: "coin_images", args: { tokens: Coin[]; size: number }) => Promise<unknown>;

/** One request per group of mounted icons of the same size, including repeated
 * rows. A new render after an icon or acceptance change asks independently. */
export function coinReader(ask: Ask) {
    const batches = new Map<number, Map<string, Pending>>();
    async function flush(size: number, batch: Map<string, Pending>) {
        batches.delete(size);
        const rows = Array.from(batch.values());
        for (let start = 0; start < rows.length; start += 64) {
            const group = rows.slice(start, start + 64);
            try {
                const answers = await ask("coin_images", { tokens: group.map(({ coin }) => coin), size });
                if (Array.isArray(answers) && answers.length === group.length) {
                    group.forEach(({ coin, done }, i) => done(coinSource(coin, answers[i])));
                    continue;
                }
            } catch {
                // Keep the disc when the plugin is unavailable.
            }
            group.forEach(({ done }) => done());
        }
    }
    return (coin: Coin, size: number) => {
        let batch = batches.get(size);
        if (!batch) {
            const pending = new Map<string, Pending>();
            batches.set(size, pending);
            batch = pending;
            void Promise.resolve().then(() => flush(size, pending));
        }
        // A colon is outside the account, token name and CID alphabets.
        const key = [coin.issuer, coin.name, coin.icon, coin.accepted].join(":");
        const known = batch.get(key);
        if (known) return known.result;
        let done!: Pending["done"];
        const result = new Promise<CoinFaceSource | undefined>((resolve) => { done = resolve; });
        batch.set(key, { coin, result, done });
        return result;
    };
}

export const readCoinImage = coinReader(callWallet);

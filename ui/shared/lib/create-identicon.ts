import { glass, identicon } from "../../vendor/dicebear--collection.mjs";
import { createAvatar } from "../../vendor/dicebear--core.mjs";
import { z } from "../../vendor/zod.mjs";

import { zAccount } from "./schemas/account";

export type AvatarType = "identicon" | "glass";

export const createIdenticon = (
    seed: string,
    type: AvatarType = "identicon",
): string =>
    createAvatar(type === "identicon" ? identicon : glass, {
        seed,
        size: 40,
        backgroundColor: ["27272a"],
        scale: 110,
    }).toDataUri();

export const generateAvatar = (
    chainId: string,
    account: z.infer<typeof zAccount>,
    type: AvatarType = "identicon",
) => createIdenticon(chainId + account, type);

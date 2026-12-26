import { useLocalStorage } from "../../vendor/usehooks-ts.mjs";
import { z } from "../../vendor/zod.mjs";

import { zAccount } from "../lib/schemas/account";

const randomText = () => Math.random().toString(36).substring(2, 15);

export const useCacheBust = () => {
    const [bustedData, setBustedData] = useLocalStorage<{
        bustedUser: string;
        bustData: string;
    }>("cache-bust", { bustedUser: "", bustData: randomText() });

    return {
        bustedUser: bustedData.bustedUser,
        bustData: bustedData.bustData,
        setBustedUser: (user: z.infer<typeof zAccount>) =>
            setBustedData({ bustedUser: user, bustData: randomText() }),
    };
};

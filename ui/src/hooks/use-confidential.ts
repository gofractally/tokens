import { useEffect, useState } from "react";
import { confidentialQuery } from "../generated/confidential.pql";
import { vaultProblem } from "../lib/confidential";
import { useLiveQuery } from "./use-live-query";

/** One live, uncached answer for an explicitly opened token. Closing the
 * balance or switching back to a public transfer drops the subscription. */
export function useConfidential(user: string, token?: number) {
    const query = useLiveQuery(
        "confidential",
        confidentialQuery,
        token === undefined ? undefined : { token },
        user,
        (data, _, failed) => !failed && data.user === user ? data.confidential ?? undefined : undefined,
        { sensitive: true },
    );
    const [slow, setSlow] = useState(false);
    useEffect(() => {
        if (!query.isLoading) {
            setSlow(false);
            return;
        }
        if (slow) return;
        const timer = setTimeout(() => setSlow(true), 15_000);
        return () => clearTimeout(timer);
    }, [token, user, query.isLoading, slow]);
    return {
        balance: query.data,
        problem: vaultProblem(query.error),
        failed: query.isError || (slow && query.isLoading),
        retry() {
            setSlow(false);
            query.refetch();
        },
    };
}

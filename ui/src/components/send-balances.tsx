import { Label } from "../../shared/shadcn/ui/label";

/** The receiving address determines whether the payer can choose a source.
 * A confidential address must never become a public send. */
export function SendSource({ account, confidential, fixed, change }: {
    account: string;
    confidential: boolean;
    fixed: boolean;
    change: (value: boolean) => void;
}) {
    return (
        <div className="min-w-0 space-y-1.5">
            <Label htmlFor="send-source">From</Label>
            <select
                id="send-source"
                className="border-input bg-background h-9 w-full rounded-md border px-2 text-sm shadow-xs"
                value={confidential ? "confidential" : "public"}
                disabled={fixed}
                onChange={(e) => change(e.target.value === "confidential")}
            >
                <option value="public">Public · @{account}</option>
                <option value="confidential">Confidential · @{account}</option>
            </select>
        </div>
    );
}

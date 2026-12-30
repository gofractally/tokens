import { useState } from "react";
import { Link, useLocation } from "../../vendor/react-router-dom.mjs";

import { PrivateReceive, PrivateSwitch, useReceivingToken } from "../components/private-receive";
import { FormScreen } from "../components/screen";

import { useWallet } from "../hooks/use-wallet";

import { CopyButton } from "../../shared/components/copy-button";

export const Receive = () => {
    const { user } = useWallet();
    return <ReceiveForm key={user} />;
};

function ReceiveForm() {
    const { user } = useWallet();
    const location = useLocation();
    const [confidential, setConfidential] = useState(false);
    const preset = typeof location.state?.token === "number" ? location.state.token : undefined;
    const { field, valid, info } = useReceivingToken("receive", confidential, preset);
    return (
        <FormScreen
            title="Receive"
            lede={confidential
                ? "Share a private address for a token you’ve enabled."
                : "Anyone who knows your account name can send you tokens."}
        >
            <PrivateSwitch id="receive-private" checked={confidential} onChange={setConfidential} />
            {confidential ? (
                <>
                    {field}
                    {valid && <PrivateReceive user={user} token={info} />}
                </>
            ) : (
                <>
                    <div className="bg-muted flex items-center justify-between rounded-2xl px-4 py-3">
                        <span className="font-mono text-lg" data-testid="my-account">
                            {user}
                        </span>
                        <CopyButton text={user} ariaLabel="Copy your account name" />
                    </div>
                    <p className="text-muted-foreground text-sm">
                        Payments appear in your wallet right away. They wait for
                        you to accept them unless you’ve turned on automatic acceptance
                        for that token.
                    </p>
                    <p className="text-sm">
                        To ask for a particular amount,{" "}
                        <Link
                            to="/request"
                            state={location.state}
                            className="font-semibold underline underline-offset-2"
                        >
                            make a request link
                        </Link>
                        .
                    </p>
                </>
            )}
        </FormScreen>
    );
}

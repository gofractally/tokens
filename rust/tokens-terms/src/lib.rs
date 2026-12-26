//! THE TERMS PAGE OF A TOKEN, the one piece every issuer uses
//! (gofractally/psibase#2404, decision 33): "Every issuer serves its
//! token's terms at one address: `https://<issuer>.<network>/token/<name or
//! number>/terms`, a page with the contract in words and Accept and
//! Reject buttons."
//!
//! An issuer adds the page by answering its host's requests with
//! [`serve`] (see `../TERMS-PAGE.md`):
//!
//! ```ignore
//! #[action]
//! fn serveSys(request: HttpRequest, socket: Option<i32>, user: Option<AccountNumber>) -> Option<HttpReply> {
//!     tokens_terms::serve(&request)
//! }
//! ```
//!
//! WHAT THE PAGE IS MADE OF
//!
//! * The token's settings, read from the token service when the page is
//!   asked for (`tokens.getToken`, the record the query service's `token`
//!   answers from), said in words here: [`rights`]. The page is a whole
//!   document without its script.
//! * The issuer's own text: a file of the issuer's site,
//!   `/token/<number>/terms.txt` for one token or `/token/terms.txt` for
//!   all of the issuer's tokens. Plain text; shown as paragraphs.
//! * Two buttons, which the page's script (`/token/terms.js`) connects to
//!   the tokens plugin through the supervisor, as any app's page calls
//!   another app's plugin: the user is asked before this app may act for
//!   them, and signing is the supervisor's.
//! * A return address, where an app sent the visitor with one
//!   (`?return=`): shown as a link, never followed by the page.
//!
//! WHAT THE PAGE IS TRUSTED WITH: nothing. It runs on the issuer's
//! origin. It is told nothing of who is asking (this crate never reads
//! `user`), holds no token and sets no session. Its content policy is set
//! here, and is the policy every app's page has (Sites' default) with
//! what the page does not use taken out.

use psibase::services::tokens::{Proxies, TokenRow, TokenSettings};
use psibase::{AccountNumber, HttpHeader, HttpReply, HttpRequest, ServiceWrapper};

/// The page's script, its rules and its style sheet, served by every
/// issuer under these addresses.
pub const SCRIPT_PATH: &str = "/token/terms.js";
pub const LOGIC_PATH: &str = "/token/terms-logic.js";
pub const STYLE_PATH: &str = "/token/terms.css";

/// The issuer's own text for all of its tokens: a file of its site.
pub const TEXT_PATH: &str = "/token/terms.txt";

/// The issuer's own text for one token, which is shown in place of
/// [`TEXT_PATH`] where the site has it.
pub fn text_path(token: u32) -> String {
    format!("/token/{token}/terms.txt")
}

/// The most of an issuer's text the page shows, in bytes.
pub const MAX_TEXT: usize = 16 * 1024;

const SCRIPT: &str = r#####"// The script of a token's terms page (/token/<name or number>/terms on
// the issuer's host): it says where the signed-in account stands with the
// token and connects the two buttons. What it says and what a button does
// are decided in terms-logic.js; this file asks and draws.
//
// IT IS TRUSTED WITH NOTHING. It runs on the issuer's origin. It holds no
// token and no key and sets no session. Who is signed in is what this
// host's node answers (`account`, /common/account.js). Where the account
// stands and its choice are calls of the tokens plugin through the
// supervisor, as any app's page makes them: before this app may read
// where the user stands or act for them, the user is asked, on the
// supervisor's own page, and comes back to this address to press again.
// Signing is the supervisor's.
import { account } from "/common/account.js";
import { afterAsking, call, done, returnAddress, view } from "/token/terms-logic.js";

const data = document.body.dataset;
const token = Number(data.token);
/** @type {import("./terms-logic.js").Facts} */
const facts = {
    name: data.name ?? "",
    issuer: data.issuer ?? "",
    cancelled: data.cancelled === "true",
    approves: data.approves === "true",
    user: undefined,
    standing: null,
};
/** Where the user comes back to after being asked on the supervisor's page: this address, with what it was given. */
const HERE = window.location.pathname + window.location.search;

const el = (id) => document.getElementById(id);
const show = (id, text) => {
    const node = el(id);
    node.textContent = text ?? "";
    node.hidden = !text;
};
let busy = false;

const draw = () => {
    const v = view(facts);
    el("standing").textContent = v.status;
    document.body.dataset.standing = !facts.user ? "nobody" : (facts.standing ?? "unknown");
    for (const [id, choice] of [["accept", v.accept], ["reject", v.reject]]) {
        el(id).hidden = !choice;
        el(id).disabled = busy;
        el(id).dataset.does = choice?.does ?? "";
    }
    el("sign-in").hidden = !v.signIn;
    el("check").hidden = !v.check;
    el("check").disabled = busy;
    el("says").textContent = [v.accept?.says, v.reject?.says].filter(Boolean).join(" ");
};

// The way back to the app that sent the visitor here, as a link the
// visitor may press: shown from the start, never followed by this page,
// and nothing is added to it.
const back = returnAddress(new URLSearchParams(window.location.search).get("return"), window.location.href);
if (back) {
    el("back-link").href = back;
    el("back-link").textContent = back;
    el("back-host").textContent = new URL(back).host;
    el("back").hidden = false;
}

// Whether the user has let this page's app ask the wallet before, on this
// browser: only then is the wallet asked as the page loads, since asking
// for the first time takes the user away to the supervisor's page. A hint
// and nothing else (a name and "1"): the supervisor decides.
const hint = () => `token-terms:asked:${facts.user}`;
const askedBefore = () => {
    try {
        return window.localStorage.getItem(hint()) === "1";
    } catch {
        return false;
    }
};
const noteAsked = () => {
    try {
        window.localStorage.setItem(hint(), "1");
    } catch {
        // No storage: the wallet is asked on a press only.
    }
};

/** A call of the tokens plugin, as the signed-in user. */
const plugin = async (intf, method, params) => {
    const { getSupervisor } = await import("/common/common-lib.js");
    return getSupervisor().functionCall(
        { service: "tokens", plugin: "plugin", intf, method, params },
        { enabled: true, returnPath: HERE },
    );
};

/** Asks the wallet where the account stands with the token. */
const read = async () => {
    const found = await plugin("helpers", "acceptance", [token]);
    noteAsked();
    facts.standing = found === "accepted" || found === "rejected" ? found : "none";
};

const message = (e) => (e && typeof e === "object" && "message" in e ? String(e.message) : String(e));

/** Runs `work` with the buttons held, and says what went wrong. */
const during = async (work) => {
    if (busy) return;
    busy = true;
    show("error", "");
    draw();
    try {
        await work();
    } catch (e) {
        show("error", message(e));
    } finally {
        busy = false;
        draw();
    }
};

const press = (pressed) =>
    during(async () => {
        show("note", "");
        const v = view(facts);
        let choice = pressed === "accept" ? v.accept : v.reject;
        if (choice && facts.standing === null) {
            await read();
            // It stands otherwise than the button said: shown, not acted on.
            choice = afterAsking(pressed, view(facts));
        }
        if (!choice) return;
        const sent = call(choice.does, token);
        if (sent) {
            // The account the page shows is the one that acts, or nobody:
            // this host may have been entered as another meanwhile (a
            // switch in another tab). The node is asked now.
            const now = await account.refresh();
            if (now !== facts.user) {
                const shownAs = facts.user;
                facts.user = now ?? null;
                facts.standing = null;
                const is = now === undefined ? "the node could not say who is signed in now" : now ? `this host is now signed in as ${now}` : "nobody is signed in now";
                throw new Error(`This page was open as ${shownAs}; ${is}. Nothing was done.`);
            }
            await plugin(sent.intf, sent.method, sent.params);
            await read();
        }
        show("note", done(choice.does, facts));
    });

el("accept").addEventListener("click", () => press("accept"));
el("reject").addEventListener("click", () => press("reject"));
el("check").addEventListener("click", () => during(read));
el("sign-in").addEventListener("click", () => void account.signIn());

const start = async () => {
    const who = await account.ready;
    if (who === undefined) {
        // The node could not be asked. Nothing is concluded.
        show("error", "This page could not ask the node who is signed in. Load it again.");
        return;
    }
    facts.user = who;
    draw();
    if (facts.user && !facts.cancelled && askedBefore()) await during(read);
};
account.on("change", (who) => {
    if (who === facts.user) return;
    facts.user = who;
    facts.standing = null;
    show("note", "");
    draw();
    if (who && !facts.cancelled && askedBefore()) void during(read);
});
draw();
void start();
"#####;
const LOGIC: &str = r#####"// The rules of a token's terms page: what it says and what its two
// buttons do, for each way an account can stand with a token, and which
// return address it shows. No page, no chain: `terms.js` draws what this
// says (and the wallet's unit tests run it,
// `ui/src/lib/terms-page.test.ts`).
//
// WHERE THE ACCOUNT STANDS is one fact the tokens plugin tells an app the
// user has allowed (`helpers.acceptance`): "none", "accepted" or
// "rejected". Until the user has allowed this page's app, it is not known
// here, and the first press of a button asks.
//
// WHAT THE BUTTONS DO, with what the token service has today:
//
//   accept   `accept(token)`: the account agrees to the issuer's terms
//            and holds a balance of the token from then on (empty at
//            first). Once; there is no un-accept. What is sent to the
//            account afterwards still waits to be claimed, unless the
//            account chooses otherwise in its wallet.
//   refuse   `setState(token, reject)`, for an account that HAS accepted:
//            from now on nobody can send it the token, not even a payment
//            that would wait. It keeps what it holds. Undone by `allow`.
//   allow    `setState(token, ask)`: payments are taken again, and wait
//            to be claimed.
//   decline  for an account that has NOT accepted: nothing is sent. The
//            token service keeps no record of an account's own refusal
//            before it accepts (`setState` needs the balance acceptance
//            opens), and such an account already holds nothing and can be
//            given nothing in its balance. The page says so.

/**
 * @typedef {"none" | "accepted" | "rejected"} Standing
 *
 * @typedef {object} Facts
 * @property {string} name the token, as the page calls it ("PSI", "Token #7")
 * @property {string} issuer
 * @property {boolean} cancelled the issuance is cancelled
 * @property {boolean} approves the issuer chooses its holders now
 * @property {string | null | undefined} user who is signed in; null: nobody; undefined: not known yet
 * @property {Standing | null} standing null: the wallet has not been asked
 *
 * @typedef {object} Choice one button
 * @property {"accept" | "allow" | "refuse" | "decline"} does
 * @property {string} says what pressing it does, in a sentence
 *
 * @typedef {object} View
 * @property {string} status where the reader stands
 * @property {Choice | null} accept
 * @property {Choice | null} reject
 * @property {boolean} signIn offer to sign in
 * @property {boolean} check offer to ask the wallet where the account stands
 */

/** @param {Facts} f @returns {View} */
export const view = (f) => {
    const none = { accept: null, reject: null, signIn: false, check: false };
    if (f.cancelled)
        return { ...none, status: `${f.issuer} has cancelled ${f.name}: nothing of it moves again, and there is nothing to accept.` };
    if (f.user === undefined) return { ...none, status: "" };
    if (f.user === null)
        return { ...none, signIn: true, status: `You are not signed in. Sign in to accept ${f.name} or to refuse it.` };
    const accept = { does: /** @type {const} */ ("accept"), says: `Accept: you agree to these terms and can hold ${f.name} from then on. It is not undone.` };
    const decline = { does: /** @type {const} */ ("decline"), says: `Reject: you do not accept ${f.name}.` };
    if (f.standing === null)
        return {
            ...none,
            accept,
            reject: decline,
            check: true,
            status: `Signed in as ${f.user}. This page has not asked your wallet whether you have accepted ${f.name}: either button asks it first, and you are asked to allow that.`,
        };
    if (f.standing === "none")
        return {
            ...none,
            accept,
            reject: decline,
            status:
                `${f.user} has not accepted ${f.name}.` +
                (f.approves
                    ? ` ${f.issuer} chooses who may hold it: accepting asks the issuer, and if it does not approve your account, nothing is accepted and you are told why.`
                    : ""),
        };
    if (f.standing === "rejected")
        return {
            ...none,
            accept: { does: "allow", says: `Accept: ${f.name} can be sent to you again. Payments wait until you claim them.` },
            status: `${f.user} accepted ${f.name}'s terms and now refuses it: nobody can send you ${f.name}. You keep what you hold.`,
        };
    return {
        ...none,
        reject: { does: "refuse", says: `Reject: from now on nobody can send you ${f.name}. You keep what you hold, and you can change this back.` },
        status: `${f.user} has accepted ${f.name}.`,
    };
};

/**
 * Whether a press made BEFORE the wallet was asked goes on once it has
 * answered. It does only where the button still means what it said:
 * accepting the terms, or declining them. An account that turns out to
 * have accepted already is shown where it stands and presses again,
 * knowing it.
 * @param {"accept" | "reject"} pressed
 * @param {View} now the view with the standing known
 * @returns {Choice | null}
 */
export const afterAsking = (pressed, now) => {
    const choice = pressed === "accept" ? now.accept : now.reject;
    return choice && (choice.does === "accept" || choice.does === "decline") ? choice : null;
};

/** What the page says once a choice has been made. @param {Choice["does"]} did @param {Facts} f */
export const done = (did, f) =>
    ({
        accept: `You accepted ${f.name}.`,
        allow: `${f.name} can be sent to you again.`,
        refuse: `You refuse ${f.name} from now on.`,
        decline: `Nothing was sent, and nothing needs to be: an account that has not accepted ${f.name} holds none of it, and nothing of it can land in its balance. A payment of ${f.name} sent to you waits with its sender until you accept the token or send the payment back from your wallet. The network keeps no record of a refusal by an account that has not accepted.`,
    })[did];

/**
 * The plugin call a choice is, of `tokens:plugin`; null for `decline`,
 * which sends nothing.
 * @param {Choice["does"]} does @param {number} token
 */
export const call = (does, token) =>
    does === "accept"
        ? { intf: "settings", method: "acceptToken", params: [token] }
        : does === "refuse"
          ? { intf: "settings", method: "setTokenState", params: [token, "reject"] }
          : does === "allow"
            ? { intf: "settings", method: "setTokenState", params: [token, "ask"] }
            : null;

/**
 * THE RETURN ADDRESS an app sent the visitor with (`?return=`), where the
 * page will show it as a link: only an https address of an app's host on
 * this network (the page's own host with its first label replaced, the
 * same port), with no user or password in it. Anything else is null and
 * is not shown. The page never follows it by itself and adds nothing to
 * it: no token, no session, not what the user chose. The app asks the
 * tokens plugin again when the user is back.
 * @param {string | null} given the parameter as it came
 * @param {string} here this page's address
 * @returns {string | null}
 */
export const returnAddress = (given, here) => {
    if (!given || given.length > 2048) return null;
    let to, at;
    try {
        to = new URL(given);
        at = new URL(here);
    } catch {
        return null;
    }
    if (to.protocol !== "https:" || to.username || to.password) return null;
    const dot = at.host.indexOf(".");
    if (dot < 1) return null;
    const root = at.host.slice(dot); // ".network" with its port
    if (!to.host.endsWith(root)) return null;
    const app = to.host.slice(0, -root.length);
    // One label, an account's name; the node's own hosts (x-…) are no app's.
    if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(app) || app.startsWith("x-")) return null;
    return to.href;
};
"#####;
const STYLE: &str = r#####"/* A token's terms page: the same on every issuer's host. */
:root {
    color-scheme: light dark;
    --bg: #ffffff;
    --fg: #18181b;
    --muted: #52525b;
    --border: #d4d4d8;
    --panel: #f4f4f5;
    --link: #1d4ed8;
    --go: #4f46e5;
    --go-fg: #ffffff;
    --bad: #b91c1c;
}
@media (prefers-color-scheme: dark) {
    :root {
        --bg: #09090b;
        --fg: #fafafa;
        --muted: #a1a1aa;
        --border: #27272a;
        --panel: #18181b;
        --link: #60a5fa;
        --go: #6366f1;
        --bad: #f87171;
    }
}
* {
    box-sizing: border-box;
}
body {
    margin: 0;
    background: var(--bg);
    color: var(--fg);
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    line-height: 1.6;
}
main {
    max-width: 40rem;
    margin: 0 auto;
    padding: 3rem 1.5rem 4rem;
}
.eyebrow {
    margin: 0;
    color: var(--muted);
    font-size: 0.875rem;
    font-weight: 500;
    letter-spacing: 0.05em;
    text-transform: uppercase;
}
h1 {
    margin: 0.25rem 0 1rem;
    font-size: 2.25rem;
    line-height: 1.2;
    overflow-wrap: anywhere;
}
h2 {
    margin: 2rem 0 0.5rem;
    font-size: 1.125rem;
}
p {
    margin: 0.5rem 0;
    overflow-wrap: anywhere;
}
ul {
    margin: 0.5rem 0;
    padding-left: 1.25rem;
}
li {
    margin: 0.35rem 0;
}
li[data-held="true"] {
    font-weight: 600;
}
dl {
    margin: 0.5rem 0;
}
dl div {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.35rem 0;
    border-bottom: 1px solid var(--border);
}
dt {
    color: var(--muted);
}
dd {
    margin: 0;
    text-align: right;
    font-variant-numeric: tabular-nums;
}
a {
    color: var(--link);
}
code {
    padding: 0.1em 0.35em;
    border-radius: 0.25rem;
    background: var(--panel);
    font-size: 0.95em;
}
.muted {
    color: var(--muted);
    font-size: 0.9rem;
}
[data-testid="terms-text"] {
    padding: 0.5rem 1rem;
    border-left: 3px solid var(--border);
    background: var(--panel);
}
[data-testid="terms-choice"] {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
}
.buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0.75rem 0;
}
button {
    padding: 0.5rem 1.25rem;
    border: 1px solid var(--border);
    border-radius: 0.6rem;
    background: var(--panel);
    color: var(--fg);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
}
button#accept,
button#sign-in {
    border-color: var(--go);
    background: var(--go);
    color: var(--go-fg);
}
button:disabled {
    opacity: 0.6;
    cursor: default;
}
[hidden] {
    display: none !important;
}
#error {
    color: var(--bad);
}
button.quiet {
    font-weight: 400;
}
"#####;

/// What every page of this convention says of a token whose issuer may
/// route any of its actions to its own contract (the wallet's words).
pub const RUN_BY_ISSUER: &str =
    "this token is run by its issuer's contract; the network guarantees only its interface";

// ---------------------------------------------------------------------
// The address

/// A token's name, as the token service holds it.
pub use psibase::services::token_types::TokenName as Name;

/// How a request names a token: by its number, or by the name its
/// issuer gave it (the issuer is the account of the host that is asked,
/// so the name alone says which token: `/token/usd-savings/terms` on
/// `mybank`'s host, `/token/psi/terms` on `psi`'s).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TokenName {
    Number(u32),
    Named(Name),
}

/// The name in a terms address: `Some` for a path of the form
/// `/token/<name>/terms`, and inside it the token's name, or `None` where
/// what stands there is neither a token's number nor a name.
pub fn name_in_path(path: &str) -> Option<Option<TokenName>> {
    let name = path.strip_prefix("/token/")?.strip_suffix("/terms")?;
    if name.is_empty() || name.contains('/') {
        return None;
    }
    Some(token_name(name))
}

/// A token as an address names it: digits are its number, anything else
/// the name its issuer gave it, exactly as it is written (small letters).
pub fn token_name(name: &str) -> Option<TokenName> {
    if name.bytes().all(|b| b.is_ascii_digit()) {
        // (`parse` alone would take a sign; ten digits hold any u32.)
        return match name.parse::<u32>() {
            Ok(id) if id != 0 && name.len() <= 10 => Some(TokenName::Number(id)),
            _ => None,
        };
    }
    Name::from_exact(name).map(TokenName::Named)
}

/// The name a terms address is written with: the name the token's issuer
/// gave it (which never changes), else its number.
pub fn address_name(token: u32, named: Option<&Name>) -> String {
    match named.and_then(|name| name.text()) {
        Some(name) => name,
        None => token.to_string(),
    }
}

/// The terms address of a token, without its scheme (`//host/path`: a
/// link written so keeps the scheme of the page it is on). `root` is the
/// network's host with its port where it has one; `name` is the token's
/// name or number ([`address_name`]). THE ONE SPELLING of the convention in Rust; the
/// wallet's is `termsUrl` (`ui/src/lib/issuer.ts`).
pub fn terms_address(root: &str, issuer: AccountNumber, name: &str) -> String {
    format!("//{issuer}.{root}/token/{name}/terms")
}

// ---------------------------------------------------------------------
// The words

/// One right of a token's issuer, as a sentence said to somebody who
/// holds or may hold the token.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Right {
    /// Which right this is: stable, for tests and for the page's markup.
    pub key: &'static str,
    /// The issuer holds the right now.
    pub held: bool,
    pub text: String,
}

/// A set of proxy groups in words: "transfers, balances"; "nothing".
pub fn proxy_words(bits: Proxies) -> String {
    let names: Vec<&str> = [
        (Proxies::TRANSFER, "transfers"),
        (Proxies::ACCEPT, "who may hold it"),
        (Proxies::SET_UP, "setting up escrows and offers"),
        (Proxies::READ, "balances"),
    ]
    .iter()
    .filter(|(bit, _)| bits.any(*bit))
    .map(|(_, name)| *name)
    .collect();
    if names.is_empty() {
        "nothing".to_string()
    } else {
        names.join(", ")
    }
}

/// Each right of the token's issuer: always these six, in this order,
/// in the words the wallet uses (`ui/src/lib/issuer.ts`, `issuerRights`).
pub fn rights(token: &TokenRow) -> Vec<Right> {
    let has = |flag: TokenSettings| token.flags.any(flag);
    let unrecallable = has(TokenSettings::UNRECALLABLE);
    let unfreezable = has(TokenSettings::UNFREEZABLE);
    let uncancellable = has(TokenSettings::UNCANCELLABLE);
    let sees_all = has(TokenSettings::ISSUER_SEES_ALL);
    let open_to_all = !token.may_proxy.any(Proxies::ACCEPT);
    let approves_holders = token.proxies.any(Proxies::ACCEPT);
    let right = |key, held, text: &str| Right {
        key,
        held,
        text: text.to_string(),
    };
    vec![
        Right {
            key: "proxies",
            held: !token.may_proxy.is_empty(),
            text: if token.may_proxy.is_empty() {
                "The network's own rules run this token, for good: its issuer's contract is never asked.".to_string()
            } else {
                format!(
                    "The issuer's contract runs part of this token: {RUN_BY_ISSUER}. Asked now about: {}. May come to be asked about: {}.",
                    proxy_words(token.proxies),
                    proxy_words(token.may_proxy)
                )
            },
        },
        right(
            "take",
            !unrecallable,
            if unrecallable {
                "The issuer gave up taking funds: it can never take this token from any address."
            } else {
                "The issuer can take funds from any address of this token, yours included."
            },
        ),
        right(
            "freeze",
            !unfreezable,
            if unfreezable {
                "The issuer gave up freezing: it can never freeze an address of this token."
            } else {
                "The issuer can freeze any address of this token: frozen, nothing goes in or out."
            },
        ),
        right(
            "cancel",
            !uncancellable,
            if token.cancelled != 0 {
                "The issuer has cancelled this token: nothing of it moves again, and what is left of it is being removed."
            } else if uncancellable {
                "The issuer gave up cancelling: it can never cancel this token."
            } else {
                "The issuer can cancel this token; balances are then gone."
            },
        ),
        right(
            "holders",
            !open_to_all,
            if open_to_all {
                "The issuer has no say over who may hold it, for good: anyone may accept this token."
            } else if approves_holders {
                "The issuer chooses who may hold it: you can accept this token only if the issuer approves your account, in advance or when its contract is asked."
            } else {
                "Anyone may hold it, unless the issuer rejects their account first. The issuer can start choosing who may hold it."
            },
        ),
        right(
            "sees",
            sees_all,
            if sees_all {
                "The issuer can see your balance and transfers of this token."
            } else {
                "The issuer cannot see your balance and transfers of this token, except those it is a party of. This can never change."
            },
        ),
    ]
}

/// An amount in the token's smallest unit as a decimal with the token's
/// places, its whole part grouped in threes: 10000000000000 at 4 places
/// is "1,000,000,000.0000".
pub fn amount(units: u64, precision: u8) -> String {
    let digits = units.to_string();
    let places = precision as usize;
    let digits = if digits.len() <= places {
        format!("{}{digits}", "0".repeat(places + 1 - digits.len()))
    } else {
        digits
    };
    let (whole, part) = digits.split_at(digits.len() - places);
    let mut grouped = String::new();
    for (at, digit) in whole.chars().enumerate() {
        if at > 0 && (whole.len() - at) % 3 == 0 {
            grouped.push(',');
        }
        grouped.push(digit);
    }
    if places == 0 {
        grouped
    } else {
        format!("{grouped}.{part}")
    }
}

/// What a token is called on the page, by the one rule
/// (`psibase::services::token_types::label`): its name alone where that
/// is its issuer's account name ("psi"), else "mybank.usd-savings", and
/// "alice.#7" while its issuer has not named it. `named`: the name its
/// issuer gave it (`tokens.getName`).
pub fn display_name(token: &TokenRow, named: Option<&Name>) -> String {
    psibase::services::token_types::label(token.issuer, named.copied(), token.id)
}

/// The supply, as label and value, in the order the page lists it.
pub fn supply(token: &TokenRow) -> Vec<(&'static str, String)> {
    let p = token.precision;
    vec![
        (
            "In circulation",
            amount(token.issued.saturating_sub(token.retired), p),
        ),
        ("Ever minted", amount(token.issued, p)),
        (
            "Destroyed (burned, or taken by the issuer)",
            amount(token.retired, p),
        ),
        ("Most that can ever be minted", amount(token.max_issued, p)),
        ("Decimal places", p.to_string()),
    ]
}

// ---------------------------------------------------------------------
// The document

/// Text as the content of an element or the value of an attribute.
pub fn escape(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for c in text.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            c => out.push(c),
        }
    }
    out
}

/// The issuer's text as paragraphs: a blank line ends one. Nothing in it
/// is markup. At most [`MAX_TEXT`] bytes of it are shown.
pub fn paragraphs(text: &str) -> String {
    let mut end = text.len().min(MAX_TEXT);
    while !text.is_char_boundary(end) {
        end -= 1;
    }
    let shown = text[..end].replace("\r\n", "\n");
    let mut out = String::new();
    for paragraph in shown.split("\n\n").map(str::trim).filter(|p| !p.is_empty()) {
        out.push_str("<p>");
        out.push_str(&escape(paragraph).replace('\n', "<br>"));
        out.push_str("</p>");
    }
    if end < text.len() {
        out.push_str("<p class=\"muted\">(The issuer's text is longer than this page shows.)</p>");
    }
    out
}

fn document(title: &str, body_attributes: &str, main: &str, script: bool) -> String {
    let script = if script {
        format!("<script type=\"module\" src=\"{SCRIPT_PATH}\"></script>")
    } else {
        String::new()
    };
    format!(
        "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">\
         <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\
         <meta name=\"referrer\" content=\"no-referrer\">\
         <title>{}</title><link rel=\"stylesheet\" href=\"{STYLE_PATH}\"></head>\
         <body{body_attributes}><main>{main}</main>{script}</body></html>",
        escape(title)
    )
}

/// The terms page of `token`, which is `issuer`'s. `text`: the issuer's
/// own, if its site has one. `root`: the network's host, with its port.
pub fn terms_page(
    token: &TokenRow,
    named: Option<&Name>,
    text: Option<&str>,
    root: &str,
) -> String {
    let name = display_name(token, named);
    let issuer = token.issuer.to_string();
    let mut main = String::new();
    main.push_str("<p class=\"eyebrow\">Token terms</p>");
    main.push_str(&format!(
        "<h1 data-testid=\"terms-title\">{}</h1>",
        escape(&name)
    ));
    main.push_str(&format!(
        "<p data-testid=\"terms-issuer\">Token #{}, issued by <b>{}</b>, the account that created it. \
         A token's issuer never changes. Accepting a token is agreeing to its issuer's terms: \
         what the network lets the issuer do, below, and what the issuer says itself.</p>",
        token.id,
        escape(&issuer)
    ));

    main.push_str("<h2>What the issuer can do</h2><ul data-testid=\"terms-rights\">");
    for right in rights(token) {
        main.push_str(&format!(
            "<li data-right=\"{}\" data-held=\"{}\">{}</li>",
            right.key,
            right.held,
            escape(&right.text)
        ));
    }
    main.push_str("</ul><p class=\"muted\">These are the token's settings on the chain, as they are now. The network enforces them; no text changes them.</p>");

    main.push_str("<h2>Supply</h2><dl data-testid=\"terms-supply\">");
    for (label, value) in supply(token) {
        main.push_str(&format!(
            "<div><dt>{}</dt><dd>{}</dd></div>",
            escape(label),
            escape(&value)
        ));
    }
    main.push_str("</dl>");
    if token.issued >= token.max_issued {
        main.push_str(
            "<p data-testid=\"terms-all-minted\">All that can ever be minted has been minted.</p>",
        );
    }

    main.push_str("<h2>From the issuer</h2>");
    match text.map(paragraphs).filter(|shown| !shown.is_empty()) {
        Some(shown) => main.push_str(&format!("<div data-testid=\"terms-text\">{shown}</div>")),
        None => main.push_str(&format!(
            "<p class=\"muted\" data-testid=\"terms-no-text\">{} has published no text of its own for this token.</p>",
            escape(&issuer)
        )),
    }

    // The part the script fills in. Without it the page is the terms and
    // a link to the wallet.
    main.push_str(&format!(
        "<h2>Your choice</h2><section data-testid=\"terms-choice\">\
         <p id=\"standing\" role=\"status\" data-testid=\"terms-standing\"></p>\
         <div class=\"buttons\">\
         <button id=\"accept\" type=\"button\" data-testid=\"terms-accept\" hidden>Accept</button>\
         <button id=\"reject\" type=\"button\" data-testid=\"terms-reject\" hidden>Reject</button>\
         <button id=\"sign-in\" type=\"button\" data-testid=\"terms-sign-in\" hidden>Sign in</button>\
         <button id=\"check\" type=\"button\" class=\"quiet\" data-testid=\"terms-check\" hidden>Show where I stand</button>\
         </div>\
         <p id=\"says\" class=\"muted\" data-testid=\"terms-says\"></p>\
         <p id=\"note\" data-testid=\"terms-note\" hidden></p>\
         <p id=\"error\" role=\"alert\" data-testid=\"terms-error\" hidden></p>\
         <p id=\"back\" data-testid=\"terms-back\" hidden>You were sent here from <b id=\"back-host\"></b>. \
         When you are done: <a id=\"back-link\" rel=\"noreferrer\" data-testid=\"terms-back-link\"></a></p>\
         <noscript><p>The buttons need this page's script. You can accept a token, or refuse it, in your \
         <a href=\"//tokens.{root}/token/{id}\">wallet</a>.</p></noscript>\
         <p class=\"muted\">Your <a data-testid=\"terms-wallet\" href=\"//tokens.{root}/token/{id}\">wallet</a> shows what you hold of this token and what waits for you.</p>\
         </section>",
        root = escape(root),
        id = token.id,
    ));

    let attributes = format!(
        " data-token=\"{}\" data-name=\"{}\" data-issuer=\"{}\" data-cancelled=\"{}\" data-approves=\"{}\"",
        token.id,
        escape(&name),
        escape(&issuer),
        token.cancelled != 0,
        token.proxies.any(Proxies::ACCEPT),
    );
    document(
        &format!("{name} terms · {issuer}"),
        &attributes,
        &main,
        true,
    )
}

/// The answer to a terms address that names a token of another issuer:
/// which issuer, and the token's terms address there.
pub fn other_issuer_page(
    token: &TokenRow,
    named: Option<&Name>,
    asked: AccountNumber,
    name: &str,
    root: &str,
) -> String {
    let address = terms_address(root, token.issuer, name);
    let main = format!(
        "<p class=\"eyebrow\">Token terms</p><h1 data-testid=\"terms-title\">Not this issuer's token</h1>\
         <p data-testid=\"terms-not-ours\">{} (token #{}) is issued by <b>{}</b>, not by <b>{}</b>. \
         A token's terms are its issuer's: <a data-testid=\"terms-right-issuer\" href=\"{}\">{}</a></p>",
        escape(&display_name(token, named)),
        token.id,
        escape(&token.issuer.to_string()),
        escape(&asked.to_string()),
        escape(&address),
        escape(address.trim_start_matches('/')),
    );
    document("Not this issuer's token", "", &main, false)
}

/// The answer to a terms address that names no token.
pub fn no_token_page(issuer: AccountNumber, why: &str) -> String {
    let main = format!(
        "<p class=\"eyebrow\">Token terms</p><h1 data-testid=\"terms-title\">No such token</h1>\
         <p data-testid=\"terms-none\">{} Token terms are at <code>/token/&lt;name or number&gt;/terms</code> on the host of the token's issuer; this is <b>{}</b>'s.</p>",
        escape(why),
        escape(&issuer.to_string()),
    );
    document("No such token", "", &main, false)
}

// ---------------------------------------------------------------------
// The answer

/// What answering needs of the chain. [`OnChain`] is the chain itself; a
/// test hands in its own.
pub trait Chain {
    /// The network's host for a request's host.
    fn root_host(&self, host: &str) -> String;
    /// A token's record.
    fn token(&self, id: u32) -> Option<TokenRow>;
    /// The name the token's issuer gave it, if it has.
    fn token_name(&self, id: u32) -> Option<Name>;
    /// The token `issuer` gave this name to.
    fn token_named(&self, issuer: AccountNumber, name: Name) -> Option<u32>;
    /// A text file of `site`, decoded; nothing where there is none.
    fn site_text(&self, site: AccountNumber, path: &str) -> Option<String>;
}

/// The chain, asked by the service that is answering a request.
pub struct OnChain;

impl Chain for OnChain {
    fn root_host(&self, host: &str) -> String {
        psibase::services::http_server::Wrapper::call()
            .rootHost(host.to_string())
            .to_string_lossy()
            .into_owned()
    }
    fn token(&self, id: u32) -> Option<TokenRow> {
        psibase::services::tokens::Wrapper::call().getToken(id)
    }
    fn token_name(&self, id: u32) -> Option<Name> {
        psibase::services::tokens::Wrapper::call()
            .getName(id)
            .map(|n| n.name)
    }
    fn token_named(&self, issuer: AccountNumber, name: Name) -> Option<u32> {
        psibase::services::tokens::Wrapper::call().getNamed(issuer, name)
    }
    fn site_text(&self, site: AccountNumber, path: &str) -> Option<String> {
        use psibase::services::sites;
        let file = sites::Wrapper::call().getProps(site, path.to_string().into())?;
        if !file.contentType.starts_with("text/plain") {
            return None;
        }
        let data = sites::Wrapper::call().getData(
            site,
            path.to_string().into(),
            file.contentEncoding.is_some(),
        );
        Some(String::from_utf8_lossy(&data).into_owned())
    }
}

/// The page's content policy: Sites' default (what every app's page
/// has), less what this page does not use. Scripts and styles are this
/// host's own files; requests go to this host only; the only frames are
/// the supervisor's and the key vault's, which the shared library makes;
/// the page is framed by nobody and posts no form.
pub fn content_policy(root: &str) -> String {
    format!(
        "default-src 'none';script-src 'self';style-src 'self' 'unsafe-inline';img-src 'self' data:;\
         connect-src 'self';frame-src supervisor.{root} vault.{root};frame-ancestors 'none';\
         base-uri 'none';form-action 'none';object-src 'none';"
    )
}

/// The port of the host a request named (":8080"), or nothing: the
/// request's `host` carries none.
fn port_of(request: &HttpRequest) -> String {
    request
        .get_header("host")
        .and_then(|host| host.rsplit_once(':'))
        .map(|(_, port)| port)
        .filter(|port| {
            !port.is_empty() && port.len() <= 5 && port.bytes().all(|b| b.is_ascii_digit())
        })
        .map(|port| format!(":{port}"))
        .unwrap_or_default()
}

fn file(content_type: &str, body: &str) -> HttpReply {
    HttpReply {
        status: 200,
        contentType: content_type.into(),
        body: body.as_bytes().to_vec().into(),
        // Checked with the node each time: after an upgrade a page never
        // meets an older script.
        headers: vec![
            HttpHeader::new("Cache-Control", "no-cache"),
            HttpHeader::new("X-Content-Type-Options", "nosniff"),
        ],
    }
}

fn html(status: u16, page: String, root: &str) -> HttpReply {
    HttpReply {
        status,
        contentType: "text/html".into(),
        body: page.into_bytes().into(),
        headers: vec![
            // A token's settings and supply are read as the page is made.
            HttpHeader::new("Cache-Control", "no-store"),
            HttpHeader::new("Content-Security-Policy", &content_policy(root)),
            HttpHeader::new("X-Content-Type-Options", "nosniff"),
        ],
    }
}

/// The answer to `request` where it asks for a terms page or one of its
/// files, on `chain`; `None` for every other request. The issuer is the
/// account of the request's host.
pub fn answer(chain: &impl Chain, request: &HttpRequest) -> Option<HttpReply> {
    if request.method != "GET" && request.method != "HEAD" {
        return None;
    }
    let path = request.path();
    match path.as_ref() {
        SCRIPT_PATH => return Some(file("text/javascript", SCRIPT)),
        LOGIC_PATH => return Some(file("text/javascript", LOGIC)),
        STYLE_PATH => return Some(file("text/css", STYLE)),
        _ => {}
    }
    let name = name_in_path(&path)?;

    // Whose host this is: `<issuer>.<the network's host>`.
    let host = request.host.to_ascii_lowercase();
    let root = chain.root_host(&host);
    let issuer = host
        .strip_suffix(&root)
        .and_then(|rest| rest.strip_suffix('.'))
        .and_then(|label| AccountNumber::from_exact(label).ok())?;
    let root = format!("{root}{}", port_of(request));

    let none = |why: &str| Some(html(404, no_token_page(issuer, why), &root));
    let Some(name) = name else {
        return none("That is neither a token's number nor a token's name.");
    };
    let id = match name {
        TokenName::Number(id) => Some(id),
        // (This issuer's token of that name: the host says whose.)
        TokenName::Named(name) => chain.token_named(issuer, name),
    };
    let Some(token) = id.and_then(|id| chain.token(id)) else {
        return none(match name {
            TokenName::Number(_) => "There is no token with that number. (The record of a cancelled token goes when nothing of it is left.)",
            TokenName::Named(_) => "This issuer has no token of that name.",
        });
    };
    // (What its issuer named it: for what the page calls the token.)
    let named = chain.token_name(token.id);
    if token.issuer != issuer {
        // (Only a number reaches here: a name finds this issuer's own.)
        let asked = address_name(token.id, named.as_ref());
        return Some(html(
            404,
            other_issuer_page(&token, named.as_ref(), issuer, &asked, &root),
            &root,
        ));
    }
    let text = chain
        .site_text(issuer, &text_path(token.id))
        .or_else(|| chain.site_text(issuer, TEXT_PATH));
    Some(html(
        200,
        terms_page(&token, named.as_ref(), text.as_deref(), &root),
        &root,
    ))
}

/// What an issuer's `serveSys` answers with: the terms pages of the
/// tokens of the host's account, and `None` for any other request (which
/// then goes to the account's site).
pub fn serve(request: &HttpRequest) -> Option<HttpReply> {
    answer(&OnChain, request)
}

#[cfg(test)]
mod tests;

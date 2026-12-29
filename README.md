# Tokens

The token ledger, live client plugin, terminal view and Home app for Psibase. The primary account is **@tokens**. Its HTTP query service is **@tokens+1**. The **@terms** service lets an issuer without its own service offer a terms page.

## Inspect a coin

Hover over an accepted token to turn it over. You can also focus the large coin on the token page with the keyboard. The back shows the issuer’s registered mark or its generated design, with the token’s own rim text when present. The tooltip includes the issuer and rim text at a readable size. Reduced motion switches sides immediately.

The wallet reads the reverse on demand through its own `coin_backs` client method. A prepared binary query selects only `tokensDisplay(ids) { rim }` and `marks(issuers)`. Accounts draws the reverse via `backs`. Only the wallet page loads accepted image handles through Files. Issuer artwork and words are decorative. The unique token name and issuer remain visible separately.

## Build and test in PsiDE

1. Use a PsiDE kit with the **network-v1** compiler and the SDK in [pside.lock](pside.lock). On Mac, choose **Open from GitHub**, enter **gofractally/tokens** and select **Clone with Git**. A previous UI-only checkout needs a fresh clone or an update.
2. Choose **Tests** → **Run all** or run `psidk test .` to compile the ledger and run its Rust, UI and approval tests. Use `psidk test . --list` for the case names. The stress test simulates 80,000 blocks and can take longer than the other tests combined.
3. Choose **Build** to compile the services, modern client plugin, CLI and web entries. This is a large Rust build. Allow several minutes. The source and SDK are sufficient to build and run these suites offline after cloning.
4. In the Mac app, use **Run in Home** with your private development chain. Review the package replacement, select the confirmation and choose **Build & upgrade in Home**. The desktop host verifies a clean rebuild before updating the system package and its listing. On Home, open **Tokens**.

This package controls the token ledger used by other apps. Use a disposable development chain and test balances. A contract edit can affect the whole chain. The desktop upgrade only targets the private TestUsers node. A public network upgrade requires the operator's normal system package review and authority.

## Project layout

| Location | Role |
|---|---|
| [app.toml](app.toml) and [network.json](network.json) | Source graph and platform package identity |
| [rust/tokens-core](rust/tokens-core/src) | Ledger rules, events, names and in-memory model |
| [rust/tokens](rust/tokens/src) and [rust/tokens-service](rust/tokens-service/src) | Contract tables, actions, history and Wasm entry |
| [rust/r-tokens](rust/r-tokens/src) | HTTP and live queries |
| [rust/terms](rust/terms/src) and [rust/tokens-terms](rust/tokens-terms/src) | Shared terms service and issuer pages |
| [rust/tokens-client-api](rust/tokens-client-api) and [rust/tokens-client-plugin](rust/tokens-client-plugin/src) | Client schema, live state, approvals, permissions, reads and commands |
| [rust/tokens-cli-view](rust/tokens-cli-view/src) | Terminal view |
| [ui](ui), [site](site) and [appstore](appstore) | Home app, approval page, assets and listing |
| [tests](tests) | In-editor Rust and web tests, with fixtures |
| [native](native/README.md) | Extra Cargo and psitest integration suites with pinned platform dependencies |
| [legacy](legacy/README.md) | Older WIT component and its separate Cargo Component build |

PsiDE builds the modern client plugin from this checkout. The network installer preserves the SDK's pinned compatibility component at /plugin.wasm for older callers. Use the [compatibility build guide](legacy/README.md) for changes to that separate component. No precompiled service, client plugin or test module is committed to this repository.

See [source notes](SOURCES.md) for maintenance and [the ledger reference](https://github.com/gofractally/psibase/blob/dcea9c728f779e3fd1c2b515b4c639d3470f5dba/packages/user/Tokens/README.md) for the original service design.

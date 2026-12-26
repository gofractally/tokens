# Tokens source and UI maintenance

The UI and fixtures originated in [Psibase at dcea9c728f](https://github.com/gofractally/psibase/tree/dcea9c728f779e3fd1c2b515b4c639d3470f5dba/packages/user/Tokens). The application sources are covered by the [Psibase MIT license](LICENSE).

## Browser sources

- `ui/src` contains the Tokens pages and approval flow. The source imports use project-relative paths. The display name is Tokens. Wallet remains the name of the balance model in the source and plugin API.
- `site` contains the main and approval documents, the content policy and single-page markers from `site-settings`, and site assets. The approval document loads its own module without React or the main theme. The additional entry in `web.workers` builds that JavaScript module. The page loads it with a module script.
- `ui/shared` contains the components and hooks used from `packages/shared-ui`. `ui/common` contains selected modules from `packages/user/CommonApi/common/packages/common-lib/src`. PsiDE supplies React, React DOM, the common library and the PSIO query runtime.
- `ui/vendor` contains the additional browser modules pinned in [the maintenance lockfile](tools/ui/package-lock.json). See the [dependency licenses](site/DEPENDENCIES.txt). The [theme source](tools/ui/theme.css) is adapted from the shared UI stylesheet.
- `profile.json` and `appstore` contain the app's public name, description and icon. The dependency declarations come from the original listing.

## Tests

The 16 original UI suites run under **Tests** with local clock, document and plugin fixtures. The tests exercise the production components, generated query readers and helpers. The browser suites use the public API from `rust/tokens-client-api`, the display examples in `client-plugin/tests/view-cases.json` and the terms logic in `terms/assets/terms-logic.js`. The 14 binary response fixtures are encoded in `tests/fixtures.json`.

- `tests/psio` includes the SDK's name encoding modules. See the [PSIO package](https://github.com/gofractally/psio/blob/c9504032f069cdb49c6d6b7f6cf6a7add4a0413d/js/package.json) and [arithmetic coding notice](tests/psio/LICENSE.txt).
- `tests/vendor/static.mjs` supplies the [React DOM static renderer](tests/vendor/LICENSES.txt) used by component tests.

## Updating generated inputs

A normal clone, build and test run uses the files in this repository. These optional steps are for maintainers editing the inputs to generated files.

After editing a file in `ui/src/queries` or the client plugin schema, regenerate the typed modules under `ui/src/generated`. Set `PSIDE_SDK` to the kit directory containing `sdk/pql`. The Mac build keeps it under `PsiDE.app/Contents/Resources/lib/PsiDE`. Update affected fixtures when the API changes.

```sh
node tools/prepare-ui.mjs "$PSIDE_SDK"
node tools/prepare-ui.mjs "$PSIDE_SDK" --check
```

After changing package versions, imported library symbols, preference code, theme definitions or Tailwind classes, update the inputs in `tools/ui` and rerun the asset generator from the repository root. The generator scans the project for Tailwind classes and rebuilds the dependency modules, notices and early preference script.

```sh
npm ci --prefix tools/ui --ignore-scripts --legacy-peer-deps
node tools/ui/prepare.mjs
node tools/ui/prepare.mjs --check
```

Remove obsolete chunks named by the generator. Keep the development-only `tools/ui/node_modules` folder out of the project and commit the generated files with the corresponding input changes.

## Ledger, client and queries

The Rust sources come from the same Psibase revision as the UI. The service wrapper re-exports the ledger crate so the query and client compile against the same action types. The SDK already has a dependency named tokens-client-api. This project builds its own API from source under the local-tokens-client-api crate name. The client includes the legacy plugin’s shared logic, standing permissions and error types. The Component Model error derive was removed from the modern client, where the original shim emitted no code.

The Files, XFiles and Profiles interface crates live under rust so that the client can be built offline. The published API schema files sit beside their crate sources. The query documentation at rust/r-tokens/query.graphql comes from the corresponding Tokens platform package. Refresh it after changing the public query schema. The Rust terms library embeds the text of the three files under terms/assets as raw strings for the isolated compiler. Keep the copies synchronized when changing the terms page.

The network installer compares network.json against the trusted boot package. It takes package authority, routes and initialization actions from the development kit. It preserves existing token settings when reinstalling. The metadata under profile.json and appstore is served under /listing on the installed site.

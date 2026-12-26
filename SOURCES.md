# Source provenance

The Tokens source snapshot comes from [gofractally/psibase at dcea9c728f](https://github.com/gofractally/psibase/tree/dcea9c728f779e3fd1c2b515b4c639d3470f5dba). The application sources and fixtures are covered by the [Psibase MIT license](LICENSE).

| Local path | Upstream source or transformation |
| --- | --- |
| `ui/src`, `ui/index.html`, `ui/approve.html` | Selected sources under `packages/user/Tokens/ui`. Query readers are generated when the suite runs. |
| `ui/shared` | Selected modules from `packages/shared-ui`. |
| `ui/common` | Selected modules from `packages/user/CommonApi/common/packages/common-lib/src`. |
| `client-plugin`, `terms` | Wallet API source, view cases and terms logic under `packages/user/Tokens`. |
| `tests/*.test.*` and nested suites | The 16 Vitest suites in `packages/user/Tokens/ui/src` adapted to PsiDE’s isolated browser runner. The adapters replace Node filesystem reads, Vitest mocks and timer controls. |
| `tests/fixtures.json` | Base64 representation of all 14 binary fixtures in `packages/user/Tokens/ui/src/fixtures`. |
| `tests/schema.bin` | The binary query schema in `packages/user/Tokens/client-plugin/api/schema.bin`. |
| `tests/psio` | Unmodified `compress-name.js` and `method-model.js` modules from the PsiDE SDK’s `sdk/pql` directory. The [PSIO JavaScript package](https://github.com/gofractally/psio/blob/c9504032f069cdb49c6d6b7f6cf6a7add4a0413d/js/package.json) declares MIT. See the [arithmetic coding notice](tests/psio/LICENSE.txt). |
| `tests/vendor` | Browser modules bundled with esbuild for the test harness. React and React DOM imports are resolved by PsiDE. See [versioned dependency notices](tests/vendor/LICENSES.txt) for the licenses of the included code. |

Changes to production sources should be made in the corresponding upstream project and reflected here. Update the query schema and recorded fixtures together when the plugin API changes.

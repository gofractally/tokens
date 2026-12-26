# Tokens UI tests for PsiDE

Run 252 cases in 16 suites against the Tokens UI source in this checkout. The tests use local fixtures and simulated plugin responses. No chain, account, key, package installation or separate example download is required.

The contract account is **@tokens**. The UI snapshot still uses the label **Wallet** in Home.

## Run the suite

1. In a PsiDE edition with the **Tests** view, choose **Open from GitHub**. Enter **gofractally/tokens** and leave the branch blank for the default branch.
2. Choose **Clone with Git** in the Mac app or **Open repository** in the browser. You can also clone the repository separately and use **Open folder**.
3. In the editor, choose **Tests** and select the current project under **Workspace**. The source label should read **Working files**. Choose **Run all** for the whole suite or **Discover** to select a suite or case.
4. Edit a source file or test and rerun it. **History** shows earlier results. **Export** saves the current report as JSON.

Use **Tests** directly. The test compiler supplies module mappings and fixtures that the normal app build does not use. This repository is a UI test workspace. The complete service, production plugin and deployment configuration live in [Psibase’s Tokens package](https://github.com/gofractally/psibase/tree/dcea9c728f779e3fd1c2b515b4c639d3470f5dba/packages/user/Tokens).

## Coverage

The suites cover approval screens and clocks, amount precision, transfers and history, terms, links, address tags, balance groups and token names. The balance group tests expand the entries in `client-plugin/tests/view-cases.json` individually. The live query tests compare request and response bytes with recorded fixtures. Running these tests neither signs transactions nor validates a deployed network.

## How it works

- [tests/pside.json](tests/pside.json) names the [entry point](tests/web.ts), local dependencies, query schema and fixture bindings. PsiDE generates the query readers from `ui/src/queries` in memory.
- [tests/approve](tests/approve) supplies the simulated session, clock and document. PsiDE wraps the original `ui/src/approve/main.ts` entry so every test mounts a new page.
- [tests/host.ts](tests/host.ts) supplies controlled plugin responses. Rendering uses the SDK’s React and the included React DOM static renderer.

[Source provenance and licenses](SOURCES.md)

# CI / CD

Two GitHub Actions workflows: `ci.yml` (validation on every PR / push to main / manual dispatch) and `release.yml` (production build + publish on `v*.*.*` tags). Both run on `ubuntu-latest` with vendor container images (`golang:1.25`, `node:24`, `mcr.microsoft.com/playwright:v1.59.1-noble`) — no `setup-node` / `setup-go` actions needed. All third-party actions pinned to a release tag (`@v6.0.2`, `@v7.0.1`, `@v8.0.1`, `@v3.0.0`); update by bumping the version in the YAML.

`FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: true` is set at workflow level in both files. This opts in to Node 24 for every JavaScript action regardless of whether the action's own `runs.using` field still says `node20`. Removes the deprecation banner that otherwise shows up on every run until June 2026.

## `ci.yml`

Triggers: `pull_request: branches: [main]`, `push: branches: [main]`, `workflow_dispatch`. Five jobs:

| Job | Container | Depends on | Outputs (artifact) |
|---|---|---|---|
| `wasm` (Build gcsim WASM) | `golang:1.25` | — | `gcsim-wasm`: `public/assets/gcsim.wasm.gz`, `public/assets/wasm_exec.js` |
| `codegen` (Generate data) | `node:24` | — | `generated-data`: `src/data/`, `public/locales/`, `src/infrastructure/i18n/keys.ts` |
| `lint` (Lint) | `node:24` | `codegen` | — |
| `build-and-test` | `node:24` | `wasm`, `codegen` | `dist-e2e`: full e2e build |
| `e2e` (E2E tests) | `mcr.microsoft.com/playwright:v1.59.1-noble` | `build-and-test` | `allure-report` (always), `allure-results` (always), `playwright-report` (failure) |

`wasm` and `codegen` run in parallel. `lint` and `build-and-test` are siblings depending only on `codegen` / `[wasm, codegen]` respectively. `e2e` runs last.

`codegen` does NOT run `npm test` — that would duplicate the run from `build-and-test` in the workflow Summary (showing two identical "Vitest Test Report" sections, looking like tests ran twice). Unit tests run only in `build-and-test`.

`e2e` builds `vendor/genshin-optimizer/dist/apps/frontend/` explicitly via `npx tsx tests/e2e/setup/build-go.ts` BEFORE `npm run test:e2e` — without that, Playwright's `webServer` (`serve-go.ts`) starts before `globalSetup` finishes building GO and crashes with `ENOENT`. The Playwright image has yarn pre-installed; an `Ensure yarn is available` step is kept as a safety net (`command -v yarn || npm install -g yarn`).

`e2e` also installs Java (`apt-get install -y default-jre`) so `allure-commandline` can generate the HTML report. The `allure-report/` artifact is the human-friendly download (open `index.html` after extraction); raw `allure-results/` is also uploaded for local re-generation via `allure serve`.

## `release.yml`

Triggers only on tags matching `v*.*.*`. Five jobs:

| Job | Container | Environment | Notes |
|---|---|---|---|
| `wasm` | `golang:1.25` | — | Same step body as `ci.yml`. |
| `codegen` | `node:24` | — | Same step body as `ci.yml`. |
| `production-build` | `node:24` | — | Tag regex check → `npm ci && npm run lint && npm test && npm run build` → patch `dist/manifest.json` version → zip → upload `extension-zip`. **Runs without secrets.** |
| `github-release` | `node:24` | `production` | `softprops/action-gh-release@v3.0.0` creates the Release with the zip attached. Auto-generated release notes from commit log. |
| `cws-publish` | `node:24` | `production` | `chrome-webstore-upload-cli@3.5.0 upload --auto-publish` to Chrome Web Store. |

Tag format is enforced as a hard precondition in the first step of `production-build`:

```bash
if [[ ! "$GITHUB_REF_NAME" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "::error::Tag '$GITHUB_REF_NAME' is not strict semver (expected vMAJOR.MINOR.PATCH)"
  exit 1
fi
```

This runs **before** the environment gate. Pre-release tags like `v1.2.3-rc1` match the trigger glob `v*.*.*` but fail this regex → workflow stops without ever requesting environment approval, so secrets stay locked.

## Manifest version handling

`public/manifest.json` ships with `"version": "0.0.0"` — a Chrome-valid placeholder that loads in dev / e2e but is obviously not a real release.

`release.yml` patches `dist/manifest.json` (not the source) with the tag version inside `production-build`, after `npm run build` and before `zip`:

```bash
TAG_VERSION="${GITHUB_REF_NAME#v}"           # v1.2.3 → 1.2.3
jq --arg v "$TAG_VERSION" '.version = $v' dist/manifest.json > dist/manifest.json.tmp
mv dist/manifest.json.tmp dist/manifest.json
cd dist && zip -r "../clickysim-${TAG_VERSION}.zip" .
```

The patch lands in `dist/`, never the source tree. No commit, no rollback needed.

## Threat model

| Threat | Mitigation |
|---|---|
| Forked PR modifies `ci.yml` to print secrets | Forked PRs never receive secrets (built-in GitHub) |
| Outside collaborator opens a malicious PR | Repo setting "Require approval for all outside collaborators" blocks workflow start |
| Commit to `main` modifies `ci.yml` to exfiltrate secrets | `ci.yml` references no production secrets |
| Tag pusher modifies `release.yml` to exfiltrate secrets | `production` environment requires reviewer approval before secrets are requested |
| `workflow_dispatch` with malicious inputs on `release.yml` | `release.yml` does not declare `workflow_dispatch`; only tag pushes trigger it |
| Compromised third-party action via tag mutation | Trade-off accepted for tag pinning; if a supply-chain incident occurs, switch back to SHA pinning |

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Chrome MV3 extension injected into [Genshin Optimizer](https://frzyc.github.io/genshin-optimizer/) Team Settings. Reads GOOD-format team data from GO localStorage, runs the gcsim WASM in an offscreen document, and renders a per-character DPS breakdown styled to match GO's UI.

## Commands

First-time setup: `git submodule update --init --depth 1 && npm install && npm run production`. The `production` script chains submodules → extract-data → build-wasm → lint → test → build, so it leaves a fully-built `dist/`. For incremental work afterwards, use `npm run dev`.

```bash
npm run dev              # Watch-mode build
npm run build            # Production build → dist/
npm run lint             # tsc --noEmit → Biome → Stylelint → security guard
npm run test             # Vitest (single test: npx vitest run path/to/test.ts)
npm run test:e2e         # Playwright headless (HEADED=1 to debug, -- --update-snapshots to refresh)
npm run test:e2e:report:serve   # Build & open Allure report from allure-results/ (Java 8+)
npm run extract-data     # Regenerate src/data/, public/locales/, i18n keys.ts from vendor/
npm run build-wasm       # Compile gcsim → public/assets/gcsim.wasm.gz (Go 1.25+)
npm run production       # Full pipeline: submodules → extract → wasm → lint → test → build
```

Load extension: `chrome://extensions/` → Developer mode → Load unpacked → `dist/`. After manifest/WASM changes: reload the extension AND refresh the GO tab.

## Hard policies (non-negotiable)

- **Zero external network.** Only reads `frzyc.github.io` DOM/localStorage; loads WASM via `chrome.runtime.getURL()`. Manifest is least-privilege (no `externally_connectable`, no `web_accessible_resources`); the service worker rejects any `runtime.onMessage` whose `sender.id` isn't this extension.
- **No HTML strings.** `scripts/lint-security.ts` forbids `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`/`dangerouslySetInnerHTML`/`eval`/`new Function`/string-form `setTimeout`/dynamic `import()` in `src/`. Build DOM with `createElement` + `textContent`. Escape only when statically safe: append `// lint-security-allow: <ruleId> — <reason>`.
- **Preact, not React.** Import `h` from `preact`, hooks from `preact/hooks`. Path alias `@/` → `src/`.
- **Test colocation.** Place tests as `<dir>/__tests__/<name>.test.{ts,tsx}` next to the source (e.g. `domain/foo.ts` + `domain/__tests__/foo.test.ts`). Holds in both `src/` and `tests/e2e/lib/`.

## How to land changes

`main` is protected: direct push is rejected. Workflow:

1. Branch from `main`, commit work on the feature branch
2. **All commits must be GPG-signed.** Verify with `git log -1 --pretty='%G?'` — must be `G`. Plumbing commands (`git commit-tree`, `git cherry-pick`, `git rebase`, `git merge`) ignore `commit.gpgsign` and need explicit `-S`.
3. `git push -u origin <branch>` and open a PR via `gh pr create`
4. Wait for the required CI checks: `Build gcsim WASM`, `Generate data`, `Lint`, `Build (e2e variant) and unit tests`, `E2E tests`, plus `Analyze (javascript-typescript)` from CodeQL
5. Merge via **"Create a merge commit"** — the only allowed button. Squash and rebase are blocked at the ruleset level.

Releases are triggered by signed annotated tags `vMAJOR.MINOR.PATCH` (`git tag -s v0.0.3 -m "v0.0.3"` → `git push origin v0.0.3`). The `release.yml` workflow gates Chrome Web Store publication behind a `production` environment that requires manual reviewer approval — see [docs/tech/ci.md](./docs/tech/ci.md) for the full release procedure.

## Architecture, conventions, and maintenance

See **[AGENTS.md](./AGENTS.md)** — topic index with deep-dives in `docs/tech/`.

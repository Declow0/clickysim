# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Chrome MV3 extension injected into [Genshin Optimizer](https://frzyc.github.io/genshin-optimizer/) Team Settings. Reads GOOD-format team data from GO localStorage, runs the gcsim WASM in an offscreen document, and renders a per-character DPS breakdown styled to match GO's UI.

## Commands

First-time setup: `git submodule update --init --depth 1 && npm install`. Then `npm run extract-data` to generate `src/data/` from vendor sources.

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
- **Test colocation.** Place tests as `<dir>/__tests__/<name>.test.ts` next to the source (e.g. `domain/foo.ts` + `domain/__tests__/foo.test.ts`). Holds in both `src/` and `tests/e2e/lib/`.

## Architecture, conventions, and maintenance

See **[AGENTS.md](./AGENTS.md)** — topic index with deep-dives in `docs/tech/`.

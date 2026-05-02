# AGENTS.md

Technical reference for AI coding agents. Read alongside [CLAUDE.md](./CLAUDE.md) (hard guardrails + commands).

This is the index. Each topic has a short summary plus a pointer to a deep-dive in `docs/tech/`. Open the deep-dive when work touches that area; otherwise skim and move on.

## Tech stack

Preact 10 + TypeScript via `@preact/preset-vite` (JSX `jsxImportSource: "preact"`). Biome 2.4 (2-space indent, single quotes, trailing commas, no semicolons, 100-char width, `noExplicitAny: "error"`). Stylelint 17 + `stylelint-config-standard`. Knip 6. CSP is MV3 default + `wasm-unsafe-eval` (required for `WebAssembly.instantiateStreaming`; does NOT enable JS `eval`).

## Type safety

Strict TS: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames`. Zero `any`/`unknown`. Key types:
- gcsim WASM output: `GcsimRawResult`/`GcsimRawStats` (`src/domain/simulation/types.ts`)
- Worker messages: discriminated unions in `src/infrastructure/messaging/types.ts`
- Auto-generated data: `CharStatData`, `TalentData`, `WeaponStatData` (`src/calc/types.ts`)
- JSON validation: `JsonValue` recursive type (`src/features/rotation/preset-storage.ts`)

## Architecture

Layered: `domain/` (pure) ← `shared/` ← `features/` ← `app/` ← `infrastructure/` (Chrome APIs). Simulation pipeline runs CS → SW → offscreen-document, with three SimWorkers running gcsim WASM in parallel and an Aggregator merging stats. UI is a Preact tree under `app/App.tsx` orchestrating four hooks (`useTeamLoader`, `useRotationBuilder`, `usePresets`, `useSimulation`).

→ Full module map and per-subsystem details (gcsim config rules, result format, DPS breakdown, GO asset resolution gotchas, i18n SW proxy, rotation presets): **[docs/tech/architecture.md](./docs/tech/architecture.md)**

## Build notes

Production = 5 separate Rollup entries with no shared chunks (`content`, `worker`, `offscreen`, `sim-worker`, `agg-worker`) emitted by `scripts/build-extension.ts` (one Vite build per entry). `vite.config.ts` only serves `--watch` and Vitest — plugins (`svgr`, `preact`) must be registered in both. WASM is gzipped and decompressed at runtime via `DecompressionStream`.

→ Build flags, WASM pipeline, extension icon generation, SVG architecture (`?raw` vs `?react`): **[docs/tech/build.md](./docs/tech/build.md)**

## Styling rules

All colors come from `shared/ui/theme.ts` — never hardcode hex. CSS is scoped under `.go-ext-root`. Rarity backgrounds (`.rarity{3,4,5}`) live in `app/styles/base.css` only — never re-declare in component rules. Action display abbreviations: N/C/E/Q/D/J. Responsive layout uses `@container` queries on `.ext-card`, not viewport breakpoints.

→ Shared base classes (`.btn-primary`, `.go-toggle` family), responsive breakpoints, settings-panel pattern: **[docs/tech/styling.md](./docs/tech/styling.md)**

## Shared module: `action-icons.ts`

`shared/ui/action-icons.ts` is the single public source of `svgUrl()`, `elemIconUrl()`, `statIconUrl()`, `getActionIcon()`, `formatParamBadge()`, `formatCharName()`, and the `ACTION_*` / `STAT_DISPLAY` / `CRYSTALLIZE_ELEMENTS` constants. Import from here — never duplicate.

→ Per-helper semantics, monochrome SVG conventions, `NumberStepper` details: **[docs/tech/shared-modules.md](./docs/tech/shared-modules.md)**

## Testing

Pure modules under `domain/`, `shared/`, and selected `features/`/`infrastructure/` are unit-tested via Vitest + `@testing-library/preact`. Content script, service worker, offscreen/WASM, and most UI components are not unit-tested (Chrome APIs).

→ Full list of testable modules and coverage config: **[docs/tech/testing.md](./docs/tech/testing.md)**

## E2E tests

Playwright suite at `tests/e2e/` runs Chromium with the extension loaded against a locally-built Genshin Optimizer (`localhost:5179`). The e2e build (`dist-e2e/`) ships a `window.postMessage` test hook that drives the full pipeline (read team → generate config → run sim → adapt result). Comparator is structural-strict on `gcsimConfig` and segment ordering, ±10% tolerant on numerics.

→ Build/serve harness, scenario authoring (`conditionType` underscore syntax!), debugging tips: **[docs/tech/e2e.md](./docs/tech/e2e.md)**

## Vendor submodules (READ ONLY)

Init: `git submodule update --init --depth 1`.
- `vendor/genshin-optimizer` — GO source: theme colors, char data, GOOD format types, SVG icons
- `vendor/gcsim` — gcsim source: WASM protocol, config format, per-char `paramKeysValidation`

## Maintenance: update points

After bumping a submodule, run `npm run extract-data` to regenerate `src/data/` (20 files), `public/locales/` (15 bundles), and `infrastructure/i18n/keys.ts`. Then `npx vitest run` — `gcsim-support-counts.test.ts` snapshots will fail if the supported-char/weapon set grew.

→ Step-by-step procedure, UI-string flow, full list of auto-generated files: **[docs/tech/maintenance.md](./docs/tech/maintenance.md)**

## CI / CD

Two GitHub Actions workflows: `ci.yml` (PR / push / dispatch → wasm, codegen, lint, build-and-test, e2e on `ubuntu-latest` with vendor images) and `release.yml` (tags `v*.*.*` → production build + GitHub Release + Chrome Web Store, gated behind `production` environment with required reviewer). All third-party actions pinned to release tags. `public/manifest.json` ships `"version": "0.0.0"` as a dev placeholder; release CI patches `dist/manifest.json` with the tag version before zipping.

→ Workflow stages, artifact flow, required repo configuration (environment, secrets, variables, fork-PR setting), CWS credential setup, release procedure, troubleshooting, threat model: **[docs/tech/ci.md](./docs/tech/ci.md)**

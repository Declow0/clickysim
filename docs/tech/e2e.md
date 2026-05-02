# E2E tests

Playwright suite at `tests/e2e/` runs Chromium with the extension loaded against a locally-served Genshin Optimizer build. Headless by default; set `HEADED=1` to launch a visible browser for debugging.

```bash
npm run build:e2e        # extension build → dist-e2e/ (patched manifest + test hook)
npm run test:e2e         # auto-builds GO + e2e ext on first run, then runs Playwright
npm run test:e2e -- --update-snapshots   # refresh golden YAMLs in tests/e2e/data/expected/
```

## Allure report

Each `npm run test:e2e` run writes raw results to `allure-results/`. To explore them visually:

```bash
npm run test:e2e:report:serve   # one-shot: build temp report + open in browser (recommended)
npm run test:e2e:report         # static export → allure-report/ (for CI artifact upload)
npm run test:e2e:report:open    # open the static allure-report/ from disk
```

Requires Java 8+ on `PATH` (allure-commandline wraps the Java CLI). Check with `java -version`.

Each data-driven scenario attaches per-test:
- `scenario-input.json` — team, rotation, simOptions, enemyConfig
- `gcsim-config.txt` — config string handed to gcsim WASM
- `actual-snapshot.json` — totalStats, rotStats, per-character/segment DPS
- `expected-snapshot.json` — golden values loaded from `data/expected/<name>.yaml`
- `summary.html` — inline-rendered table of actual vs expected DPS with drift %
- `issues.txt` — only on failure: human-readable diff list

## Components

- `scripts/build-extension.ts --e2e` — `dist-e2e/` with patched manifest (adds `localhost:*`, suffixes `name` with `(E2E)`). Vite mode `e2e`; production builds tree-shake the test hook via `import.meta.env.MODE === 'e2e'`. Inlines dynamic imports because Chrome MV3 content scripts can't load chunks without `web_accessible_resources`.
- `src/infrastructure/content-script/test-hook.ts` — `window.postMessage` RPC. Receives `CLICKYSIM_TEST_RUN`, runs the full pipeline (`GOReader.readTeam` → `generateFullConfig` → SW.RUN_SIMULATION → `adaptGcsimResult`), responds with `CLICKYSIM_TEST_RESULT`. Sets `[data-clickysim-ready=true]` on `<html>` when mounted.
- `src/infrastructure/service-worker/index.ts` — in e2e mode, broadcasts `target: 'content'` messages to both `frzyc.github.io` and `localhost:*` tabs.
- `tests/e2e/setup/build-go.ts` — runs `yarn nx build frontend` in `vendor/genshin-optimizer/`, cached by submodule SHA in `tests/e2e/.cache/go-build.sha`. Yarn must be installed (`npm i -g yarn`).
- `tests/e2e/setup/serve-go.ts` — Node `http` static server on `localhost:5179` with SPA fallback to `index.html`.
- `tests/e2e/lib/load-db.ts` — converts GOOD-format JSON into localStorage entries. **Sets `db_ver` and `dbIndex`** so GO skips its destructive v25 migration that rebuilds `team.loadoutData` from a long-removed `teamCharIds` field.
- `tests/e2e/lib/assert-result.ts` — pure comparator. Structural-strict: `gcsimConfig` exact, segment ordering + `sourceName` + `damageElement` + `reaction` + `isLunar`. Numeric ±10% (configurable per scenario): stat percentiles, per-character `totalDps.mean`, per-segment `dpsMean` (only when expected ≥ `numericThreshold`, default 100 — skips noise on rare procs).

## Adding a scenario

Convention-based: drop three files sharing the same `<name>` and `dps-scenario.spec.ts` discovers it on the next run — no code changes.

1. `tests/e2e/data/db/<name>.json` — GOOD-format export from GO Settings → Database.
2. `tests/e2e/data/scenarios/<name>.yaml` — `teamId`, `team`, `rotation` (`RotationEntry[]`), `simOptions`, `enemyConfig`, `weaponParams`, `tolerance`, `numericThreshold`. No `name`/`db`/`expected` fields — those are derived.
   - **`conditionType` values are underscore-separated:** `'always' | 'never' | 'skill_ready' | 'burst_ready' | 'is_even'`. NOT dot-separated (the formatter returns `undefined` for unrecognized values, producing `if undefined { ... }` which gcsim rejects).
3. `tests/e2e/data/expected/<name>.yaml` — golden output. Generated automatically on first run (or with `--update-snapshots`); commit after inspection.

To seed expected: run `npm run test:e2e` once. The first run sees no expected file, runs the sim, writes `data/expected/<name>.yaml`, and passes. Re-run to assert against it.

## Debugging a failed scenario

- Run with `HEADED=1 npm run test:e2e` to launch a visible Chromium for step-through debugging (default is headless).
- Trace viewer: `npx playwright show-trace test-results/<scenario>/trace.zip`.
- The fixture forwards page console messages tagged `[clickysim-e2e]` to test stdout. The test hook logs the failed gcsim config there, so a sim failure prints the input.
- Service worker logs: load `dist-e2e/` manually in `chrome://extensions/`, click "Inspect views: service worker".
- DPS drift: usually iter=1000 stochastic noise. Re-run twice; if persistently off, check whether a vendor submodule update changed gcsim's per-character damage formula.

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Chrome extension (Manifest V3) that injects into [Genshin Optimizer](https://frzyc.github.io/genshin-optimizer/) Team Settings page. It reads character/artifact data from GO's localStorage, generates gcsim config, runs simulation via gcsim WASM, and renders per-character DPS breakdown — all styled to match GO's native UI.

**Network policy:** The extension makes zero external network calls. It only reads from the `frzyc.github.io` DOM/localStorage and loads local WASM assets via `chrome.runtime.getURL()`.

**Security policy:** Manifest is least-privilege (`storage`, `offscreen`, host scope `frzyc.github.io` only — no `externally_connectable`, no `web_accessible_resources`). The service worker rejects any `runtime.onMessage` whose `sender.id` isn't this extension. CSP is MV3 default + `wasm-unsafe-eval` (required for `WebAssembly.instantiateStreaming`; does NOT enable JS `eval`). `scripts/lint-security.ts` runs in the lint pipeline and forbids `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`/`dangerouslySetInnerHTML`/`eval`/`new Function`/string-form `setTimeout`/dynamic `import()` in `src/`. To intentionally allow one (must be statically safe, audited), append `// lint-security-allow: <ruleId> — <reason>` to the line. Build DOM with `createElement` + `textContent`, never with HTML-string concatenation.

## Build & Test

```bash
npm run production     # Full pipeline: submodules → extract → WASM → lint → test → build
npm run production:win # Same pipeline for Windows CMD (scripts\production.bat)
npm run build          # Production build → dist/
npm run dev            # Watch mode build
npm run test           # Vitest
npm run test:watch     # Vitest watch
npm run test:coverage  # Vitest with @vitest/coverage-v8 report
npm run lint           # tsc --noEmit → Biome check → Stylelint → security guard (all four must pass)
npm run lint:fix       # tsc --noEmit → Biome auto-fix → Stylelint auto-fix → security guard
npm run lint:security  # Just the security guard (scripts/lint-security.ts)
npm run knip           # Dead code / unused export detection
npm run format         # Biome format only
npm run extract-data   # Regenerate src/data/ from vendor/ submodules
npm run build-wasm     # Compile gcsim, gzip it to public/assets/gcsim.wasm.gz (requires Go)
npm run generate-icons # Render public/icons/icon-{16,32,48,128}.png via @resvg/resvg-js
```

Single test file: `npx vitest run src/domain/simulation/__tests__/config-generator.test.ts`

Load extension: `chrome://extensions/` → Developer mode → Load unpacked → select `dist/`

After changing manifest.json or WASM files: must reload extension in chrome://extensions/ AND refresh the GO page.

## Tech stack

Preact (not React) with `@preact/preset-vite`. JSX uses `jsxImportSource: "preact"`. Import `h` from `preact`, hooks from `preact/hooks`. Path alias `@/` → `src/`.

Biome 2.4 for linting and formatting. Config: 2-space indent, single quotes, trailing commas, no semicolons, 100-char line width. `noExplicitAny: "error"` enforced.

Stylelint 17 with `stylelint-config-standard` for CSS linting. Modern CSS notation (e.g. `rgb()` with `/` alpha, not `rgba()`). Config in `.stylelintrc.json`.

Knip 6 for dead code / unused export detection. Config in `knip.json` with 5 entry points matching the Vite build entries.

Build produces 5 separate Rollup entries: `content`, `worker` (service worker), `offscreen`, `sim-worker`, `agg-worker`. No shared chunks between content script and service worker (Chrome extension isolation).

**`src/data/` is gitignored** (auto-generated files). To commit changes in `src/data/`, use `git add -f src/data/<file>`.

## Type safety

Strict TypeScript: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames` all enabled.

**Zero `any`/`unknown` policy.** Biome enforces `noExplicitAny: "error"`. All types must be explicit:
- gcsim WASM output: `GcsimRawResult` / `GcsimRawStats` (in `src/domain/simulation/types.ts`)
- Worker messages: discriminated unions with `SimRequest`/`SimResponse`/`AggRequest`/`AggResponse` enums (in `src/infrastructure/messaging/types.ts`)
- Auto-generated data: `CharStatData`, `TalentData`, `WeaponStatData` (in `src/calc/types.ts`)
- JSON validation: `JsonValue` recursive type (in `src/features/rotation/preset-storage.ts`)

## Architecture

```
src/
├── calc/
│   └── types.ts               CharStatData, TalentData, WeaponStatData (types for auto-generated data)
│
├── domain/                    Pure types + business functions (0 external deps)
│   ├── team.ts                TeamData, CharacterData, GOOD format types
│   ├── rotation.ts            barrel re-exporting rotation/* (public API stable)
│   ├── rotation/              split for readability — same external API
│   │   ├── types.ts           GcsimAction, RotationStep, ConditionBlock, EnemyConfig, SimOptions, BOW/MELEE_ACTIONS, PresetEntry, findFirstStep()
│   │   ├── keys.ts            charKeyToGcsim(), weaponKeyToGcsim()
│   │   ├── params.ts          UI_ONLY_PARAMS, PARAM_DEFS, getActionParamDefs(), getWeaponParamDefs()
│   │   ├── serialize.ts       formatConditionExpr(), serializeRotation()
│   │   └── preset-convert.ts  presetItemsToRotation(), rotationToPresetItems()
│   └── simulation/
│       ├── types.ts           SimulationResult, GcsimRawResult, DpsBreakdownEntry, DpsStatMode, CharWarning
│       ├── stats.ts           Pure math: toSummaryStat(), computeTotalStats(), computeRotationStats(), computeModePctDiff()
│       ├── gcsim-support.ts   GCSIM_CHARACTERS/WEAPONS sets, validateTeamGcsimSupport()
│       ├── config-generator.ts generateFullConfig() top-level + buildTargetLine() (re-exports config/* helpers)
│       ├── config/
│       │   ├── artifact-stats.ts  STAT_TO_GCS_NAME, FLAT_STAT_KEYS, mainStatInGcsimUnits(), aggregateMainStats(), aggregateSubStats(), tallyArtifactSets()
│       │   └── character-section.ts generateCharacterConfig() per-character block + STAT_ORDER + formatters
│       └── result-adapter.ts  adaptGcsimResult() → DpsBreakdownEntry[]
│
├── features/
│   ├── team/                  GO data reading + character display
│   │   ├── go-reader.ts       reads GO localStorage (GOOD format)
│   │   ├── asset-preloader.ts preloadTeamAssets() orchestrator (re-uses asset-preloader/* helpers)
│   │   ├── asset-preloader/
│   │   │   ├── overlay.ts        showOverlay/hideOverlay (full-screen Loading… overlay)
│   │   │   ├── dom-capture.ts    waitForImage, captureImageSrc, captureAllImageSrcs, waitFrame
│   │   │   └── weapon-rarity.ts  detectWeaponRarity() — reads GO gradient background
│   │   ├── asset-resolver.ts  finds assets in performance entries + DOM
│   │   ├── char-elements.ts   element type lookups
│   │   ├── useTeamLoader.ts   hook: team detection + asset preloading
│   │   ├── CharacterPanel.tsx wrapper that maps team → CharacterCard list
│   │   ├── character-panel/
│   │   │   ├── CharacterCard.tsx     single character card UI (avatar, talents, weapon, sets, stats)
│   │   │   ├── stat-aggregation.ts   GOOD-display-units main/sub stat aggregation + groupArtifactSets + formatStatBadge
│   │   │   └── set-rarity.ts         RARITY_3_SETS / RARITY_4_SETS → getSetRarityClass()
│   │   └── WeaponParamsPopover.tsx per-weapon gcsim param editor
│   │
│   ├── rotation/              Rotation editing + presets
│   │   ├── preset-storage.ts  chrome.storage.local CRUD
│   │   ├── tree.ts            RotationEntry tree helpers: filterDeep, mapDeep, replaceCondition, findParentContext, InsertionContext/MoveTarget types
│   │   ├── usePopover.ts      shared popover state (openId, clamped position, open/close)
│   │   ├── useRotationBuilder.ts hook: add/remove/reorder/select steps; accepts { initialEntries?, fixedCharKey? }
│   │   ├── usePresets.ts      hook: preset loading + modal state
│   │   ├── strip/             ActionStrip split into focused modules (see below)
│   │   ├── ActionStrip.tsx    1-line re-export of strip/ActionStrip
│   │   ├── ActionButtonRow.tsx action buttons + optional Condition button
│   │   ├── ActionPalette.tsx  character select + action buttons
│   │   ├── ActionParamsPopover.tsx gear icon parameter editor
│   │   ├── BoolCheckbox.tsx   shared boolean param input
│   │   ├── ConditionPopover.tsx condition-block picker, discriminated union: mode='full' (team) | 'preset' (single char)
│   │   ├── CrystallizeSelect.tsx element picker for pick_up_crystallize
│   │   ├── FloatingPopover.tsx position:fixed popover wrapper (escapes overflow:hidden/modals)
│   │   ├── NumberStepper.tsx  shared numeric param input
│   │   ├── ParamsPopoverFrame.tsx shared header/close/body chrome for popovers
│   │   ├── PresetButtons.tsx  preset buttons
│   │   ├── PresetModal.tsx    preset mini-constructor (uses useRotationBuilder with fixedCharKey)
│   │   └── RotationEditor.tsx rotation editor container
│   │
│   └── simulation/            gcsim execution + results
│       ├── useSimulation.ts   hook: WASM simulation, warnings
│       ├── DpsBreakdown.tsx   two-bar DPS breakdown UI (re-uses dps-breakdown/* pure helpers)
│       ├── dps-breakdown/
│       │   ├── element-tables.ts  getDamageElement, getReactionElements (pure reaction → element-icon tables)
│       │   └── grouping.ts        getSegDps, getEntryDps, computeElementGroups, inferAbilityType, formatDps, capitalizeFirst
│       ├── breakdown-multiplier.ts pure helper: scope (sim|rot) × metric (dps|dmg) → DPS multiplier
│       ├── StatsPanel.tsx     one summary panel (title + shared header row + 3 StatSegment data rows)
│       ├── StatSegment.tsx    one data row fragment: label + 4 value cells (AVG/MIN/Q₂/MAX) + spark; local hover state dims non-hovered columns
│       ├── SimulationSettings.tsx iterations, swap delay, energy
│       ├── EnemyBar.tsx       enemy config display
│       └── ExportModal.tsx    gcsim config export
│
├── infrastructure/            Chrome Extension runtime
│   ├── content-script/
│   │   └── index.ts           DOM injection, MutationObserver, i18n language polling
│   ├── service-worker/
│   │   └── index.ts           message routing, offscreen creation, LOAD_LOCALE proxy
│   ├── offscreen/
│   │   ├── offscreen.ts       worker pool orchestrator
│   │   ├── offscreen.html     minimal HTML document
│   │   ├── sim-worker.ts      loads WASM, runs simulate()
│   │   ├── agg-worker.ts      accumulates results, flush()
│   │   └── aggregator.ts      aggregation helper
│   ├── i18n/
│   │   ├── i18n.ts            ensureI18n(), loadLanguage(), changeLanguage() — SW-proxied
│   │   ├── useTranslation.ts  Preact hook subscribed to i18next `languageChanged`/`loaded`
│   │   └── keys.ts            auto-generated I18nKey union (from scripts/extract-i18n.ts)
│   └── messaging/
│       └── types.ts           ExtensionMessage, WASM worker enums
│
├── app/
│   ├── App.tsx                composition root, hook orchestrator
│   ├── CardHeader.tsx         title + rightButton slot (Refresh/Load Data)
│   ├── SimulateButtons.tsx    Export + Simulate buttons (RotationEditor header)
│   ├── SimWarnings.tsx        per-character simulation warnings
│   ├── SimulationResults.tsx  stats grid + SCOPE/METRIC/MODE selectors + DpsBreakdown
│   └── styles/                per-component CSS files
│       ├── index.css          barrel import
│       ├── base.css           variables, reset, shared components
│       ├── character-panel.css character cards, talents, weapons
│       ├── simulation.css     stats, breakdown, settings panels
│       ├── rotation-editor.css action strip, params, presets
│       └── modal.css          modal overlay, export, preset modal
│
├── shared/
│   ├── ui/
│   │   ├── theme.ts           GO theme colors, element/reaction colors, lunar gradients
│   │   ├── action-icons.ts    SVG icons, labels, formatters, elemIconUrl(), ICON_PATHS registry
│   │   └── Icon.tsx           shared SVG <Icon name=...> component — paths must live in ICON_PATHS
│   └── types/
│       └── css.d.ts           CSS module declarations
│
└── data/                      auto-generated game data (gitignored, 18 files)
    ├── char-stats.ts          character base stats, ascension bonuses
    ├── char-talents.ts        talent scaling arrays per character
    ├── char-assets.ts         character → asset path mapping (GO internal names)
    ├── char-params.ts         gcsim per-character action params (from paramKeysValidation)
    ├── char-action-params.ts  GO char key → action → ActionParamDef overrides (type/label fixes)
    ├── weapon-stats.ts        weapon base stats, refinement bonuses
    ├── weapon-assets.ts       GO weapon key → icon asset prefix (UI_EquipIcon_ names)
    ├── weapon-params.ts       gcsim weapon key → ActionParamDef list
    ├── growth-curves.ts       level scaling curves for characters and weapons
    ├── artifact-main.ts       artifact main/sub stat values by rarity
    ├── artifact-main-max.ts   5★ +20 main stat max values (GOOD units)
    ├── reaction-tables.ts     transformative reaction level multipliers
    ├── burst-abilities.ts     gcsim burst ability names for talent icon detection
    ├── direct-lunar-sources.ts gcsim char key → ability → lunar reaction type (for lunar styling)
    ├── er-icon.ts             Energy Recharge icon SVG paths (from GO EnerRechIcon.tsx)
    ├── gcsim-chars.ts         GO character key → gcsim canonical key mapping
    ├── gcsim-weapons.ts       GO weapon key → gcsim canonical key mapping
    └── gcsim-sets.ts          GO artifact set key → gcsim canonical key + GO_SET_KEY_TO_ID mapping
```

Dependency rule: domain/ ← shared/ ← features/ ← app/ ← infrastructure/
Exception: `domain/rotation.ts` imports `@/data/char-params` (auto-generated data, not a layer violation).

### gcsim compatibility validation

`src/domain/simulation/gcsim-support.ts` has static `Set<string>` of supported character keys (`GCSIM_CHARACTERS`, ~100) and weapon keys (`GCSIM_WEAPONS`, ~220). `validateTeamGcsimSupport()` checks each team member against both sets. UI shows red badge on unsupported character cards and blocks Simulate button.

### App.tsx — hook orchestrator

`src/app/App.tsx` orchestrates 4 hooks (`useTeamLoader`, `useRotationBuilder`, `usePresets`, `useSimulation`). Two render states:

1. `!assetsLoaded` → "Load Data" button only (card header)
2. `assetsLoaded` → full UI (character panel, enemy, sim settings, rotation editor, results)

Local state in App: `enemyConfig`, `simOptions`, `showExport`, `weaponParams`, `dpsStatMode`, `dpsScope`, `dpsMetric`. Everything else comes from hooks.

Two scroll-to-bottom `useEffect`s: one fires when `team.assetsLoaded` flips true, the other tracks `sim.isSimulating` via a `useRef` and fires on the true→false transition (simulation just completed). Both use `window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })`.

Large UI blocks extracted into `CardHeader`, `SimulateButtons`, `SimWarnings`, `SimulationResults` components in `src/app/`. The Refresh button lives in `CardHeader`'s `rightButton` slot; Export/Simulate live in `SimulateButtons` rendered into `RotationEditor`'s `headerRight` slot.

### ActionStrip — unified strip component

`src/features/rotation/ActionStrip.tsx` is a 1-line re-export. The real implementation lives in `src/features/rotation/strip/` and is split by concern:

- `strip/ActionStrip.tsx` — top-level container, orchestrates selection+drag hooks, renders entries via `renderEntry` recursion
- `strip/StepBlock.tsx` — renders a single `RotationStep` (action block + drag + params gear)
- `strip/ConditionBlockView.tsx` — renders a `ConditionBlock` (if/then/else with nested children via the recursive `renderEntry` callback)
- `strip/SelectionToolbar.tsx` — floating delete/deselect toolbar anchored at last-selected block
- `strip/StripContext.ts` — bag type bundling all handlers + UI flags, threaded through children to avoid prop drilling
- `strip/scope.ts` — `EntryScope` (top vs cond+field) and helpers for translating scope+index into tree mutations
- `strip/useStripSelection.ts` — scope-aware range selection (mousedown sweep, click toggle, derived `selectedIds`)
- `strip/useStripDrag.ts` — drag-group move, custom drag image, `box-shadow` drop indicator (no DOM insertion = no layout jitter)

ActionStrip is used by both RotationEditor (full rotation) and PresetModal (preset sequences). Props: `draggable` / `showSeparators` / `selectable` toggles, `onMove(ids, MoveTarget)` for group drag, `onRemoveMultiple` for bulk delete, `onOpenParams` / `onOpenCondition` / `onEndBlock` callbacks (the last two enable condition-block editing).

**Popover pattern:** Params/condition popovers use `src/features/rotation/FloatingPopover.tsx` (position: fixed wrapper) backed by `usePopover()` (`src/features/rotation/usePopover.ts`) which tracks open id + viewport-clamped coordinates. This lets popovers escape `overflow: hidden` containers and modal boundaries. ActionStrip's callbacks pass `{ left, top }` from `getBoundingClientRect()`.

### Internationalization

i18next in the content script with a **service-worker proxy** for locale loading. The content script cannot `fetch(chrome.runtime.getURL('locales/<lng>.json'))` directly in MV3 (blocked by the "no `web_accessible_resources`" security policy) — `loadLanguage(lng)` in `src/infrastructure/i18n/i18n.ts` sends `{ target: 'sw', type: 'LOAD_LOCALE', lng }` to the service worker, which is at the extension origin and can fetch freely. The SW validates `lng` against a hardcoded whitelist before fetching.

Locale bundles live in `public/locales/<lng>.json` (gzipped into `dist/` at build time). Each bundle is `{ charNames, weaponNames, artifactSets, ui }` with nested keys. Bundles and `src/infrastructure/i18n/keys.ts` (a literal-union `I18nKey` type) are auto-generated by `scripts/extract-i18n.ts` from `vendor/genshin-optimizer/libs/gi/dm-localization/assets/locales/<lng>/` plus `scripts/ui-strings/<lng>.json` for our own UI strings. `npm run extract-data` invokes the extractor.

`ensureI18n()` is called once from the content script `init()`, wrapped in `.catch(log.warn)` so a locale-load failure never blocks UI injection. Inside `loadLanguage`, any thrown fetch/sendMessage error is swallowed — i18next falls back to keys, which is ugly but functional. Fifteen locales are supported (chs, cht, de, en, es, fr, id, it, ja, ko, pt, ru, th, tr, vi); fallback language is `en`.

**Same-tab language-change detection:** GO changes `localStorage.i18nextLng` in the same tab, but the `storage` event only fires across tabs. The content script polls `localStorage.i18nextLng` on a 1-second interval (`src/infrastructure/content-script/index.ts`) and calls `changeLanguage()` when it differs from the last known value. The `storage` event handler is kept as a cross-tab fallback and shares the `lastKnownLng` variable so no change is applied twice.

**GO asset-preloader overlay** (`src/features/team/asset-preloader/overlay.ts`) uses `i18next.t('ui.loading')` directly (not via hook) since it runs outside React; falls back to a hardcoded English string if i18n isn't initialized.

**Character / weapon display names** in `CharacterCard` come from `t('charNames.<key>')` / `t('weaponNames.<key>')` with a `formatCharName(key)` fallback (PascalCase → space-separated). Artifact set names use `t('artifactSets.<key>')`. All three key spaces are populated from GO's own localization files by the extractor. `DpsBreakdown` intentionally does **not** translate gcsim source names (e.g. "Normal 1", "Overloaded", "Blade Roller") — the mapping from gcsim-internal ability strings to GO canonical names is not 1:1 and was removed as experimental; the raw gcsim name is shown.

### Team / language reactivity

`useTeamLoader` (`src/features/team/useTeamLoader.ts`) watches `localStorage.team_<teamId>` on a 1-second interval once the team is loaded. Any change (build switch on a member, `enemyOverride` tweak, character replacement) triggers a debounced (1.5s of stability) `handleRefresh`. If a refresh is already running, `maybeRefresh` retries every 500ms so no change is dropped.

`handleRefresh` dispatches on `assetsLoaded`:
- **First call** (`!assetsLoaded`) → `applyFullPreload` — navigates GO pages behind the overlay, captures avatars/talents/weapons/sets, calls `detectWeaponRarity` on each char's page.
- **Every subsequent call** (auto-watcher OR manual Refresh) → `applyLightRefresh` — re-reads team data via `detectTeam`, resolves weapon/set icons from DOM + performance entries using `resolveWeaponIcon` / `resolveSetIcon`, falls back to prior icons when not found, takes weapon rarity from static `weaponStats[key].rarity` instead of DOM gradient detection. For characters newly added to the team, `resolveCharacterIcons` picks up avatar + talent icons from whatever's in DOM (team-tab shows avatars; talent icons may be blank until the user visits that char's page).

`applyLightRefresh` intentionally does **not** navigate — subsequent build swaps / team edits must update in place without disturbing the user's GO session.

`App.tsx` tracks a sorted-char-key signature of `team.teamData` in a `useRef`. When the signature changes (character removed / replaced — NOT just a build swap, where keys stay identical), it calls `rot.reset()` to clear the rotation, selected char index, and insertion context. First render (prev === null) is skipped so the initial Load doesn't wipe a restored rotation.

### Enemy config sync

`src/features/team/go-reader.ts` `readEnemyConfig(teamId)` reads from the team object's `enemyOverride` field in GO localStorage. Parses per-element resistance (`{elem}_enemyRes_` → decimal), detects immunity (`Number.MAX_VALUE` → true). `App.tsx` re-reads enemy config via `useEffect` when `team.teamData` changes.

### Simulation flow (gcsim WASM)

1. `src/features/team/go-reader.ts` reads team from GO localStorage
2. User builds rotation visually via `src/features/rotation/RotationEditor.tsx`
3. `src/domain/simulation/config-generator.ts`: `generateFullConfig(team, RotationStep[], EnemyConfig, activeChar, SimOptions?)` → gcsim config
4. Config sent via `src/infrastructure/service-worker/index.ts` → offscreen document
5. `src/infrastructure/offscreen/offscreen.ts` runs gcsim WASM: 3 SimWorkers × N iterations → Aggregator → flush() → stats JSON
6. `src/domain/simulation/result-adapter.ts`: `adaptGcsimResult(stats, team)` → `DpsBreakdownEntry[]` → UI
7. gcsim `warnings` extracted and displayed (insufficient energy, swap CD, etc.)

### Message protocol (content ↔ service worker ↔ offscreen)

Message types defined in `src/infrastructure/messaging/types.ts`.
Content script sends:
- `{ target: 'offscreen', type: 'RUN_SIMULATION', configs: [{ level, config }] }` — triggers gcsim run via offscreen
- `{ target: 'sw', type: 'LOAD_LOCALE', lng }` — proxy locale fetch through SW; returns `LoadLocaleResponse { bundle }`
Offscreen broadcasts: `SIM_PROGRESS` / `SIM_RESULT` / `SIM_ERROR`

### gcsim config generation

`src/domain/simulation/config-generator.ts`:
- Artifact set keys resolved via `GO_TO_GCSIM_SET` (auto-generated from `src/data/gcsim-sets.ts`), fallback to `key.toLowerCase()`
- `SimOptions` controls `options` line (iterations, swap_delay), `energy every` line, and `cycles` (rotation repeat count)
- Rotation wrapped in `for let i = 0; i < N; i = i + 1 { ... }` loop (gcsim uses C-style `for`, NOT Lua-style). Single cycle (N=1) omits the loop wrapper.
- Target includes `hp=` (default 100M) so gcsim tracks target death
- Target includes `freeze_resist=1` when `enemy.frozen === false`, per-element resistance overrides as additive diffs from base resist, and `elem=10` for immunity overrides
- Levels clamped to 90 max, percentage stats divided by 100

`src/domain/rotation.ts`:
- `charKeyToGcsim()`: GO PascalCase → gcsim canonical key via `GO_TO_GCSIM_CHAR` (auto-generated from `src/data/gcsim-chars.ts`), fallback to `key.toLowerCase()`. Examples: RaidenShogun→raiden, KamisatoAyaka→ayaka, KukiShinobu→kuki. Re-exported from `config-generator.ts` for convenience.
- `serializeRotation()` examples: `kazuha attack:3;`, `zhongli skill[hold=1];`, `chasca aim[weakspot=1]:2;`, `wait(60);`, `pick_up_crystallize("pyro");`
- **Critical syntax order:** gcsim's `parseAction` (vendor/gcsim/pkg/gcs/parser/parseCharacterAction.go) consumes `[params]` BEFORE the `:count` repeater, so the emitted form must be `action[params]:count`, not `action:count[params]`. Flipping this yields "expecting ; at end of char action, got [".
- **Active-character resolution:** `findFirstStep()` (in `domain/rotation/types.ts`) does a depth-first walk of the rotation tree (descending into `ConditionBlock.ifSteps` then `elseSteps`) so the gcsim `active <char>;` line resolves correctly even when the first character only appears inside a condition. App.tsx and useSimulation.ts both use it — never use `rotation.find(!isConditionBlock)` (top-level only, will pick the wrong character).
- **Empty-rotation Export:** `generateFullConfig` returns the team config (options/target/per-character blocks) without an `active` line or `for` loop when the rotation array is empty. Lets the user export a starter config from an empty ActionStrip; the Export button is never disabled.

### gcsim result format

`src/infrastructure/offscreen/agg-worker.ts` `flush()` returns stats with:
- `dps`, `duration` — OverviewStats with Q1/Q2/Q3 (median). **Protobuf may serialize Q2 as `Q2` or `q2`** — always check both.
- `character_dps[]`, `source_dps[]` (per-source DPS with min/max/mean) — DescriptiveStats (no Q2)
- `failed_actions[]` — per-character array of `DescriptiveStats` per warning type (`insufficient_energy`, `skill_cd`, `burst_cd`, etc.). Index matches `teamData.characters` order. Warning triggers when `mean >= 1.0` second.
- `warnings` — `{ target_overlap, ... }` (global boolean flags, not per-character)

### Simulation stats (`src/domain/simulation/stats.ts`)

Pure math extracted from hooks into the domain layer for testability:
- `toSummaryStat(raw, fallback)` — normalizes gcsim protobuf stats, handling Q2/q2 ambiguity
- `computeRotationLength(durationMean, cycles, swapDelay)` — `(simDuration - (N-1) * swapDelay / 60) / N` where 60 = fixed game FPS
- `computeTotalStats(dps, duration)` — builds `StatsBlock` from gcsim `SummaryStat` pairs (DMG = DPS × duration)
- `computeRotationStats(total, rotLength, cycles)` — derives per-rotation stats from total
- `computeModePctDiff(stats, activeMode, targetMode)` — percentage diff between MIN/AVG/MAX modes

`useSimulation.ts` calls these functions for derived values. `SimulationResults.tsx` calls `computeModePctDiff` for the breakdown mode buttons.

### Simulation stats display

`src/app/SimulationResults.tsx` is a transparent `.rot-detail` container (`display: flex, flex-direction: column, gap: 10px`) hosting three panels:

- **Top row** (`.rot-summary-row`, `grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr)), gap: 10px`) — two `.rot-panel` cards rendered by `StatsPanel` (`src/features/simulation/StatsPanel.tsx`): one for `Simulation`, one for `Rotation`. Each panel shows DPS / DMG / TIME as `StatSegment` rows. The `auto-fit` + `minmax` rule wraps the second panel onto its own row when two `≥420px` panels can't both fit — driven by actual available width, no `@container` query needed.
- **Bottom panel** (`.rot-panel.breakdown-panel`) — contains the SCOPE / METRIC / MODE selectors (three `.breakdown-sel-group` boxes in one `.breakdown-sel-row`) and the `DpsBreakdown` component.

`StatsPanel` renders a single `.stats-table` grid (`grid-template-columns: auto repeat(4, 65px) minmax(20px, 1fr); width: 100%`) containing one shared header row (empty corner + `.cell-tag` × 4 + empty spark header) followed by three `StatSegment` data rows. The four value columns are fixed at 65px each so DPS/DMG/TIME labels and AVG/MIN/Q₂/MAX cells are at identical horizontal positions across both stacked panels — the spark column (`minmax(20px, 1fr)`) is the only flexible one and absorbs all panel-width variation. `StatSegment` (`src/features/simulation/StatSegment.tsx`) returns a fragment of 6 grid cells: `.stat-label`, four `.cell-value` cells in column order `AVG`, `MIN`, `Q₂`, `MAX`, plus a `.stat-spark` mini-chart (fills its column) with a horizontal grey line and four `.spark-dot` circles. Tag and value share a color class (`c-avg`/`c-min`/`c-q2`/`c-max`) so each column's header, values, and spark dot match. Dot positions are computed inline as `(value - min) / (max - min) * 100%` (MIN at 0%, MAX at 100%, AVG and Q₂ in between).

**Hover sync (per-row):** Local `useState<'avg'|'min'|'q2'|'max'|null>` in StatSegment. Hovering a value cell or a spark dot dims the other three columns' cells (`opacity: 0.4`) and dots (`opacity: 0.3`); the hovered dot scales to 1.25 with no glow. The hovered cell stays at native opacity to keep color perception unchanged. `.spark-dot::after` adds a `-5px` invisible hit area so the 6px dots are easier to grab.

Column colors come from CSS variables `--c-min` / `--c-max` / `--c-avg` / `--c-q2` defined under `.go-ext-root` in `src/app/styles/base.css`.

Selectors drive `DpsBreakdown.tsx`:
- **SCOPE** (`DpsScope` = `sim` | `rot`) — whole-simulation vs per-rotation scaling
- **METRIC** (`DpsMetric` = `dps` | `dmg`) — rate vs total damage
- **MODE** (`DpsStatMode` = `min` | `mean` | `max`) — which summary stat to read; non-active buttons show `computeModePctDiff` vs the active one

`StatsBlock.duration` is a `DurationSpread` object (`{ min, q2, mean, max }`), not a scalar. `computeTotalStats` fills it from the gcsim `duration` SummaryStat; `computeRotationStats(total, rotLength, cycles, swapDelay)` derives the rotation duration spread as `(total.duration[p] - overhead) / cycles` for each percentile. `simTime` / `rotTime` props on `DpsBreakdown` read `duration.mean`.

### DPS breakdown display

`src/features/simulation/DpsBreakdown.tsx` renders per-character DPS with a two-bar layout:
- **Top bar**: segments grouped by damage element (uses `getDamageElement()` which accounts for transformative reactions). Hover shows element-colored tooltip with total damage.
- **Bottom bar**: individual source segments nested inside element-group containers (aligned with top bar). No tooltip — hover highlights matching segments in legend.
- **Legend**: shows ability talent icon + element icon sequence + source name + DPS value

**Element tooltip**: rendered as a real DOM `<div class="elem-tooltip">` inside `.bar-area` (not CSS `::after`), because `.bar-track` has `overflow: hidden` which clips pseudo-elements. Positioned via computed cumulative percentage of element groups.

Element icons use SVG path data from `ELEMENT_SVG_PATHS` in `action-icons.ts`. Reaction icon sequences (e.g. melt → cryo+pyro) come from `getReactionElements()`. Burst vs skill talent icons use `BURST_ABILITY_NAMES` from `src/data/burst-abilities.ts`.

**Lunar damage**: `DIRECT_LUNAR_SOURCES` in `src/data/direct-lunar-sources.ts` (auto-generated) maps gcsim character keys to ability names that deal direct lunar damage (AttackTagDirectLunarCharged/Bloom). These don't get reaction tags in gcsim output but need lunar styling. Per-type gradients in `src/shared/ui/theme.ts`: `getLunarGradient()` returns CSS linear-gradient (lunarcharged=purple, lunarbloom=green, lunarcrystallize=gold). CSS `backgroundImage` (not `background`) must be used with `background-clip: text` to avoid resetting the clip.

`src/domain/simulation/result-adapter.ts` `parseSourceKey()` handles gcsim source key formats:
- `"Ability Name"` — plain source
- `"Ability Name (element)"` — element-tagged (e.g. Chasca's multi-element shells)
- `"Ability Name (reaction)"` — reaction-tagged
- `"Ability Name (C2) (melt)"` — non-classified tags preserved in display name
- `"Ability Name (Tag) 0"` — trailing number after tag (e.g. Skirk's `"Normal (Skill) 0"`)
- `"swirl-pyro"` — swirl-element pattern → name "Swirl", damageElement "pyro"

**Attack numbering:** gcsim `NormalCounter` starts at 0, producing "Normal 0", "Charge 0", "Blade Roller 0", etc. `toOneBased()` in result-adapter.ts converts these to 1-based display ("Normal 1", "Charge 1"). Applied to all non-swirl, non-standalone-reaction source names. Some characters (e.g. Skirk) place the number after tags: `"Normal (Skill) 0"` — `parseSourceKey` captures trailing text after the last `(...)` tag and prepends it to the base name before `toOneBased`.

### Per-character action params

Data-driven param system in `src/domain/rotation.ts`:
- `GCSIM_CHAR_PARAMS` (`src/data/char-params.ts`) — gcsim character key → action → valid param keys (from `paramKeysValidation` in gcsim `*_gen.go`)
- `UI_ONLY_PARAMS` — always-shown params (attack/charge count, wait frames, crystallize element)
- `PARAM_DEFS` — known param definitions (hold, collision, travel, weakspot, etc.)
- `CHAR_ACTION_PARAMS` — per-character type/label overrides when default PARAM_DEFS is wrong (e.g. Bennett/Yunjin hold is numeric level not boolean, Nahida/Chevreuse hold is frames not boolean)
- `getActionParamDefs(action, charKey?)` — returns UI params + gcsim params supported by that character. Gear icon only shows when result is non-empty.
- Unknown param keys auto-generate number definitions via `autoParamDef()`.

### Rotation presets

Stored in `chrome.storage.local` with key `presets_{characterKey}`.
`PresetEntry { name, steps: PresetEntryItem[] }` where `PresetEntryItem` is either `{ action, params? }` or `PresetConditionBlock { conditionType, ifSteps, elseSteps }` (recursive tree, same shape as main rotation but without IDs/characterKeys).
Storage layer (`src/features/rotation/preset-storage.ts`) validates entries on load, silently filters invalid data.
PresetModal supports create and edit mode via `editPreset` prop. Delegates all tree state to `useRotationBuilder({ fixedCharKey, initialEntries })` and converts via domain functions `presetItemsToRotation()` / `rotationToPresetItems()` (in `src/domain/rotation.ts`).

### GO asset resolution

Extension reuses GO's assets at runtime (no bundled images). `src/features/team/asset-preloader.ts` navigates GO pages behind an opaque overlay to force-load assets on the **initial Load only**. `src/features/team/asset-resolver.ts` exposes three DOM-/perf-only helpers used by the light-refresh path (no navigation): `resolveAsset(prefix)` — generic delimiter-anchored lookup; `resolveWeaponIcon(weaponKey)` — maps via `GO_WEAPON_KEY_TO_ASSET` and handles `_Awaken` suffixes; `resolveSetIcon(setId)` — pools `UI_RelicIcon_<setId>_<slot>` matches and picks the highest-priority slot (flower → sands → circlet → plume → goblet).

Weapon rarity is detected from GO DOM gradient colors during the full preload; light refresh looks up `weaponStats[key].rarity` from static data instead.

**Critical: pool-and-match strategy.** GO's SPA retains stale DOM images during navigation, so positional matching (nth weapon = nth character) fails after build changes. The preloader pools ALL weapon/artifact URLs across all character overview pages into `weaponPool` (Map<assetPrefix, URL>) and `relicPool` (Map<setId, pieces[]>), then matches by known asset names after navigation: `GO_WEAPON_KEY_TO_ASSET` for weapons (with `startsWith` for `_Awaken` variants), `GO_SET_KEY_TO_ID` for artifact sets. `useTeamLoader.ts` builds `charWeaponKeys` and `charSetIds` from team data and passes them to `preloadTeamAssets()`.

**Critical: performance entry buffer.** Browser limits `performance.getEntriesByType('resource')` to ~250 entries. Assets loaded early (avatars, talent icons) get evicted by later navigation. The preloader captures all icon URLs directly from DOM during navigation (not from performance entries). Resolver is only a fallback.

**Critical: GO internal asset names.** GO uses internal names that differ from database keys for many characters (e.g., Alhaitham→Alhatham, KukiShinobu→Shinobu, Jean→Qin, Noelle→Noel). `src/data/char-assets.ts` must use the correct internal names — `scripts/extract-go-data.ts` scans actual asset files (not directory names) to get these right. The preloader has 3-pass avatar matching as a safety net.

**Critical: side-view avatar exclusion.** GO uses `UI_AvatarIcon_Side_` for character tab avatars. The `_Side_` exclusion is hardcoded inside `waitForImage()`, `captureImageSrc()`, and `captureAllImageSrcs()` — no external filtering needed. This ensures the preloader never resolves early from side-view avatars persisting in DOM (e.g., when extension loads on a character sub-page).

**Critical:** `src/infrastructure/content-script/index.ts` has an `isPreloading` guard that prevents hashchange/MutationObserver from remounting App during preloader navigation.

## Build notes

- Lint pipeline: `tsc --noEmit` → `biome check src/` → `stylelint "src/**/*.css"` — run `npm run lint` before committing
- `public/assets/` is gitignored — `gcsim.wasm.gz` + `wasm_exec.js` are produced by `npm run build-wasm` (`scripts/build-wasm.ts`). The script copies `wasm_exec.js` from `$GOROOT/{lib,misc}/wasm/` so the Go runtime shim matches the installed Go version. Go build uses `-trimpath -buildvcs=false -ldflags="-s -w"` to strip debug info, then the WASM is compressed with gzip level 9. At runtime the sim/agg workers fetch the `.gz`, pipe the body through `DecompressionStream('gzip')`, and pass the resulting `Response` (with `Content-Type: application/wasm`) to `WebAssembly.instantiateStreaming()`
- Production builds are minified (`build.minify: true` in vite config)
- `vitest/globals` injected — test files use global `describe`/`it`/`expect` without imports
- CSS excluded from Biome (`!!**/*.css` in `biome.json`) — Stylelint handles CSS linting

### Extension icons (chrome://extensions preview)

`public/icons/icon-{16,32,48,128}.png` are committed (NOT gitignored) and referenced from `public/manifest.json` via the `icons` field. Regenerate via `npm run generate-icons` (`scripts/generate-extension-icons.ts`, uses `@resvg/resvg-js`).

The SVG shape is **duplicated** between `src/app/CardHeader.tsx` (in-app header, JSX) and `scripts/generate-extension-icons.ts` (standalone renders, template string). Both use the same viewBox `0 0 48 48`, `stroke-width="1.5"`, and the same two-tone palette — mystic-plum ring (currently hidden via `stroke-dashoffset="17.802"` = `stroke-dasharray`) + bright-gold arcs — forming the Mora trefoil out of 6 separate path segments (3 broken arcs of 2 segments each).

Palette source split by rendering context:
- **In-app (CardHeader.tsx):** strokes come from CSS vars `--icon-circle` / `--icon-arcs` defined on `.go-ext-root` in `src/app/styles/base.css`. The SVG elements carry `class="icon-ring"` / `class="icon-arcs"` and no inline stroke. Header wordmark color is `var(--wordmark)` on `.ext-card-header h3`.
- **PNG generator (scripts/generate-extension-icons.ts):** rasvg has no DOM, so `currentColor` and CSS vars don't resolve. Strokes are hardcoded hex in the template string and must be kept in sync manually with the CSS var values in `base.css` whenever the palette changes.

## Styling rules

- All colors from GO theme (`src/shared/ui/theme.ts`), never hardcode hex values
- CSS scoped under `.go-ext-root`
- Weapon/artifact icon backgrounds use rarity gradients (5-star gold, 4-star purple, 3-star gray)
- Rarity gradients are applied via `.rarityN` class (N = 3/4/5), **never hardcoded in base selectors**. The sole source of truth is in `src/app/styles/base.css`:
  ```css
  .go-ext-root .rarity5 { background: linear-gradient(135deg, var(--rarity5-a), var(--rarity5-b)); }
  .go-ext-root .rarity4 { ... }
  .go-ext-root .rarity3 { ... }
  ```
  Any new element needing a rarity background just adds `rarity${n}` to its className — no component-specific rule. Watch for source-order/specificity ties: a sibling rule on `.component` with `background:` declared later in an imported CSS file will overwrite the global gradient. Keep component rules free of `background: linear-gradient(... rarity...)`.
- Action display abbreviations: N (attack), C (charge), E (skill), Q (burst), D (dash), J (jump)

### Shared UI components

Two CSS-level base classes factor out repeated chip/button patterns. Add the base class + zero or more modifiers; the legacy semantic name stays as an optional hook for overrides.

**`.btn-primary`** (`src/app/styles/base.css`) — all action buttons. Base is filled blue with `padding: 5px 16px`, 12 px font, `gap: 6px` (for icon + label), built-in `:disabled` opacity + `:hover:not(:disabled)` brightening. Modifiers:
- `.btn-secondary` — dark-tile variant (used for Export, Cancel, error Reset). Hover brightens bg + text.
- `.is-large` — 13 px label (Simulate, Load Data, Refresh).
- `.is-compact` — full-width, 4 px padding, 11 px label, built-in `margin-top: 6px`. Used for the inline Apply button in `ParamsPopoverFrame`.
- `.copied` — green success flash (copy action in `ExportModal`).

Usage examples: `class="btn-primary is-large"` (Simulate), `class="btn-primary is-large btn-secondary"` (Export), `class="btn-primary btn-secondary"` (Cancel), `class={\`btn-primary${copied ? ' copied' : ''}\`}` (Copy).

**`.go-toggle`** (`src/app/styles/simulation.css`) — toggle-chip pattern for mutually-exclusive or boolean state. Base: `var(--content-normal)` tile + `var(--divider)` border, `:hover → border-color: rgb(255 255 255 / 15%)`, `.active → border-color: currentcolor; background: rgb(255 255 255 / 5%)`. Modifier:
- `.is-icon` — icon-only: gap 0, tighter padding, `justify-content: center`.

Variants layer on top via their own class (they set accent color or bg tweaks only):
- `.immunity-btn` — just a font-size override; inline `style={{ color: 'var(--elementKey)' }}` drives the active border via `currentcolor`.
- `.frozen-btn` — wider padding, `:active` overrides bg with cryo-tint.
- `.verdant-moon` — `.is-icon`, color `rgb(165 200 59 / 70%)` (lunarbloom accent via `currentcolor`), `.active` adds a text-shadow glow; uses two pre-encoded SVG data URIs (`moonOutlineSrc` / `moonFilledSrc`) via `<img>` instead of inline SVG, plus CSS `transform: scaleX(-1)` on the `<img>` to mirror the crescent. `filter: grayscale(1) brightness(0.6)` is applied to the `img` only (not the button) so the tile bg stays visible.

When adding a new toggle variant, add `class="go-toggle my-variant"` in JSX and only declare the DIFF (padding, accent, modifier state) in CSS.

**Input accessibility: `name` attribute.** Every `<input>` carries a stable `name` (e.g. `enemy-hp`, `sim-iterations`, `preset-name`). Not functionally required but silences Chrome's Issues-panel "form field element should have an id or name attribute" warning. `NumberStepper` accepts a `name` prop and callers pass `name={\`param-${def.key}\`}` / similar.

### Responsive layout

`.ext-card` carries `container-type: inline-size`, so responsive rules use `@container (max-width: ...)` queries — they react to the actual card width, not the viewport (more robust against GO's host layout changes). Two breakpoints:
- **≤720px:** `.char-cards` collapses from 4 columns to 2 (2×2 grid).
- **≤480px:** outer side padding/margin tightened from 20px to 10px on `.ext-card-header`, `.char-panel`, `.rotation-editor-panel`, `.settings-panel-wrap`, `.sim-warnings`, `.sim-error`, `.sim-progress`, `.rot-detail`.

`.rot-summary-row` doesn't use a container query — it uses `repeat(auto-fit, minmax(min(100%, 420px), 1fr))` so the second panel wraps as soon as two panels can't both fit at ≈420px each. Combined with `.stats-table`'s fixed-width value columns + flexible spark column (`minmax(20px, 1fr)`), each panel preserves consistent horizontal positions for labels and value cells; only the spark stretches/shrinks with available width. This is more robust than a fixed breakpoint because it adapts to whatever width the card actually has.

Wrappers that already have `flex-wrap: wrap` (`.action-strip`, `.action-buttons`, `.preset-buttons`, `.char-stats-row`, `.settings-info`, `.immunity-grid`, `.breakdown-legend`) handle their own internal reflow and don't need container queries.

### Settings panels (EnemyBar, SimulationSettings)

Both panels share the same CSS pattern: collapsible `.settings-panel-wrap` with `.settings-summary` header and `.settings-body` content. See `src/app/styles/simulation.css` for the shared class names.

## Shared module: action-icons.ts

`GEAR_PATH`, `ACTION_LABELS`, `ACTION_DISPLAY`, `getActionIcon()`, `formatParamBadge()`, `formatCharName()`, `elemIconUrl()`, `statIconUrl()`, `STAT_DISPLAY`, `CRYSTALLIZE_ELEMENTS` are the public API of `src/shared/ui/action-icons.ts`. Import from there — never duplicate these constants.

`formatParamBadge(params, action?)` has two special cases:
- `count === 1` is hidden for non-`wait` actions (attack / charge — trivial multiplier).
- For `action === 'wait'`, `count` is always rendered as `frames=N` (never hidden). `useRotationBuilder.addStep` seeds `params.count = 60` on new wait steps so the badge is visible immediately.

`NumberStepper` (`src/features/rotation/NumberStepper.tsx`) accepts typed input via an inline `<input type="number">` flanked by ±buttons. `onInput` clamps to `min` and `onBlur` resets an empty/invalid field to `min`. Chrome spinners are suppressed via `appearance: textfield` + `::-webkit-*-spin-button { appearance: none }`.

`elemIconUrl()` builds colored cached SVG data URIs from internal `ELEMENT_SVG_PATHS`. `ER_ICON_PATHS` is auto-generated in `src/data/er-icon.ts` (extracted from GO's `EnerRechIcon.tsx` via `npm run extract-data`).

## Testing

Testable (pure functions and hooks via @testing-library/preact):
- `src/domain/simulation/config-generator.ts`
- `src/domain/simulation/result-adapter.ts`
- `src/domain/simulation/stats.ts`
- `src/features/simulation/StatSegment.tsx` (via @testing-library/preact)
- `src/features/simulation/StatsPanel.tsx` (via @testing-library/preact)
- `src/features/simulation/breakdown-multiplier.ts`
- `src/domain/rotation.ts` (serializeRotation, getActionParamDefs, presetItemsToRotation, rotationToPresetItems)
- `src/domain/team.ts` (types validation)
- `src/shared/ui/theme.ts`
- `src/shared/ui/action-icons.ts`
- `src/features/team/go-reader.ts`
- `src/features/team/asset-resolver.ts`
- `src/features/rotation/preset-storage.ts`
- `src/features/rotation/tree.ts` (filterDeep/mapDeep/replaceCondition/findParentContext)
- `src/features/rotation/useRotationBuilder.ts` (renderHook)
- `src/infrastructure/offscreen/aggregator.ts`

Not testable (Chrome APIs): content script, service worker, offscreen/WASM, UI components

Coverage: `npm run test:coverage`. Coverage config in `vite.config.ts` targets `domain/`, `shared/`, and selected `features/`+`infrastructure/` pure modules.

## Vendor submodules (READ ONLY)

Git submodules in `vendor/` (initialized via `git submodule update --init --depth 1`):

- `vendor/genshin-optimizer` — GO source: theme colors, character data, GOOD format types, SVG icons
- `vendor/gcsim` — gcsim source: WASM protocol, config format, per-character paramKeysValidation

## Maintenance: update points

After updating vendor submodule refs (`vendor/gcsim`, `vendor/genshin-optimizer`):

1. Run `npm run extract-data` — regenerates all 18 files in `src/data/` **and** the 15 locale bundles in `public/locales/` + `src/infrastructure/i18n/keys.ts` (via `scripts/extract-i18n.ts`)
2. Run `npx vitest run` — snapshot tests in `gcsim-support-counts.test.ts` will fail if new entries appeared
3. Add correctness tests for new entries in `src/data/__tests__/gcsim-{chars,weapons,sets}.test.ts`
4. Update snapshots: `npx vitest run -u`
5. Commit generated files with `git add -f src/data/`

To add a new UI string: edit `scripts/ui-strings/en.json` and `scripts/ui-strings/ru.json` (only en/ru are maintained — other locales fall back to `en`), then `npm run extract-data` to rebuild bundles + keys type. Reference it in code as `t('ui.<key>')`.

**Auto-generated mappings** (no manual edits needed):
- `src/data/gcsim-chars.ts` — GO character key → gcsim canonical key (from `keys_char_gen.go` + `characters.go`)
- `src/data/gcsim-weapons.ts` — GO weapon key → gcsim canonical key (from `weapon.go`)
- `src/data/gcsim-sets.ts` — GO artifact set key → gcsim canonical key (from `sets.go`) + `GO_SET_KEY_TO_ID` (set key → numeric asset ID)
- `src/data/char-params.ts` — gcsim per-character action params (from `paramKeysValidation`)
- `src/data/char-action-params.ts` — per-character ActionParamDef overrides
- `src/data/weapon-params.ts` — per-weapon gcsim ActionParamDef list
- `src/data/burst-abilities.ts` — gcsim burst ability names (from `burst.go`)
- `src/data/char-assets.ts` — GO character → asset path mapping
- `src/data/weapon-assets.ts` — GO weapon key → icon asset prefix (from GO weapon asset files)
- `src/data/direct-lunar-sources.ts` — gcsim char → ability → lunar reaction type (extracted from gcsim sources)
- `src/data/artifact-main-max.ts` — 5★ +20 main stat max values (from GO `artifactMains.ts`)

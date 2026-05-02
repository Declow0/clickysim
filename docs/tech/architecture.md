# Architecture

Layered: `domain/` ← `shared/` ← `features/` ← `app/` ← `infrastructure/`. Exception: `domain/rotation.ts` imports `@/data/char-params` (auto-gen data, not a layer violation).

## Module map

```
src/
  calc/types.ts                  Types for auto-gen data
  domain/                        Pure types/functions, 0 external deps
    team.ts                      TeamData, GOOD format types
    rotation.ts                  Barrel re-export of rotation/* (stable public API)
    rotation/
      types.ts                   GcsimAction, RotationStep, ConditionBlock, EnemyConfig, SimOptions, BOW/MELEE_ACTIONS, PresetEntry, findFirstStep()
      keys.ts                    charKeyToGcsim(), weaponKeyToGcsim()
      params.ts                  UI_ONLY_PARAMS, PARAM_DEFS, getActionParamDefs(), getWeaponParamDefs()
      serialize.ts               formatConditionExpr(), serializeRotation()
      preset-convert.ts          presetItemsToRotation(), rotationToPresetItems()
    simulation/
      types.ts                   SimulationResult, DpsBreakdownEntry, DpsSegment, DpsStatMode, CharWarning
      stats.ts                   toSummaryStat(), computeTotalStats(), computeRotationStats(), computeModePctDiff()
      gcsim-support.ts           GCSIM_CHARACTERS/WEAPONS sets, validateTeamGcsimSupport()
      action-category.ts         inferActionCategory(name) — pure parser
      damage-element.ts          resolveDamageElement() — pure matrix
      config-generator.ts        generateFullConfig() + buildTargetLine()
      config/artifact-stats.ts   STAT_TO_GCS_NAME, FLAT_STAT_KEYS, mainStatInGcsimUnits(), aggregate*(), tallyArtifactSets()
      config/character-section.ts generateCharacterConfig() + STAT_ORDER
      result-adapter.ts          adaptGcsimResult() → DpsBreakdownEntry[]
  features/
    team/
      go-reader.ts               Reads GO localStorage (GOOD format)
      asset-preloader.ts         preloadTeamAssets() orchestrator
      asset-preloader/
        overlay.ts               showOverlay/hideOverlay (full-screen Loading…)
        dom-capture.ts           waitForImage, captureImageSrc(s), waitFrame
        weapon-rarity.ts         detectWeaponRarity() — reads GO gradient
      asset-resolver.ts          resolveAsset/resolveWeaponIcon/resolveSetIcon (DOM + perf entries)
      useTeamLoader.ts           Hook: team detection + asset preload
      CharacterPanel.tsx         Wrapper → CharacterCard list
      character-panel/           CharacterCard.tsx, stat-aggregation.ts, set-rarity.ts
      WeaponParamsPopover.tsx    Per-weapon gcsim param editor
    rotation/
      preset-storage.ts          chrome.storage.local CRUD
      tree.ts                    filterDeep, mapDeep, replaceCondition, findParentContext, InsertionContext/MoveTarget
      usePopover.ts              Shared popover state (clamped position)
      useRotationBuilder.ts      Hook: add/remove/reorder/select; { initialEntries?, fixedCharKey? }
      usePresets.ts              Hook: preset loading + modal state
      strip/                     ActionStrip, StepBlock, ConditionBlockView, SelectionToolbar, StripContext, scope, useStripSelection, useStripDrag
      ActionStrip.tsx            1-line re-export of strip/ActionStrip
      ActionButtonRow.tsx, ActionPalette.tsx, ActionParamsPopover.tsx
      BoolCheckbox.tsx, NumberStepper.tsx, ConditionPopover.tsx, CrystallizeSelect.tsx
      FloatingPopover.tsx        position:fixed wrapper (escapes overflow:hidden/modals)
      ParamsPopoverFrame.tsx     Shared chrome for popovers
      PresetButtons.tsx, PresetModal.tsx, RotationEditor.tsx
    simulation/
      useSimulation.ts           Hook: WASM run, warnings
      DpsBreakdown.tsx           Two-bar DPS UI
      dps-breakdown/             element-tables.ts, grouping.ts (pure helpers)
      breakdown-multiplier.ts    Pure helper: scope × metric → multiplier
      StatsPanel.tsx, StatSegment.tsx
      SimulationSettings.tsx, EnemyBar.tsx, ExportModal.tsx
  infrastructure/
    content-script/index.ts      DOM injection, MutationObserver, i18n polling
    service-worker/index.ts      Message routing, offscreen creation, LOAD_LOCALE proxy
    offscreen/                   offscreen.ts, offscreen.html, sim-worker.ts, agg-worker.ts, aggregator.ts
    i18n/                        i18n.ts, useTranslation.ts, keys.ts (auto-gen)
    messaging/types.ts           ExtensionMessage, WASM worker enums
  app/
    App.tsx                      Composition root (4 hooks)
    CardHeader.tsx, SimulateButtons.tsx, SimWarnings.tsx, SimulationResults.tsx
    styles/                      index.css, base.css, character-panel.css, simulation.css, rotation-editor.css, modal.css
  shared/
    ui/theme.ts, action-icons.ts, Icon.tsx
    icons/                       app.svg, omni.svg, actions/, elements/, stats/
    types/css.d.ts
  data/                          Auto-gen game data (gitignored, 20 files — see docs/tech/maintenance.md)
```

## gcsim compatibility validation

`src/domain/simulation/gcsim-support.ts` has static `Set<string>` of supported chars (~100) and weapons (~220). `validateTeamGcsimSupport()` checks each member; also returns `unsupportedSets: string[]` per char (≥2 unrecognized set pieces equipped). UI shows red badge on unsupported cards (char/weapon/set), warning row in `SimWarnings`, and blocks Simulate.

## App.tsx — hook orchestrator

Orchestrates `useTeamLoader`, `useRotationBuilder`, `usePresets`, `useSimulation`. Two render states: pre-load → "Load Data" button only; loaded → full UI. Local state: `enemyConfig`, `simOptions`, `showExport`, `weaponParams`, `dpsStatMode`, `dpsScope`, `dpsMetric`. Two scroll-to-bottom effects: on `assetsLoaded` flip, and on `isSimulating` true→false (tracked via `useRef`).

App tracks a sorted-char-key signature of `team.teamData` in a `useRef`. When the signature changes (char removed/replaced — NOT just a build swap, where keys stay identical), it calls `rot.reset()`. First render skipped so initial Load doesn't wipe a restored rotation.

## ActionStrip

`src/features/rotation/ActionStrip.tsx` is a 1-line re-export. Real impl in `src/features/rotation/strip/`:
- `ActionStrip.tsx` — top-level container, recursion via `renderEntry`
- `StepBlock.tsx` — single `RotationStep` (action block + drag + params gear)
- `ConditionBlockView.tsx` — `ConditionBlock` (if/then/else, recursive children)
- `SelectionToolbar.tsx` — floating delete/deselect anchored at last-selected
- `StripContext.ts` — handler bag threaded through children
- `scope.ts` — `EntryScope` (top vs cond+field) + tree-mutation helpers
- `useStripSelection.ts` — scope-aware range selection
- `useStripDrag.ts` — drag-group move, custom drag image, `box-shadow` drop indicator (no DOM insertion = no jitter)

Used by both RotationEditor (full rotation) and PresetModal (preset sequences). Props: `draggable`/`showSeparators`/`selectable`, `onMove(ids, MoveTarget)`, `onRemoveMultiple`, `onOpenParams`/`onOpenCondition`/`onEndBlock`.

**Popover pattern:** `FloatingPopover.tsx` (position:fixed) backed by `usePopover()` (open id + viewport-clamped coords). Lets popovers escape `overflow: hidden`/modals. Callbacks pass `{ left, top }` from `getBoundingClientRect()`.

## Internationalization

i18next + **service-worker proxy** for locale loading. The CS cannot `fetch(chrome.runtime.getURL('locales/...'))` in MV3 (blocked by no-`web_accessible_resources`); `loadLanguage(lng)` posts `{ target: 'sw', type: 'LOAD_LOCALE', lng }` to the SW which fetches at extension origin. SW validates `lng` against a whitelist.

Locale bundles: `public/locales/<lng>.json`, gzipped at build. Shape: `{ charNames, weaponNames, artifactSets, ui }`. Bundles + `keys.ts` (literal-union `I18nKey`) auto-generated by `scripts/extract-i18n.ts` from `vendor/genshin-optimizer/.../locales/<lng>/` + `scripts/ui-strings/<lng>.json`. Run via `npm run extract-data`. 15 locales (chs, cht, de, en, es, fr, id, it, ja, ko, pt, ru, th, tr, vi); fallback `en`.

`ensureI18n()` is called from CS `init()` wrapped in `.catch(log.warn)` — locale-load failure never blocks UI. `loadLanguage` swallows errors; i18next falls back to keys.

**Same-tab language change:** GO writes `localStorage.i18nextLng` in same tab; `storage` event only fires across tabs. CS polls `localStorage.i18nextLng` on a 1s interval (`infrastructure/content-script/index.ts`) and calls `changeLanguage()` on diff. Cross-tab `storage` handler shares the same `lastKnownLng` so no double-apply.

**Asset-preloader overlay** (`features/team/asset-preloader/overlay.ts`) uses `i18next.t('ui.loading')` directly (runs outside React; falls back to a hardcoded English string).

**Display names:** Char/weapon names from `t('charNames.<key>')` / `t('weaponNames.<key>')` with `formatCharName(key)` fallback (PascalCase → space-separated). Artifact sets: `t('artifactSets.<key>')`. `DpsBreakdown` intentionally does **not** translate gcsim source names ("Normal 1", "Overloaded", …) — the gcsim→GO mapping is not 1:1.

## Team / language reactivity

`useTeamLoader` watches `localStorage.team_<teamId>` on a 1s interval once team is loaded. Any change (build switch, `enemyOverride` tweak, char replacement) triggers a debounced (1.5s stability) `handleRefresh`. If a refresh is running, `maybeRefresh` retries every 500ms.

`handleRefresh` dispatches on `assetsLoaded`:
- **First call:** `applyFullPreload` — navigates GO pages behind the overlay, captures avatars/talents/weapons/sets, calls `detectWeaponRarity` per char.
- **Subsequent:** `applyLightRefresh` — re-reads team data, resolves weapon/set icons from DOM + perf entries via `resolveWeaponIcon`/`resolveSetIcon`, falls back to prior icons; weapon rarity from static `weaponStats[key].rarity`. For newly added chars, `resolveCharacterIcons` picks up avatar + talent icons from whatever's in DOM.

`applyLightRefresh` does **not** navigate — build swaps must update in place.

## Enemy config sync

`features/team/go-reader.ts`: `readEnemyConfig(teamId)` reads `enemyOverride` field. Per-element resistance (`{elem}_enemyRes_` → decimal); immunity = `Number.MAX_VALUE`. App re-reads when `team.teamData` changes.

## Simulation flow

1. `go-reader.ts` reads team
2. User builds rotation in `RotationEditor.tsx`
3. `config-generator.ts` `generateFullConfig(team, steps, enemy, activeChar, simOptions?)` → gcsim text config
4. CS → SW → offscreen via `RUN_SIMULATION`
5. `offscreen.ts` runs: 3 SimWorkers × N iters → Aggregator → `flush()` → stats JSON
6. `result-adapter.ts` `adaptGcsimResult(stats, team)` → `DpsBreakdownEntry[]`
7. gcsim `warnings` extracted and shown

## Message protocol

Types in `infrastructure/messaging/types.ts`. CS sends:
- `{ target: 'offscreen', type: 'RUN_SIMULATION', configs: [{ level, config }] }`
- `{ target: 'sw', type: 'LOAD_LOCALE', lng }` — returns `LoadLocaleResponse { bundle }`

Offscreen broadcasts: `SIM_PROGRESS` / `SIM_RESULT` / `SIM_ERROR`.

## gcsim config generation

`domain/simulation/config-generator.ts`:
- Artifact set keys via `GO_TO_GCSIM_SET` (auto-gen from `data/gcsim-sets.ts`), fallback `key.toLowerCase()`
- `SimOptions` controls `options` line (iterations, swap_delay), `energy every` line, `cycles` (rotation repeat count)
- Rotation wrapped in `for let i = 0; i < N; i = i + 1 { ... }` (gcsim uses C-style `for`, NOT Lua-style). Single cycle (N=1) omits the loop.
- Target includes `hp=` (default 100M) so gcsim tracks death; `freeze_resist=1` when `enemy.frozen === false`; per-element resistance overrides as additive diffs from base; `elem=10` for immunity overrides
- Levels clamped to 90; percentage stats divided by 100

`domain/rotation.ts`:
- `charKeyToGcsim()`: GO PascalCase → gcsim canonical via `GO_TO_GCSIM_CHAR` (auto-gen). Examples: RaidenShogun→raiden, KamisatoAyaka→ayaka, KukiShinobu→kuki.
- `serializeRotation()` examples: `kazuha attack:3;`, `zhongli skill[hold=1];`, `chasca aim[weakspot=1]:2;`, `wait(60);`, `pick_up_crystallize("pyro");`
- **Critical syntax order:** gcsim's `parseAction` (`vendor/gcsim/pkg/gcs/parser/parseCharacterAction.go`) consumes `[params]` BEFORE `:count`, so emit `action[params]:count`, never `action:count[params]`. Flipping yields "expecting ; at end of char action, got [".
- **Active-character resolution:** `findFirstStep()` does a depth-first walk descending into `ifSteps`/`elseSteps` so `active <char>;` resolves correctly when the first char only appears inside a condition. Never use `rotation.find(!isConditionBlock)` (top-level only).
- **Empty-rotation Export:** `generateFullConfig` returns the team config without `active`/`for` when rotation is empty. Lets user export a starter config; Export button is never disabled.

## gcsim result format

`offscreen/agg-worker.ts` `flush()` returns:
- `dps`, `duration` — OverviewStats with Q1/Q2/Q3. **Protobuf may serialize Q2 as `Q2` or `q2`** — always check both.
- `character_dps[]`, `source_dps[]` — DescriptiveStats (no Q2)
- `failed_actions[]` — per-char `DescriptiveStats` per warning type (`insufficient_energy`, `skill_cd`, `burst_cd`, …). Index matches `teamData.characters` order. Triggers when `mean >= 1.0` second.
- `warnings` — global boolean flags (`target_overlap`, …)

## Simulation stats (`domain/simulation/stats.ts`)

Pure math:
- `toSummaryStat(raw, fallback)` — normalizes Q2/q2 ambiguity
- `computeRotationLength(durationMean, cycles, swapDelay)` — `(simDuration - (N-1) * swapDelay / 60) / N` (60 = fixed game FPS)
- `computeTotalStats(dps, duration)` — builds `StatsBlock` (DMG = DPS × duration)
- `computeRotationStats(total, rotLength, cycles)` — derives per-rotation
- `computeModePctDiff(stats, activeMode, targetMode)` — % diff between MIN/AVG/MAX

`StatsBlock.duration` is a `DurationSpread` `{ min, q2, mean, max }`, not scalar.

## Stats display (`SimulationResults.tsx`)

Transparent `.rot-detail` flex column hosting:
- **Top row** `.rot-summary-row` — two `.rot-panel` cards from `StatsPanel` (Simulation, Rotation). `repeat(auto-fit, minmax(min(100%, 420px), 1fr))` wraps the second panel when both can't fit at ≥420px. No `@container` query needed.
- **Bottom panel** `.breakdown-panel` — three `.breakdown-sel-group` selectors (SCOPE/METRIC/MODE) + `DpsBreakdown`. `.breakdown-sel-row` also hosts a top-right `.breakdown-info` button (rendered only when `breakdown.length > 0`); on hover shows a tooltip explaining Omni damage. "Omni" hardcoded; description from `t('ui.omniTooltip')`.

`StatsPanel` uses one `.stats-table` grid (`auto repeat(4, 65px) minmax(20px, 1fr)`): shared header row + 3 `StatSegment` rows. Fixed 65px value columns keep AVG/MIN/Q₂/MAX aligned across stacked panels. `StatSegment` returns 6 grid cells: label + 4 `.cell-value` (color order AVG/MIN/Q₂/MAX) + `.stat-spark` (line + 4 `.spark-dot`). Dot positions: `(value - min) / (max - min) * 100%`. Color classes `c-avg`/`c-min`/`c-q2`/`c-max` keep header/values/dot in sync.

**Hover sync:** local `useState<'avg'|'min'|'q2'|'max'|null>` in `StatSegment`. Hover dims the other three columns' cells (`opacity: 0.4`) and dots (`0.3`); hovered dot scales to 1.25. `.spark-dot::after` adds a `-5px` invisible hit area.

Selectors drive `DpsBreakdown.tsx`:
- **SCOPE** `'sim'|'rot'` — whole-sim vs per-rotation scaling
- **METRIC** `'dps'|'dmg'` — rate vs total damage
- **MODE** `'min'|'mean'|'max'` — which summary stat; non-active buttons show `computeModePctDiff` vs active

## DPS breakdown

`features/simulation/DpsBreakdown.tsx` two-bar layout:
- **Top bar**: segments grouped by damage element (`getDamageElement()` accounts for transformative reactions). Hover shows element-colored tooltip.
- **Bottom bar**: individual sources nested inside element groups. Hover highlights matching legend rows.
- **Legend**: ability talent icon + element-icon sequence + source name + DPS

**Element tooltip** rendered as a real `<div class="elem-tooltip">` inside `.bar-area`, NOT CSS `::after` — `.bar-track` has `overflow: hidden` which would clip pseudo-elements.

Element icons: raw SVG strings from `shared/icons/elements/` via `elemIconUrl()`. Reaction sequences (e.g. melt → cryo+pyro) from `getReactionElements()`. Burst vs skill talent icon decided by `BURST_ABILITY_NAMES` (`data/burst-abilities.ts`).

**Lunar damage:** `DIRECT_LUNAR_SOURCES` (`data/direct-lunar-sources.ts`, auto-gen) maps gcsim char → ability → lunar reaction type (these don't get reaction tags in gcsim output but need lunar styling). Per-type gradients in `shared/ui/theme.ts`: `getLunarGradient()` returns `linear-gradient` (lunarcharged=purple, lunarbloom=green, lunarcrystallize=gold). Use CSS `backgroundImage` (not `background`) with `background-clip: text` to avoid resetting the clip.

`result-adapter.ts` `parseSourceKey()` formats:
- `"Ability Name"` — plain
- `"Ability Name (element)"` — element-tagged (e.g. Chasca's multi-element shells)
- `"Ability Name (reaction)"` — reaction-tagged
- `"Ability Name (C2) (melt)"` — non-classified tags preserved
- `"Ability Name (Tag) 0"` — trailing number after tag (e.g. Skirk's `"Normal (Skill) 0"`)
- `"swirl-pyro"` — name "Swirl", damageElement "pyro"

**Attack numbering:** gcsim `NormalCounter` starts at 0; `toOneBased()` converts to 1-based ("Normal 1", "Charge 1"). Applied to all non-swirl, non-standalone-reaction names. Trailing text after last `(...)` tag is captured + prepended before `toOneBased`.

## Damage-element resolution

`DpsSegment` carries `damageElement: ElementKey | 'physical' | 'omni'` (in addition to `element`, the char's native element). Matrix in `domain/simulation/damage-element.ts` (`resolveDamageElement()`): pure function of `(reaction, actionCategory, weaponType, charKey, charElement, sourceName?)`.

Rules:
- Transformative reactions override: `shattered → physical`, `overloaded → pyro`, `hyperbloom/bloom/burgeon → dendro`, etc. Amplifying (vaporize, melt) returns `null` — caller falls back to char element.
- Attack-family (`attack`, `charge`, `aim`, `plunge`) on infusable weapons (sword/claymore/polearm) → `'omni'` because gcsim aggregates by source name and infusion state is unknown. Bow normals/charge/plunge → `'physical'`; bow aimed → char element; catalyst always char element.
- Skill/burst → char element unless `PHYSICAL_ABILITIES[charKey]` contains the source name (e.g. Eula's Glacial Illumination (Lightfall), Dehya's Redmane's Blood) → `'physical'`.
- `'omni'` has its own multi-element icon (`shared/icons/omni.svg`) and maps to white in `getElementColor`.

**Reaction key normalization:** **gcsim emits verb forms** — `"shatter"`, `"overload"` (see `vendor/gcsim/pkg/core/info/reaction.go`). `parseSourceKey` normalizes via `REACTION_ALIASES` to participle forms `"shattered"` / `"overloaded"` used everywhere else (display, damage-element resolver, AbilityIcon). `KNOWN_REACTIONS` accepts both forms so the parser recognizes the gcsim emit. A standalone source `"Shatter"` is shown as `"Shattered"`.

**`AbilityIcon` decision tree** (`DpsBreakdown.tsx`):
1. Standalone reaction sources where `seg.sourceName.toLowerCase().replace(/[-\s]/g, '') === seg.reaction` (e.g. "Hyperbloom", "Shattered" alone) → `null`. Legend shows only element-icon cascade + reaction-coloured name.
2. Otherwise → talent icon (per-char normal/skill/burst via `inferAbilityType`).

**Element-icon position for non-reaction segments:** `'omni'` → multi-color omni icon; `'physical'` → grey physical icon; else matching element icon. Communicates Omni visually for infusable-weapon attacks even when `AbilityIcon` shows the per-char talent.

**Direct lunar sources** keep the talent icon: `seg.isLunar` via `DIRECT_LUNAR_SOURCES` doesn't match the reaction string, so the standalone-reaction guard returns false.

## Per-character action params

Data-driven in `domain/rotation.ts`:
- `GCSIM_CHAR_PARAMS` (`data/char-params.ts`) — gcsim char → action → valid keys (from `paramKeysValidation` in `*_gen.go`)
- `UI_ONLY_PARAMS` — always-shown (attack/charge count, wait frames, crystallize element)
- `PARAM_DEFS` — known defs (hold, collision, travel, weakspot, …)
- `CHAR_ACTION_PARAMS` (`data/char-action-params.ts`) — per-char overrides when `PARAM_DEFS` is wrong (e.g. Bennett/Yunjin `hold` is numeric level not boolean; Nahida/Chevreuse `hold` is frames)
- `getActionParamDefs(action, charKey?)` returns UI + supported gcsim params. Gear icon shown only when result is non-empty.
- Unknown keys auto-generate via `autoParamDef()`.

## Rotation presets

`chrome.storage.local`, key `presets_{characterKey}`. `PresetEntry { name, steps: PresetEntryItem[] }` where `PresetEntryItem` is `{ action, params? }` or `PresetConditionBlock { conditionType, ifSteps, elseSteps }` (recursive, same shape as main rotation but no IDs/charKeys). `preset-storage.ts` validates on load, silently filters invalid. PresetModal supports create + edit (`editPreset` prop). Delegates state to `useRotationBuilder({ fixedCharKey, initialEntries })`; converts via `presetItemsToRotation()` / `rotationToPresetItems()`.

## GO asset resolution

Extension reuses GO assets at runtime (no bundled images). `asset-preloader.ts` navigates GO pages behind an opaque overlay to force-load on **initial Load only**. `asset-resolver.ts` exposes DOM/perf-only helpers used by light-refresh: `resolveAsset(prefix)`, `resolveWeaponIcon(weaponKey)` (handles `_Awaken` suffix), `resolveSetIcon(setId)` (pools `UI_RelicIcon_<setId>_<slot>` matches; priority flower → sands → circlet → plume → goblet).

Weapon rarity: detected from GO DOM gradient during full preload; light refresh uses static `weaponStats[key].rarity`.

**Critical: pool-and-match.** GO's SPA retains stale DOM images during navigation, so positional matching fails after build changes. Preloader pools ALL weapon/artifact URLs across char overview pages into `weaponPool` (Map<assetPrefix, URL>) and `relicPool` (Map<setId, pieces[]>), then matches by known asset names: `GO_WEAPON_KEY_TO_ASSET` for weapons (`startsWith` for `_Awaken`), `GO_SET_KEY_TO_ID` for sets. `useTeamLoader.ts` builds `charWeaponKeys`/`charSetIds` from team data and passes to `preloadTeamAssets()`.

**Critical: perf entry buffer.** Browser limits `performance.getEntriesByType('resource')` to ~250 entries. Early-loaded assets (avatars, talent icons) get evicted by later navigation. Preloader captures icon URLs directly from DOM during navigation; resolver is fallback only.

**Critical: GO internal asset names.** GO uses internal names that differ from DB keys (Alhaitham→Alhatham, KukiShinobu→Shinobu, Jean→Qin, Noelle→Noel). `data/char-assets.ts` must use them — `scripts/extract-go-data.ts` scans actual asset files (not directory names). Preloader has 3-pass avatar matching as safety net.

**Critical: side-view avatar exclusion.** GO uses `UI_AvatarIcon_Side_` for char tab avatars. The `_Side_` exclusion is hardcoded inside `waitForImage()`, `captureImageSrc()`, `captureAllImageSrcs()`. Ensures preloader never resolves early from side-view avatars persisting in DOM.

**Critical:** `infrastructure/content-script/index.ts` has an `isPreloading` guard preventing hashchange/MutationObserver from remounting App during preloader navigation.

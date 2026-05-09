# Styling rules

- All colors from GO theme (`shared/ui/theme.ts`). Never hardcode hex.
- CSS scoped under `.go-ext-root`.
- Weapon/artifact icon backgrounds use `.rarityN` class (3/4/5). Single source in `app/styles/base.css`:
  ```css
  .go-ext-root .rarity5 { background: linear-gradient(135deg, var(--rarity5-a), var(--rarity5-b)); }
  ```
  Never hardcode `background: linear-gradient(... rarity...)` in component rules — sibling rules with later source order will overwrite the global gradient.
- Action display abbreviations: N (attack), C (charge), E (skill), Q (burst), D (dash), J (jump).

## Shared UI base classes

**`.btn-primary`** (`base.css`) — all action buttons. Filled blue, `padding: 5px 16px`, 12px font, gap 6px, built-in `:disabled`/`:hover` states. Modifiers: `.btn-secondary` (dark tile), `.is-large` (13px label), `.is-compact` (full-width, 4px padding, 11px label, `margin-top: 6px`), `.copied` (green flash for copy success).

**`.go-toggle`** (`simulation.css`) — toggle-chip pattern. Base: `var(--content-normal)` tile + `var(--divider)` border; `:hover → border-color: rgb(255 255 255 / 15%)`; `.active → border-color: currentcolor`. Modifier `.is-icon` for icon-only chips.
- `.immunity-btn` — font-size override; inline `style={{ color: 'var(--elementKey)' }}` drives active border via `currentcolor`.
- `.frozen-btn` — wider padding, cryo-tint on `:active`.
- `.verdant-moon` — `.is-icon`, lunarbloom accent; uses pre-encoded SVG data URIs `moonOutlineSrc`/`moonFilledSrc` via `<img>` + CSS `transform: scaleX(-1)` to mirror; `filter: grayscale(1) brightness(0.6)` on `<img>` only.

When adding a toggle variant: `class="go-toggle my-variant"`, declare only the diff.

**Input accessibility:** every `<input>` carries a stable `name` (e.g. `enemy-hp`, `sim-iterations`, `preset-name`) — silences Chrome's "form field should have an id or name" warning. `NumberStepper` accepts a `name` prop.

## Responsive layout

`.ext-card` has `container-type: inline-size`, so responsive rules use `@container (max-width: …)` (reacts to actual card width, not viewport). Two breakpoints:
- **≤720px:** `.char-cards` collapses 4 → 2 columns.
- **≤480px:** outer side padding tightened from 20px to 10px on `.ext-card-header`, `.char-panel`, `.rotation-editor-panel`, `.settings-panel-wrap`, `.sim-warnings`, `.sim-error`, `.sim-progress`, `.rot-detail`.

`.rot-summary-row` uses `repeat(auto-fit, minmax(min(100%, 420px), 1fr))` — wraps when two ≥420px panels can't both fit. Combined with fixed-width value columns + flexible spark column (`minmax(20px, 1fr)`) preserves consistent positions; only spark stretches.

Wrappers with `flex-wrap: wrap` (`.action-strip`, `.action-buttons`, `.preset-buttons`, `.char-stats-row`, `.settings-info`, `.immunity-grid`, `.breakdown-legend`) handle reflow themselves.

## Settings panels (EnemyBar, SimulationSettings)

Shared CSS pattern: `.settings-panel-wrap` collapsible with `.settings-summary` header + `.settings-body` content (`app/styles/simulation.css`).

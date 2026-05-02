# Shared module: `action-icons.ts`

`svgUrl()`, `elemIconUrl()`, `statIconUrl()`, `getActionIcon()`, `formatParamBadge()`, `formatCharName()`, `ACTION_LABELS`, `ACTION_DISPLAY`, `STAT_DISPLAY`, `CRYSTALLIZE_ELEMENTS` are the public API of `shared/ui/action-icons.ts`. Import from there — never duplicate.

Monochrome SVGs in `shared/icons/{actions,elements,stats}/*.svg` imported as `?raw`. Colored data URIs via `svgUrl(raw.replace(/currentColor/g, color))`. `<Icon>` uses `?react` imports of `actions/*.svg`.

`formatParamBadge(params, action?)`:
- `count === 1` hidden for non-`wait` actions.
- For `action === 'wait'`, `count` always rendered as `frames=N`. `useRotationBuilder.addStep` seeds `params.count = 60` on new wait steps.

`NumberStepper` (`features/rotation/NumberStepper.tsx`): inline `<input type="number">` flanked by ±buttons. `onInput` clamps to `min`; `onBlur` resets empty/invalid to `min`. Chrome spinners suppressed via `appearance: textfield` + `::-webkit-*-spin-button { appearance: none }`.

`ER_ICON_PATHS` is auto-generated in `data/er-icon.ts` (extracted from GO `EnerRechIcon.tsx`).

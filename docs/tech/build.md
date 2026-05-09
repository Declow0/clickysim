# Build notes

- `scripts/build-wasm.ts` copies `wasm_exec.js` from `$GOROOT/lib/wasm/` (Go 1.25+ required, matching gcsim's `go.mod` toolchain). Build flags: `-trimpath -buildvcs=false -ldflags="-s -w"`. WASM gzipped level 9. At runtime workers fetch `.gz`, pipe through `DecompressionStream('gzip')`, pass to `WebAssembly.instantiateStreaming()`.
- `vitest/globals` injected — tests use global `describe`/`it`/`expect` without imports.

## Extension icons

`public/icons/icon-{16,32,48,128}.png` are committed (referenced from `manifest.json`). Regenerate via `npm run generate-icons` (`@resvg/resvg-js`).

Single source of truth: `src/shared/icons/app.svg` (viewBox `0 -2 48 46`, two-tone palette). Both consumers read this file:
- **In-app** (`CardHeader.tsx`): imports `app.svg?react`; strokes from CSS vars `--icon-circle`/`--icon-arcs` via baked-in `class="icon-ring"`/`class="icon-arcs"` hooks.
- **PNG generator** (`scripts/generate-extension-icons.ts`): `fs.readFileSync` + string substitution `class="icon-ring"` → `stroke="#7B5D7E"`, `class="icon-arcs"` → `stroke="#FFD98A"`. **Hex values are duplicated; keep in sync with `base.css` when palette changes.**

## SVG architecture

Icons under `src/shared/icons/`: `actions/`, `elements/`, `stats/`, plus brand `app.svg` and `omni.svg` at root. `vite-plugin-svgr` enables two import flavors:
- `?raw` — SVG string. Used by `action-icons.ts` for `svgUrl(raw.replace(/currentColor/g, color))`.
- `?react` — Preact component. Used by `Icon.tsx` for inline DOM rendering.

Themable icons use `fill="currentColor"`/`stroke="currentColor"`. Brand icons (`omni.svg`, `app.svg`) use baked colors.

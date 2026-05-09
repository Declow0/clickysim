# Maintenance: update points

After updating vendor submodule refs:

1. `npm run extract-data` — regenerates all 20 files in `src/data/` **and** 15 locale bundles in `public/locales/` + `infrastructure/i18n/keys.ts`
2. `npx vitest run` — snapshot tests in `gcsim-support-counts.test.ts` will fail if new entries appeared
3. Add correctness tests for new entries in `src/data/__tests__/gcsim-{chars,weapons,sets}.test.ts`
4. Update snapshots: `npx vitest run -u`

To add a new UI string: edit `scripts/ui-strings/en.json` + `scripts/ui-strings/ru.json` (only en/ru are maintained; others fall back to en), then `npm run extract-data`. Reference as `t('ui.<key>')`.

## Auto-generated files

No manual edits — all gitignored, regenerate via `npm run extract-data`:

- `data/gcsim-chars.ts` — GO char → gcsim canonical (from `keys_char_gen.go` + `characters.go`)
- `data/gcsim-weapons.ts` — GO weapon → gcsim canonical (from `weapon.go`)
- `data/gcsim-sets.ts` — GO set → gcsim canonical (from `sets.go`) + `GO_SET_KEY_TO_ID`
- `data/char-params.ts` — gcsim per-char action params (from `paramKeysValidation`)
- `data/char-action-params.ts` — per-char `ActionParamDef` overrides
- `data/weapon-params.ts` — per-weapon `ActionParamDef` list
- `data/burst-abilities.ts` — gcsim burst ability names (from `burst.go`)
- `data/char-assets.ts` — GO char → asset path mapping
- `data/weapon-assets.ts` — GO weapon → icon asset prefix
- `data/direct-lunar-sources.ts` — gcsim char → ability → lunar reaction type
- `data/char-elements.ts` — GO char → `ElementKey` (from GO data.json `ele`)
- `data/physical-abilities.ts` — gcsim char → set of skill/burst Abil names emitting physical
- `data/artifact-main-max.ts` — 5★ +20 main stat max (from GO `artifactMains.ts`)
- `data/er-icon.ts` — Energy Recharge SVG paths (from GO `EnerRechIcon.tsx`)
- `data/char-stats.ts`, `char-talents.ts`, `weapon-stats.ts`, `growth-curves.ts`, `artifact-main.ts`, `reaction-tables.ts`
- `public/locales/<lng>.json`, `infrastructure/i18n/keys.ts`

import { describe, expect, it } from 'vitest'
import { CHAR_ACTION_PARAMS } from '@/data/char-action-params'
import { GCSIM_CHAR_PARAMS } from '@/data/char-params'
import { GO_TO_GCSIM_CHAR } from '@/data/gcsim-chars'
import type { GcsimAction } from '@/domain/rotation'
import { PARAM_DEFS, UI_ONLY_PARAMS } from '@/domain/rotation'

describe('param-defs coverage', () => {
  it('every gcsim action param key has a curated def (not auto-generated)', () => {
    const unresolved: string[] = []
    const gcsimToGo: Record<string, string> = {}
    for (const [go, gcsim] of Object.entries(GO_TO_GCSIM_CHAR)) {
      gcsimToGo[gcsim] = go
    }

    for (const [gcsimKey, actions] of Object.entries(GCSIM_CHAR_PARAMS)) {
      const goKey = gcsimToGo[gcsimKey] ?? gcsimKey
      for (const [action, paramKeys] of Object.entries(actions) as [GcsimAction, string[]][]) {
        const charOverrides = CHAR_ACTION_PARAMS[goKey]?.[action] ?? []
        const charOverrideKeys = new Set(charOverrides.map((d) => d.key))
        const uiKeys = new Set(UI_ONLY_PARAMS[action]?.map((d) => d.key) ?? [])

        for (const k of paramKeys) {
          if (!charOverrideKeys.has(k) && !PARAM_DEFS[k] && !uiKeys.has(k)) {
            unresolved.push(`${gcsimKey}.${action}.${k}`)
          }
        }
      }
    }

    expect(
      unresolved,
      `Unresolved param keys — add to PARAM_DEFS (${'src/domain/rotation.ts'}) or CHAR_ACTION_PARAMS (${'scripts/extract-go-data.ts'})`,
    ).toEqual([])
  })

  it('CHAR_ACTION_PARAMS keys match 5 known characters', () => {
    expect(Object.keys(CHAR_ACTION_PARAMS).sort()).toEqual([
      'Bennett',
      'Chevreuse',
      'Nahida',
      'Sayu',
      'Yunjin',
    ])
  })
})

import { describe, expect, it } from 'vitest'
import { CHAR_ACTION_PARAMS } from '@/data/char-action-params'
import { GCSIM_CHAR_PARAMS } from '@/data/char-params'
import { GO_TO_GCSIM_CHAR } from '@/data/gcsim-chars'
import { charKeyToGcsim } from '@/domain/rotation'

describe('char-action-params (generated)', () => {
  it('covers Bennett skill hold-level param', () => {
    expect(CHAR_ACTION_PARAMS.Bennett?.skill).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'hold', label: 'Hold (level)', type: 'number' }),
      ]),
    )
  })

  it('covers Yunjin skill hold-level param', () => {
    expect(
      CHAR_ACTION_PARAMS.Yunjin?.skill?.some((p) => p.key === 'hold' && p.type === 'number'),
    ).toBe(true)
  })

  it('covers Nahida skill hold-frames param', () => {
    expect(
      CHAR_ACTION_PARAMS.Nahida?.skill?.some((p) => p.key === 'hold' && p.type === 'number'),
    ).toBe(true)
  })

  it('covers Chevreuse skill hold-frames param', () => {
    expect(
      CHAR_ACTION_PARAMS.Chevreuse?.skill?.some((p) => p.key === 'hold' && p.type === 'number'),
    ).toBe(true)
  })

  it('covers Sayu skill short_hold boolean', () => {
    expect(
      CHAR_ACTION_PARAMS.Sayu?.skill?.some((p) => p.key === 'short_hold' && p.type === 'boolean'),
    ).toBe(true)
  })

  it('every override key is actually used by gcsim for that character+action', () => {
    // GCSIM_CHAR_PARAMS is keyed by gcsim canonical keys
    const orphans: string[] = []
    for (const [goCharKey, actions] of Object.entries(CHAR_ACTION_PARAMS)) {
      const gcsimKey = charKeyToGcsim(goCharKey)
      const gcsimActions = GCSIM_CHAR_PARAMS[gcsimKey] ?? {}
      for (const [action, paramDefs] of Object.entries(actions)) {
        const gcsimKeys = new Set(gcsimActions[action as keyof typeof gcsimActions] ?? [])
        for (const def of paramDefs ?? []) {
          if (!gcsimKeys.has(def.key)) {
            orphans.push(`${goCharKey}.${action}.${def.key}`)
          }
        }
      }
    }
    expect(orphans, 'Orphan overrides — gcsim may have renamed these keys').toEqual([])
    void GO_TO_GCSIM_CHAR // mark import as used (covers case if charKeyToGcsim changes)
  })
})

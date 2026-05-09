import { describe, expect, it } from 'vitest'
import { DIRECT_LUNAR_SOURCES } from '@/data/direct-lunar-sources'

describe('direct-lunar-sources (generated)', () => {
  it('matches current manual table (snapshot)', () => {
    expect(DIRECT_LUNAR_SOURCES).toMatchInlineSnapshot(`
      {
        "flins": {
          "Cometh the Night (Final)": "lunarcharged",
          "Cometh the Night (Mid)": "lunarcharged",
          "The Devil's Wall (C2)": "lunarcharged",
          "Thunderous Symphony": "lunarcharged",
        },
        "ineffa": {
          "A Dawning Morn for You (C6)": "lunarcharged",
          "Birgitta (A1)": "lunarcharged",
          "Punishment Edit (C2)": "lunarcharged",
        },
        "lauma": {
          "Frostgrove Sanctuary C6": "lunarbloom",
          "Hymn of Eternal Rest (Hold) (Lunar-Bloom)": "lunarbloom",
          "Normal C6 Pale Hymn": "lunarbloom",
        },
      }
    `)
  })

  it('contains only known lunar reaction types', () => {
    const valid = new Set(['lunarcharged', 'lunarbloom', 'lunarcrystallize'])
    for (const [char, abilities] of Object.entries(DIRECT_LUNAR_SOURCES)) {
      for (const [ability, type] of Object.entries(abilities)) {
        expect(valid.has(type), `${char}.${ability} = ${type}`).toBe(true)
      }
    }
  })

  it('has minimum expected character and ability counts', () => {
    expect(Object.keys(DIRECT_LUNAR_SOURCES).length).toBeGreaterThanOrEqual(3)
    expect(Object.keys(DIRECT_LUNAR_SOURCES.ineffa ?? {}).length).toBeGreaterThanOrEqual(3)
    expect(Object.keys(DIRECT_LUNAR_SOURCES.flins ?? {}).length).toBeGreaterThanOrEqual(4)
    expect(Object.keys(DIRECT_LUNAR_SOURCES.lauma ?? {}).length).toBeGreaterThanOrEqual(3)
  })
})

import { describe, expect, it } from 'vitest'
import { MAIN_STAT_MAX_5STAR } from '@/data/artifact-main-max'

describe('artifact-main-max (generated)', () => {
  it('matches current manual table (snapshot)', () => {
    expect(MAIN_STAT_MAX_5STAR).toMatchInlineSnapshot(`
      {
        "anemo_dmg_": 46.6,
        "atk": 311,
        "atk_": 46.6,
        "critDMG_": 62.2,
        "critRate_": 31.1,
        "cryo_dmg_": 46.6,
        "def_": 58.3,
        "dendro_dmg_": 46.6,
        "eleMas": 187,
        "electro_dmg_": 46.6,
        "enerRech_": 51.8,
        "geo_dmg_": 46.6,
        "heal_": 35.9,
        "hp": 4780,
        "hp_": 46.6,
        "hydro_dmg_": 46.6,
        "physical_dmg_": 58.3,
        "pyro_dmg_": 46.6,
      }
    `)
  })

  it('has flat stats as whole numbers', () => {
    expect(MAIN_STAT_MAX_5STAR.hp).toBe(4780)
    expect(MAIN_STAT_MAX_5STAR.atk).toBe(311)
    expect(MAIN_STAT_MAX_5STAR.eleMas).toBe(187)
  })

  it('has all 18 stat keys', () => {
    expect(Object.keys(MAIN_STAT_MAX_5STAR)).toHaveLength(18)
  })

  it('has expected elemental DMG bonuses at 46.6%', () => {
    const elementKeys = [
      'anemo_dmg_',
      'geo_dmg_',
      'electro_dmg_',
      'hydro_dmg_',
      'pyro_dmg_',
      'cryo_dmg_',
      'dendro_dmg_',
    ] as const
    for (const key of elementKeys) {
      expect(MAIN_STAT_MAX_5STAR[key], key).toBe(46.6)
    }
  })
})

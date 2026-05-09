import { describe, expect, it } from 'vitest'
import { WEAPON_PARAM_DEFS } from '@/data/weapon-params'

describe('weapon-params (generated)', () => {
  it('covers the 12 weapons from the current manual table', () => {
    const expected = [
      'alleyhunter',
      'lostprayertothesacredwinds',
      'sacrificialjade',
      'serpentspine',
      'forestregalia',
      'moonpiercer',
      'sapwoodblade',
      'skywardatlas',
      'predator',
      'swordofdescension',
      'ultimateoverlordsmegamagicsword',
      'swordofnarzissenkreuz',
    ]
    for (const key of expected) {
      expect(WEAPON_PARAM_DEFS[key], `missing: ${key}`).toBeDefined()
      expect(WEAPON_PARAM_DEFS[key]!.length).toBeGreaterThan(0)
    }
  })

  it('alleyhunter has stacks param', () => {
    expect(WEAPON_PARAM_DEFS.alleyhunter).toEqual([
      { key: 'stacks', label: 'Stacks', type: 'number', default: 0, min: 0 },
    ])
  })

  it('skywardatlas has travel param', () => {
    expect(WEAPON_PARAM_DEFS.skywardatlas).toEqual([
      { key: 'travel', label: 'Travel', type: 'number', default: 10, min: 0 },
    ])
  })
})

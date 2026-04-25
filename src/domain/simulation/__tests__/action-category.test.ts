import { describe, expect, it } from 'vitest'
import { inferActionCategory } from '../action-category'

describe('inferActionCategory', () => {
  it('detects normal attack', () => {
    expect(inferActionCategory('Normal 1')).toBe('attack')
    expect(inferActionCategory('Normal 0')).toBe('attack')
    expect(inferActionCategory('Normal')).toBe('attack')
  })
  it('detects charged attack', () => {
    expect(inferActionCategory('Charge 1')).toBe('charge')
    expect(inferActionCategory('Charged 1')).toBe('charge')
  })
  it('detects aim shot', () => {
    expect(inferActionCategory('Aim 1')).toBe('aim')
    expect(inferActionCategory('Aimed Shot')).toBe('aim')
  })
  it('detects plunge variants', () => {
    expect(inferActionCategory('Plunge')).toBe('plunge')
    expect(inferActionCategory('Low Plunge')).toBe('plunge')
    expect(inferActionCategory('High Plunge')).toBe('plunge')
  })
  it('strips non-source parenthesised tags before matching', () => {
    expect(inferActionCategory('Charge 0 (C2)')).toBe('charge')
    expect(inferActionCategory('Normal 1 (overload)')).toBe('attack')
  })
  it('treats (Skill)/(Burst) source tags as skill/burst, not the attack prefix', () => {
    // gcsim emits Skirk's enhanced normals as "Normal (Skill) 0" — the damage is sourced
    // from her elemental skill state (cryo-infused), not a regular weapon attack.
    expect(inferActionCategory('Normal 1 (Skill)')).toBe('skill')
    expect(inferActionCategory('Charge 1 (Skill)')).toBe('skill')
    expect(inferActionCategory('Normal 1 (Burst)')).toBe('burst')
  })
  it('detects burst from BURST_ABILITY_NAMES set', () => {
    expect(inferActionCategory('Bane of All Evil')).toBe('burst')
    expect(inferActionCategory('Last Lightfall')).toBe('burst')
  })
  it('falls back to skill for unknown names not in BURST_ABILITY_NAMES', () => {
    expect(inferActionCategory('Fictional Test Skill')).toBe('skill')
    expect(inferActionCategory('Made Up Ability Name')).toBe('skill')
  })
})

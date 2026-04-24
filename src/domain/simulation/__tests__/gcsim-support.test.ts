import { describe, expect, it } from 'vitest'
import type { TeamCharacterData } from '@/domain/team'
import { GCSIM_CHARACTERS, GCSIM_WEAPONS, validateTeamGcsimSupport } from '../gcsim-support'

function makeChar(key: string, weaponKey: string): TeamCharacterData {
  return {
    key,
    element: 'pyro',
    rarity: 5,
    level: 90,
    constellation: 0,
    ascension: 6,
    talent: { auto: 9, skill: 9, burst: 9 },
    weapon: { key: weaponKey, level: 90, ascension: 6, refinement: 1 },
    artifacts: [],
    avatarUrl: '',
  } as TeamCharacterData
}

describe('gcsim-support', () => {
  it('lists contain expected entries', () => {
    expect(GCSIM_CHARACTERS.has('bennett')).toBe(true)
    expect(GCSIM_CHARACTERS.has('raiden')).toBe(true)
    expect(GCSIM_CHARACTERS.has('ayaka')).toBe(true)
    expect(GCSIM_WEAPONS.has('thecatch')).toBe(true)
    expect(GCSIM_WEAPONS.has('staffofhoma')).toBe(true)
  })

  it('validates supported character + weapon', () => {
    const result = validateTeamGcsimSupport([makeChar('Bennett', 'TheCatch')])
    const v = result.get('Bennett')!
    expect(v.characterSupported).toBe(true)
    expect(v.weaponSupported).toBe(true)
  })

  it('detects unsupported character', () => {
    const result = validateTeamGcsimSupport([makeChar('Columbina', 'SkywardAtlas')])
    const v = result.get('Columbina')!
    expect(v.characterSupported).toBe(false)
    expect(v.weaponSupported).toBe(true)
  })

  it('detects unsupported weapon', () => {
    const result = validateTeamGcsimSupport([makeChar('Bennett', 'SomeFutureWeapon')])
    const v = result.get('Bennett')!
    expect(v.characterSupported).toBe(true)
    expect(v.weaponSupported).toBe(false)
    expect(v.weaponKey).toBe('somefutureweapon')
  })

  it('handles generated mapping correctly (RaidenShogun → raiden)', () => {
    const result = validateTeamGcsimSupport([makeChar('RaidenShogun', 'EngulfingLightning')])
    const v = result.get('RaidenShogun')!
    expect(v.characterSupported).toBe(true)
    expect(v.weaponSupported).toBe(true)
  })
})

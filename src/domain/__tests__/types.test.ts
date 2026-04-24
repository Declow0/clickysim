import { describe, expect, it } from 'vitest'
import type { RotationLevel } from '../simulation/types'
import type { GOODArtifact, GOODCharacter } from '../team'

describe('Type definitions', () => {
  it('GOODCharacter satisfies shape', () => {
    const char: GOODCharacter = {
      key: 'Flins',
      level: 90,
      constellation: 0,
      ascension: 6,
      talent: { auto: 9, skill: 9, burst: 9 },
    }
    expect(char.key).toBe('Flins')
    expect(char.talent.skill).toBe(9)
  })

  it('GOODArtifact satisfies shape', () => {
    const art: GOODArtifact = {
      setKey: 'ThunderingFury',
      slotKey: 'sands',
      level: 20,
      rarity: 5,
      mainStatKey: 'atk_',
      location: 'Flins',
      lock: true,
      substats: [
        { key: 'critRate_', value: 3.9 },
        { key: 'critDMG_', value: 7.8 },
        { key: 'atk_', value: 5.3 },
        { key: 'enerRech_', value: 6.5 },
      ],
    }
    expect(art.slotKey).toBe('sands')
    expect(art.substats).toHaveLength(4)
  })

  it('RotationLevel is one of three values', () => {
    const levels: RotationLevel[] = ['ideal', 'normal', 'simple']
    expect(levels).toHaveLength(3)
  })
})

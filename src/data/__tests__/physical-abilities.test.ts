import { describe, expect, it } from 'vitest'
import { PHYSICAL_ABILITIES } from '../physical-abilities'

describe('physical-abilities generated data', () => {
  it('contains at least one known physical-DPS character', () => {
    expect(PHYSICAL_ABILITIES.eula).toBeDefined()
  })

  it('eula has Glacial Illumination (Lightfall) listed as physical', () => {
    expect(PHYSICAL_ABILITIES.eula?.has('Glacial Illumination (Lightfall)')).toBe(true)
  })

  it('character keys match gcsim canonical naming (lowercase)', () => {
    for (const charKey of Object.keys(PHYSICAL_ABILITIES)) {
      expect(charKey).toBe(charKey.toLowerCase())
    }
  })

  it('snapshot of all physical-ability entries', () => {
    const sortedSnapshot: Record<string, string[]> = {}
    for (const [k, v] of Object.entries(PHYSICAL_ABILITIES)) {
      sortedSnapshot[k] = [...v].sort()
    }
    expect(sortedSnapshot).toMatchSnapshot()
  })
})

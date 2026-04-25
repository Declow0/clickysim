import { describe, expect, it } from 'vitest'
import { getReactionElements } from '../element-tables'

describe('getReactionElements', () => {
  it('returns ["physical"] for shattered', () => {
    expect(getReactionElements('shattered', 'cryo')).toEqual(['physical'])
  })
  it('returns swirl element pair', () => {
    expect(getReactionElements('swirl', 'pyro')).toEqual(['pyro', 'anemo'])
  })
})

import { describe, expect, it } from 'vitest'
import { getElementColor, getLunarGradient, getReactionColor } from '../theme'

describe('getElementColor', () => {
  it('returns correct color for pyro', () => {
    expect(getElementColor('pyro')).toBe('#FF3C32')
  })

  it('returns correct color for hydro', () => {
    expect(getElementColor('hydro')).toBe('#5680ff')
  })

  it('returns physical color for unknown element', () => {
    expect(getElementColor('unknown')).toBe('#aaaaaa')
  })

  it('returns physical color for empty string', () => {
    expect(getElementColor('')).toBe('#aaaaaa')
  })
})

describe('getReactionColor', () => {
  it('returns correct color for vaporize', () => {
    expect(getReactionColor('vaporize')).toBe('#ffcb65')
  })

  it('returns correct color for swirl', () => {
    expect(getReactionColor('swirl')).toBe('#66ffcb')
  })

  it('returns textSecondary for unknown reaction', () => {
    expect(getReactionColor('unknown')).toBe('rgba(255,255,255,0.55)')
  })
})

describe('getLunarGradient', () => {
  it('returns linear-gradient for lunarcharged', () => {
    const result = getLunarGradient('lunarcharged')
    expect(result).toContain('linear-gradient')
    expect(result).toContain('#dcc8f0')
    expect(result).toContain('#9060c0')
  })

  it('returns linear-gradient for lunarbloom', () => {
    const result = getLunarGradient('lunarbloom')
    expect(result).toContain('#c8f0c0')
    expect(result).toContain('#48c030')
  })

  it('returns linear-gradient for lunarcrystallize', () => {
    const result = getLunarGradient('lunarcrystallize')
    expect(result).toContain('#f0e8c8')
    expect(result).toContain('#c89820')
  })

  it('falls back to reaction color for unknown lunar type', () => {
    expect(getLunarGradient('unknown')).toBe('rgba(255,255,255,0.55)')
  })
})

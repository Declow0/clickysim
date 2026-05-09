import { describe, expect, it } from 'vitest'
import { computeBreakdownMultiplier } from '../breakdown-multiplier'

// simTime=120s, cycles=4, swapDelay=0 → rotTime=30
const simTime = 120
const rotTime = 30
const cycles = 4

describe('computeBreakdownMultiplier', () => {
  it('SIM + DPS → 1', () => {
    expect(computeBreakdownMultiplier('sim', 'dps', simTime, rotTime, cycles)).toBe(1)
  })

  it('ROT + DPS → simTime / (rotTime * cycles)', () => {
    const m = computeBreakdownMultiplier('rot', 'dps', simTime, rotTime, cycles)
    expect(m).toBeCloseTo(simTime / (rotTime * cycles), 10)
  })

  it('SIM + DMG → simTime', () => {
    expect(computeBreakdownMultiplier('sim', 'dmg', simTime, rotTime, cycles)).toBe(simTime)
  })

  it('ROT + DMG → simTime / cycles', () => {
    expect(computeBreakdownMultiplier('rot', 'dmg', simTime, rotTime, cycles)).toBe(
      simTime / cycles,
    )
  })

  it('handles cycles=1 without division by zero', () => {
    expect(computeBreakdownMultiplier('rot', 'dmg', 60, 60, 1)).toBe(60)
    expect(computeBreakdownMultiplier('rot', 'dps', 60, 60, 1)).toBe(1)
  })
})

import { describe, expect, it } from 'vitest'
import {
  computeModePctDiff,
  computeRotationLength,
  computeRotationStats,
  computeTotalStats,
  toSummaryStat,
} from '../stats'
import type { SummaryStat } from '../types'

describe('toSummaryStat', () => {
  const fallback: SummaryStat = { min: 0, max: 0, mean: 0, sd: 0 }

  it('returns fallback when raw is undefined', () => {
    expect(toSummaryStat(undefined, fallback)).toEqual(fallback)
  })

  it('extracts base fields from raw', () => {
    const raw = { min: 100, max: 500, mean: 300, sd: 50 }
    const result = toSummaryStat(raw, fallback)
    expect(result.min).toBe(100)
    expect(result.max).toBe(500)
    expect(result.mean).toBe(300)
    expect(result.sd).toBe(50)
  })

  it('uses Q2 when present', () => {
    const raw = { min: 0, max: 0, mean: 300, sd: 0, Q2: 290 }
    expect(toSummaryStat(raw, fallback).Q2).toBe(290)
  })

  it('uses lowercase q2 as fallback for Q2', () => {
    const raw = { min: 0, max: 0, mean: 300, sd: 0, q2: 280 }
    expect(toSummaryStat(raw, fallback).Q2).toBe(280)
  })

  it('prefers Q2 over q2', () => {
    const raw = { min: 0, max: 0, mean: 300, sd: 0, Q2: 290, q2: 280 }
    expect(toSummaryStat(raw, fallback).Q2).toBe(290)
  })

  it('includes Q1 and Q3 when present', () => {
    const raw = { min: 0, max: 0, mean: 300, sd: 0, Q1: 200, Q3: 400 }
    const result = toSummaryStat(raw, fallback)
    expect(result.Q1).toBe(200)
    expect(result.Q3).toBe(400)
  })
})

describe('computeRotationLength', () => {
  it('computes rotation length with swap overhead', () => {
    // 90s duration, 4 cycles, swapDelay=12 frames (12/60 = 0.2s per swap)
    // swapOverhead = 3 * 0.2 = 0.6s; rotLength = (90 - 0.6) / 4 = 22.35
    const result = computeRotationLength(90, 4, 12)
    expect(result).toBeCloseTo(22.35, 2)
  })

  it('single cycle has no swap overhead', () => {
    const result = computeRotationLength(90, 1, 12)
    expect(result).toBeCloseTo(90, 2)
  })

  it('returns null for zero duration', () => {
    expect(computeRotationLength(0, 4, 12)).toBeNull()
  })

  it('returns null for zero cycles', () => {
    expect(computeRotationLength(90, 0, 12)).toBeNull()
  })
})

describe('computeTotalStats', () => {
  const dps: SummaryStat = { min: 10000, max: 50000, mean: 30000, sd: 5000, Q2: 29000 }
  const duration: SummaryStat = { min: 80, max: 100, mean: 90, sd: 5 }

  it('computes DPS passthrough', () => {
    const result = computeTotalStats(dps, duration)
    expect(result.mean.dps).toBe(30000)
    expect(result.min.dps).toBe(10000)
    expect(result.max.dps).toBe(50000)
  })

  it('computes DMG = DPS * duration.mean', () => {
    const result = computeTotalStats(dps, duration)
    expect(result.mean.dmg).toBe(30000 * 90)
    expect(result.min.dmg).toBe(10000 * 90)
    expect(result.max.dmg).toBe(50000 * 90)
  })

  it('uses Q2 for q2 row', () => {
    const result = computeTotalStats(dps, duration)
    expect(result.q2.dps).toBe(29000)
    expect(result.q2.dmg).toBe(29000 * 90)
  })

  it('falls back to mean when Q2 is absent', () => {
    const nq2: SummaryStat = { min: 10000, max: 50000, mean: 30000, sd: 5000 }
    const result = computeTotalStats(nq2, duration)
    expect(result.q2.dps).toBe(30000)
  })

  it('stores duration spread', () => {
    const result = computeTotalStats(dps, duration)
    expect(result.duration).toEqual({ min: 80, q2: 90, mean: 90, max: 100 })
  })

  it('uses Q2 for duration spread when present', () => {
    const durWithQ2: SummaryStat = { min: 80, max: 100, mean: 90, sd: 5, Q2: 88 }
    const result = computeTotalStats(dps, durWithQ2)
    expect(result.duration.q2).toBe(88)
  })

  it('falls back duration.q2 to duration.mean when Q2 absent', () => {
    const result = computeTotalStats(dps, duration)
    expect(result.duration.q2).toBe(90)
  })
})

describe('computeRotationStats', () => {
  const total = computeTotalStats(
    { min: 10000, max: 50000, mean: 30000, sd: 5000, Q2: 29000 },
    { min: 80, max: 100, mean: 90, sd: 5 },
  )

  it('stores rotation duration spread as per-percentile (simDur - overhead) / cycles', () => {
    // total.duration = { min: 80, q2: 90, mean: 90, max: 100 }
    // cycles = 4, swapDelay = 12 (= 0.2s/swap), overhead = 3 * 0.2 = 0.6s
    const result = computeRotationStats(total, 22, 4, 12)
    expect(result.duration.min).toBeCloseTo((80 - 0.6) / 4, 4)
    expect(result.duration.q2).toBeCloseTo((90 - 0.6) / 4, 4)
    expect(result.duration.mean).toBeCloseTo((90 - 0.6) / 4, 4)
    expect(result.duration.max).toBeCloseTo((100 - 0.6) / 4, 4)
  })

  it('computeRotationStats still divides dmg by cycles', () => {
    const result = computeRotationStats(total, 22, 4, 12)
    expect(result.mean.dmg).toBeCloseTo(total.mean.dmg / 4, 0)
  })

  it('computeRotationStats uses scalar rotLength for DPS divisor', () => {
    const result = computeRotationStats(total, 22, 4, 12)
    expect(result.mean.dps).toBeCloseTo(total.mean.dmg / 4 / 22, 0)
  })
})

describe('computeModePctDiff', () => {
  const stats = computeTotalStats(
    { min: 20000, max: 40000, mean: 30000, sd: 5000 },
    { min: 80, max: 100, mean: 90, sd: 5 },
  )

  it('returns positive diff when target > active', () => {
    const pct = computeModePctDiff(stats, 'mean', 'max')
    // (40000 - 30000) / 30000 * 100 = 33
    expect(pct).toBe(33)
  })

  it('returns negative diff when target < active', () => {
    const pct = computeModePctDiff(stats, 'mean', 'min')
    // (20000 - 30000) / 30000 * 100 = -33
    expect(pct).toBe(-33)
  })

  it('returns 0 when modes are equal', () => {
    expect(computeModePctDiff(stats, 'mean', 'mean')).toBe(0)
  })

  it('returns null when active DPS is 0', () => {
    const zeroStats = computeTotalStats(
      { min: 0, max: 100, mean: 0, sd: 0 },
      { min: 90, max: 90, mean: 90, sd: 0 },
    )
    expect(computeModePctDiff(zeroStats, 'mean', 'max')).toBeNull()
  })
})

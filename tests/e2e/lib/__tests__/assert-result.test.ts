import { describe, expect, it } from 'vitest'
import { type Actual, compareScenarioResult, type Expected } from '../assert-result'

const baseExpected: Expected = {
  gcsimConfig: 'options iteration=1000;\nactive flins;',
  totalStats: {
    dps: { min: 296598, q2: 332386, mean: 331441, max: 347655 },
    duration: { min: 82.78, q2: 84.68, mean: 85.24, max: 86.3 },
  },
  rotStats: {
    dps: { min: 298700, q2: 334742, mean: 333790, max: 350119 },
    duration: { min: 20.55, q2: 21.02, mean: 21.16, max: 21.43 },
  },
  characters: [
    {
      key: 'Flins',
      totalDps: { mean: 192519, min: 192519, max: 192519 },
      segments: [
        {
          sourceName: 'Thunderous Symphony',
          damageElement: 'electro',
          reaction: 'lunarcharged',
          isLunar: true,
          dpsMean: 138313,
        },
        {
          sourceName: 'Normal 4',
          damageElement: 'omni',
          reaction: null,
          isLunar: false,
          dpsMean: 159,
        },
      ],
    },
  ],
}

function buildActual(overrides: Partial<Actual> = {}): Actual {
  return {
    gcsimConfig: baseExpected.gcsimConfig,
    totalStats: structuredClone(baseExpected.totalStats),
    rotStats: structuredClone(baseExpected.rotStats),
    characters: structuredClone(baseExpected.characters),
    ...overrides,
  }
}

const opts = { tolerance: 0.1, numericThreshold: 100 }

describe('compareScenarioResult', () => {
  it('passes when actual === expected exactly', () => {
    expect(compareScenarioResult(buildActual(), baseExpected, opts)).toEqual([])
  })

  it('passes high-DPS values within ±10%', () => {
    const a = buildActual()
    a.characters[0]!.segments[0]!.dpsMean = Math.round(138313 * 1.09)
    expect(compareScenarioResult(a, baseExpected, opts)).toEqual([])
  })

  it('fails high-DPS values outside ±10%', () => {
    const a = buildActual()
    a.characters[0]!.segments[0]!.dpsMean = Math.round(138313 * 1.15)
    const issues = compareScenarioResult(a, baseExpected, opts)
    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatch(/Thunderous Symphony.*dpsMean/)
  })

  it('skips numeric check below threshold but still checks structure', () => {
    const a = buildActual()
    a.characters[0]!.segments[1]!.dpsMean = 1000
    const expectedLow = structuredClone(baseExpected)
    expectedLow.characters[0]!.segments[1]!.dpsMean = 50
    expect(compareScenarioResult(a, expectedLow, opts)).toEqual([])
  })

  it('fails when gcsimConfig differs', () => {
    const a = buildActual({ gcsimConfig: 'options iteration=999;' })
    const issues = compareScenarioResult(a, baseExpected, opts)
    expect(issues.some((i) => i.includes('gcsimConfig'))).toBe(true)
  })

  it('fails when a segment is missing', () => {
    const a = buildActual()
    a.characters[0]!.segments.pop()
    const issues = compareScenarioResult(a, baseExpected, opts)
    expect(issues.some((i) => i.includes('segment count'))).toBe(true)
  })

  it('fails when a sourceName differs', () => {
    const a = buildActual()
    a.characters[0]!.segments[0]!.sourceName = 'Thunderous Symphony V2'
    const issues = compareScenarioResult(a, baseExpected, opts)
    expect(issues.some((i) => i.includes('sourceName'))).toBe(true)
  })

  it('fails when damageElement differs', () => {
    const a = buildActual()
    a.characters[0]!.segments[1]!.damageElement = 'electro'
    const issues = compareScenarioResult(a, baseExpected, opts)
    expect(issues.some((i) => i.includes('damageElement'))).toBe(true)
  })

  it('fails when totalStats.dps.mean drifts beyond tolerance', () => {
    const a = buildActual()
    a.totalStats = {
      ...baseExpected.totalStats,
      dps: { ...baseExpected.totalStats.dps, mean: Math.round(331441 * 1.2) },
    }
    const issues = compareScenarioResult(a, baseExpected, opts)
    expect(issues.some((i) => i.includes('totalStats.dps.mean'))).toBe(true)
  })
})

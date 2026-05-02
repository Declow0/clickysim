/**
 * Compares actual e2e scenario output against expected golden values.
 * Returns a list of human-readable issue strings (empty array = pass).
 *
 * Strategy: structural-strict for everything (gcsimConfig exact, segment
 * names/elements/reactions/isLunar exact in same order); numeric ±tolerance
 * for stat percentiles, character total DPS, and per-segment dpsMean (skipped
 * when expected is below numericThreshold to avoid noise on rare procs).
 */

interface StatPercentiles {
  min: number
  q2: number
  mean: number
  max: number
}

interface CharacterStats {
  mean: number
  min: number
  max: number
}

interface SegmentExpected {
  sourceName: string
  damageElement: string
  reaction: string | null
  isLunar: boolean
  dpsMean: number
}

interface CharacterExpected {
  key: string
  totalDps: CharacterStats
  segments: SegmentExpected[]
}

export interface Expected {
  gcsimConfig: string
  totalStats: { dps: StatPercentiles; duration: StatPercentiles }
  rotStats: { dps: StatPercentiles; duration: StatPercentiles }
  characters: CharacterExpected[]
}

export type Actual = Expected

export interface CompareOptions {
  tolerance: number
  numericThreshold: number
}

function within(actual: number, expected: number, tol: number, abs: number): boolean {
  if (expected === 0) return Math.abs(actual) <= abs
  return Math.abs(actual - expected) / Math.abs(expected) <= tol
}

function checkPercentiles(
  path: string,
  actual: StatPercentiles,
  expected: StatPercentiles,
  tol: number,
): string[] {
  const issues: string[] = []
  for (const key of ['min', 'q2', 'mean', 'max'] as const) {
    if (!within(actual[key], expected[key], tol, expected[key] * tol)) {
      const drift =
        expected[key] === 0
          ? 'N/A'
          : `${(((actual[key] - expected[key]) / expected[key]) * 100).toFixed(1)}%`
      issues.push(
        `${path}.${key}: expected ${expected[key]} ± ${(tol * 100).toFixed(0)}%, got ${actual[key]} (${drift})`,
      )
    }
  }
  return issues
}

export function compareScenarioResult(
  actual: Actual,
  expected: Expected,
  opts: CompareOptions,
): string[] {
  const issues: string[] = []

  if (actual.gcsimConfig !== expected.gcsimConfig) {
    issues.push('gcsimConfig: differs from expected (snapshot mismatch)')
  }

  issues.push(
    ...checkPercentiles(
      'totalStats.dps',
      actual.totalStats.dps,
      expected.totalStats.dps,
      opts.tolerance,
    ),
  )
  issues.push(
    ...checkPercentiles(
      'totalStats.duration',
      actual.totalStats.duration,
      expected.totalStats.duration,
      opts.tolerance,
    ),
  )
  issues.push(
    ...checkPercentiles('rotStats.dps', actual.rotStats.dps, expected.rotStats.dps, opts.tolerance),
  )
  issues.push(
    ...checkPercentiles(
      'rotStats.duration',
      actual.rotStats.duration,
      expected.rotStats.duration,
      opts.tolerance,
    ),
  )

  if (actual.characters.length !== expected.characters.length) {
    issues.push(
      `character count: expected ${expected.characters.length}, got ${actual.characters.length}`,
    )
  }
  for (let i = 0; i < Math.min(actual.characters.length, expected.characters.length); i++) {
    const a = actual.characters[i]!
    const e = expected.characters[i]!
    const cp = `characters[${i}](${e.key})`
    if (a.key !== e.key) issues.push(`${cp}.key: expected "${e.key}", got "${a.key}"`)
    if (
      !within(a.totalDps.mean, e.totalDps.mean, opts.tolerance, e.totalDps.mean * opts.tolerance)
    ) {
      issues.push(
        `${cp}.totalDps.mean: expected ${e.totalDps.mean} ± ${(opts.tolerance * 100).toFixed(0)}%, got ${a.totalDps.mean}`,
      )
    }

    if (a.segments.length !== e.segments.length) {
      issues.push(`${cp}.segment count: expected ${e.segments.length}, got ${a.segments.length}`)
    }
    for (let j = 0; j < Math.min(a.segments.length, e.segments.length); j++) {
      const sa = a.segments[j]!
      const se = e.segments[j]!
      const sp = `${cp}.segments[${j}](${se.sourceName})`
      if (sa.sourceName !== se.sourceName) {
        issues.push(`${sp}.sourceName: expected "${se.sourceName}", got "${sa.sourceName}"`)
      }
      if (sa.damageElement !== se.damageElement) {
        issues.push(
          `${sp}.damageElement: expected "${se.damageElement}", got "${sa.damageElement}"`,
        )
      }
      if (sa.reaction !== se.reaction) {
        issues.push(
          `${sp}.reaction: expected ${JSON.stringify(se.reaction)}, got ${JSON.stringify(sa.reaction)}`,
        )
      }
      if (sa.isLunar !== se.isLunar) {
        issues.push(`${sp}.isLunar: expected ${se.isLunar}, got ${sa.isLunar}`)
      }
      if (se.dpsMean >= opts.numericThreshold) {
        if (!within(sa.dpsMean, se.dpsMean, opts.tolerance, se.dpsMean * opts.tolerance)) {
          const drift = (((sa.dpsMean - se.dpsMean) / se.dpsMean) * 100).toFixed(1)
          issues.push(
            `${sp}.dpsMean: expected ${se.dpsMean} ± ${(opts.tolerance * 100).toFixed(0)}%, got ${sa.dpsMean} (${drift}%)`,
          )
        }
      }
    }
  }

  return issues
}

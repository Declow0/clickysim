import type { SummaryStat } from './types'

interface StatRow {
  dps: number
  dmg: number
}

export interface DurationSpread {
  min: number
  q2: number
  mean: number
  max: number
}

export interface StatsBlock {
  duration: DurationSpread
  mean: StatRow
  q2: StatRow
  min: StatRow
  max: StatRow
}

/**
 * Normalize raw gcsim overview stat, handling Q2/q2 protobuf ambiguity.
 */
export function toSummaryStat(
  raw:
    | {
        min: number
        max: number
        mean: number
        sd: number
        Q1?: number
        Q2?: number
        q2?: number
        Q3?: number
      }
    | undefined,
  fallback: SummaryStat,
): SummaryStat {
  if (!raw) return fallback
  const stat: SummaryStat = { min: raw.min, max: raw.max, mean: raw.mean, sd: raw.sd }
  if (raw.Q1 != null) stat.Q1 = raw.Q1
  const q2 = raw.Q2 ?? raw.q2
  if (q2 != null) stat.Q2 = q2
  if (raw.Q3 != null) stat.Q3 = raw.Q3
  return stat
}

/**
 * Rotation length = (simDuration - (N-1) * swapDelay / 60) / N
 * where 60 = fixed game FPS.
 */
export function computeRotationLength(
  durationMean: number,
  cycles: number,
  swapDelay: number,
): number | null {
  if (durationMean <= 0 || cycles <= 0) return null
  const swapOverhead = (cycles - 1) * (swapDelay / 60)
  return (durationMean - swapOverhead) / cycles
}

/**
 * Compute total stats from gcsim DPS and duration SummaryStats.
 * DMG = DPS * duration for each percentile.
 */
export function computeTotalStats(dps: SummaryStat, duration: SummaryStat): StatsBlock {
  const durationSpread: DurationSpread = {
    min: duration.min,
    q2: duration.Q2 ?? duration.mean,
    mean: duration.mean,
    max: duration.max,
  }
  return {
    duration: durationSpread,
    mean: { dps: dps.mean, dmg: dps.mean * duration.mean },
    q2: { dps: dps.Q2 ?? dps.mean, dmg: (dps.Q2 ?? dps.mean) * duration.mean },
    min: { dps: dps.min, dmg: dps.min * duration.mean },
    max: { dps: dps.max, dmg: dps.max * duration.mean },
  }
}

/**
 * Derive per-rotation stats from total stats.
 * Rotation DMG = total DMG / cycles; Rotation DPS = rotation DMG / rotLength.
 */
export function computeRotationStats(
  total: StatsBlock,
  rotLength: number,
  cycles: number,
  swapDelay: number,
): StatsBlock {
  const overhead = (cycles - 1) * (swapDelay / 60)
  const rotDur = (d: number): number => (d - overhead) / cycles
  const duration: DurationSpread = {
    min: rotDur(total.duration.min),
    q2: rotDur(total.duration.q2),
    mean: rotDur(total.duration.mean),
    max: rotDur(total.duration.max),
  }
  const derive = (row: StatRow): StatRow => ({
    dmg: row.dmg / cycles,
    dps: row.dmg / cycles / rotLength,
  })
  return {
    duration,
    mean: derive(total.mean),
    q2: derive(total.q2),
    min: derive(total.min),
    max: derive(total.max),
  }
}

/**
 * Compute percentage difference between two DPS modes.
 * Returns signed integer (e.g. +15, -8) or null if activeMode DPS is 0.
 */
export function computeModePctDiff(
  stats: StatsBlock,
  activeMode: 'min' | 'mean' | 'max',
  targetMode: 'min' | 'mean' | 'max',
): number | null {
  const activeDps = stats[activeMode].dps
  const targetDps = stats[targetMode].dps
  if (activeDps <= 0) return null
  return Math.round(((targetDps - activeDps) / activeDps) * 100)
}

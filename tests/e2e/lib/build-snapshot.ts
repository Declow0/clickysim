/**
 * Builds the assertion-ready snapshot from a raw gcsim run, applying the same
 * stat-flattening and rotation-window math the UI uses, so e2e diffs stay
 * stable across cosmetic gcsim changes.
 */

import type { SimOptions } from '../../../src/domain/rotation'
import {
  computeRotationLength,
  computeRotationStats,
  computeTotalStats,
  type StatsBlock,
} from '../../../src/domain/simulation/stats'
import type { Expected } from './assert-result'
import type { ScenarioResultData } from './run-scenario'

const round = (n: number): number => Math.round(n)
const round2 = (n: number): number => Math.round(n * 100) / 100

function flattenStats(block: StatsBlock): {
  dps: { min: number; q2: number; mean: number; max: number }
  duration: { min: number; q2: number; mean: number; max: number }
} {
  return {
    dps: {
      min: round(block.min.dps),
      q2: round(block.q2.dps),
      mean: round(block.mean.dps),
      max: round(block.max.dps),
    },
    duration: {
      min: round2(block.duration.min),
      q2: round2(block.duration.q2),
      mean: round2(block.duration.mean),
      max: round2(block.duration.max),
    },
  }
}

export function buildActualSnapshot(data: ScenarioResultData, simOptions: SimOptions): Expected {
  const total = computeTotalStats(data.rawDps, data.rawDuration)
  const rotLength = computeRotationLength(
    total.duration.mean,
    simOptions.cycles,
    simOptions.swapDelay,
  )
  if (rotLength === null) throw new Error('rotation length unresolvable')
  const rot = computeRotationStats(total, rotLength, simOptions.cycles, simOptions.swapDelay)
  return {
    gcsimConfig: data.gcsimConfig,
    totalStats: flattenStats(total),
    rotStats: flattenStats(rot),
    characters: data.breakdown.map((c) => ({
      key: c.characterKey,
      totalDps: { mean: round(c.totalDps), min: round(c.charMin), max: round(c.charMax) },
      segments: c.segments.map((s) => ({
        sourceName: s.sourceName,
        damageElement: s.damageElement,
        reaction: s.reaction,
        isLunar: s.isLunar,
        dpsMean: round(s.dps),
      })),
    })),
  }
}

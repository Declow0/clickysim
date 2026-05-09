import type { DpsMetric, DpsScope } from '@/domain/simulation/types'

/**
 * Multiplier to apply to a per-source DPS value coming from gcsim
 * (`DpsBreakdownEntry.*` and `DpsSegment.*` are all DPS rates) so it
 * becomes the requested scope+metric value.
 *
 *   SIM + DPS → × 1
 *   ROT + DPS → × simTime / (rotTime × cycles)
 *   SIM + DMG → × simTime
 *   ROT + DMG → × simTime / cycles
 */
export function computeBreakdownMultiplier(
  scope: DpsScope,
  metric: DpsMetric,
  simTime: number,
  rotTime: number,
  cycles: number,
): number {
  if (metric === 'dps') {
    return scope === 'sim' ? 1 : simTime / (rotTime * cycles)
  }
  return scope === 'sim' ? simTime : simTime / cycles
}

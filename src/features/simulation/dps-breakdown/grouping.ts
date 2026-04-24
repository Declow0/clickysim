/**
 * Pure DPS extraction + grouping helpers for the breakdown view.
 *   - getSegDps / getEntryDps: stat-mode-aware value pickers
 *   - computeElementGroups: bins segments by damage element, sorted desc
 *   - inferAbilityType: gcsim source name → talent icon slot
 *   - formatDps / capitalizeFirst: small display helpers
 */

import { BURST_ABILITY_NAMES, BURST_ABILITY_PREFIXES } from '@/data/burst-abilities'
import type { DpsBreakdownEntry, DpsSegment, DpsStatMode } from '@/domain/simulation/types'
import { getDamageElement } from './element-tables'

export interface ElementGroup {
  element: string
  totalDps: number
  /** indices into entry.segments, sorted by dps desc within group */
  segIndices: number[]
}

export function getSegDps(seg: DpsSegment, mode: DpsStatMode): number {
  if (mode === 'min') return seg.dpsMin
  if (mode === 'max') return seg.dpsMax
  return seg.dps
}

export function getEntryDps(entry: DpsBreakdownEntry, mode: DpsStatMode): number {
  if (mode === 'min') return entry.charMin
  if (mode === 'max') return entry.charMax
  return entry.totalDps
}

export function computeElementGroups(segments: DpsSegment[], mode: DpsStatMode): ElementGroup[] {
  const groups = new Map<string, { totalDps: number; items: { idx: number; dps: number }[] }>()

  for (const [i, seg] of segments.entries()) {
    const elem = getDamageElement(seg)
    const val = getSegDps(seg, mode)
    const g = groups.get(elem)
    if (g) {
      g.totalDps += val
      g.items.push({ idx: i, dps: val })
    } else {
      groups.set(elem, { totalDps: val, items: [{ idx: i, dps: val }] })
    }
  }

  const result: ElementGroup[] = []
  for (const [element, data] of groups) {
    data.items.sort((a, b) => b.dps - a.dps)
    result.push({ element, totalDps: data.totalDps, segIndices: data.items.map((s) => s.idx) })
  }
  result.sort((a, b) => b.totalDps - a.totalDps)
  return result
}

/** Infer ability type from gcsim source name for talent icon selection */
export function inferAbilityType(sourceName: string): 'normal' | 'skill' | 'burst' | null {
  const lower = sourceName.toLowerCase()
  if (
    lower.includes('normal') ||
    lower.includes('attack') ||
    lower.includes(' n1') ||
    lower.includes(' n2') ||
    lower.includes(' n3')
  )
    return 'normal'
  if (lower.includes('charge') || lower.includes('aimed')) return 'normal'
  if (lower.includes('plunge')) return 'normal'
  if (lower.includes('burst') || lower.includes('elemental burst')) return 'burst'
  if (BURST_ABILITY_NAMES.has(sourceName)) return 'burst'
  if (BURST_ABILITY_PREFIXES.some((p) => sourceName.startsWith(p))) return 'burst'
  return 'skill'
}

export function formatDps(val: number): string {
  if (val >= 1000) return val.toLocaleString('en-US', { maximumFractionDigits: 0 })
  return val.toFixed(0)
}

export function capitalizeFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/**
 * Artifact stat aggregation in GOOD display units (e.g., +12.3% / +1234).
 * Distinct from `domain/simulation/config/artifact-stats.ts` (gcsim units).
 */

import type { GOODArtifact, GOODStatKey } from '@/domain/team'

const MAIN_STAT_MAX_5STAR: Partial<Record<GOODStatKey, number>> = {
  hp: 4780,
  atk: 311,
  hp_: 46.6,
  atk_: 46.6,
  def_: 58.3,
  eleMas: 187,
  enerRech_: 51.8,
  critRate_: 31.1,
  critDMG_: 62.2,
  heal_: 35.9,
  physical_dmg_: 58.3,
  anemo_dmg_: 46.6,
  geo_dmg_: 46.6,
  electro_dmg_: 46.6,
  hydro_dmg_: 46.6,
  pyro_dmg_: 46.6,
  cryo_dmg_: 46.6,
  dendro_dmg_: 46.6,
}

const FLAT_STAT_KEYS = new Set<GOODStatKey>(['hp', 'atk', 'def', 'eleMas'])

/** Canonical stat display order (GOOD keys) */
const STAT_ORDER: readonly GOODStatKey[] = [
  'hp',
  'hp_',
  'atk',
  'atk_',
  'def',
  'def_',
  'eleMas',
  'critRate_',
  'critDMG_',
  'heal_',
  'enerRech_',
  'pyro_dmg_',
  'hydro_dmg_',
  'dendro_dmg_',
  'electro_dmg_',
  'anemo_dmg_',
  'cryo_dmg_',
  'geo_dmg_',
  'physical_dmg_',
]

function sortByCanonical(
  totals: Partial<Record<GOODStatKey, number>>,
): Array<{ key: GOODStatKey; value: number }> {
  const result: Array<{ key: GOODStatKey; value: number }> = []
  for (const k of STAT_ORDER) {
    const v = totals[k]
    if (v !== undefined && v !== 0) result.push({ key: k, value: v })
  }
  return result
}

/** Aggregate main stats across artifacts in GOOD display units (canonical order) */
export function aggregateMainStatsDisplay(
  artifacts: GOODArtifact[],
): Array<{ key: GOODStatKey; value: number }> {
  const totals: Partial<Record<GOODStatKey, number>> = {}
  for (const art of artifacts) {
    const maxVal = MAIN_STAT_MAX_5STAR[art.mainStatKey]
    if (maxVal === undefined) continue
    const maxArtLevel = art.rarity === 5 ? 20 : art.rarity === 4 ? 16 : 12
    const scaled = (maxVal / maxArtLevel) * Math.min(art.level, maxArtLevel)
    totals[art.mainStatKey] = (totals[art.mainStatKey] ?? 0) + scaled
  }
  return sortByCanonical(totals)
}

/** Aggregate sub stats across artifacts in GOOD display units (canonical order) */
export function aggregateSubStatsDisplay(
  artifacts: GOODArtifact[],
): Array<{ key: GOODStatKey; value: number }> {
  const totals: Partial<Record<GOODStatKey, number>> = {}
  for (const art of artifacts) {
    for (const sub of art.substats) {
      totals[sub.key] = (totals[sub.key] ?? 0) + sub.value
    }
  }
  return sortByCanonical(totals)
}

/** Format stat value for display: flat → "+1234", percent → "+12.3%" */
export function formatStatBadge(key: GOODStatKey, value: number): string {
  if (FLAT_STAT_KEYS.has(key)) {
    return `+${Math.round(value)}`
  }
  return `+${value.toFixed(1)}%`
}

/** Group artifacts by setKey, returning only sets with 2+ pieces (collapsed to 2 or 4) */
export function groupArtifactSets(
  artifacts: GOODArtifact[],
): Array<{ setKey: string; count: number }> {
  const counts: Record<string, number> = {}
  for (const art of artifacts) {
    counts[art.setKey] = (counts[art.setKey] ?? 0) + 1
  }
  return Object.entries(counts)
    .filter(([, count]) => count >= 2)
    .map(([setKey, count]) => ({ setKey, count: count >= 4 ? 4 : 2 }))
    .sort((a, b) => b.count - a.count)
}

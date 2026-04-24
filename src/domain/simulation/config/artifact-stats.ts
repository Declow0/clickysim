/**
 * Artifact stat math: GOOD-format → gcsim units, aggregation across pieces.
 */

import { MAIN_STAT_MAX_5STAR } from '@/data/artifact-main-max'
import { GO_TO_GCSIM_SET } from '@/data/gcsim-sets'
import type { GOODArtifact, GOODStatKey } from '../../team'

/** GOOD stat key → gcsim canonical stat name (decimals for %, raw for flat) */
export const STAT_TO_GCS_NAME: Partial<Record<GOODStatKey, string>> = {
  hp: 'hp',
  hp_: 'hp%',
  atk: 'atk',
  atk_: 'atk%',
  def: 'def',
  def_: 'def%',
  eleMas: 'em',
  enerRech_: 'er',
  critRate_: 'cr',
  critDMG_: 'cd',
  heal_: 'heal',
  physical_dmg_: 'phys%',
  anemo_dmg_: 'anemo%',
  geo_dmg_: 'geo%',
  electro_dmg_: 'electro%',
  hydro_dmg_: 'hydro%',
  pyro_dmg_: 'pyro%',
  cryo_dmg_: 'cryo%',
  dendro_dmg_: 'dendro%',
}

/** Stats that are flat values (not divided by 100 when converting to gcsim) */
export const FLAT_STAT_KEYS = new Set<GOODStatKey>(['hp', 'atk', 'def', 'eleMas'])

/**
 * Returns the main stat value in gcsim units (decimal for %, absolute for flat).
 * Linearly interpolates from MAIN_STAT_MAX_5STAR (5★ +20 reference) by level + rarity.
 */
export function mainStatInGcsimUnits(statKey: GOODStatKey, level: number, rarity: number): number {
  const maxVal = MAIN_STAT_MAX_5STAR[statKey]
  if (maxVal === undefined) return 0

  const maxArtLevel = rarity === 5 ? 20 : rarity === 4 ? 16 : 12
  const scaled = (maxVal / maxArtLevel) * Math.min(level, maxArtLevel)

  if (FLAT_STAT_KEYS.has(statKey)) return scaled
  return scaled / 100
}

/** Sums main stats across all artifacts. */
export function aggregateMainStats(artifacts: GOODArtifact[]): Record<string, number> {
  const totals: Record<string, number> = {}
  for (const art of artifacts) {
    const gcsName = STAT_TO_GCS_NAME[art.mainStatKey]
    if (gcsName !== undefined) {
      const val = mainStatInGcsimUnits(art.mainStatKey, art.level, art.rarity)
      totals[gcsName] = (totals[gcsName] ?? 0) + val
    }
  }
  return totals
}

/** Sums substats across all artifacts. */
export function aggregateSubStats(artifacts: GOODArtifact[]): Record<string, number> {
  const totals: Record<string, number> = {}
  for (const art of artifacts) {
    for (const sub of art.substats) {
      const gcsName = STAT_TO_GCS_NAME[sub.key]
      if (gcsName === undefined) continue
      const val = FLAT_STAT_KEYS.has(sub.key) ? sub.value : sub.value / 100
      totals[gcsName] = (totals[gcsName] ?? 0) + val
    }
  }
  return totals
}

/**
 * Counts pieces per set. Converts GO PascalCase set keys to gcsim canonical names.
 */
export function tallyArtifactSets(artifacts: GOODArtifact[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const art of artifacts) {
    const gcsKey = GO_TO_GCSIM_SET[art.setKey] ?? art.setKey.toLowerCase()
    counts[gcsKey] = (counts[gcsKey] ?? 0) + 1
  }
  return counts
}

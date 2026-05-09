/**
 * Per-character config block: char + weapon + sets + main/sub stats lines.
 */

import { charKeyToGcsim, getWeaponParamDefs, weaponKeyToGcsim } from '../../rotation'
import type { TeamCharacterData } from '../../team'
import { aggregateMainStats, aggregateSubStats, tallyArtifactSets } from './artifact-stats'

/** Ascension level → max character/weapon level */
const ASC_TO_MAX_LEVEL: Record<number, number> = {
  0: 20,
  1: 40,
  2: 50,
  3: 60,
  4: 70,
  5: 80,
  6: 90,
}

function ascToMaxLevel(asc: number): number {
  return ASC_TO_MAX_LEVEL[asc] ?? 90
}

/** Canonical stat output order for gcsim add stats line */
const STAT_ORDER: readonly string[] = [
  'hp',
  'hp%',
  'atk',
  'atk%',
  'def',
  'def%',
  'em',
  'cr',
  'cd',
  'heal',
  'er',
  'pyro%',
  'hydro%',
  'dendro%',
  'electro%',
  'anemo%',
  'cryo%',
  'geo%',
  'phys%',
]

const FLAT_GCS_NAMES = new Set(['hp', 'atk', 'def', 'em'])

/**
 * Formats a stat value for the gcsim stats line.
 * Flat stats (hp, atk, def, em) → integer.
 * Percentage stats → 3 decimal places (e.g. 0.466).
 */
function formatStatValue(gcsName: string, value: number): string {
  if (FLAT_GCS_NAMES.has(gcsName)) return String(Math.round(value))
  return value.toFixed(3)
}

/** Builds an ordered stats fragment string from a stat record. */
function formatStatsLine(stats: Record<string, number>): string {
  const parts: string[] = []
  for (const gcsName of STAT_ORDER) {
    const value = stats[gcsName]
    if (value !== undefined && value !== 0) {
      parts.push(`${gcsName}=${formatStatValue(gcsName, value)}`)
    }
  }
  return parts.join(' ')
}

/** Formats weapon params as gcsim +params=[k=v,...] suffix. */
function formatWeaponParams(weaponKey: string, params: Record<string, number> | undefined): string {
  if (!params) return ''
  const defs = getWeaponParamDefs(weaponKey)
  if (defs.length === 0) return ''

  const parts: string[] = []
  for (const def of defs) {
    const val = params[def.key]
    if (val !== undefined && val !== def.default) {
      parts.push(`${def.key}=${val}`)
    }
  }
  if (parts.length === 0) return ''
  return ` +params=[${parts.join(',')}]`
}

/**
 * Generates gcsim config lines for a single character:
 *   [name] char lvl=L/ML cons=C talent=A,S,B;
 *   [name] add weapon="wpn" refine=R lvl=L/ML +params=[...];
 *   [name] add set="setname" count=N;
 *   [name] add stats ...; # main
 *   [name] add stats ...; # sub
 */
export function generateCharacterConfig(
  char: TeamCharacterData,
  weaponParams?: Record<string, number>,
): string {
  const name = charKeyToGcsim(char.key)
  const charLvl = Math.min(char.level, 90)
  const charMaxLvl = Math.min(ascToMaxLevel(char.ascension), 90)
  const wpnLvl = Math.min(char.weapon.level, 90)
  const wpnMaxLvl = Math.min(ascToMaxLevel(char.weapon.ascension), 90)
  const wpnName = weaponKeyToGcsim(char.weapon.key)

  const lines: string[] = []

  lines.push(
    `${name} char lvl=${charLvl}/${charMaxLvl} cons=${char.constellation} talent=${char.talent.auto},${char.talent.skill},${char.talent.burst};`,
  )

  const wpnParamsSuffix = formatWeaponParams(char.weapon.key, weaponParams)
  lines.push(
    `${name} add weapon="${wpnName}" refine=${char.weapon.refinement} lvl=${wpnLvl}/${wpnMaxLvl}${wpnParamsSuffix};`,
  )

  // Set lines — only emit sets with 2+ pieces (gcsim requires count=2 or count=4)
  const sets = tallyArtifactSets(char.artifacts)
  for (const [setName, count] of Object.entries(sets)) {
    if (count < 2) continue
    const gcsCount = count >= 4 ? 4 : 2
    lines.push(`${name} add set="${setName}" count=${gcsCount};`)
  }

  const mainStats = aggregateMainStats(char.artifacts)
  const subStats = aggregateSubStats(char.artifacts)

  const mainLine = formatStatsLine(mainStats)
  if (mainLine) lines.push(`${name} add stats ${mainLine}; # main`)

  const subLine = formatStatsLine(subStats)
  if (subLine) lines.push(`${name} add stats ${subLine}; # sub`)

  return lines.join('\n')
}

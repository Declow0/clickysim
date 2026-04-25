/**
 * result-adapter.ts
 *
 * Converts gcsim SimulationStatistics JSON (flush() output) into the
 * DpsBreakdownEntry[] format used by the UI layer.
 *
 * Uses `source_dps` (per-source DPS values), NOT `source_damage_instances`
 * (which contains hit counts). Source key format: "Ability Name" or
 * "Ability Name (reaction)". Element comes from the character, not the key.
 */

import { DIRECT_LUNAR_SOURCES } from '@/data/direct-lunar-sources'
import { PHYSICAL_ABILITIES } from '@/data/physical-abilities'
import { weaponStats } from '@/data/weapon-stats'
import { charKeyToGcsim } from '../rotation'
import type { TeamCharacterData } from '../team'
import { inferActionCategory } from './action-category'
import { type DamageElement, resolveDamageElement } from './damage-element'
import type { DpsBreakdownEntry, DpsSegment, GcsimRawResult } from './types'

const LUNAR_REACTIONS = new Set(['lunarcharged', 'lunarbloom', 'lunarcrystallize'])

/**
 * Convert 0-based gcsim attack sequence names to 1-based display.
 * gcsim NormalCounter starts at 0, producing "Normal 0", "Charge 0", "Blade Roller 0", etc.
 * Display as "Normal 1", "Charge 1", "Blade Roller 1".
 */
function toOneBased(name: string): string {
  return name.replace(/ (\d+)(?=$| \()/, (_, n) => ` ${parseInt(n, 10) + 1}`)
}

// gcsim emits some reactions in verb form (overload, shatter); we normalize to the
// participle form used elsewhere (overloaded, shattered).
const REACTION_ALIASES: Record<string, string> = {
  overload: 'overloaded',
  shatter: 'shattered',
}

// Known reaction tags from gcsim (both verb and participle forms accepted)
const KNOWN_REACTIONS = new Set([
  'melt',
  'vaporize',
  'spread',
  'aggravate',
  'overloaded',
  'overload',
  'superconduct',
  'electrocharged',
  'swirl',
  'shattered',
  'shatter',
  'burning',
  'bloom',
  'hyperbloom',
  'burgeon',
  'crystallize',
  'lunarcharged',
  'lunarbloom',
  'lunarcrystallize',
])

// Element tags that gcsim includes in source keys (e.g. Chasca's multi-element shells)
const KNOWN_ELEMENTS = new Set([
  'pyro',
  'hydro',
  'cryo',
  'electro',
  'anemo',
  'geo',
  'dendro',
  'physical',
])

/**
 * Parses a gcsim source key.
 * Format: "Ability Name", "Ability Name (reaction)", "Ability Name (element)",
 *         "Ability Name (element) (reaction)", or "swirl-{element}"
 */
export function parseSourceKey(key: string): {
  name: string
  reaction: string | null
  damageElement?: string
} {
  const trimmed = key.trim()

  // Swirl-element pattern: "swirl-pyro", "swirl-cryo", etc.
  const swirlMatch = trimmed.match(/^swirl-(\w+)$/i)
  if (swirlMatch) {
    const elem = swirlMatch[1]!.toLowerCase()
    if (KNOWN_ELEMENTS.has(elem)) {
      return { name: 'Swirl', reaction: 'swirl', damageElement: elem }
    }
  }

  const tagMatches = [...trimmed.matchAll(/\(([^)]+)\)/g)]

  if (tagMatches.length === 0) {
    // Transformative reactions appear as standalone source keys (e.g. "Overload", "Hyperbloom")
    const lowerName = trimmed.toLowerCase()
    const normalized = REACTION_ALIASES[lowerName] ?? lowerName
    if (KNOWN_REACTIONS.has(normalized)) {
      // When gcsim emitted a verb-form alias (Overload, Shatter), display the canonical
      // participle form (Overloaded, Shattered) to match the rest of the codebase.
      const displayName =
        normalized !== lowerName
          ? normalized.charAt(0).toUpperCase() + normalized.slice(1)
          : trimmed
      return { name: displayName, reaction: normalized }
    }
    return { name: toOneBased(trimmed), reaction: null }
  }

  // Check each tag — classify as reaction, element, or other
  let reaction: string | null = null
  let damageElement: string | undefined
  const extraTags: string[] = []
  for (const match of tagMatches) {
    const tag = match[1]!.toLowerCase().trim()
    if (KNOWN_REACTIONS.has(tag)) {
      reaction = REACTION_ALIASES[tag] ?? tag
    } else if (KNOWN_ELEMENTS.has(tag)) {
      damageElement = tag
    } else {
      extraTags.push(match[1]!.trim())
    }
  }

  // Name = base name + trailing text after tags + any non-classified tags (e.g. "C2", "C4")
  // Handles formats like "Normal (Skill) 0" where the number is after the tag
  const baseName = trimmed.slice(0, tagMatches[0]!.index).trim()
  const lastTag = tagMatches[tagMatches.length - 1]!
  const afterTags = trimmed.slice(lastTag.index! + lastTag[0]!.length).trim()
  const fullBase = afterTags ? `${baseName} ${afterTags}` : baseName
  const name = extraTags.length > 0 ? `${fullBase} (${extraTags.join(') (')})` : fullBase

  return {
    name: toOneBased(name),
    reaction,
    ...(damageElement !== undefined && { damageElement }),
  }
}

/**
 * Converts gcsim result into DpsBreakdownEntry[].
 *
 * Uses `source_dps` for per-source DPS values (not source_damage_instances
 * which contains hit counts).
 */
export function adaptGcsimResult(
  rawResult: GcsimRawResult | null,
  team: TeamCharacterData[],
): DpsBreakdownEntry[] {
  if (!rawResult || team.length === 0) return []

  const stats = rawResult.stats ?? rawResult
  if (!stats?.character_dps) return []

  const charDps = stats.character_dps
  // Use source_dps (DPS values), NOT source_damage_instances (hit counts)
  const sourceDps = stats.source_dps ?? []

  const totalDpsSum = charDps.reduce((sum, d) => sum + (d?.mean ?? 0), 0)

  const entries: DpsBreakdownEntry[] = []

  for (let i = 0; i < team.length && i < charDps.length; i++) {
    const char = team[i]!
    const dps = charDps[i]?.mean ?? 0
    const totalPct = totalDpsSum > 0 ? dps / totalDpsSum : 0

    const segments: DpsSegment[] = []

    const sourceData = sourceDps[i]?.sources
    if (sourceData) {
      for (const [sourceKey, stat] of Object.entries(sourceData)) {
        if (!stat || stat.mean <= 0) continue

        const { name, reaction, damageElement: parsedElem } = parseSourceKey(sourceKey)
        const directLunarType = DIRECT_LUNAR_SOURCES[charKeyToGcsim(char.key)]?.[name]
        const isLunar =
          directLunarType !== undefined || (reaction !== null && LUNAR_REACTIONS.has(reaction))

        // Compute damageElement from category + weapon type rules
        const category = inferActionCategory(name)
        const weaponType = weaponStats[char.weapon.key]?.weaponType ?? 'sword'
        const gcsimCharKey = charKeyToGcsim(char.key)

        let damageElement: DamageElement = parsedElem ? (parsedElem as DamageElement) : char.element
        if (!parsedElem) {
          const resolved = resolveDamageElement({
            reaction,
            category,
            weaponType,
            charKey: gcsimCharKey,
            charElement: char.element,
            sourceName: name,
            physicalAbilities: PHYSICAL_ABILITIES,
          })
          if (resolved) damageElement = resolved
        }

        segments.push({
          sourceName: name,
          element:
            damageElement === 'physical' || damageElement === 'omni' ? char.element : damageElement,
          damageElement,
          reaction: directLunarType ?? reaction,
          dps: stat.mean,
          dpsMin: stat.min ?? stat.mean,
          dpsMax: stat.max ?? stat.mean,
          pct: totalDpsSum > 0 ? stat.mean / totalDpsSum : 0,
          isLunar,
        })
      }
    }

    // Sort segments by DPS descending
    segments.sort((a, b) => b.dps - a.dps)

    entries.push({
      characterKey: char.key,
      element: char.element,
      rarity: char.rarity,
      totalDps: dps,
      totalPct,
      charMin: charDps[i]?.min ?? dps,
      charMax: charDps[i]?.max ?? dps,
      segments,
    })
  }

  entries.sort((a, b) => b.totalDps - a.totalDps)
  return entries
}

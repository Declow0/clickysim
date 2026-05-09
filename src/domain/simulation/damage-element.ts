import type { ElementKey } from '../team'
import type { ActionCategory } from './action-category'

export type DamageElement = ElementKey | 'physical' | 'omni'

interface ResolveDamageElementInput {
  reaction: string | null
  category: ActionCategory
  weaponType: string // lowercase per weapon-stats.ts
  charKey: string
  charElement: ElementKey
  sourceName?: string
  physicalAbilities?: Record<string, ReadonlySet<string>>
}

/** Maps transformative reaction names to the element they deal damage as. */
const TRANSFORMATIVE_DAMAGE_ELEMENT: Record<string, DamageElement> = {
  shattered: 'physical',
  overloaded: 'pyro',
  superconduct: 'cryo',
  electrocharged: 'electro',
  lunarcharged: 'electro',
  burning: 'pyro',
  bloom: 'dendro',
  hyperbloom: 'dendro',
  burgeon: 'dendro',
  lunarbloom: 'dendro',
}

// Normalised lowercase weapon type comparisons — data uses lowercase, tests use Title case
const INFUSABLE_WEAPONS = new Set<string>(['sword', 'claymore', 'polearm'])
const ATTACK_CATEGORIES = new Set<ActionCategory>(['attack', 'charge', 'aim', 'plunge'])

/**
 * Resolves the damage element for a DPS-breakdown segment.
 * Returns null when the caller should fall through to char element (e.g. amplifying reactions).
 */
export function resolveDamageElement(input: ResolveDamageElementInput): DamageElement | null {
  const { reaction, category, weaponType, charKey, charElement, sourceName, physicalAbilities } =
    input

  if (reaction !== null) {
    return TRANSFORMATIVE_DAMAGE_ELEMENT[reaction] ?? null
  }

  const weaponLower = weaponType.toLowerCase()

  if (ATTACK_CATEGORIES.has(category)) {
    if (INFUSABLE_WEAPONS.has(weaponLower)) return 'omni'
    if (weaponLower === 'catalyst') return charElement
    if (weaponLower === 'bow') {
      return category === 'aim' ? charElement : 'physical'
    }
    return charElement
  }

  // skill / burst
  if (sourceName && physicalAbilities?.[charKey]?.has(sourceName)) return 'physical'
  return charElement
}

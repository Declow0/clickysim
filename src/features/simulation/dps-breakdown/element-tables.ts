/**
 * Pure lookup tables: gcsim reaction/source → display element data.
 *   - getDamageElement: which element actually deals damage for a segment
 *   - getReactionElements: ordered icon sequence to render (last = trigger)
 */

import type { DpsSegment } from '@/domain/simulation/types'

/** Returns the element that actually deals damage (transformative reactions override) */
export function getDamageElement(seg: DpsSegment): string {
  if (!seg.reaction) return seg.element
  switch (seg.reaction) {
    case 'overloaded':
      return 'pyro'
    case 'superconduct':
      return 'cryo'
    case 'electrocharged':
      return 'electro'
    case 'lunarcharged':
      return 'electro'
    case 'burning':
      return 'pyro'
    case 'bloom':
      return 'dendro'
    case 'hyperbloom':
      return 'dendro'
    case 'burgeon':
      return 'dendro'
    case 'lunarbloom':
      return 'dendro'
    case 'shattered':
      return 'physical'
    // Amplifying & additive: damage element = character's element
    default:
      return seg.element
  }
}

/**
 * Element icon sequence for a reaction + character element.
 * Last element = character element (the trigger).
 */
export function getReactionElements(reaction: string, charElement: string): string[] {
  switch (reaction) {
    case 'melt':
      return charElement === 'cryo' ? ['pyro', 'cryo'] : ['cryo', 'pyro']
    case 'vaporize':
      return charElement === 'hydro' ? ['pyro', 'hydro'] : ['hydro', 'pyro']
    case 'aggravate':
      return ['dendro', 'electro', 'electro']
    case 'spread':
      return ['dendro', 'electro', 'dendro']
    case 'hyperbloom':
      return ['dendro', 'hydro', 'electro']
    case 'burgeon':
      return ['dendro', 'hydro', 'pyro']
    case 'overloaded':
      return charElement === 'pyro' ? ['electro', 'pyro'] : ['pyro', 'electro']
    case 'superconduct':
      return charElement === 'cryo' ? ['electro', 'cryo'] : ['cryo', 'electro']
    case 'electrocharged':
      return charElement === 'hydro' ? ['electro', 'hydro'] : ['hydro', 'electro']
    case 'bloom':
      return charElement === 'dendro' ? ['hydro', 'dendro'] : ['dendro', 'hydro']
    case 'burning':
      return charElement === 'pyro' ? ['dendro', 'pyro'] : ['pyro', 'dendro']
    case 'swirl':
      if (charElement !== 'anemo') return [charElement, 'anemo']
      return ['anemo']
    case 'crystallize':
      return ['geo']
    case 'lunarcharged':
      return charElement === 'electro' ? ['hydro', 'electro'] : ['electro', 'hydro']
    case 'lunarbloom':
      return charElement === 'dendro' ? ['hydro', 'dendro'] : ['dendro', 'hydro']
    case 'lunarcrystallize':
      return charElement === 'geo' ? ['hydro', 'geo'] : ['geo', 'hydro']
    case 'shattered':
      return ['cryo']
    default:
      return [charElement]
  }
}

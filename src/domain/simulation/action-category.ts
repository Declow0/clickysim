import { BURST_ABILITY_NAMES } from '@/data/burst-abilities'

export type ActionCategory = 'attack' | 'charge' | 'aim' | 'plunge' | 'skill' | 'burst'

function stripParenTags(name: string): string {
  return name.replace(/\s*\([^)]*\)/g, '').trim()
}

export function inferActionCategory(name: string): ActionCategory {
  // gcsim tags damage instances sourced from skill/burst state with (Skill)/(Burst).
  // Skirk's enhanced normals appear as "Normal (Skill) 0" — the damage IS skill, not
  // a regular weapon attack, so it must be classified as 'skill' so the element
  // resolver returns char element (cryo) instead of 'omni' (unknown infusion).
  if (/\(Skill\)/i.test(name)) return 'skill'
  if (/\(Burst\)/i.test(name)) return 'burst'

  const base = stripParenTags(name)
  if (/^Normal\b/i.test(base)) return 'attack'
  if (/^Charge(d)?\b/i.test(base)) return 'charge'
  if (/^Aim(ed)?\b/i.test(base)) return 'aim'
  if (/^(Low |High )?Plunge\b/i.test(base)) return 'plunge'
  if (BURST_ABILITY_NAMES.has(base)) return 'burst'
  return 'skill'
}

import { GCSIM_CHAR_KEYS } from '@/data/gcsim-chars'
import { GO_TO_GCSIM_SET } from '@/data/gcsim-sets'
import { GCSIM_WEAPON_KEYS } from '@/data/gcsim-weapons'
import { charKeyToGcsim } from '../rotation'
import type { TeamCharacterData } from '../team'

export { GCSIM_CHAR_KEYS as GCSIM_CHARACTERS, GCSIM_WEAPON_KEYS as GCSIM_WEAPONS }

export interface GcsimValidation {
  characterSupported: boolean
  weaponSupported: boolean
  weaponKey: string
  unsupportedSets: string[]
}

export function validateTeamGcsimSupport(
  characters: TeamCharacterData[],
): Map<string, GcsimValidation> {
  const result = new Map<string, GcsimValidation>()
  for (const char of characters) {
    const gcsimCharKey = charKeyToGcsim(char.key)
    const gcsimWeaponKey = char.weapon.key.toLowerCase()
    const setCounts: Record<string, number> = {}
    for (const art of char.artifacts) {
      setCounts[art.setKey] = (setCounts[art.setKey] ?? 0) + 1
    }
    const unsupportedSets: string[] = []
    for (const [setKey, count] of Object.entries(setCounts)) {
      if (count >= 2 && GO_TO_GCSIM_SET[setKey] === undefined) {
        unsupportedSets.push(setKey)
      }
    }
    result.set(char.key, {
      characterSupported: GCSIM_CHAR_KEYS.has(gcsimCharKey),
      weaponSupported: GCSIM_WEAPON_KEYS.has(gcsimWeaponKey),
      weaponKey: gcsimWeaponKey,
      unsupportedSets,
    })
  }
  return result
}

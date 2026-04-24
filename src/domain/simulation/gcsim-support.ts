import { GCSIM_CHAR_KEYS } from '@/data/gcsim-chars'
import { GCSIM_WEAPON_KEYS } from '@/data/gcsim-weapons'
import { charKeyToGcsim } from '../rotation'
import type { TeamCharacterData } from '../team'

export { GCSIM_CHAR_KEYS as GCSIM_CHARACTERS, GCSIM_WEAPON_KEYS as GCSIM_WEAPONS }

export interface GcsimValidation {
  characterSupported: boolean
  weaponSupported: boolean
  weaponKey: string
}

export function validateTeamGcsimSupport(
  characters: TeamCharacterData[],
): Map<string, GcsimValidation> {
  const result = new Map<string, GcsimValidation>()
  for (const char of characters) {
    const gcsimCharKey = charKeyToGcsim(char.key)
    const gcsimWeaponKey = char.weapon.key.toLowerCase()
    result.set(char.key, {
      characterSupported: GCSIM_CHAR_KEYS.has(gcsimCharKey),
      weaponSupported: GCSIM_WEAPON_KEYS.has(gcsimWeaponKey),
      weaponKey: gcsimWeaponKey,
    })
  }
  return result
}

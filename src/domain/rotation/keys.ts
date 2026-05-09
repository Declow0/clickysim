import { GO_TO_GCSIM_CHAR } from '@/data/gcsim-chars'
import { GO_TO_GCSIM_WEAPON } from '@/data/gcsim-weapons'

/**
 * Converts a GO PascalCase character key to gcsim canonical name.
 * Looks up in generated GO_TO_GCSIM_CHAR map; falls back to lowercase.
 */
export function charKeyToGcsim(key: string): string {
  return GO_TO_GCSIM_CHAR[key] ?? key.toLowerCase()
}

/**
 * Converts a GO PascalCase weapon key to gcsim canonical name.
 * Looks up in generated GO_TO_GCSIM_WEAPON map; falls back to lowercase.
 */
export function weaponKeyToGcsim(key: string): string {
  return GO_TO_GCSIM_WEAPON[key] ?? key.toLowerCase()
}

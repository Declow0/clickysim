/** Artifact set rarity classification (4★ and 3★ are exceptions; rest are 5★) */

const RARITY_4_SETS = new Set([
  'Instructor',
  'TheExile',
  'MartialArtist',
  'Gambler',
  'Scholar',
  'TinyMiracle',
  'ResolutionOfSojourner',
  'DefendersWill',
  'BraveHeart',
  'Berserker',
  'PrayersForWisdom',
  'PrayersForDestiny',
  'PrayersForIllumination',
  'PrayersToSpringtime',
])

const RARITY_3_SETS = new Set(['Adventurer', 'LuckyDog', 'TravelingDoctor'])

/** Returns the GO rarity-gradient CSS class for a set key */
export function getSetRarityClass(setKey: string): string {
  if (RARITY_3_SETS.has(setKey)) return 'rarity3'
  if (RARITY_4_SETS.has(setKey)) return 'rarity4'
  return 'rarity5'
}

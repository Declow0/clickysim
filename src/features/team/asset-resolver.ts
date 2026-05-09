import { charAssets } from '@/data/char-assets'
import { GO_WEAPON_KEY_TO_ASSET } from '@/data/weapon-assets'
import { log } from '@/shared/log'

/** Priority order preferring the most visually distinct slot (flower=4). */
const RELIC_SLOT_PRIORITY = [4, 2, 5, 1, 3]

interface CharacterIcons {
  avatar: string
  normal: string
  skill: string
  burst: string
}

/**
 * Resolve a GO asset prefix to its full hashed URL.
 * Scans performance entries and DOM images on every call — no caching.
 *
 * Match strategy: the prefix must appear as a path component delimited by
 * `/PREFIX{-,.,_}`. The bare-prefix fallback used to allow false positives
 * like a prefix `Foo` matching `Foobar` or `XXFoo`; that has been replaced
 * with delimiter-anchored matching to avoid mistaken cross-character icons.
 */
export function resolveAsset(prefix: string): string | null {
  const patterns = [`/${prefix}-`, `/${prefix}.`, `/${prefix}_`]
  const matchesAny = (url: string): boolean => patterns.some((p) => url.includes(p))

  try {
    for (const entry of performance.getEntriesByType('resource')) {
      if (entry.name.includes('/assets/') && matchesAny(entry.name)) return entry.name
    }
  } catch {
    /* ignore */
  }

  try {
    const imgs = document.querySelectorAll('img[src*="/assets/"]')
    for (const img of imgs) {
      const src = (img as HTMLImageElement).src
      if (matchesAny(src)) return src
    }
  } catch {
    /* ignore */
  }

  try {
    const imgs = document.querySelectorAll('img')
    for (const img of imgs) {
      const src = (img as HTMLImageElement).src
      if (src && matchesAny(src)) return src
    }
  } catch {
    /* ignore */
  }

  return null
}

/**
 * Resolve a weapon icon URL for a given GOOD weapon key using DOM/perf only.
 * Handles _Awaken suffix variants via resolveAsset's delimiter-anchored patterns.
 */
export function resolveWeaponIcon(weaponKey: string): string | null {
  const assetPrefix = GO_WEAPON_KEY_TO_ASSET[weaponKey]
  if (!assetPrefix) return null
  return resolveAsset(assetPrefix)
}

/**
 * Resolve an artifact-set icon URL for a given numeric set ID using DOM/perf only.
 * Pools all matching `UI_RelicIcon_<setId>_<slot>` hits and picks the slot with
 * the highest visual priority (flower first).
 */
export function resolveSetIcon(setId: string): string | null {
  const matches: Array<{ slot: number; src: string }> = []
  const re = new RegExp(`UI_RelicIcon_${setId}_(\\d)`)
  const record = (url: string) => {
    const m = url.match(re)
    if (!m) return
    if (matches.some((x) => x.src === url)) return
    const slot = parseInt(m[1] as string, 10)
    matches.push({ slot, src: url })
  }

  try {
    for (const entry of performance.getEntriesByType('resource')) {
      if (entry.name.includes('/assets/')) record(entry.name)
    }
  } catch {
    /* ignore */
  }

  try {
    const imgs = document.querySelectorAll(`img[src*="UI_RelicIcon_${setId}_"]`)
    for (const img of imgs) record((img as HTMLImageElement).src)
  } catch {
    /* ignore */
  }

  if (matches.length === 0) return null
  matches.sort((a, b) => RELIC_SLOT_PRIORITY.indexOf(a.slot) - RELIC_SLOT_PRIORITY.indexOf(b.slot))
  return (matches[0] as { src: string }).src
}

export function resolveCharacterIcons(charKey: string): CharacterIcons {
  const entry = charAssets[charKey]
  if (!entry) {
    log.debug(`Resolve: ${charKey} — NOT IN char-assets.ts`)
    return { avatar: '', normal: '', skill: '', burst: '' }
  }
  const avatar = resolveAsset(entry.avatar) ?? ''
  const normal = resolveAsset(`icon_${entry.weaponType}`) ?? ''
  const skill = resolveAsset(entry.skill) ?? ''
  const burst = resolveAsset(entry.burst) ?? ''

  if (!skill || !burst) {
    const perfEntryCount = performance.getEntriesByType('resource').length
    log.debug(
      `Resolve: ${charKey} — skill prefix="${entry.skill}" ${skill ? 'FOUND' : 'NOT FOUND'}, burst prefix="${entry.burst}" ${burst ? 'FOUND' : 'NOT FOUND'} (${perfEntryCount} perf entries)`,
    )
  }
  return { avatar, normal, skill, burst }
}

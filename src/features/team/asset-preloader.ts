/**
 * Force-loads GO's character/weapon/artifact icons by navigating GO routes
 * behind an opaque overlay. Sub-modules in `asset-preloader/`:
 *   - overlay.ts       — show/hide the loading overlay
 *   - dom-capture.ts   — waitForImage / captureImageSrc / captureAllImageSrcs / waitFrame
 *   - weapon-rarity.ts — detectWeaponRarity (reads GO's gradient background)
 */

import { charAssets } from '@/data/char-assets'
import { GO_WEAPON_KEY_TO_ASSET } from '@/data/weapon-assets'
import { log } from '@/shared/log'
import {
  captureAllImageSrcs,
  captureImageSrc,
  waitForImage,
  waitFrame,
} from './asset-preloader/dom-capture'
import { hideOverlay, showOverlay } from './asset-preloader/overlay'
import { detectWeaponRarity } from './asset-preloader/weapon-rarity'

/** True while preloader is navigating GO pages — content script must not remount */
export let isPreloading = false

interface PreloadResult {
  avatarUrls: Record<string, string> // charKey → avatar icon URL captured from DOM
  talentIcons: Record<string, { normal: string; skill: string; burst: string }> // charKey → talent icon URLs captured from DOM
  weaponIcons: Record<string, string> // charKey → weapon icon URL
  weaponRarity: Record<string, number> // charKey → weapon rarity (3, 4, 5)
  artifactSetIcons: Record<string, Record<string, string>> // charKey → { numericSetId → best icon URL }
}

/**
 * Navigate GO pages to force-load assets. Returns collected weapon/artifact icons
 * since those can't be resolved by prefix alone (GO uses internal names).
 *
 * @param charWeaponKeys charKey → GOOD weapon key, used to match weapon icons by asset name
 * @param charSetIds charKey → array of numeric set IDs, used to match artifact icons
 */
export async function preloadTeamAssets(
  teamId: string,
  charKeys: string[],
  charWeaponKeys?: Record<string, string>,
  charSetIds?: Record<string, string[]>,
): Promise<PreloadResult> {
  const originalHash = window.location.hash
  isPreloading = true
  showOverlay()

  const result: PreloadResult = {
    avatarUrls: {},
    talentIcons: {},
    weaponIcons: {},
    weaponRarity: {},
    artifactSetIcons: {},
  }

  try {
    // 1. Team page → avatar icons (captured from DOM directly)
    window.location.hash = `#/teams/${teamId}/`
    await waitFrame()
    await waitForImage('UI_AvatarIcon_')

    // Capture all avatar images from team page, match to characters flexibly
    // GO may use internal names that differ from database keys
    // (e.g., "Alhatham" instead of "Alhaitham", "Shinobu" instead of "KukiShinobu")
    const allAvatarSrcs = captureAllImageSrcs('UI_AvatarIcon_')
    const claimedAvatars = new Set<string>()

    // Pass 1: exact match by char-assets prefix
    for (const charKey of charKeys) {
      const entry = charAssets[charKey]
      if (!entry) continue
      for (const src of allAvatarSrcs) {
        if (src.includes(entry.avatar) && !claimedAvatars.has(src)) {
          result.avatarUrls[charKey] = src
          claimedAvatars.add(src)
          break
        }
      }
    }

    // Pass 2: for unmatched characters, try partial key match
    for (const charKey of charKeys) {
      if (result.avatarUrls[charKey]) continue
      const keyLower = charKey.toLowerCase()
      for (const src of allAvatarSrcs) {
        if (claimedAvatars.has(src)) continue
        const srcLower = src.toLowerCase()
        // Match if the avatar URL contains a substring of the char key (3+ chars)
        // Handles: Alhaitham↔Alhatham, KukiShinobu↔Shinobu, KaedeharaKazuha↔Kazuha
        const shortKey = keyLower.replace(
          /^kamisato|^kaedehara|^kuki|^sangonomiya|^arataki|^shikanoin/i,
          '',
        )
        if (shortKey.length >= 3 && srcLower.includes(shortKey)) {
          result.avatarUrls[charKey] = src
          claimedAvatars.add(src)
          break
        }
      }
    }

    // Pass 3: assign remaining unclaimed avatars by position (last resort)
    const unclaimed = allAvatarSrcs.filter((s) => !claimedAvatars.has(s))
    let unclaimedIdx = 0
    for (const charKey of charKeys) {
      if (!result.avatarUrls[charKey] && unclaimedIdx < unclaimed.length) {
        result.avatarUrls[charKey] = unclaimed[unclaimedIdx++]!
      }
    }

    log.debug(
      `Preload: team page — ${allAvatarSrcs.length} avatar imgs, matched: [${Object.entries(
        result.avatarUrls,
      )
        .map(([k]) => k)
        .join(', ')}]`,
    )

    // 2. Each character's talent page → skill/burst icons (captured from DOM directly)
    for (const charKey of charKeys) {
      window.location.hash = `#/teams/${teamId}/${charKey}/talent`
      await waitFrame()
      await Promise.all([waitForImage('Skill_S_'), waitForImage('Skill_E_')])

      // Capture talent icons from DOM while they're guaranteed to be loaded
      const entry = charAssets[charKey]
      const normal = entry ? captureImageSrc(`icon_${entry.weaponType}`) : null
      const skill = entry ? captureImageSrc(entry.skill) : null
      const burst = entry ? captureImageSrc(entry.burst) : null
      result.talentIcons[charKey] = {
        normal: normal ?? '',
        skill: skill ?? '',
        burst: burst ?? '',
      }
      log.debug(
        `Preload: ${charKey} talent — normal: ${normal ? 'ok' : 'MISS'}, skill: ${skill ? 'ok' : 'MISS'}, burst: ${burst ? 'ok' : 'MISS'}`,
      )
    }

    // 3. Each character's overview page → pool ALL weapon + artifact icon URLs
    //    GO's SPA may retain stale images in DOM during navigation, so we collect
    //    everything into global pools and match by asset name afterwards.
    const weaponPool = new Map<string, string>() // assetPrefix → URL
    const relicPool = new Map<string, { slot: number; src: string }[]>() // setId → pieces
    const slotPriority = [4, 2, 5, 1, 3]

    for (const charKey of charKeys) {
      window.location.hash = `#/teams/${teamId}/${charKey}/`
      await waitFrame()
      await Promise.all([waitForImage('UI_EquipIcon_'), waitForImage('UI_RelicIcon_')])
      await waitFrame()

      // Fallback: capture front-facing avatar if team page didn't have it
      if (!result.avatarUrls[charKey]) {
        const entry = charAssets[charKey]
        if (entry) {
          const avatarSrc = captureImageSrc(entry.avatar)
          if (avatarSrc) {
            result.avatarUrls[charKey] = avatarSrc
            log.debug(`Preload: ${charKey} avatar fallback from overview — found`)
          }
        }
      }

      // Pool all weapon icons visible in DOM (keyed by asset prefix)
      for (const src of captureAllImageSrcs('UI_EquipIcon_')) {
        const m = src.match(/(UI_EquipIcon_[^.]+)/)
        if (m) weaponPool.set(m[1]!, src)
      }

      // Pool all artifact icons visible in DOM (keyed by set ID)
      for (const src of captureAllImageSrcs('UI_RelicIcon_')) {
        const m = src.match(/UI_RelicIcon_(\d+)_(\d)/)
        if (m) {
          const setId = m[1]!
          const slot = parseInt(m[2]!, 10)
          if (!relicPool.has(setId)) relicPool.set(setId, [])
          const pieces = relicPool.get(setId)!
          if (!pieces.some((p) => p.src === src)) pieces.push({ slot, src })
        }
      }

      // Detect weapon rarity from DOM (per-character, since the gradient is shown per page)
      result.weaponRarity[charKey] = detectWeaponRarity()

      log.debug(
        `Preload: ${charKey} overview — weaponPool: ${weaponPool.size}, relicSets: ${relicPool.size}`,
      )
    }

    // 4. Match pooled icons to characters by asset name
    for (const charKey of charKeys) {
      // Weapon: match by GO asset prefix (includes _Awaken variants)
      const wpnKey = charWeaponKeys?.[charKey]
      if (wpnKey) {
        const assetPrefix = GO_WEAPON_KEY_TO_ASSET[wpnKey]
        if (assetPrefix) {
          // Exact key match first (base icon)
          const exactUrl = weaponPool.get(assetPrefix)
          if (exactUrl) {
            result.weaponIcons[charKey] = exactUrl
          } else {
            // Fallback: find any pooled URL whose asset key starts with the prefix
            // Handles _Awaken suffix for ascended weapon icons
            for (const [poolKey, poolUrl] of weaponPool) {
              if (poolKey.startsWith(assetPrefix)) {
                result.weaponIcons[charKey] = poolUrl
                break
              }
            }
          }
        }
        log.debug(
          `Preload: ${charKey} weapon match — key=${wpnKey}, asset=${assetPrefix ?? 'MISS'}, pool=[${[...weaponPool.keys()].join(', ')}], matched=${!!result.weaponIcons[charKey]}`,
        )
      }

      // Artifacts: match by set IDs
      const expectedSetIds = charSetIds?.[charKey]
      if (expectedSetIds) {
        const setIconMap: Record<string, string> = {}
        for (const setId of expectedSetIds) {
          const pieces = relicPool.get(setId)
          if (!pieces || pieces.length === 0) continue
          const sorted = [...pieces].sort(
            (a, b) => slotPriority.indexOf(a.slot) - slotPriority.indexOf(b.slot),
          )
          setIconMap[setId] = sorted[0]!.src
        }
        if (Object.keys(setIconMap).length > 0) result.artifactSetIcons[charKey] = setIconMap
      }
    }

    // 5. Restore
    window.location.hash = originalHash
    await waitFrame()
  } finally {
    isPreloading = false
    hideOverlay()
  }

  return result
}

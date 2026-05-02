import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import { getCharElement } from '@/data/char-elements'
import { charStats } from '@/data/char-stats'
import { GO_SET_KEY_TO_ID } from '@/data/gcsim-sets'
import { weaponStats } from '@/data/weapon-stats'
import type { TeamData } from '@/domain/team'
import { log } from '@/shared/log'
import type { TalentIcons } from '@/shared/ui/action-icons'
import { preloadTeamAssets } from './asset-preloader'
import { resolveCharacterIcons, resolveSetIcon, resolveWeaponIcon } from './asset-resolver'
import type { GOReader } from './go-reader'

function getTeamIdFromHash(): string | null {
  const match = window.location.hash.match(/#\/teams\/(team_\d+)/)
  return match?.[1] ?? null
}

export function detectTeam(reader: GOReader, overrideTeamId?: string): TeamData | null {
  try {
    const fullId = overrideTeamId ?? getTeamIdFromHash()
    if (!fullId) return null
    const idPart = fullId.replace('team_', '')
    const team = reader.readTeam(idPart)
    if (!team) return null

    const characters: TeamData['characters'] = []
    for (const loadout of team.loadoutData) {
      if (!loadout) continue
      const teamChar = reader.readTeamChar(loadout.teamCharId)
      if (!teamChar) continue
      const charData = reader.readCharacter(teamChar.key)
      if (!charData) continue

      // Read weapon/artifacts based on loadout's build selection
      let weapon = null as import('@/domain/team').GOODWeapon | null
      let artifacts: import('@/domain/team').GOODArtifact[] = []

      const buildType = loadout.buildType ?? 'equipped'
      log.debug(`${teamChar.key}: buildType=${buildType}, buildId=${loadout.buildId}`)

      if (buildType === 'real' && loadout.buildId) {
        const build = reader.readBuild(loadout.buildId)
        log.debug(
          `${teamChar.key}: build found=${!!build}, weaponId=${build?.weaponId}, artifactIds=`,
          build?.artifactIds,
        )
        if (build?.weaponId) weapon = reader.readWeapon(build.weaponId)
        if (build?.artifactIds) {
          for (const artId of Object.values(build.artifactIds)) {
            if (!artId) continue
            const art = reader.readArtifact(artId)
            if (art) {
              artifacts.push(art)
              log.debug(`  artifact ${artId}: setKey=${art.setKey}, slot=${art.slotKey}`)
            }
          }
        }
      } else if (buildType === 'equipped') {
        weapon = reader.readWeaponForCharacter(teamChar.key)
        artifacts = reader.readArtifactsForCharacter(teamChar.key)
      }

      if (!weapon) weapon = reader.readWeaponForCharacter(teamChar.key)
      if (artifacts.length === 0) artifacts = reader.readArtifactsForCharacter(teamChar.key)
      log.debug(
        `${teamChar.key}: ${artifacts.length} artifacts, sets:`,
        artifacts.map((a) => a.setKey),
      )

      characters.push({
        key: teamChar.key,
        element: getCharElement(teamChar.key),
        rarity: charStats[teamChar.key]?.rarity ?? 5,
        level: charData.level,
        constellation: charData.constellation,
        ascension: charData.ascension,
        talent: charData.talent,
        weapon: weapon
          ? {
              key: weapon.key,
              level: weapon.level,
              ascension: weapon.ascension,
              refinement: weapon.refinement,
            }
          : { key: 'DullBlade', level: 1, ascension: 0, refinement: 1 },
        artifacts,
        avatarUrl: '',
      })
    }

    if (characters.length >= 1) {
      return { teamId: idPart, name: team.name, characters }
    }
  } catch (err) {
    log.error('Error detecting team:', err)
  }
  return null
}

export function useTeamLoader(reader: GOReader) {
  const [teamData, setTeamData] = useState<TeamData | null>(null)

  // Assets
  const [assetsLoaded, setAssetsLoaded] = useState(false)
  const [isLoadingAssets, setIsLoadingAssets] = useState(false)
  const [avatarUrls, setAvatarUrls] = useState<Record<string, string>>({})
  const [talentIcons, setTalentIcons] = useState<TalentIcons>({})
  const [weaponIcons, setWeaponIcons] = useState<Record<string, string>>({})
  const [weaponRarity, setWeaponRarity] = useState<Record<string, number>>({})
  const [artifactSetIcons, setArtifactSetIcons] = useState<Record<string, Record<string, string>>>(
    {},
  )

  useEffect(() => {
    setTeamData(detectTeam(reader))
  }, [reader])

  const applyFullPreload = useCallback(async (freshTeam: TeamData) => {
    const teamId = `team_${freshTeam.teamId}`
    const charKeys = freshTeam.characters.map((c) => c.key)

    // Build weapon key map: charKey → GO weapon key (for asset name matching)
    const charWeaponKeys: Record<string, string> = {}
    for (const c of freshTeam.characters) {
      charWeaponKeys[c.key] = c.weapon.key
    }

    // Build set ID map: charKey → array of numeric set IDs (sets with 2+ pieces)
    const charSetIds: Record<string, string[]> = {}
    for (const c of freshTeam.characters) {
      const counts: Record<string, number> = {}
      for (const art of c.artifacts) {
        counts[art.setKey] = (counts[art.setKey] ?? 0) + 1
      }
      const ids: string[] = []
      for (const [setKey, count] of Object.entries(counts)) {
        if (count >= 2) {
          const id = GO_SET_KEY_TO_ID[setKey]
          if (id) ids.push(id)
        }
      }
      if (ids.length > 0) charSetIds[c.key] = ids
    }

    const preloadResult = await preloadTeamAssets(teamId, charKeys, charWeaponKeys, charSetIds)

    const newAvatars: Record<string, string> = {}
    const newTalents: TalentIcons = {}

    for (const c of freshTeam.characters) {
      // Prefer preloader-captured URLs (reliable DOM capture) over resolver (perf buffer may overflow at 250)
      const preloadedAvatar = preloadResult.avatarUrls[c.key]
      const preloadedTalent = preloadResult.talentIcons[c.key]

      // Fallback to resolver for anything preloader missed
      const resolved = resolveCharacterIcons(c.key)

      const avatar = preloadedAvatar || resolved.avatar
      newAvatars[c.key] = avatar
      c.avatarUrl = avatar

      newTalents[c.key] = {
        normal: preloadedTalent?.normal || resolved.normal,
        skill: preloadedTalent?.skill || resolved.skill,
        burst: preloadedTalent?.burst || resolved.burst,
      }
    }

    setAvatarUrls(newAvatars)
    setTalentIcons(newTalents)
    setWeaponIcons(preloadResult.weaponIcons)
    setWeaponRarity(preloadResult.weaponRarity)
    setArtifactSetIcons(preloadResult.artifactSetIcons)
    setTeamData(freshTeam)
    setAssetsLoaded(true)
  }, [])

  // Light refresh: re-read team data + re-resolve weapon/set icons from DOM & perf buffer.
  // No GO page navigation. Avatars / talent icons / characters themselves don't change
  // on a build switch, so we keep the existing maps as-is. Weapon rarity comes from
  // static data (weaponStats) to avoid needing a DOM gradient inspection.
  const applyLightRefresh = useCallback(
    (freshTeam: TeamData) => {
      // Try to resolve any missing avatars / talent icons for characters that
      // weren't part of the team at initial preload. Team-tab avatars are
      // visible in the DOM so resolveCharacterIcons typically finds them;
      // talent icons only appear after a char's talent page was rendered, so
      // they may remain empty until the user visits that character in GO.
      const newAvatars = { ...avatarUrls }
      const newTalents: TalentIcons = { ...talentIcons }
      for (const c of freshTeam.characters) {
        if (!newAvatars[c.key] || !newTalents[c.key]) {
          const resolved = resolveCharacterIcons(c.key)
          if (!newAvatars[c.key] && resolved.avatar) newAvatars[c.key] = resolved.avatar
          if (!newTalents[c.key] && (resolved.normal || resolved.skill || resolved.burst)) {
            newTalents[c.key] = {
              normal: resolved.normal,
              skill: resolved.skill,
              burst: resolved.burst,
            }
          }
        }
        c.avatarUrl = newAvatars[c.key] ?? ''
      }

      const newWeaponIcons = { ...weaponIcons }
      const newWeaponRarity = { ...weaponRarity }
      for (const c of freshTeam.characters) {
        const resolved = resolveWeaponIcon(c.weapon.key)
        if (resolved) newWeaponIcons[c.key] = resolved
        const rarity = weaponStats[c.weapon.key]?.rarity
        if (rarity) newWeaponRarity[c.key] = rarity
      }

      const newArtifactSetIcons: Record<string, Record<string, string>> = {}
      for (const c of freshTeam.characters) {
        const counts: Record<string, number> = {}
        for (const art of c.artifacts) counts[art.setKey] = (counts[art.setKey] ?? 0) + 1
        const prior = artifactSetIcons[c.key] ?? {}
        const newMap: Record<string, string> = {}
        for (const [setKey, count] of Object.entries(counts)) {
          if (count < 2) continue
          const id = GO_SET_KEY_TO_ID[setKey]
          if (!id) continue
          const resolved = resolveSetIcon(id)
          newMap[id] = resolved ?? prior[id] ?? ''
        }
        if (Object.keys(newMap).length > 0) newArtifactSetIcons[c.key] = newMap
      }

      setAvatarUrls(newAvatars)
      setTalentIcons(newTalents)
      setWeaponIcons(newWeaponIcons)
      setWeaponRarity(newWeaponRarity)
      setArtifactSetIcons(newArtifactSetIcons)
      setTeamData(freshTeam)
    },
    [avatarUrls, talentIcons, weaponIcons, weaponRarity, artifactSetIcons],
  )

  const handleRefresh = useCallback(async () => {
    if (isLoadingAssets) return
    setIsLoadingAssets(true)

    try {
      const freshTeam = detectTeam(reader)
      if (!freshTeam || freshTeam.characters.length < 1) {
        setTeamData(freshTeam)
        return
      }
      if (assetsLoaded) {
        applyLightRefresh(freshTeam)
      } else {
        await applyFullPreload(freshTeam)
      }
    } finally {
      setIsLoadingAssets(false)
    }
  }, [reader, isLoadingAssets, assetsLoaded, applyLightRefresh, applyFullPreload])

  // Keep fresh refs so the watcher's setInterval closure reads latest values
  // without recreating the effect (which would reset lastSig on every flip).
  const handleRefreshRef = useRef(handleRefresh)
  handleRefreshRef.current = handleRefresh
  const isLoadingAssetsRef = useRef(isLoadingAssets)
  isLoadingAssetsRef.current = isLoadingAssets
  const assetsLoadedRef = useRef(assetsLoaded)
  assetsLoadedRef.current = assetsLoaded

  // Watch the team's GO localStorage entry for changes. Covers three cases:
  //   1. user opened a brand-new (empty) team and is adding the first members
  //      → re-detect surfaces the populated team so the Load Data button appears
  //   2. user is editing builds / enemy / replacing members on a loaded team
  //      → handleRefresh runs a light refresh (no preload navigation)
  //   3. user removed the last member → setTeamData(null); polling keeps running
  //      via the URL-hash teamId so re-adding still recovers
  // Polling (not the `storage` event) is required because GO runs in the same
  // tab and same-tab writes don't fire `storage`. Debounced to avoid thrashing
  // while the user is editing.
  useEffect(() => {
    const hashTeamId = getTeamIdFromHash() // 'team_<id>' or null
    const idPart = teamData?.teamId ?? hashTeamId?.replace('team_', '') ?? null
    if (!idPart) return
    const teamKey = `team_${idPart}`
    let lastSig = localStorage.getItem(teamKey)
    let timerId: number | null = null

    const maybeRefresh = () => {
      timerId = null
      if (isLoadingAssetsRef.current) {
        timerId = window.setTimeout(maybeRefresh, 500)
        return
      }
      if (assetsLoadedRef.current) {
        handleRefreshRef.current()
      } else {
        // Pre-Load Data: just re-detect so the Load Data button appears once
        // the team has at least one member. Don't auto-trigger preload — that
        // navigates GO pages and must stay user-initiated.
        setTeamData(detectTeam(reader))
      }
    }

    const schedule = () => {
      if (timerId !== null) window.clearTimeout(timerId)
      timerId = window.setTimeout(maybeRefresh, 1500)
    }

    const checkId = window.setInterval(() => {
      const current = localStorage.getItem(teamKey)
      if (current === lastSig) return
      lastSig = current
      schedule()
    }, 1000)

    return () => {
      window.clearInterval(checkId)
      if (timerId !== null) window.clearTimeout(timerId)
    }
  }, [teamData?.teamId, reader])

  return {
    teamData,
    assetsLoaded,
    isLoadingAssets,
    avatarUrls,
    talentIcons,
    weaponIcons,
    weaponRarity,
    artifactSetIcons,
    handleRefresh,
  }
}

import { beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.restoreAllMocks()
  vi.resetModules()
})

function stubResources(perfNames: string[], imgSrcs: string[]) {
  vi.stubGlobal('performance', {
    getEntriesByType: () => perfNames.map((name) => ({ name })),
  })
  vi.stubGlobal('document', {
    querySelectorAll: (selector: string) => {
      // Mimic the asset-resolver's two passes: assets-only vs. all imgs
      if (selector.includes('/assets/')) {
        return imgSrcs.filter((s) => s.includes('/assets/')).map((src) => ({ src }))
      }
      return imgSrcs.map((src) => ({ src }))
    },
  })
}

describe('resolveAsset — performance-entry path', () => {
  it('finds asset URL in performance entries', async () => {
    stubResources(['https://x/assets/UI_AvatarIcon_Flins-Abc123.png'], [])
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('UI_AvatarIcon_Flins')).toBe(
      'https://x/assets/UI_AvatarIcon_Flins-Abc123.png',
    )
  })

  it('matches `/PREFIX-` boundary (hashed filename)', async () => {
    stubResources(['https://x/assets/Skill_S_Flins_01-h.png'], [])
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('Skill_S_Flins_01')).toBe('https://x/assets/Skill_S_Flins_01-h.png')
  })

  it('matches `/PREFIX.` boundary (extension)', async () => {
    stubResources(['https://x/assets/Skill_S_Flins_01.png'], [])
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('Skill_S_Flins_01')).toBe('https://x/assets/Skill_S_Flins_01.png')
  })

  it('matches `/PREFIX_` boundary (suffix word)', async () => {
    stubResources(['https://x/assets/Skill_S_Flins_01_Variant.png'], [])
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('Skill_S_Flins_01')).toBe('https://x/assets/Skill_S_Flins_01_Variant.png')
  })

  it('rejects bare-prefix substring match (no false positive on `Foo` ⊂ `Foobar`)', async () => {
    // Without delimiter anchoring, `UI_AvatarIcon_Foo` would match `UI_AvatarIcon_Foobar-h.png`.
    // Verifies the bug-fix: matchesAny only succeeds with `/`-delimited prefix endings.
    stubResources(['https://x/assets/UI_AvatarIcon_Foobar-h.png'], [])
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('UI_AvatarIcon_Foo')).toBeNull()
  })

  it('skips entries that lack /assets/ in the URL', async () => {
    stubResources(['https://x/static/UI_AvatarIcon_Flins-h.png'], [])
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('UI_AvatarIcon_Flins')).toBeNull()
  })

  it('returns null when nothing matches', async () => {
    stubResources([], [])
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('UI_AvatarIcon_Unknown')).toBeNull()
  })
})

describe('resolveAsset — DOM fallback paths', () => {
  it('finds asset in DOM img[src*="/assets/"] selector', async () => {
    stubResources([], ['https://x/assets/Skill_S_Flins_01-h.png'])
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('Skill_S_Flins_01')).toBe('https://x/assets/Skill_S_Flins_01-h.png')
  })

  it('falls back to all <img> tags when assets selector misses', async () => {
    // Simulate an img whose src lacks /assets/ but still matches the prefix
    vi.stubGlobal('performance', { getEntriesByType: () => [] })
    vi.stubGlobal('document', {
      querySelectorAll: (sel: string) =>
        sel.includes('/assets/') ? [] : [{ src: 'https://x/cdn/Skill_S_Flins_01-h.png' }],
    })
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('Skill_S_Flins_01')).toBe('https://x/cdn/Skill_S_Flins_01-h.png')
  })

  it('all three scan paths use the same delimiter rules (DOM also rejects substring)', async () => {
    stubResources([], ['https://x/assets/Skill_S_Flinsabc-h.png'])
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('Skill_S_Flins')).toBeNull()
  })

  it('survives when performance.getEntriesByType throws', async () => {
    vi.stubGlobal('performance', {
      getEntriesByType: () => {
        throw new Error('boom')
      },
    })
    vi.stubGlobal('document', {
      querySelectorAll: () => [{ src: 'https://x/assets/Skill_S_Flins_01-h.png' }],
    })
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('Skill_S_Flins_01')).toBe('https://x/assets/Skill_S_Flins_01-h.png')
  })

  it('survives when querySelectorAll throws', async () => {
    vi.stubGlobal('performance', { getEntriesByType: () => [] })
    vi.stubGlobal('document', {
      querySelectorAll: () => {
        throw new Error('boom')
      },
    })
    const { resolveAsset } = await import('@/features/team/asset-resolver')
    expect(resolveAsset('Anything')).toBeNull()
  })
})

describe('resolveCharacterIcons', () => {
  it('returns empty struct + logs when char missing from char-assets', async () => {
    stubResources([], [])
    const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const { resolveCharacterIcons } = await import('@/features/team/asset-resolver')
    const icons = resolveCharacterIcons('NotARealCharacter_xyz')
    expect(icons).toEqual({ avatar: '', normal: '', skill: '', burst: '' })
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy.mock.calls[0]![1]).toContain('NOT IN char-assets.ts')
  })

  it('resolves all four icons when assets are present', async () => {
    // Use a character we know exists in char-assets to avoid coupling to specific keys.
    const { charAssets } = await import('@/data/char-assets')
    const charKey = Object.keys(charAssets)[0]!
    const entry = charAssets[charKey]!
    stubResources(
      [
        `https://x/assets/${entry.avatar}-h.png`,
        `https://x/assets/icon_${entry.weaponType}-h.png`,
        `https://x/assets/${entry.skill}-h.png`,
        `https://x/assets/${entry.burst}-h.png`,
      ],
      [],
    )
    const { resolveCharacterIcons } = await import('@/features/team/asset-resolver')
    const icons = resolveCharacterIcons(charKey)
    expect(icons.avatar).toContain(entry.avatar)
    expect(icons.normal).toContain(`icon_${entry.weaponType}`)
    expect(icons.skill).toContain(entry.skill)
    expect(icons.burst).toContain(entry.burst)
  })

  it('logs diagnostic when skill or burst is missing', async () => {
    const { charAssets } = await import('@/data/char-assets')
    const charKey = Object.keys(charAssets)[0]!
    const entry = charAssets[charKey]!
    // Only avatar is present; skill/burst are absent
    stubResources([`https://x/assets/${entry.avatar}-h.png`], [])
    const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const { resolveCharacterIcons } = await import('@/features/team/asset-resolver')
    resolveCharacterIcons(charKey)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy.mock.calls[0]![1]).toContain('NOT FOUND')
  })
})

describe('resolveWeaponIcon', () => {
  it('resolves a known weapon by its asset prefix', async () => {
    const { GO_WEAPON_KEY_TO_ASSET } = await import('@/data/weapon-assets')
    const [weaponKey, prefix] = Object.entries(GO_WEAPON_KEY_TO_ASSET)[0]!
    stubResources([`https://x/assets/${prefix}.hash.png`], [])
    const { resolveWeaponIcon } = await import('@/features/team/asset-resolver')
    expect(resolveWeaponIcon(weaponKey)).toBe(`https://x/assets/${prefix}.hash.png`)
  })

  it('resolves an _Awaken variant via delimiter-anchored prefix match', async () => {
    const { GO_WEAPON_KEY_TO_ASSET } = await import('@/data/weapon-assets')
    const [weaponKey, prefix] = Object.entries(GO_WEAPON_KEY_TO_ASSET)[0]!
    stubResources([`https://x/assets/${prefix}_Awaken.hash.png`], [])
    const { resolveWeaponIcon } = await import('@/features/team/asset-resolver')
    expect(resolveWeaponIcon(weaponKey)).toBe(`https://x/assets/${prefix}_Awaken.hash.png`)
  })

  it('returns null for an unknown weapon key', async () => {
    stubResources([], [])
    const { resolveWeaponIcon } = await import('@/features/team/asset-resolver')
    expect(resolveWeaponIcon('NotARealWeaponKeyXYZ')).toBeNull()
  })
})

describe('resolveSetIcon', () => {
  it('picks the slot-priority winner (flower > sands > circlet > plume > goblet)', async () => {
    // setId 15008 with slots: flower=4, plume=1, sands=2, goblet=3, circlet=5
    stubResources(
      [
        'https://x/assets/UI_RelicIcon_15008_1.hash.png', // plume
        'https://x/assets/UI_RelicIcon_15008_4.hash.png', // flower — highest priority
        'https://x/assets/UI_RelicIcon_15008_2.hash.png', // sands
      ],
      [],
    )
    const { resolveSetIcon } = await import('@/features/team/asset-resolver')
    expect(resolveSetIcon('15008')).toBe('https://x/assets/UI_RelicIcon_15008_4.hash.png')
  })

  it('falls back to lower-priority slot when higher is missing', async () => {
    stubResources(['https://x/assets/UI_RelicIcon_15008_1.hash.png'], [])
    const { resolveSetIcon } = await import('@/features/team/asset-resolver')
    expect(resolveSetIcon('15008')).toBe('https://x/assets/UI_RelicIcon_15008_1.hash.png')
  })

  it('returns null when set ID is absent from DOM and perf entries', async () => {
    stubResources([], [])
    const { resolveSetIcon } = await import('@/features/team/asset-resolver')
    expect(resolveSetIcon('99999')).toBeNull()
  })
})

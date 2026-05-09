import { describe, expect, it } from 'vitest'
import type { TeamCharacterData } from '../../team'
import { adaptGcsimResult, parseSourceKey } from '../result-adapter'

function makeChar(
  key: string,
  element: 'pyro' | 'hydro' | 'cryo' | 'electro' | 'anemo' | 'geo' | 'dendro',
): TeamCharacterData {
  return {
    key,
    element,
    rarity: 5,
    level: 90,
    constellation: 0,
    ascension: 6,
    talent: { auto: 6, skill: 8, burst: 10 },
    weapon: { key: 'DullBlade', level: 90, ascension: 6, refinement: 1 },
    artifacts: [],
    avatarUrl: '',
  }
}

const TEAM_2: TeamCharacterData[] = [
  makeChar('KaedeharaKazuha', 'anemo'),
  makeChar('Xiangling', 'pyro'),
]

// gcsim source_dps format: ability names with optional (reaction) tag
// NO element tags — element comes from the character
const GCSIM_STATS_2 = {
  character_dps: [{ mean: 10000 }, { mean: 20000 }],
  source_dps: [
    {
      sources: {
        'Kazuha Slash': { mean: 6000 },
        'Kazuha Slash (swirl)': { mean: 4000 },
      },
    },
    {
      sources: {
        'Guoba Attack': { mean: 8000 },
        Pyronado: { mean: 7000 },
        'Pyronado (vaporize)': { mean: 5000 },
      },
    },
  ],
}

// --- parseSourceKey ---
describe('parseSourceKey', () => {
  it('parses ability name without tags', () => {
    const r = parseSourceKey('Kazuha Slash')
    expect(r).toEqual({ name: 'Kazuha Slash', reaction: null })
  })

  it('parses ability name with reaction tag', () => {
    const r = parseSourceKey('Kazuha Slash (swirl)')
    expect(r).toEqual({ name: 'Kazuha Slash', reaction: 'swirl' })
  })

  it('parses multi-word name with reaction', () => {
    const r = parseSourceKey('Pyronado (vaporize)')
    expect(r).toEqual({ name: 'Pyronado', reaction: 'vaporize' })
  })

  it('normalizes overload → overloaded', () => {
    expect(parseSourceKey('Skill (overload)').reaction).toBe('overloaded')
  })

  it('handles melt', () => {
    const r = parseSourceKey('Burning Shadowhunt Shell (melt)')
    expect(r).toEqual({ name: 'Burning Shadowhunt Shell', reaction: 'melt' })
  })

  it('handles lunar reactions', () => {
    expect(parseSourceKey('Skill (lunarcharged)').reaction).toBe('lunarcharged')
    expect(parseSourceKey('Skill (lunarbloom)').reaction).toBe('lunarbloom')
    expect(parseSourceKey('Skill (lunarcrystallize)').reaction).toBe('lunarcrystallize')
  })

  it('returns null reaction for unknown tags', () => {
    // Tags like (c1), (normal), (skill) are NOT reactions
    expect(parseSourceKey('Far to Fall (c1)').reaction).toBeNull()
    expect(parseSourceKey('Normal (skill)').reaction).toBeNull()
  })

  it('returns name for source with no parens', () => {
    const r = parseSourceKey('Unknown Source')
    expect(r).toEqual({ name: 'Unknown Source', reaction: null })
  })

  it('converts 0-based Normal attack to 1-based', () => {
    expect(parseSourceKey('Normal 0').name).toBe('Normal 1')
    expect(parseSourceKey('Normal 2').name).toBe('Normal 3')
  })

  it('converts 0-based Charge attack to 1-based', () => {
    expect(parseSourceKey('Charge 0').name).toBe('Charge 1')
  })

  it('converts 0-based variant attacks to 1-based', () => {
    expect(parseSourceKey('Blade Roller 0').name).toBe('Blade Roller 1')
    expect(parseSourceKey('Shunsuiken 1').name).toBe('Shunsuiken 2')
    expect(parseSourceKey('Musou Isshin 0').name).toBe('Musou Isshin 1')
    expect(parseSourceKey('Flamestrider Normal 0').name).toBe('Flamestrider Normal 1')
  })

  it('converts 0-based attack with extra tags to 1-based', () => {
    const r = parseSourceKey('Normal 0 (Skill)')
    expect(r.name).toBe('Normal 1 (Skill)')
    expect(r.reaction).toBeNull()
  })

  it('converts 0-based attack with reaction to 1-based', () => {
    const r = parseSourceKey('Normal 0 (vaporize)')
    expect(r.name).toBe('Normal 1')
    expect(r.reaction).toBe('vaporize')
  })

  it('converts 0-based attack with number after tag (Skirk format)', () => {
    const r = parseSourceKey('Normal (Skill) 0')
    expect(r.name).toBe('Normal 1 (Skill)')
    expect(r.reaction).toBeNull()
  })

  it('converts 0-based attack with number after reaction tag', () => {
    const r = parseSourceKey('Charge (melt) 2')
    expect(r.name).toBe('Charge 3')
    expect(r.reaction).toBe('melt')
  })

  it('does not change names without trailing numbers', () => {
    expect(parseSourceKey('Kazuha Slash').name).toBe('Kazuha Slash')
    expect(parseSourceKey('Pyronado').name).toBe('Pyronado')
  })

  describe('swirl-element pattern', () => {
    it('parses swirl-pyro into Swirl with damageElement=pyro', () => {
      expect(parseSourceKey('swirl-pyro')).toEqual({
        name: 'Swirl',
        reaction: 'swirl',
        damageElement: 'pyro',
      })
    })

    it('parses swirl-cryo / swirl-hydro / swirl-electro', () => {
      expect(parseSourceKey('swirl-cryo').damageElement).toBe('cryo')
      expect(parseSourceKey('swirl-hydro').damageElement).toBe('hydro')
      expect(parseSourceKey('swirl-electro').damageElement).toBe('electro')
    })

    it('treats swirl-{unknown} as a regular name (no element)', () => {
      const r = parseSourceKey('swirl-banana')
      expect(r.name).toBe('swirl-banana')
      expect(r.reaction).toBeNull()
      expect(r.damageElement).toBeUndefined()
    })
  })

  describe('standalone reaction names', () => {
    it('normalizes verb-form "Overload" to participle "Overloaded" (display + reaction key)', () => {
      expect(parseSourceKey('Overload')).toEqual({ name: 'Overloaded', reaction: 'overloaded' })
    })

    it('normalizes verb-form "Shatter" to participle "Shattered" (gcsim emits shatter)', () => {
      expect(parseSourceKey('Shatter')).toEqual({ name: 'Shattered', reaction: 'shattered' })
    })

    it('treats "Hyperbloom" as a standalone reaction', () => {
      expect(parseSourceKey('Hyperbloom')).toEqual({ name: 'Hyperbloom', reaction: 'hyperbloom' })
    })

    it('treats "Burgeon" as a standalone reaction', () => {
      expect(parseSourceKey('Burgeon')).toEqual({ name: 'Burgeon', reaction: 'burgeon' })
    })

    it('handles tag-form "(shatter)" — alias normalizes to "shattered" reaction', () => {
      expect(parseSourceKey('Skill (shatter)').reaction).toBe('shattered')
    })
  })

  describe('element tag in source key', () => {
    it('extracts damageElement from element-only tag (Chasca multi-element)', () => {
      const r = parseSourceKey('Shadowhunt Shell (pyro)')
      expect(r.name).toBe('Shadowhunt Shell')
      expect(r.reaction).toBeNull()
      expect(r.damageElement).toBe('pyro')
    })

    it('combines element + reaction tags', () => {
      const r = parseSourceKey('Shadowhunt Shell (pyro) (melt)')
      expect(r.name).toBe('Shadowhunt Shell')
      expect(r.reaction).toBe('melt')
      expect(r.damageElement).toBe('pyro')
    })

    it('preserves non-classified tags in name (e.g. (C2))', () => {
      const r = parseSourceKey('Skill (C2) (pyro)')
      expect(r.name).toBe('Skill (C2)')
      expect(r.damageElement).toBe('pyro')
      expect(r.reaction).toBeNull()
    })
  })
})

// --- adaptGcsimResult ---
describe('adaptGcsimResult', () => {
  it('returns one entry per team member', () => {
    const result = adaptGcsimResult(GCSIM_STATS_2, TEAM_2)
    expect(result).toHaveLength(2)
  })

  it('maps character keys correctly', () => {
    const result = adaptGcsimResult(GCSIM_STATS_2, TEAM_2)
    const keys = result.map((e) => e.characterKey)
    expect(keys).toContain('KaedeharaKazuha')
    expect(keys).toContain('Xiangling')
  })

  it('sets totalDps from character_dps', () => {
    const result = adaptGcsimResult(GCSIM_STATS_2, TEAM_2)
    expect(result.find((e) => e.characterKey === 'Xiangling')!.totalDps).toBe(20000)
  })

  it('creates one segment per source_dps key (no grouping)', () => {
    const result = adaptGcsimResult(GCSIM_STATS_2, TEAM_2)
    const kazuha = result.find((e) => e.characterKey === 'KaedeharaKazuha')!
    expect(kazuha.segments).toHaveLength(2)
    const xiangling = result.find((e) => e.characterKey === 'Xiangling')!
    expect(xiangling.segments).toHaveLength(3)
  })

  it('segment has correct sourceName', () => {
    const result = adaptGcsimResult(GCSIM_STATS_2, TEAM_2)
    const kazuha = result.find((e) => e.characterKey === 'KaedeharaKazuha')!
    expect(kazuha.segments.map((s) => s.sourceName)).toContain('Kazuha Slash')
  })

  it('segment element comes from character, not source key', () => {
    const result = adaptGcsimResult(GCSIM_STATS_2, TEAM_2)
    const kazuha = result.find((e) => e.characterKey === 'KaedeharaKazuha')!
    expect(kazuha.segments.every((s) => s.element === 'anemo')).toBe(true)
    expect(kazuha.segments.every((s) => s.damageElement === 'anemo')).toBe(true) // skill family, char.element
    const xiangling = result.find((e) => e.characterKey === 'Xiangling')!
    expect(xiangling.segments.every((s) => s.element === 'pyro')).toBe(true)
  })

  it('segment with reaction has correct reaction', () => {
    const result = adaptGcsimResult(GCSIM_STATS_2, TEAM_2)
    const kazuha = result.find((e) => e.characterKey === 'KaedeharaKazuha')!
    const swirl = kazuha.segments.find((s) => s.reaction === 'swirl')
    expect(swirl).toBeDefined()
    expect(swirl!.sourceName).toBe('Kazuha Slash')
  })

  it('segment without reaction has null reaction', () => {
    const result = adaptGcsimResult(GCSIM_STATS_2, TEAM_2)
    const kazuha = result.find((e) => e.characterKey === 'KaedeharaKazuha')!
    const direct = kazuha.segments.find(
      (s) => s.sourceName === 'Kazuha Slash' && s.reaction === null,
    )
    expect(direct).toBeDefined()
  })

  it('segment dps equals source mean', () => {
    const result = adaptGcsimResult(GCSIM_STATS_2, TEAM_2)
    const kazuha = result.find((e) => e.characterKey === 'KaedeharaKazuha')!
    const direct = kazuha.segments.find(
      (s) => s.sourceName === 'Kazuha Slash' && s.reaction === null,
    )!
    expect(direct.dps).toBe(6000)
  })

  it('pct relative to total team DPS', () => {
    const result = adaptGcsimResult(GCSIM_STATS_2, TEAM_2)
    const totalPctSum = result.reduce((s, e) => s + e.totalPct, 0)
    expect(totalPctSum).toBeCloseTo(1.0, 2)
  })

  it('sorts entries by totalDps descending', () => {
    const result = adaptGcsimResult(GCSIM_STATS_2, TEAM_2)
    expect(result[0]!.totalDps).toBeGreaterThanOrEqual(result[1]!.totalDps)
  })

  it('marks lunar reactions with isLunar', () => {
    const lunarTeam = [makeChar('Test', 'dendro')]
    const lunarResult = {
      character_dps: [{ mean: 5000 }],
      source_dps: [{ sources: { 'Bloom (lunarbloom)': { mean: 5000 } } }],
    }
    const result = adaptGcsimResult(lunarResult, lunarTeam)
    expect(result[0]!.segments[0]!.isLunar).toBe(true)
  })

  it('returns empty array for null input', () => {
    expect(adaptGcsimResult(null, TEAM_2)).toEqual([])
  })

  it('returns empty array for empty team', () => {
    expect(adaptGcsimResult(GCSIM_STATS_2, [])).toEqual([])
  })

  it('skips sources with zero or negative mean', () => {
    const zeroResult = {
      character_dps: [{ mean: 100 }],
      source_dps: [
        {
          sources: {
            'Good Source': { mean: 100 },
            'Zero Source': { mean: 0 },
            'Negative Source': { mean: -5 },
          },
        },
      ],
    }
    const result = adaptGcsimResult(zeroResult, [makeChar('Test', 'pyro')])
    expect(result[0]!.segments).toHaveLength(1)
  })

  it('unwraps { stats: { ... } } wrapper', () => {
    const wrapped = { stats: GCSIM_STATS_2 }
    const result = adaptGcsimResult(wrapped, TEAM_2)
    expect(result).toHaveLength(2)
  })

  it('claymore Normal Attack segment has damageElement="omni"', () => {
    const eulaTeam: TeamCharacterData[] = [
      {
        key: 'Eula',
        element: 'cryo',
        rarity: 5,
        level: 90,
        constellation: 0,
        ascension: 6,
        talent: { auto: 9, skill: 9, burst: 9 },
        weapon: { key: 'SongOfBrokenPines', level: 90, ascension: 6, refinement: 1 },
        artifacts: [],
        avatarUrl: '',
      },
    ]
    const result = adaptGcsimResult(
      {
        character_dps: [{ mean: 1000 }],
        source_dps: [{ sources: { 'Normal 0': { mean: 1000 } } }],
      },
      eulaTeam,
    )
    expect(result[0]!.segments[0]!.damageElement).toBe('omni')
  })

  it('bow Normal Attack segment has damageElement="physical"', () => {
    const tighnariTeam: TeamCharacterData[] = [
      {
        key: 'Tighnari',
        element: 'dendro',
        rarity: 5,
        level: 90,
        constellation: 0,
        ascension: 6,
        talent: { auto: 9, skill: 9, burst: 9 },
        weapon: { key: 'HuntersPath', level: 90, ascension: 6, refinement: 1 },
        artifacts: [],
        avatarUrl: '',
      },
    ]
    const result = adaptGcsimResult(
      {
        character_dps: [{ mean: 1000 }],
        source_dps: [{ sources: { 'Normal 0': { mean: 1000 } } }],
      },
      tighnariTeam,
    )
    expect(result[0]!.segments[0]!.damageElement).toBe('physical')
  })

  it('bow Aim segment has damageElement=char.element', () => {
    const tighnariTeam: TeamCharacterData[] = [
      {
        key: 'Tighnari',
        element: 'dendro',
        rarity: 5,
        level: 90,
        constellation: 0,
        ascension: 6,
        talent: { auto: 9, skill: 9, burst: 9 },
        weapon: { key: 'HuntersPath', level: 90, ascension: 6, refinement: 1 },
        artifacts: [],
        avatarUrl: '',
      },
    ]
    const result = adaptGcsimResult(
      { character_dps: [{ mean: 1000 }], source_dps: [{ sources: { 'Aim 0': { mean: 1000 } } }] },
      tighnariTeam,
    )
    expect(result[0]!.segments[0]!.damageElement).toBe('dendro')
  })

  it('catalyst Normal Attack segment has damageElement=char.element', () => {
    const monaTeam: TeamCharacterData[] = [
      {
        key: 'Mona',
        element: 'hydro',
        rarity: 5,
        level: 90,
        constellation: 0,
        ascension: 6,
        talent: { auto: 9, skill: 9, burst: 9 },
        weapon: { key: 'TulaytullahsRemembrance', level: 90, ascension: 6, refinement: 1 },
        artifacts: [],
        avatarUrl: '',
      },
    ]
    const result = adaptGcsimResult(
      {
        character_dps: [{ mean: 1000 }],
        source_dps: [{ sources: { 'Normal 0': { mean: 1000 } } }],
      },
      monaTeam,
    )
    expect(result[0]!.segments[0]!.damageElement).toBe('hydro')
  })

  it('shattered reaction segment has damageElement="physical"', () => {
    const team = [makeChar('Test', 'cryo')]
    const result = adaptGcsimResult(
      {
        character_dps: [{ mean: 1000 }],
        source_dps: [{ sources: { 'Skill (shattered)': { mean: 1000 } } }],
      },
      team,
    )
    expect(result[0]!.segments[0]!.damageElement).toBe('physical')
  })

  it('eula burst Glacial Illumination (Lightfall) has damageElement="physical" (with real PHYSICAL_ABILITIES)', () => {
    const eulaTeam = [
      {
        key: 'Eula',
        element: 'cryo' as const,
        rarity: 5,
        level: 90,
        constellation: 0,
        ascension: 6,
        talent: { auto: 9, skill: 9, burst: 9 },
        weapon: { key: 'SongOfBrokenPines', level: 90, ascension: 6, refinement: 1 },
        artifacts: [],
        avatarUrl: '',
      },
    ]
    const result = adaptGcsimResult(
      {
        character_dps: [{ mean: 1000 }],
        source_dps: [{ sources: { 'Glacial Illumination (Lightfall)': { mean: 1000 } } }],
      },
      eulaTeam,
    )
    expect(result[0]!.segments[0]!.damageElement).toBe('physical')
  })
})

describe('adaptGcsimResult rarity', () => {
  it('propagates team[i].rarity onto each entry', () => {
    const team: TeamCharacterData[] = [
      { ...makeChar('KaedeharaKazuha', 'anemo'), rarity: 5 },
      { ...makeChar('Xiangling', 'pyro'), rarity: 4 },
    ]
    const entries = adaptGcsimResult(GCSIM_STATS_2 as never, team)
    const byKey = new Map(entries.map((e) => [e.characterKey, e]))
    expect(byKey.get('KaedeharaKazuha')?.rarity).toBe(5)
    expect(byKey.get('Xiangling')?.rarity).toBe(4)
  })
})

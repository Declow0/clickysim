import { describe, expect, it, vi } from 'vitest'
import { GOReader } from '../go-reader'

function mockLocalStorage(data: Record<string, string>): Storage {
  const keys = Object.keys(data)
  return {
    getItem: vi.fn((key: string) => data[key] ?? null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    key: vi.fn((i: number) => keys[i] ?? null),
    clear: vi.fn(),
    length: keys.length,
  } as Storage
}

describe('GOReader basic readers', () => {
  it('reads team by id', () => {
    const storage = mockLocalStorage({
      team_abc: JSON.stringify({
        name: 'National',
        description: '',
        loadoutData: [{ teamCharId: 'tc1' }, { teamCharId: 'tc2' }, undefined, undefined],
        lastEdit: 1000,
      }),
    })
    const reader = new GOReader(storage)
    const team = reader.readTeam('abc')
    expect(team).not.toBeNull()
    expect(team!.name).toBe('National')
    expect(team!.loadoutData[0]?.teamCharId).toBe('tc1')
  })

  it('reads character by key', () => {
    const storage = mockLocalStorage({
      char_Flins: JSON.stringify({
        key: 'Flins',
        level: 90,
        constellation: 0,
        ascension: 6,
        talent: { auto: 9, skill: 9, burst: 9 },
      }),
    })
    const reader = new GOReader(storage)
    const char = reader.readCharacter('Flins')
    expect(char).not.toBeNull()
    expect(char!.level).toBe(90)
  })

  it('reads artifact by id', () => {
    const storage = mockLocalStorage({
      artifact_0: JSON.stringify({
        setKey: 'ThunderingFury',
        slotKey: 'flower',
        level: 20,
        rarity: 5,
        mainStatKey: 'hp',
        location: 'Flins',
        lock: false,
        substats: [{ key: 'critRate_', value: 3.9 }],
      }),
    })
    const reader = new GOReader(storage)
    const art = reader.readArtifact('0')
    expect(art).not.toBeNull()
    expect(art!.setKey).toBe('ThunderingFury')
  })

  it('reads weapon by id', () => {
    const storage = mockLocalStorage({
      weapon_0: JSON.stringify({
        key: 'StaffOfHoma',
        level: 90,
        ascension: 6,
        refinement: 1,
        location: 'Flins',
        lock: true,
      }),
    })
    const reader = new GOReader(storage)
    const wpn = reader.readWeapon('0')
    expect(wpn).not.toBeNull()
    expect(wpn!.refinement).toBe(1)
  })

  it('reads team-char by id', () => {
    const storage = mockLocalStorage({
      teamchar_tc1: JSON.stringify({
        key: 'Flins',
        buildIds: ['build_0'],
        buildTcIds: [],
      }),
    })
    const reader = new GOReader(storage)
    const tc = reader.readTeamChar('tc1')
    expect(tc).not.toBeNull()
    expect(tc!.key).toBe('Flins')
    expect(tc!.buildIds).toEqual(['build_0'])
  })

  it('reads build by id', () => {
    const storage = mockLocalStorage({
      build_0: JSON.stringify({
        name: 'Main',
        description: '',
        weaponId: 'weapon_0',
        artifactIds: { flower: 'artifact_0', plume: 'artifact_1' },
      }),
    })
    const reader = new GOReader(storage)
    const build = reader.readBuild('0')
    expect(build).not.toBeNull()
    expect(build!.weaponId).toBe('weapon_0')
    expect(build!.artifactIds.flower).toBe('artifact_0')
  })

  it('returns null for missing keys', () => {
    const reader = new GOReader(mockLocalStorage({}))
    expect(reader.readTeam('missing')).toBeNull()
    expect(reader.readCharacter('NoSuch')).toBeNull()
    expect(reader.readArtifact('missing')).toBeNull()
    expect(reader.readWeapon('missing')).toBeNull()
    expect(reader.readTeamChar('missing')).toBeNull()
    expect(reader.readBuild('missing')).toBeNull()
  })

  it('returns null for malformed JSON', () => {
    const storage = mockLocalStorage({
      team_bad: '{not valid json',
      char_Bad: 'undefined',
    })
    const reader = new GOReader(storage)
    expect(reader.readTeam('bad')).toBeNull()
    expect(reader.readCharacter('Bad')).toBeNull()
  })
})

describe('GOReader prefix idempotence', () => {
  it('does not double-prefix if id already starts with prefix', () => {
    const storage = mockLocalStorage({
      team_abc: JSON.stringify({ name: 'X', description: '', loadoutData: [] }),
    })
    const reader = new GOReader(storage)
    expect(reader.readTeam('abc')).not.toBeNull()
    expect(reader.readTeam('team_abc')).not.toBeNull()
  })
})

describe('GOReader collection scans', () => {
  it('reads all artifacts for a character', () => {
    const storage = mockLocalStorage({
      artifact_0: JSON.stringify({
        setKey: 'TF',
        slotKey: 'flower',
        level: 20,
        rarity: 5,
        mainStatKey: 'hp',
        location: 'Flins',
        lock: false,
        substats: [],
      }),
      artifact_1: JSON.stringify({
        setKey: 'TF',
        slotKey: 'plume',
        level: 20,
        rarity: 5,
        mainStatKey: 'atk',
        location: 'Flins',
        lock: false,
        substats: [],
      }),
      artifact_2: JSON.stringify({
        setKey: 'TF',
        slotKey: 'sands',
        level: 20,
        rarity: 5,
        mainStatKey: 'atk_',
        location: 'Other',
        lock: false,
        substats: [],
      }),
    })
    const reader = new GOReader(storage)
    const arts = reader.readArtifactsForCharacter('Flins')
    expect(arts).toHaveLength(2)
  })

  it('skips non-artifact keys when scanning artifacts', () => {
    const storage = mockLocalStorage({
      weapon_0: JSON.stringify({ key: 'X', location: 'Flins' }),
      artifact_0: JSON.stringify({
        setKey: 'TF',
        slotKey: 'flower',
        level: 20,
        rarity: 5,
        mainStatKey: 'hp',
        location: 'Flins',
        lock: false,
        substats: [],
      }),
    })
    const reader = new GOReader(storage)
    expect(reader.readArtifactsForCharacter('Flins')).toHaveLength(1)
  })

  it('reads weapon equipped by character', () => {
    const storage = mockLocalStorage({
      weapon_0: JSON.stringify({
        key: 'WolfsGravestone',
        level: 90,
        ascension: 6,
        refinement: 1,
        location: 'Diluc',
        lock: false,
      }),
      weapon_1: JSON.stringify({
        key: 'StaffOfHoma',
        level: 90,
        ascension: 6,
        refinement: 1,
        location: 'HuTao',
        lock: false,
      }),
    })
    const reader = new GOReader(storage)
    const wpn = reader.readWeaponForCharacter('HuTao')
    expect(wpn?.key).toBe('StaffOfHoma')
  })

  it('returns null when no weapon equipped to character', () => {
    const storage = mockLocalStorage({
      weapon_0: JSON.stringify({ key: 'X', location: 'OtherChar' }),
    })
    const reader = new GOReader(storage)
    expect(reader.readWeaponForCharacter('Flins')).toBeNull()
  })

  it('skips malformed artifact entries during scan', () => {
    const storage = mockLocalStorage({
      artifact_0: '{broken',
      artifact_1: JSON.stringify({
        setKey: 'TF',
        slotKey: 'flower',
        level: 20,
        rarity: 5,
        mainStatKey: 'hp',
        location: 'Flins',
        lock: false,
        substats: [],
      }),
    })
    const reader = new GOReader(storage)
    expect(reader.readArtifactsForCharacter('Flins')).toHaveLength(1)
  })
})

describe('GOReader.getDBIndex', () => {
  it('returns parsed dbIndex when present', () => {
    const storage = mockLocalStorage({ dbIndex: '3' })
    expect(new GOReader(storage).getDBIndex()).toBe(3)
  })

  it('returns 1 by default when missing', () => {
    expect(new GOReader(mockLocalStorage({})).getDBIndex()).toBe(1)
  })
})

describe('GOReader.readEnemyConfig', () => {
  it('returns null when team has no enemyOverride', () => {
    const storage = mockLocalStorage({
      team_t1: JSON.stringify({ name: 'X', description: '', loadoutData: [] }),
    })
    expect(new GOReader(storage).readEnemyConfig('t1')).toBeNull()
  })

  it('returns null when team is missing', () => {
    expect(new GOReader(mockLocalStorage({})).readEnemyConfig('nope')).toBeNull()
  })

  it('returns level=100 by default and converts GO percentages to decimals', () => {
    const storage = mockLocalStorage({
      team_t1: JSON.stringify({
        name: 'X',
        description: '',
        loadoutData: [],
        enemyOverride: {
          pyro_enemyRes_: 10,
          hydro_enemyRes_: 20,
        },
      }),
    })
    const cfg = new GOReader(storage).readEnemyConfig('t1')
    expect(cfg).not.toBeNull()
    expect(cfg!.level).toBe(100)
    expect(cfg!.resistance.pyro).toBeCloseTo(0.1)
    expect(cfg!.resistance.hydro).toBeCloseTo(0.2)
  })

  it('honors enemyLevel when provided', () => {
    const storage = mockLocalStorage({
      team_t1: JSON.stringify({
        name: 'X',
        description: '',
        loadoutData: [],
        enemyOverride: { enemyLevel: 95 },
      }),
    })
    expect(new GOReader(storage).readEnemyConfig('t1')!.level).toBe(95)
  })

  it('detects elemental immunity when value is Number.MAX_VALUE', () => {
    const storage = mockLocalStorage({
      team_t1: JSON.stringify({
        name: 'X',
        description: '',
        loadoutData: [],
        enemyOverride: {
          pyro_enemyRes_: Number.MAX_VALUE,
          hydro_enemyRes_: 10,
        },
      }),
    })
    const cfg = new GOReader(storage).readEnemyConfig('t1')!
    expect(cfg.immunities.pyro).toBe(true)
    expect(cfg.resistance.pyro).toBeUndefined()
    expect(cfg.resistance.hydro).toBeCloseTo(0.1)
  })

  it('treats physical resistance symmetrically with elements', () => {
    const storage = mockLocalStorage({
      team_t1: JSON.stringify({
        name: 'X',
        description: '',
        loadoutData: [],
        enemyOverride: { physical_enemyRes_: 50 },
      }),
    })
    const cfg = new GOReader(storage).readEnemyConfig('t1')!
    expect(cfg.resistance.physical).toBeCloseTo(0.5)
    expect(cfg.immunities.physical).toBeUndefined()
  })

  it('regression: physical immunity (MAX_VALUE) flips immunity, not resistance', () => {
    const storage = mockLocalStorage({
      team_t1: JSON.stringify({
        name: 'X',
        description: '',
        loadoutData: [],
        enemyOverride: { physical_enemyRes_: Number.MAX_VALUE },
      }),
    })
    const cfg = new GOReader(storage).readEnemyConfig('t1')!
    expect(cfg.immunities.physical).toBe(true)
    expect(cfg.resistance.physical).toBeUndefined()
  })

  it('skips undefined resistance entries silently', () => {
    const storage = mockLocalStorage({
      team_t1: JSON.stringify({
        name: 'X',
        description: '',
        loadoutData: [],
        enemyOverride: { enemyLevel: 100 },
      }),
    })
    const cfg = new GOReader(storage).readEnemyConfig('t1')!
    expect(Object.keys(cfg.resistance)).toHaveLength(0)
    expect(Object.keys(cfg.immunities)).toHaveLength(0)
  })
})

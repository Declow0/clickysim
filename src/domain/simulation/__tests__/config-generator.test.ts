import { describe, expect, it } from 'vitest'
import type {
  ConditionBlock,
  EnemyConfig,
  GcsimAction,
  RotationEntry,
  RotationStep,
} from '../../rotation'
import { DEFAULT_ENEMY_CONFIG, DEFAULT_SIM_OPTIONS } from '../../rotation'
import type { GOODArtifact, TeamCharacterData } from '../../team'
import { charKeyToGcsim, generateCharacterConfig, generateFullConfig } from '../config-generator'

// ---------------------------------------------------------------------------
// charKeyToGcsim
// ---------------------------------------------------------------------------
describe('charKeyToGcsim', () => {
  it('lowercases a simple key', () => {
    expect(charKeyToGcsim('Bennett')).toBe('bennett')
    expect(charKeyToGcsim('Xiangling')).toBe('xiangling')
    expect(charKeyToGcsim('Fischl')).toBe('fischl')
  })

  it('applies generated mapping: RaidenShogun → raiden', () => {
    expect(charKeyToGcsim('RaidenShogun')).toBe('raiden')
  })

  it('applies generated mapping: KamisatoAyaka → ayaka', () => {
    expect(charKeyToGcsim('KamisatoAyaka')).toBe('ayaka')
  })

  it('applies generated mapping: KamisatoAyato → ayato', () => {
    expect(charKeyToGcsim('KamisatoAyato')).toBe('ayato')
  })

  it('applies generated mapping: SangonomiyaKokomi → kokomi', () => {
    expect(charKeyToGcsim('SangonomiyaKokomi')).toBe('kokomi')
  })

  it('applies generated mapping: AratakiItto → itto', () => {
    expect(charKeyToGcsim('AratakiItto')).toBe('itto')
  })

  it('applies generated mapping: ShikanoinHeizou → heizou', () => {
    expect(charKeyToGcsim('ShikanoinHeizou')).toBe('heizou')
  })

  it('applies generated mapping: KukiShinobu → kuki', () => {
    expect(charKeyToGcsim('KukiShinobu')).toBe('kuki')
  })

  it('applies generated mapping: KaedeharaKazuha → kazuha', () => {
    expect(charKeyToGcsim('KaedeharaKazuha')).toBe('kazuha')
  })

  it('applies generated mapping: YaeMiko → yaemiko', () => {
    expect(charKeyToGcsim('YaeMiko')).toBe('yaemiko')
  })

  it('applies generated mapping: HuTao → hutao', () => {
    expect(charKeyToGcsim('HuTao')).toBe('hutao')
  })

  it('falls back to lowercase for bare Traveler (not in mapping)', () => {
    expect(charKeyToGcsim('Traveler')).toBe('traveler')
  })
})

// ---------------------------------------------------------------------------
// Helper: build a minimal TeamCharacterData
// Substats use GOOD percentage format: e.g. 6.2 for 6.2% crit rate
// ---------------------------------------------------------------------------
function makeBennett(): TeamCharacterData {
  const artifacts: GOODArtifact[] = [
    {
      setKey: 'EmblemOfSeveredFate',
      slotKey: 'flower',
      level: 20,
      rarity: 5,
      mainStatKey: 'hp',
      location: 'Bennett',
      lock: false,
      substats: [
        { key: 'critRate_', value: 6.2 }, // 6.2%
        { key: 'critDMG_', value: 12.4 }, // 12.4%
      ],
    },
    {
      setKey: 'EmblemOfSeveredFate',
      slotKey: 'plume',
      level: 20,
      rarity: 5,
      mainStatKey: 'atk',
      location: 'Bennett',
      lock: false,
      substats: [{ key: 'hp_', value: 4.6 }], // 4.6%
    },
    {
      setKey: 'EmblemOfSeveredFate',
      slotKey: 'sands',
      level: 20,
      rarity: 5,
      mainStatKey: 'enerRech_',
      location: 'Bennett',
      lock: false,
      substats: [],
    },
    {
      setKey: 'EmblemOfSeveredFate',
      slotKey: 'goblet',
      level: 20,
      rarity: 5,
      mainStatKey: 'pyro_dmg_',
      location: 'Bennett',
      lock: false,
      substats: [],
    },
    {
      setKey: 'EmblemOfSeveredFate',
      slotKey: 'circlet',
      level: 20,
      rarity: 5,
      mainStatKey: 'critRate_',
      location: 'Bennett',
      lock: false,
      substats: [],
    },
  ]

  return {
    key: 'Bennett',
    element: 'pyro',
    rarity: 4,
    level: 90,
    constellation: 5,
    ascension: 6,
    talent: { auto: 6, skill: 8, burst: 12 },
    weapon: {
      key: 'AquilaFavonia',
      level: 90,
      ascension: 6,
      refinement: 1,
    },
    artifacts,
    avatarUrl: '',
  }
}

// ---------------------------------------------------------------------------
// generateCharacterConfig
// ---------------------------------------------------------------------------
describe('generateCharacterConfig', () => {
  it('produces correct char line', () => {
    const result = generateCharacterConfig(makeBennett())
    expect(result).toContain('bennett char lvl=90/90 cons=5 talent=6,8,12;')
  })

  it('produces correct weapon line', () => {
    const result = generateCharacterConfig(makeBennett())
    expect(result).toContain('bennett add weapon="aquilafavonia" refine=1 lvl=90/90;')
  })

  it('produces correct set line (4pc EmblemOfSeveredFate)', () => {
    const result = generateCharacterConfig(makeBennett())
    // 5 artifacts all EmblemOfSeveredFate → gcsim clamps to count=4 (max set bonus)
    expect(result).toContain('bennett add set="emblemofseveredfate" count=4;')
  })

  it('produces a stats line', () => {
    const result = generateCharacterConfig(makeBennett())
    expect(result).toMatch(/bennett add stats /)
  })

  it('stats line includes flower main stat hp=4780', () => {
    const result = generateCharacterConfig(makeBennett())
    expect(result).toContain('hp=4780')
  })

  it('stats line includes plume main stat atk=311', () => {
    const result = generateCharacterConfig(makeBennett())
    expect(result).toContain('atk=311')
  })

  it('stats line includes sands main stat er=0.518', () => {
    const result = generateCharacterConfig(makeBennett())
    expect(result).toContain('er=0.518')
  })

  it('stats line includes goblet main stat pyro%=0.466', () => {
    const result = generateCharacterConfig(makeBennett())
    expect(result).toContain('pyro%=0.466')
  })

  it('main stats line has circlet main cr=0.311', () => {
    const result = generateCharacterConfig(makeBennett())
    const mainLine = result.split('\n').find((l) => l.includes('# main'))!
    const match = mainLine.match(/cr=([\d.]+)/)
    expect(match).not.toBeNull()
    expect(parseFloat(match![1]!)).toBeCloseTo(0.311, 3)
  })

  it('sub stats line has cr=0.062 from flower substat', () => {
    const result = generateCharacterConfig(makeBennett())
    const subLine = result.split('\n').find((l) => l.includes('# sub'))!
    const match = subLine.match(/cr=([\d.]+)/)
    expect(match).not.toBeNull()
    expect(parseFloat(match![1]!)).toBeCloseTo(0.062, 3)
  })

  it('sub stats line has cd=0.124 from flower substat', () => {
    const result = generateCharacterConfig(makeBennett())
    const subLine = result.split('\n').find((l) => l.includes('# sub'))!
    const match = subLine.match(/cd=([\d.]+)/)
    expect(match).not.toBeNull()
    expect(parseFloat(match![1]!)).toBeCloseTo(0.124, 3)
  })

  it('sub stats line has hp%=0.046 from plume substat', () => {
    const result = generateCharacterConfig(makeBennett())
    const subLine = result.split('\n').find((l) => l.includes('# sub'))!
    const match = subLine.match(/hp%=([\d.]+)/)
    expect(match).not.toBeNull()
    expect(parseFloat(match![1]!)).toBeCloseTo(0.046, 3)
  })

  it('produces exactly 5 lines (char, weapon, set, main stats, sub stats)', () => {
    const result = generateCharacterConfig(makeBennett())
    const lines = result
      .trim()
      .split('\n')
      .filter((l) => l.trim().length > 0)
    expect(lines).toHaveLength(5)
  })

  it('ascension 6 → max level 90', () => {
    const char = makeBennett()
    char.ascension = 6
    char.level = 90
    expect(generateCharacterConfig(char)).toContain('lvl=90/90')
  })

  it('ascension 0 → max level 20', () => {
    const char = makeBennett()
    char.ascension = 0
    char.level = 15
    expect(generateCharacterConfig(char)).toContain('lvl=15/20')
  })

  it('ascension 3 → max level 60', () => {
    const char = makeBennett()
    char.ascension = 3
    char.level = 58
    expect(generateCharacterConfig(char)).toContain('lvl=58/60')
  })

  it('weapon with ascension 4 → max level 70', () => {
    const char = makeBennett()
    char.weapon = { ...char.weapon, ascension: 4, level: 68 }
    expect(generateCharacterConfig(char)).toContain('lvl=68/70')
  })
})

// ---------------------------------------------------------------------------
// generateFullConfig
// ---------------------------------------------------------------------------
describe('generateFullConfig', () => {
  it('starts with options line (no duration)', () => {
    const result = generateFullConfig([makeBennett()], 'bennett skill;', 'bennett')
    expect(result).toContain('options iteration=1000 swap_delay=12;')
    expect(result).not.toContain('duration=')
  })

  it('includes target line with hp', () => {
    const result = generateFullConfig([makeBennett()], 'bennett skill;', 'bennett')
    expect(result).toContain('target lvl=100 resist=0.1 hp=100000000;')
  })

  it('includes character config block', () => {
    const result = generateFullConfig([makeBennett()], 'bennett skill;', 'bennett')
    expect(result).toContain('bennett char lvl=90/90')
  })

  it('includes active char line', () => {
    const result = generateFullConfig([makeBennett()], 'bennett skill;', 'bennett')
    expect(result).toContain('active bennett;')
  })

  it('outputs rotation without while loop', () => {
    const result = generateFullConfig([makeBennett()], 'bennett skill;', 'bennett')
    expect(result).not.toContain('while 1 {')
    expect(result).toContain('bennett skill;')
  })

  it('sections appear in correct order: options → target → chars → active → rotation', () => {
    const result = generateFullConfig([makeBennett()], 'bennett skill;', 'bennett')
    const optIdx = result.indexOf('options iteration=')
    const tgtIdx = result.indexOf('target lvl=')
    const charIdx = result.indexOf('bennett char lvl=')
    const activeIdx = result.indexOf('active bennett;')
    const rotIdx = result.indexOf('bennett skill;')
    expect(optIdx).toBeLessThan(tgtIdx)
    expect(tgtIdx).toBeLessThan(charIdx)
    expect(charIdx).toBeLessThan(activeIdx)
    expect(activeIdx).toBeLessThan(rotIdx)
  })
})

// ---------------------------------------------------------------------------
// Artifact stat aggregation edge cases
// ---------------------------------------------------------------------------
describe('artifact stat aggregation', () => {
  it('sums the same stat key across multiple artifacts on sub line', () => {
    // Two artifacts each with cr substat 6.6%
    const artifacts: GOODArtifact[] = [
      {
        setKey: 'GladiatorsFinale',
        slotKey: 'flower',
        level: 20,
        rarity: 5,
        mainStatKey: 'hp',
        location: 'Xiangling',
        lock: false,
        substats: [{ key: 'critRate_', value: 6.6 }],
      },
      {
        setKey: 'GladiatorsFinale',
        slotKey: 'plume',
        level: 20,
        rarity: 5,
        mainStatKey: 'atk',
        location: 'Xiangling',
        lock: false,
        substats: [{ key: 'critRate_', value: 6.6 }],
      },
    ]
    const char: TeamCharacterData = {
      key: 'Xiangling',
      element: 'pyro',
      rarity: 4,
      level: 90,
      constellation: 6,
      ascension: 6,
      talent: { auto: 1, skill: 10, burst: 13 },
      weapon: { key: 'TheCatch', level: 90, ascension: 6, refinement: 5 },
      artifacts,
      avatarUrl: '',
    }
    const result = generateCharacterConfig(char)
    const subLine = result.split('\n').find((l) => l.includes('# sub'))!
    const match = subLine.match(/cr=([\d.]+)/)
    expect(match).not.toBeNull()
    const cr = parseFloat(match![1]!)
    expect(cr).toBeCloseTo(0.132, 3) // 0.066 + 0.066
  })

  it('handles artifacts with no substats (no crash)', () => {
    const char = makeBennett()
    char.artifacts = char.artifacts.map((a) => ({ ...a, substats: [] }))
    const result = generateCharacterConfig(char)
    // Main stats still present
    expect(result).toContain('hp=4780')
    expect(result).toContain('atk=311')
  })

  it('maps electro_dmg_ to electro%=0.466', () => {
    const artifacts: GOODArtifact[] = [
      {
        setKey: 'ThunderingFury',
        slotKey: 'goblet',
        level: 20,
        rarity: 5,
        mainStatKey: 'electro_dmg_',
        location: 'Fischl',
        lock: false,
        substats: [],
      },
    ]
    const char: TeamCharacterData = {
      key: 'Fischl',
      element: 'electro',
      rarity: 4,
      level: 90,
      constellation: 6,
      ascension: 6,
      talent: { auto: 1, skill: 10, burst: 10 },
      weapon: { key: 'Stringless', level: 90, ascension: 6, refinement: 5 },
      artifacts,
      avatarUrl: '',
    }
    const result = generateCharacterConfig(char)
    expect(result).toContain('electro%=0.466')
  })

  it('outputs main stats in canonical order', () => {
    const result = generateCharacterConfig(makeBennett())
    const mainLine = result.split('\n').find((l) => l.includes('# main'))!
    const keys = [...mainLine.matchAll(/([\w%]+)=/g)].map((m) => m[1])
    // Bennett main stats: hp (flower), atk (plume), cr (circlet), er (sands), pyro% (goblet)
    expect(keys).toEqual(['hp', 'atk', 'cr', 'er', 'pyro%'])
  })

  it('outputs sub stats in canonical order', () => {
    const result = generateCharacterConfig(makeBennett())
    const subLine = result.split('\n').find((l) => l.includes('# sub'))!
    const keys = [...subLine.matchAll(/([\w%]+)=/g)].map((m) => m[1])
    // Bennett sub stats: hp% (plume sub), cr (flower sub), cd (flower sub)
    expect(keys).toEqual(['hp%', 'cr', 'cd'])
  })

  it('maps physical_dmg_ to phys%=0.583', () => {
    const artifacts: GOODArtifact[] = [
      {
        setKey: 'PaleFlame',
        slotKey: 'goblet',
        level: 20,
        rarity: 5,
        mainStatKey: 'physical_dmg_',
        location: 'Eula',
        lock: false,
        substats: [],
      },
    ]
    const char: TeamCharacterData = {
      key: 'Eula',
      element: 'cryo',
      rarity: 5,
      level: 90,
      constellation: 0,
      ascension: 6,
      talent: { auto: 10, skill: 10, burst: 10 },
      weapon: { key: 'SongOfBrokenPines', level: 90, ascension: 6, refinement: 1 },
      artifacts,
      avatarUrl: '',
    }
    const result = generateCharacterConfig(char)
    expect(result).toContain('phys%=0.583')
  })
})

// ---------------------------------------------------------------------------
// generateFullConfig with RotationStep[] + EnemyConfig
// ---------------------------------------------------------------------------

function step(
  charKey: string,
  action: string,
  params: Record<string, number | boolean> = {},
): RotationStep {
  return {
    id: `${charKey}-${action}`,
    characterKey: charKey,
    action: action as GcsimAction,
    params,
  }
}

describe('generateFullConfig with RotationStep[] + EnemyConfig', () => {
  it('generates target line from EnemyConfig', () => {
    const enemy: EnemyConfig = { ...DEFAULT_ENEMY_CONFIG, level: 95, resistance: { pyro: 0.1 } }
    const result = generateFullConfig([makeBennett()], [step('Bennett', 'skill')], enemy, 'bennett')
    expect(result).toContain('target lvl=95')
    expect(result).toContain('resist=0.1')
    expect(result).toContain('hp=100000000')
  })

  it('includes position and radius from EnemyConfig', () => {
    const enemy: EnemyConfig = { ...DEFAULT_ENEMY_CONFIG, position: { x: 1, y: 3 }, radius: 5 }
    const result = generateFullConfig([makeBennett()], [step('Bennett', 'skill')], enemy, 'bennett')
    expect(result).toContain('pos=1,3')
    expect(result).toContain('radius=5')
  })

  it('serializes rotation steps without while loop', () => {
    const steps = [step('Bennett', 'skill'), step('Bennett', 'burst')]
    const result = generateFullConfig([makeBennett()], steps, DEFAULT_ENEMY_CONFIG, 'bennett')
    expect(result).not.toContain('while 1 {')
    expect(result).toContain('bennett skill;')
    expect(result).toContain('bennett burst;')
  })

  it('includes active char line', () => {
    const result = generateFullConfig(
      [makeBennett()],
      [step('Bennett', 'skill')],
      DEFAULT_ENEMY_CONFIG,
      'bennett',
    )
    expect(result).toContain('active bennett;')
  })

  it('applies immunity overrides as high resist', () => {
    const enemy: EnemyConfig = { ...DEFAULT_ENEMY_CONFIG, immunityOverrides: { pyro: true } }
    const result = generateFullConfig([makeBennett()], [step('Bennett', 'skill')], enemy, 'bennett')
    expect(result).toContain('pyro=10')
  })

  it('does not emit freeze_resist when frozen=true (default)', () => {
    const result = generateFullConfig(
      [makeBennett()],
      [step('Bennett', 'skill')],
      DEFAULT_ENEMY_CONFIG,
      'bennett',
    )
    expect(result).not.toContain('freeze_resist')
  })

  it('emits freeze_resist=1 when frozen=false', () => {
    const enemy: EnemyConfig = { ...DEFAULT_ENEMY_CONFIG, frozen: false }
    const result = generateFullConfig([makeBennett()], [step('Bennett', 'skill')], enemy, 'bennett')
    expect(result).toContain('freeze_resist=1')
  })

  it('emits per-element resistance overrides', () => {
    const enemy: EnemyConfig = {
      ...DEFAULT_ENEMY_CONFIG,
      resistance: { pyro: 0.1, cryo: 0.7 },
    }
    const result = generateFullConfig([makeBennett()], [step('Bennett', 'skill')], enemy, 'bennett')
    expect(result).toContain('resist=0.1')
    expect(result).toContain('cryo=0.6')
    expect(result).not.toContain('pyro=')
  })

  it('passes weapon params to character config', () => {
    const char = makeBennett()
    char.weapon = { key: 'SerpentSpine', level: 90, ascension: 6, refinement: 5 }
    const weaponParams = { Bennett: { stacks: 5 } }
    const result = generateFullConfig(
      [char],
      [step('Bennett', 'skill')],
      DEFAULT_ENEMY_CONFIG,
      'bennett',
      undefined,
      weaponParams,
    )
    expect(result).toContain('+params=[stacks=5]')
  })

  it('omits active line and rotation loop when rotation is empty', () => {
    const result = generateFullConfig([makeBennett()], [], DEFAULT_ENEMY_CONFIG, '')
    // Team config still present
    expect(result).toContain('bennett char')
    expect(result).toContain('bennett add weapon')
    expect(result).toContain('target lvl=')
    // No active, no for loop, no rotation actions
    expect(result).not.toContain('active')
    expect(result).not.toContain('for let i')
    expect(result).not.toContain('bennett skill')
  })
})

// ---------------------------------------------------------------------------
// Weapon params
// ---------------------------------------------------------------------------
describe('weapon params', () => {
  it('appends +params= when non-default values present', () => {
    const char = makeBennett()
    char.weapon = { key: 'SerpentSpine', level: 90, ascension: 6, refinement: 5 }
    const result = generateCharacterConfig(char, { stacks: 3 })
    expect(result).toContain('+params=[stacks=3]')
    expect(result).toContain('weapon="serpentspine"')
  })

  it('omits +params= when values match defaults', () => {
    const char = makeBennett()
    char.weapon = { key: 'SerpentSpine', level: 90, ascension: 6, refinement: 5 }
    const result = generateCharacterConfig(char, { stacks: 0 })
    expect(result).not.toContain('+params=')
  })

  it('omits +params= when no params provided', () => {
    const char = makeBennett()
    char.weapon = { key: 'SerpentSpine', level: 90, ascension: 6, refinement: 5 }
    const result = generateCharacterConfig(char)
    expect(result).not.toContain('+params=')
  })

  it('omits +params= for weapons without param defs', () => {
    const result = generateCharacterConfig(makeBennett(), { stacks: 5 })
    // AquilaFavonia has no params in gcsim
    expect(result).not.toContain('+params=')
  })

  it('formats params before semicolon', () => {
    const char = makeBennett()
    char.weapon = { key: 'SkywardAtlas', level: 90, ascension: 6, refinement: 1 }
    const result = generateCharacterConfig(char, { travel: 5 })
    expect(result).toContain('+params=[travel=5];')
  })
})

// ---------------------------------------------------------------------------
// verdantDew
// ---------------------------------------------------------------------------
describe('verdantDew', () => {
  it('emits set_starting_verdant_dew when verdantDew > 0', () => {
    const team = [makeBennett()]
    const rotation: RotationStep[] = [
      { id: '1', characterKey: 'Bennett', action: 'skill' as GcsimAction, params: {} },
    ]
    const opts = { ...DEFAULT_SIM_OPTIONS, verdantDew: 2 }
    const config = generateFullConfig(team, rotation, DEFAULT_ENEMY_CONFIG, 'bennett', opts)
    expect(config).toContain('set_starting_verdant_dew(2);')
  })

  it('omits set_starting_verdant_dew when verdantDew is 0', () => {
    const team = [makeBennett()]
    const rotation: RotationStep[] = [
      { id: '1', characterKey: 'Bennett', action: 'skill' as GcsimAction, params: {} },
    ]
    const opts = { ...DEFAULT_SIM_OPTIONS, verdantDew: 0 }
    const config = generateFullConfig(team, rotation, DEFAULT_ENEMY_CONFIG, 'bennett', opts)
    expect(config).not.toContain('set_starting_verdant_dew')
  })
})

// ---------------------------------------------------------------------------
// generateFullConfig with conditions
// ---------------------------------------------------------------------------

function makeChar(key: string): TeamCharacterData {
  const b = makeBennett()
  return { ...b, key }
}

describe('generateFullConfig with conditions', () => {
  it('generates if/else inside for loop', () => {
    const cond: ConditionBlock = {
      id: 'cond1',
      conditionType: 'skill_ready',
      characterKey: 'KaedeharaKazuha',
      ifSteps: [step('KaedeharaKazuha', 'skill')],
      elseSteps: [step('KaedeharaKazuha', 'attack', { count: 3 })],
    }
    const entries: RotationEntry[] = [step('Bennett', 'burst'), cond]
    const team = [makeChar('Bennett'), makeChar('KaedeharaKazuha')]
    const opts = { ...DEFAULT_SIM_OPTIONS, cycles: 2 }
    const config = generateFullConfig(team, entries, DEFAULT_ENEMY_CONFIG, 'bennett', opts)
    expect(config).toContain('for let i = 0; i < 2')
    expect(config).toContain('  bennett burst;')
    expect(config).toContain('  if .kazuha.skill.ready {')
    expect(config).toContain('    kazuha skill;')
    expect(config).toContain('  } else {')
    expect(config).toContain('    kazuha attack:3;')
    expect(config).toContain('  }')
  })

  it('omits else when elseSteps empty', () => {
    const cond: ConditionBlock = {
      id: 'cond1',
      conditionType: 'is_even',
      ifSteps: [step('Bennett', 'skill')],
      elseSteps: [],
    }
    const entries: RotationEntry[] = [cond]
    const team = [makeChar('Bennett')]
    const opts = { ...DEFAULT_SIM_OPTIONS, cycles: 3 }
    const config = generateFullConfig(team, entries, DEFAULT_ENEMY_CONFIG, 'bennett', opts)
    expect(config).toContain('if i % 2 == 0 {')
    expect(config).not.toContain('else')
  })

  it('verdantDew + condition together', () => {
    const cond: ConditionBlock = {
      id: 'cond1',
      conditionType: 'burst_ready',
      characterKey: 'Bennett',
      ifSteps: [step('Bennett', 'burst')],
      elseSteps: [],
    }
    const entries: RotationEntry[] = [cond]
    const team = [makeChar('Bennett')]
    const opts = { ...DEFAULT_SIM_OPTIONS, verdantDew: 3 }
    const config = generateFullConfig(team, entries, DEFAULT_ENEMY_CONFIG, 'bennett', opts)
    expect(config).toContain('set_starting_verdant_dew(3);')
    expect(config).toContain('if .bennett.burst.ready {')
  })
})

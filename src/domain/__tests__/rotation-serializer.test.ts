import { describe, expect, it } from 'vitest'
import type {
  ConditionBlock,
  GcsimAction,
  PresetEntryItem,
  RotationEntry,
  RotationStep,
} from '../rotation'
import {
  findFirstStep,
  formatConditionExpr,
  getActionParamDefs,
  isConditionBlock,
  presetItemsToRotation,
  rotationToPresetItems,
  serializeRotation,
} from '../rotation'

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

function condBlock(
  conditionType: 'always' | 'never' | 'skill_ready' | 'burst_ready' | 'is_even',
  ifSteps: RotationStep[],
  elseSteps: RotationStep[] = [],
  characterKey?: string,
): ConditionBlock {
  const block: ConditionBlock = {
    id: `cond_${conditionType}`,
    conditionType,
    ifSteps,
    elseSteps,
  }
  if (characterKey !== undefined) {
    block.characterKey = characterKey
  }
  return block
}

describe('serializeRotation', () => {
  it('serializes a single action', () => {
    expect(serializeRotation([step('KaedeharaKazuha', 'skill')])).toBe('kazuha skill;')
  })

  it('serializes multiple actions', () => {
    const steps = [step('KaedeharaKazuha', 'skill'), step('KaedeharaKazuha', 'burst')]
    expect(serializeRotation(steps)).toBe('kazuha skill;\nkazuha burst;')
  })

  it('count uses colon notation: attack:3', () => {
    const steps = [step('Mavuika', 'attack', { count: 3 })]
    expect(serializeRotation(steps)).toBe('mavuika attack:3;')
  })

  it('count=1 is omitted (default)', () => {
    expect(serializeRotation([step('Mavuika', 'attack', { count: 1 })])).toBe('mavuika attack;')
  })

  it('boolean params use bracket notation: skill[hold=1]', () => {
    expect(serializeRotation([step('RaidenShogun', 'skill', { hold: true })])).toBe(
      'raiden skill[hold=1];',
    )
  })

  it('false boolean params omitted', () => {
    expect(serializeRotation([step('RaidenShogun', 'skill', { hold: false })])).toBe(
      'raiden skill;',
    )
  })

  it('count + other params combine: aim[weakspot=1]:2 (params before repeater)', () => {
    const steps = [step('Chasca', 'aim', { count: 2, weakspot: true })]
    expect(serializeRotation(steps)).toBe('chasca aim[weakspot=1]:2;')
  })

  it('multiple bracket params', () => {
    const steps = [step('Chasca', 'aim', { weakspot: true, bullets: 5 })]
    const result = serializeRotation(steps)
    expect(result).toContain('aim[')
    expect(result).toContain('weakspot=1')
    expect(result).toContain('bullets=5')
  })

  it('returns empty string for empty steps', () => {
    expect(serializeRotation([])).toBe('')
  })

  it('applies charKeyToGcsim overrides', () => {
    expect(serializeRotation([step('HuTao', 'charge')])).toBe('hutao charge;')
  })

  it('different characters across steps', () => {
    const steps = [step('KaedeharaKazuha', 'skill'), step('Mavuika', 'attack', { count: 3 })]
    expect(serializeRotation(steps)).toBe('kazuha skill;\nmavuika attack:3;')
  })

  describe('standalone actions', () => {
    it('serializes wait with custom frame count', () => {
      const s = step('Bennett', 'wait', { count: 30 })
      expect(serializeRotation([s])).toBe('wait(30);')
    })

    it('defaults wait to 60 frames when count missing', () => {
      const s = step('Bennett', 'wait')
      expect(serializeRotation([s])).toBe('wait(60);')
    })

    it('defaults wait to 60 when count is non-numeric', () => {
      // boolean count defends against UI param-shape drift
      const s = step('Bennett', 'wait', { count: true })
      expect(serializeRotation([s])).toBe('wait(60);')
    })

    it('wait omits character prefix even when characterKey is set', () => {
      const s = step('KaedeharaKazuha', 'wait', { count: 90 })
      expect(serializeRotation([s])).toBe('wait(90);')
    })
  })

  describe('pick_up_crystallize', () => {
    it('uses element index 0 (pyro) by default', () => {
      const s = step('Bennett', 'pick_up_crystallize')
      expect(serializeRotation([s])).toBe('pick_up_crystallize("pyro");')
    })

    it('serializes hydro (index 1)', () => {
      const s = step('Bennett', 'pick_up_crystallize', { element: 1 })
      expect(serializeRotation([s])).toBe('pick_up_crystallize("hydro");')
    })

    it('serializes cryo (index 2)', () => {
      const s = step('Bennett', 'pick_up_crystallize', { element: 2 })
      expect(serializeRotation([s])).toBe('pick_up_crystallize("cryo");')
    })

    it('serializes electro (index 3)', () => {
      const s = step('Bennett', 'pick_up_crystallize', { element: 3 })
      expect(serializeRotation([s])).toBe('pick_up_crystallize("electro");')
    })

    it('serializes any (index 4)', () => {
      const s = step('Bennett', 'pick_up_crystallize', { element: 4 })
      expect(serializeRotation([s])).toBe('pick_up_crystallize("any");')
    })

    it('falls back to "any" for out-of-range element index', () => {
      const s = step('Bennett', 'pick_up_crystallize', { element: 99 })
      expect(serializeRotation([s])).toBe('pick_up_crystallize("any");')
    })

    it('falls back to pyro for non-numeric element param', () => {
      const s = step('Bennett', 'pick_up_crystallize', { element: false })
      expect(serializeRotation([s])).toBe('pick_up_crystallize("pyro");')
    })
  })
})

describe('getActionParamDefs', () => {
  it('returns UI-only params for attack (no charKey)', () => {
    const defs = getActionParamDefs('attack')
    expect(defs).toHaveLength(1)
    expect(defs[0]!.key).toBe('count')
  })

  it('returns UI-only params for wait', () => {
    const defs = getActionParamDefs('wait')
    expect(defs).toHaveLength(1)
    expect(defs[0]!.key).toBe('count')
    expect(defs[0]!.label).toBe('Frames')
  })

  it('returns empty array for burst without charKey', () => {
    expect(getActionParamDefs('burst')).toHaveLength(0)
  })

  it('returns UI + gcsim params for Bennett skill', () => {
    const defs = getActionParamDefs('skill', 'Bennett')
    const keys = defs.map((d) => d.key)
    expect(keys).toContain('hold')
  })

  it('Bennett hold param is number type (override)', () => {
    const defs = getActionParamDefs('skill', 'Bennett')
    const hold = defs.find((d) => d.key === 'hold')
    expect(hold?.type).toBe('number')
    expect(hold?.label).toContain('level')
  })

  it('returns UI params only for character with no gcsim params for action', () => {
    const defs = getActionParamDefs('attack', 'Bennett')
    expect(defs.some((d) => d.key === 'count')).toBe(true)
  })
})

describe('isConditionBlock', () => {
  it('returns true for ConditionBlock', () => {
    expect(isConditionBlock(condBlock('is_even', []))).toBe(true)
  })

  it('returns false for RotationStep', () => {
    expect(isConditionBlock(step('Bennett', 'skill'))).toBe(false)
  })
})

describe('findFirstStep', () => {
  it('returns undefined for empty rotation', () => {
    expect(findFirstStep([])).toBeUndefined()
  })

  it('returns the first top-level step', () => {
    const s = step('Bennett', 'skill')
    expect(findFirstStep([s, step('Xiangling', 'burst')])).toBe(s)
  })

  it('descends into a leading condition block to find the first step', () => {
    const inner = step('Bennett', 'skill')
    const cond = condBlock('always', [inner])
    expect(findFirstStep([cond, step('Xiangling', 'burst')])).toBe(inner)
  })

  it('falls back to elseSteps when ifSteps is empty', () => {
    const inner = step('Bennett', 'skill')
    const cond = condBlock('always', [], [inner])
    expect(findFirstStep([cond])).toBe(inner)
  })

  it('regression: rotation containing only nested steps still resolves', () => {
    const inner = step('Bennett', 'skill')
    const cond = condBlock('always', [inner])
    expect(findFirstStep([cond])?.characterKey).toBe('Bennett')
  })
})

describe('formatConditionExpr', () => {
  it('formats always as true', () => {
    expect(formatConditionExpr(condBlock('always', []))).toBe('true')
  })

  it('formats never as false', () => {
    expect(formatConditionExpr(condBlock('never', []))).toBe('false')
  })

  it('formats skill_ready', () => {
    expect(formatConditionExpr(condBlock('skill_ready', [], [], 'KaedeharaKazuha'))).toBe(
      '.kazuha.skill.ready',
    )
  })

  it('formats burst_ready', () => {
    expect(formatConditionExpr(condBlock('burst_ready', [], [], 'Bennett'))).toBe(
      '.bennett.burst.ready',
    )
  })

  it('formats is_even', () => {
    expect(formatConditionExpr(condBlock('is_even', []))).toBe('i % 2 == 0')
  })
})

describe('serializeRotation with conditions', () => {
  it('serializes if block with actions', () => {
    const cond = condBlock(
      'skill_ready',
      [step('KaedeharaKazuha', 'skill'), step('KaedeharaKazuha', 'attack', { count: 3 })],
      [step('KaedeharaKazuha', 'attack', { count: 5 })],
      'KaedeharaKazuha',
    )
    const result = serializeRotation([cond])
    expect(result).toBe(
      'if .kazuha.skill.ready {\n  kazuha skill;\n  kazuha attack:3;\n} else {\n  kazuha attack:5;\n}',
    )
  })

  it('omits else block when elseSteps is empty', () => {
    const cond = condBlock('is_even', [step('Bennett', 'skill')], [])
    const result = serializeRotation([cond])
    expect(result).toBe('if i % 2 == 0 {\n  bennett skill;\n}')
  })

  it('mixes regular steps and conditions', () => {
    const entries = [
      step('Bennett', 'burst'),
      condBlock('is_even', [step('Bennett', 'skill')], []),
      step('Bennett', 'attack', { count: 3 }),
    ]
    const result = serializeRotation(entries)
    expect(result).toBe('bennett burst;\nif i % 2 == 0 {\n  bennett skill;\n}\nbennett attack:3;')
  })

  it('serializes always condition', () => {
    const cond = condBlock('always', [step('Bennett', 'skill')], [])
    expect(serializeRotation([cond])).toBe('if true {\n  bennett skill;\n}')
  })

  it('serializes never condition with else', () => {
    const cond = condBlock('never', [step('Bennett', 'skill')], [step('Bennett', 'burst')])
    expect(serializeRotation([cond])).toBe(
      'if false {\n  bennett skill;\n} else {\n  bennett burst;\n}',
    )
  })
})

describe('presetItemsToRotation', () => {
  let counter = 0
  const gen = () => `id_${++counter}`
  beforeEach(() => {
    counter = 0
  })

  it('converts flat items', () => {
    const items: PresetEntryItem[] = [
      { action: 'skill' },
      { action: 'burst', params: { hold: true } },
    ]
    const result = presetItemsToRotation(items, 'Nahida', gen)
    expect(result).toEqual([
      { id: 'id_1', characterKey: 'Nahida', action: 'skill', params: {} },
      { id: 'id_2', characterKey: 'Nahida', action: 'burst', params: { hold: true } },
    ])
  })

  it('preserves nested condition blocks', () => {
    const items: PresetEntryItem[] = [
      {
        conditionType: 'skill_ready',
        ifSteps: [{ action: 'skill' }],
        elseSteps: [{ action: 'attack', params: { count: 2 } }],
      },
    ]
    const result = presetItemsToRotation(items, 'Nahida', gen)
    expect(result).toMatchObject([
      {
        id: 'id_1',
        conditionType: 'skill_ready',
        characterKey: 'Nahida',
        ifSteps: [{ id: 'id_2', characterKey: 'Nahida', action: 'skill' }],
        elseSteps: [{ id: 'id_3', characterKey: 'Nahida', action: 'attack', params: { count: 2 } }],
      },
    ])
  })
})

describe('rotationToPresetItems', () => {
  it('strips ids and characterKeys', () => {
    const entries: RotationEntry[] = [
      { id: 'x', characterKey: 'Nahida', action: 'skill', params: {} },
      { id: 'y', characterKey: 'Nahida', action: 'burst', params: { hold: true } },
    ]
    expect(rotationToPresetItems(entries)).toEqual([
      { action: 'skill' },
      { action: 'burst', params: { hold: true } },
    ])
  })

  it('round-trips through presetItemsToRotation', () => {
    const items: PresetEntryItem[] = [
      { action: 'skill' },
      {
        conditionType: 'skill_ready',
        ifSteps: [{ action: 'attack', params: { count: 3 } }],
        elseSteps: [],
      },
    ]
    let counter = 0
    const gen = () => `id_${++counter}`
    const rotation = presetItemsToRotation(items, 'Nahida', gen)
    const back = rotationToPresetItems(rotation)
    expect(back).toEqual(items)
  })
})

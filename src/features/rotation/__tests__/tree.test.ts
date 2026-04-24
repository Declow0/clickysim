import { describe, expect, it } from 'vitest'
import type { ConditionBlock, RotationEntry, RotationStep } from '@/domain/rotation'
import {
  collectById,
  containsId,
  filterDeep,
  findConditionById,
  findParentContext,
  findStepById,
  mapDeep,
  replaceCondition,
} from '@/features/rotation/tree'

function step(id: string): RotationStep {
  return { id, characterKey: 'Nahida', action: 'skill', params: {} }
}

function cond(id: string, ifs: RotationEntry[] = [], els: RotationEntry[] = []): ConditionBlock {
  return { id, conditionType: 'always', ifSteps: ifs, elseSteps: els }
}

describe('tree.filterDeep', () => {
  it('removes matching entries at all depths', () => {
    const tree: RotationEntry[] = [
      step('a'),
      cond('c1', [step('b'), cond('c2', [step('remove')])], [step('remove'), step('keep')]),
    ]
    const filtered = filterDeep(tree, (e) => e.id !== 'remove')
    expect(filtered).toEqual([step('a'), cond('c1', [step('b'), cond('c2', [])], [step('keep')])])
  })
})

describe('tree.mapDeep', () => {
  it('applies fn to every entry (preserves structure)', () => {
    const tree: RotationEntry[] = [step('a'), cond('c1', [step('b')])]
    const mapped = mapDeep(tree, (e) => {
      if ('action' in e) return { ...e, characterKey: 'Zhongli' }
      return e
    })
    expect((mapped[0] as RotationStep).characterKey).toBe('Zhongli')
    expect(((mapped[1] as ConditionBlock).ifSteps[0] as RotationStep).characterKey).toBe('Zhongli')
  })
})

describe('tree.findParentContext', () => {
  it('finds parent in ifSteps', () => {
    const tree: RotationEntry[] = [cond('c1', [cond('c2')])]
    expect(findParentContext(tree, 'c2')).toEqual({ type: 'then', condId: 'c1' })
  })

  it('finds parent in elseSteps', () => {
    const tree: RotationEntry[] = [cond('c1', [], [cond('c2')])]
    expect(findParentContext(tree, 'c2')).toEqual({ type: 'else', condId: 'c1' })
  })

  it('returns null for top-level ids', () => {
    expect(findParentContext([cond('c1')], 'c1')).toBeNull()
  })
})

describe('tree.collectById', () => {
  it('gathers entries from any depth, preserving order', () => {
    const tree: RotationEntry[] = [step('a'), cond('c1', [step('b'), step('c')])]
    const ids = new Set(['a', 'c'])
    const result = collectById(tree, ids)
    expect(result.map((e) => e.id)).toEqual(['a', 'c'])
  })
})

describe('tree.replaceCondition', () => {
  it('updates matching condition at any depth', () => {
    const tree: RotationEntry[] = [cond('c1', [cond('c2')])]
    const updated = replaceCondition(tree, 'c2', (c) => ({ ...c, conditionType: 'never' }))
    const c2 = (updated[0] as ConditionBlock).ifSteps[0] as ConditionBlock
    expect(c2.conditionType).toBe('never')
  })
})

describe('tree.containsId', () => {
  it('finds id at any depth', () => {
    const tree: RotationEntry[] = [cond('c1', [step('deep')])]
    expect(containsId(tree, 'deep')).toBe(true)
    expect(containsId(tree, 'missing')).toBe(false)
  })
})

describe('tree.findStepById', () => {
  it('returns the step', () => {
    const tree: RotationEntry[] = [cond('c1', [step('target')])]
    expect(findStepById(tree, 'target')?.id).toBe('target')
  })

  it('returns null when id matches a condition (not a step)', () => {
    const tree: RotationEntry[] = [cond('c1')]
    expect(findStepById(tree, 'c1')).toBeNull()
  })
})

describe('tree.findConditionById', () => {
  it('returns the condition at any depth', () => {
    const tree: RotationEntry[] = [cond('c1', [cond('c2')])]
    expect(findConditionById(tree, 'c2')?.id).toBe('c2')
  })
})

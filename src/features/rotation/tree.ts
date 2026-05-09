import type { ConditionBlock, RotationEntry, RotationStep } from '@/domain/rotation'
import { isConditionBlock } from '@/domain/rotation'

export type InsertionContext =
  | { type: 'top' }
  | { type: 'then'; condId: string }
  | { type: 'else'; condId: string }

export type MoveTarget =
  | { scope: 'top'; index: number }
  | { scope: 'cond'; condId: string; field: 'ifSteps' | 'elseSteps'; index: number }

/** Recursively filter entries at all depths. */
export function filterDeep(
  entries: RotationEntry[],
  predicate: (entry: RotationEntry) => boolean,
): RotationEntry[] {
  return entries.filter(predicate).map((e) => {
    if (!isConditionBlock(e)) return e
    return {
      ...e,
      ifSteps: filterDeep(e.ifSteps, predicate),
      elseSteps: filterDeep(e.elseSteps, predicate),
    }
  })
}

/** Recursively map entries at all depths. */
export function mapDeep(
  entries: RotationEntry[],
  fn: (entry: RotationEntry) => RotationEntry,
): RotationEntry[] {
  return entries.map((e) => {
    const mapped = fn(e)
    if (!isConditionBlock(mapped)) return mapped
    return {
      ...mapped,
      ifSteps: mapDeep(mapped.ifSteps, fn),
      elseSteps: mapDeep(mapped.elseSteps, fn),
    }
  })
}

/** Find the parent insertion context for a nested condition. */
export function findParentContext(
  entries: RotationEntry[],
  childCondId: string,
): InsertionContext | null {
  for (const entry of entries) {
    if (!isConditionBlock(entry)) continue
    if (entry.ifSteps.some((e) => e.id === childCondId)) {
      return { type: 'then', condId: entry.id }
    }
    if (entry.elseSteps.some((e) => e.id === childCondId)) {
      return { type: 'else', condId: entry.id }
    }
    const inIf = findParentContext(entry.ifSteps, childCondId)
    if (inIf) return inIf
    const inElse = findParentContext(entry.elseSteps, childCondId)
    if (inElse) return inElse
  }
  return null
}

/** Collect entries by IDs from any depth. */
export function collectById(entries: RotationEntry[], ids: Set<string>): RotationEntry[] {
  const result: RotationEntry[] = []
  for (const entry of entries) {
    if (ids.has(entry.id)) result.push(entry)
    if (isConditionBlock(entry)) {
      result.push(...collectById(entry.ifSteps, ids))
      result.push(...collectById(entry.elseSteps, ids))
    }
  }
  return result
}

/** Replace a ConditionBlock by id at any depth. */
export function replaceCondition(
  entries: RotationEntry[],
  condId: string,
  updater: (cond: ConditionBlock) => ConditionBlock,
): RotationEntry[] {
  return mapDeep(entries, (e) => (isConditionBlock(e) && e.id === condId ? updater(e) : e))
}

/** Check if an entry with the given id exists anywhere in the tree. */
export function containsId(entries: RotationEntry[], id: string): boolean {
  for (const entry of entries) {
    if (entry.id === id) return true
    if (isConditionBlock(entry)) {
      if (containsId(entry.ifSteps, id) || containsId(entry.elseSteps, id)) return true
    }
  }
  return false
}

/** Find a step by id at any depth. Returns null if id matches a condition or nothing. */
export function findStepById(entries: RotationEntry[], id: string): RotationStep | null {
  for (const entry of entries) {
    if (!isConditionBlock(entry)) {
      if (entry.id === id) return entry
    } else {
      const inIf = findStepById(entry.ifSteps, id)
      if (inIf) return inIf
      const inElse = findStepById(entry.elseSteps, id)
      if (inElse) return inElse
    }
  }
  return null
}

/** Find a condition by id at any depth. */
export function findConditionById(entries: RotationEntry[], id: string): ConditionBlock | null {
  for (const entry of entries) {
    if (!isConditionBlock(entry)) continue
    if (entry.id === id) return entry
    const inIf = findConditionById(entry.ifSteps, id)
    if (inIf) return inIf
    const inElse = findConditionById(entry.elseSteps, id)
    if (inElse) return inElse
  }
  return null
}

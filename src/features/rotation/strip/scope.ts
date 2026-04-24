import type { ConditionBlock, RotationEntry } from '@/domain/rotation'
import { isConditionBlock } from '@/domain/rotation'
import type { MoveTarget } from '../tree'

export type EntryScope =
  | { scope: 'top' }
  | { scope: 'cond'; condId: string; field: 'ifSteps' | 'elseSteps' }

export function scopeEq(a: EntryScope, b: EntryScope): boolean {
  if (a.scope === 'top') return b.scope === 'top'
  if (b.scope === 'top') return false
  return a.condId === b.condId && a.field === b.field
}

function findCondBlock(entries: RotationEntry[], condId: string): ConditionBlock | null {
  for (const e of entries) {
    if (!isConditionBlock(e)) continue
    if (e.id === condId) return e
    const inIf = findCondBlock(e.ifSteps, condId)
    if (inIf) return inIf
    const inElse = findCondBlock(e.elseSteps, condId)
    if (inElse) return inElse
  }
  return null
}

export function getEntries(steps: RotationEntry[], scope: EntryScope): RotationEntry[] {
  if (scope.scope === 'top') return steps
  const cond = findCondBlock(steps, scope.condId)
  if (!cond) return []
  return scope.field === 'ifSteps' ? cond.ifSteps : cond.elseSteps
}

export function toMoveTarget(scope: EntryScope, index: number): MoveTarget {
  if (scope.scope === 'top') return { scope: 'top', index }
  return { scope: 'cond', condId: scope.condId, field: scope.field, index }
}

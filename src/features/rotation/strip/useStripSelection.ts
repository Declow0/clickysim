import { useCallback, useMemo, useRef, useState } from 'preact/hooks'
import type { RotationEntry } from '@/domain/rotation'
import { type EntryScope, getEntries, scopeEq } from './scope'

interface UseStripSelectionOptions {
  steps: RotationEntry[]
  selectable: boolean
}

export function useStripSelection({ steps, selectable }: UseStripSelectionOptions) {
  const [selScope, setSelScope] = useState<EntryScope | null>(null)
  const [selRange, setSelRange] = useState<[number, number] | null>(null)

  const selectedIds = useMemo(() => {
    if (!selScope || !selRange) return new Set<string>()
    const entries = getEntries(steps, selScope)
    const lo = Math.min(selRange[0], selRange[1])
    const hi = Math.max(selRange[0], selRange[1])
    const ids = new Set<string>()
    for (let i = lo; i <= hi; i++) {
      const e = entries[i]
      if (e) ids.add(e.id)
    }
    return ids
  }, [selScope, selRange, steps])

  const hasSelection = selectedIds.size > 0

  const lastSelectedId = useMemo(() => {
    if (!selScope || !selRange) return null
    const entries = getEntries(steps, selScope)
    const maxIdx = Math.max(selRange[0], selRange[1])
    return entries[maxIdx]?.id ?? null
  }, [selScope, selRange, steps])

  // Sweep refs — avoid stale closures during mouse-drag selection
  const selScopeRef = useRef<EntryScope | null>(null)
  const selStartRef = useRef<number | null>(null)
  const selectingRef = useRef(false)
  const justSelectedRef = useRef(false)
  const didDragSelect = useRef(false)
  const selectedIdsRef = useRef(selectedIds)
  selectedIdsRef.current = selectedIds

  const clearSelection = useCallback(() => {
    setSelScope(null)
    setSelRange(null)
    selScopeRef.current = null
    selStartRef.current = null
  }, [])

  const handleBlockMouseDown = useCallback(
    (scope: EntryScope, index: number, e: MouseEvent) => {
      if (!selectable || e.button !== 0) return
      if ((e.target as HTMLElement).closest('button')) return
      e.stopPropagation()
      const entries = getEntries(steps, scope)
      const entry = entries[index]
      if (entry && selectedIdsRef.current.has(entry.id)) {
        justSelectedRef.current = false
        return
      }
      e.preventDefault()
      selectingRef.current = true
      justSelectedRef.current = true
      didDragSelect.current = false
      selScopeRef.current = scope
      selStartRef.current = index
      setSelScope(scope)
      setSelRange([index, index])
    },
    [selectable, steps],
  )

  const handleBlockMouseEnter = useCallback((scope: EntryScope, index: number) => {
    if (!selectingRef.current || !selScopeRef.current || selStartRef.current === null) return
    if (!scopeEq(scope, selScopeRef.current)) return
    didDragSelect.current = true
    setSelRange([selStartRef.current, index])
  }, [])

  const handleStripMouseUp = useCallback(() => {
    selectingRef.current = false
  }, [])

  const handleBlockClick = useCallback(
    (_scope: EntryScope, _index: number, _id: string, e: MouseEvent) => {
      if (!selectable) return
      if ((e.target as HTMLElement).closest('button')) return
      e.stopPropagation()
      if (didDragSelect.current) {
        didDragSelect.current = false
        return
      }
      if (justSelectedRef.current) {
        justSelectedRef.current = false
        return
      }
      clearSelection()
    },
    [selectable, clearSelection],
  )

  return {
    selectedIds,
    hasSelection,
    lastSelectedId,
    clearSelection,
    handleBlockMouseDown,
    handleBlockMouseEnter,
    handleStripMouseUp,
    handleBlockClick,
    didDragSelectRef: didDragSelect,
  }
}

import { useCallback, useRef, useState } from 'preact/hooks'
import type { MoveTarget } from '../tree'
import { type EntryScope, scopeEq, toMoveTarget } from './scope'

type DropPos = { scope: EntryScope; index: number; side: 'before' | 'after' }

interface UseStripDragOptions {
  onMove: ((ids: string[], target: MoveTarget) => void) | undefined
  selectedIds: Set<string>
  clearSelection: () => void
}

export function useStripDrag({ onMove, selectedIds, clearSelection }: UseStripDragOptions) {
  const [dropTarget, setDropTarget] = useState<DropPos | null>(null)
  const dropRef = useRef<DropPos | null>(null)
  const dragRef = useRef<{ ids: string[] } | null>(null)

  const handleDragStart = useCallback(
    (id: string, e: DragEvent) => {
      if (selectedIds.has(id) && selectedIds.size > 1) {
        dragRef.current = { ids: Array.from(selectedIds) }
        const ghost = document.createElement('div')
        ghost.textContent = `${selectedIds.size} actions`
        ghost.style.cssText =
          'position:fixed;top:-100px;padding:4px 10px;background:#1e78c8;color:#fff;border-radius:4px;font-size:12px;font-family:inherit;white-space:nowrap;'
        document.body.appendChild(ghost)
        e.dataTransfer!.setDragImage(ghost, 0, 0)
        setTimeout(() => document.body.removeChild(ghost), 0)
      } else {
        dragRef.current = { ids: [id] }
      }
    },
    [selectedIds],
  )

  const handleDragOver = useCallback((e: DragEvent, scope: EntryScope, index: number) => {
    if (!dragRef.current) return
    if (scope.scope === 'cond') {
      const dragIds = dragRef.current.ids
      if (dragIds.includes(scope.condId)) {
        e.stopPropagation()
        return
      }
    }
    e.preventDefault()
    e.stopPropagation()
    const el = e.currentTarget as HTMLElement
    const rect = el.getBoundingClientRect()
    const midX = rect.left + rect.width / 2
    const side: 'before' | 'after' = e.clientX < midX ? 'before' : 'after'
    const pos: DropPos = { scope, index, side }
    dropRef.current = pos
    setDropTarget(pos)
  }, [])

  const handleDragOverBody = useCallback((e: DragEvent, scope: EntryScope, length: number) => {
    if (!dragRef.current) return
    if (scope.scope === 'cond') {
      const dragIds = dragRef.current.ids
      if (dragIds.includes(scope.condId)) {
        e.stopPropagation()
        return
      }
    }
    e.preventDefault()
    e.stopPropagation()
    const pos: DropPos = { scope, index: length, side: 'before' }
    dropRef.current = pos
    setDropTarget(pos)
  }, [])

  const handleDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      const dt = dropRef.current
      if (!dragRef.current || !dt || !onMove) return
      const insertIndex = dt.side === 'after' ? dt.index + 1 : dt.index
      onMove(dragRef.current.ids, toMoveTarget(dt.scope, insertIndex))
      clearSelection()
      dragRef.current = null
      dropRef.current = null
      setDropTarget(null)
    },
    [onMove, clearSelection],
  )

  const handleDragEnd = useCallback(() => {
    dragRef.current = null
    dropRef.current = null
    setDropTarget(null)
  }, [])

  const handleDragLeave = useCallback((e: DragEvent) => {
    const related = e.relatedTarget as HTMLElement | null
    if (!related || !(e.currentTarget as HTMLElement).contains(related)) {
      dropRef.current = null
      setDropTarget(null)
    }
  }, [])

  const isDropAt = useCallback(
    (scope: EntryScope, index: number, side: 'before' | 'after'): boolean => {
      return (
        dropTarget !== null &&
        scopeEq(dropTarget.scope, scope) &&
        dropTarget.index === index &&
        dropTarget.side === side
      )
    },
    [dropTarget],
  )

  const isEndDrop = useCallback(
    (condId: string, field: 'ifSteps' | 'elseSteps', length: number): boolean => {
      return (
        dropTarget !== null &&
        dropTarget.scope.scope === 'cond' &&
        dropTarget.scope.condId === condId &&
        dropTarget.scope.field === field &&
        dropTarget.index === length
      )
    },
    [dropTarget],
  )

  return {
    dropTarget,
    handleDragStart,
    handleDragOver,
    handleDragOverBody,
    handleDrop,
    handleDragEnd,
    handleDragLeave,
    isDropAt,
    isEndDrop,
  }
}

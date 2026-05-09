import type { VNode } from 'preact'
import { useCallback } from 'preact/hooks'
import type { RotationEntry } from '@/domain/rotation'
import { isConditionBlock } from '@/domain/rotation'
import type { TalentIcons } from '@/shared/ui/action-icons'
import type { InsertionContext, MoveTarget } from '../tree'
import { ConditionBlockView } from './ConditionBlockView'
import { StepBlock } from './StepBlock'
import type { StripContext } from './StripContext'
import type { EntryScope } from './scope'
import { useStripDrag } from './useStripDrag'
import { useStripSelection } from './useStripSelection'

interface ActionStripProps {
  steps: RotationEntry[]
  onRemove: (id: string) => void
  onRemoveMultiple?: (ids: string[]) => void
  onMove?: (ids: string[], target: MoveTarget) => void
  onOpenParams?: (id: string, rect: { left: number; top: number }) => void
  openParamsId?: string | null
  insertionCtx?: InsertionContext
  onOpenCondition?: (condId: string, rect: { left: number; top: number }) => void
  condOpenId?: string | null
  onEndBlock?: (condId: string) => void
  talentIcons: TalentIcons
  draggable?: boolean
  showSeparators?: boolean
  selectable?: boolean
  emptyText?: string
}

export function ActionStrip({
  steps,
  onRemove,
  onRemoveMultiple,
  onMove,
  onOpenParams,
  openParamsId = null,
  insertionCtx,
  onOpenCondition,
  condOpenId = null,
  onEndBlock,
  talentIcons,
  draggable = true,
  showSeparators = true,
  selectable = false,
  emptyText = 'Select a character and add actions',
}: ActionStripProps) {
  const sel = useStripSelection({ steps, selectable })
  const drag = useStripDrag({
    onMove,
    selectedIds: sel.selectedIds,
    clearSelection: sel.clearSelection,
  })

  const handleDeleteSelected = useCallback(() => {
    if (sel.selectedIds.size === 0) return
    const ids = Array.from(sel.selectedIds)
    if (onRemoveMultiple) onRemoveMultiple(ids)
    else for (const id of ids) onRemove(id)
    sel.clearSelection()
  }, [sel.selectedIds, sel.clearSelection, onRemoveMultiple, onRemove])

  const ctx: StripContext = {
    selectable,
    draggable,
    showSeparators,
    talentIcons,
    selectedIds: sel.selectedIds,
    hasSelection: sel.hasSelection,
    lastSelectedId: sel.lastSelectedId,
    insertionCtx,
    openParamsId,
    condOpenId,
    onRemove,
    onOpenParams,
    onOpenCondition,
    onEndBlock,
    onMove,
    handleBlockMouseDown: sel.handleBlockMouseDown,
    handleBlockMouseEnter: sel.handleBlockMouseEnter,
    handleBlockClick: sel.handleBlockClick,
    handleDragStart: drag.handleDragStart,
    handleDragEnd: drag.handleDragEnd,
    handleDragOver: drag.handleDragOver,
    handleDragOverBody: drag.handleDragOverBody,
    handleDragLeave: drag.handleDragLeave,
    handleDrop: drag.handleDrop,
    isDropAt: drag.isDropAt,
    isEndDrop: drag.isEndDrop,
    onDeleteSelected: handleDeleteSelected,
    clearSelection: sel.clearSelection,
  }

  function renderEntry(
    entry: RotationEntry,
    scope: EntryScope,
    index: number,
    siblings: RotationEntry[],
  ): VNode {
    if (isConditionBlock(entry)) {
      return (
        <ConditionBlockView
          key={entry.id}
          cond={entry}
          scope={scope}
          index={index}
          ctx={ctx}
          renderEntry={renderEntry}
        />
      )
    }
    return (
      <StepBlock
        key={entry.id}
        step={entry}
        scope={scope}
        index={index}
        siblings={siblings}
        ctx={ctx}
      />
    )
  }

  const topScope: EntryScope = { scope: 'top' }

  return (
    <div
      class="action-strip"
      onMouseUp={sel.handleStripMouseUp}
      onMouseLeave={sel.handleStripMouseUp}
      onClick={(e: MouseEvent) => {
        if (!selectable) return
        if (sel.didDragSelectRef.current) {
          sel.didDragSelectRef.current = false
          return
        }
        if (e.target === e.currentTarget && sel.hasSelection) sel.clearSelection()
      }}
    >
      {steps.length === 0 ? (
        <div class="action-strip-empty">{emptyText}</div>
      ) : (
        steps.map((entry, index) => renderEntry(entry, topScope, index, steps))
      )}
    </div>
  )
}

import type { RotationEntry, RotationStep } from '@/domain/rotation'
import { getActionParamDefs, isConditionBlock } from '@/domain/rotation'
import { getCharElement } from '@/features/team/char-elements'
import {
  ACTION_DISPLAY,
  ACTION_LABELS,
  formatCharName,
  formatParamBadge,
  getActionIcon,
} from '@/shared/ui/action-icons'
import { Icon } from '@/shared/ui/Icon'
import { getElementColor } from '@/shared/ui/theme'
import { SelectionToolbar } from './SelectionToolbar'
import type { StripContext } from './StripContext'
import type { EntryScope } from './scope'

interface StepBlockProps {
  step: RotationStep
  scope: EntryScope
  index: number
  siblings: RotationEntry[]
  ctx: StripContext
}

export function StepBlock({ step, scope, index, siblings, ctx }: StepBlockProps) {
  const {
    selectable,
    draggable,
    showSeparators,
    talentIcons,
    selectedIds,
    hasSelection,
    lastSelectedId,
    openParamsId,
    onRemove,
    onOpenParams,
    handleBlockMouseDown,
    handleBlockMouseEnter,
    handleBlockClick,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    isDropAt,
    onDeleteSelected,
    clearSelection,
  } = ctx

  const elemColor = getElementColor(getCharElement(step.characterKey))
  const isCompact = scope.scope === 'cond'
  const isSelected = selectable && selectedIds.has(step.id)
  const canDrag = draggable && (!hasSelection || isSelected)
  const dbefore = isDropAt(scope, index, 'before')
  const dafter = isDropAt(scope, index, 'after')
  const prev = index > 0 ? siblings[index - 1] : undefined
  const showSep =
    showSeparators &&
    index > 0 &&
    (prev && !isConditionBlock(prev) ? prev.characterKey !== step.characterKey : true)
  const showTb = selectable && hasSelection && step.id === lastSelectedId

  const actionIcon = getActionIcon(step.action, step.characterKey, talentIcons)
  const badge = formatParamBadge(step.params, step.action)
  const hasParams = onOpenParams && getActionParamDefs(step.action, step.characterKey).length
  const isParamsOpen = openParamsId === step.id
  const actionLabel = ACTION_LABELS[step.action] ?? step.action

  return (
    <div key={step.id} style={{ display: 'contents' }}>
      {showSep && <div class="strip-separator">{'\u2192'}</div>}
      <div
        class={`strip-block${isSelected ? ' strip-selected' : ''}${dbefore ? ' strip-drop-before' : ''}${dafter ? ' strip-drop-after' : ''}`}
        style={{
          borderColor: isSelected ? 'var(--primary)' : `${elemColor}66`,
          cursor: canDrag ? 'grab' : selectable ? 'pointer' : undefined,
          userSelect: 'none',
          ...(isCompact ? { minWidth: '44px', padding: '3px 5px' } : {}),
        }}
        draggable={canDrag}
        onDragStart={(e: DragEvent) => handleDragStart(step.id, e)}
        onDragEnd={handleDragEnd}
        onDragOver={(e: DragEvent) => handleDragOver(e, scope, index)}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onMouseDown={(e: MouseEvent) => handleBlockMouseDown(scope, index, e)}
        onMouseEnter={() => handleBlockMouseEnter(scope, index)}
        onClick={(e: MouseEvent) => handleBlockClick(scope, index, step.id, e)}
      >
        <button
          type="button"
          class="strip-delete"
          aria-label="Remove"
          onClick={(e) => {
            e.stopPropagation()
            onRemove(step.id)
          }}
        >
          <Icon name="close" size={10} />
        </button>
        <div
          class="strip-block-name"
          style={isCompact ? { color: elemColor, fontSize: '8px' } : { color: elemColor }}
        >
          {formatCharName(step.characterKey)}
        </div>
        <div class="strip-block-action" style={isCompact ? { fontSize: '10px' } : undefined}>
          {actionIcon && (
            <img
              src={actionIcon}
              alt={step.action}
              class="strip-icon"
              style={isCompact ? { width: '14px', height: '14px' } : undefined}
            />
          )}
          <span>{ACTION_DISPLAY[step.action] ?? step.action}</span>
        </div>
        {badge && (
          <div class="strip-badge" style={isCompact ? { fontSize: '8px' } : undefined}>
            {badge}
          </div>
        )}
        {hasParams ? (
          <button
            type="button"
            class="btn-icon-sm strip-gear-bottom"
            aria-label={`Parameters for ${actionLabel}`}
            aria-expanded={isParamsOpen}
            aria-controls={`params-popover-${step.id}`}
            aria-haspopup="dialog"
            onClick={(e) => {
              e.stopPropagation()
              const btn = e.currentTarget as HTMLElement
              const rect = btn.getBoundingClientRect()
              onOpenParams!(step.id, { left: rect.left, top: rect.bottom })
            }}
          >
            <Icon name="gear" size={10} />
          </button>
        ) : null}
      </div>
      {showTb && <SelectionToolbar onDelete={onDeleteSelected} onDeselect={clearSelection} />}
    </div>
  )
}

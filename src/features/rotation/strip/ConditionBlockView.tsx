import type { VNode } from 'preact'
import type { ConditionBlock, RotationEntry } from '@/domain/rotation'
import { getCharElement } from '@/features/team/char-elements'
import { formatCharName } from '@/shared/ui/action-icons'
import { Icon } from '@/shared/ui/Icon'
import { getElementColor } from '@/shared/ui/theme'
import { SelectionToolbar } from './SelectionToolbar'
import type { StripContext } from './StripContext'
import type { EntryScope } from './scope'

interface ConditionBlockViewProps {
  cond: ConditionBlock
  scope: EntryScope
  index: number
  ctx: StripContext
  renderEntry: (
    entry: RotationEntry,
    scope: EntryScope,
    index: number,
    siblings: RotationEntry[],
  ) => VNode
}

export function ConditionBlockView({
  cond,
  scope,
  index,
  ctx,
  renderEntry,
}: ConditionBlockViewProps) {
  const {
    selectable,
    draggable,
    showSeparators,
    talentIcons,
    selectedIds,
    hasSelection,
    lastSelectedId,
    insertionCtx,
    condOpenId,
    onRemove,
    onOpenCondition,
    onEndBlock,
    handleBlockMouseDown,
    handleBlockMouseEnter,
    handleBlockClick,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDragOverBody,
    handleDragLeave,
    handleDrop,
    isDropAt,
    isEndDrop,
    onDeleteSelected,
    clearSelection,
  } = ctx

  const isCharCond = cond.conditionType === 'skill_ready' || cond.conditionType === 'burst_ready'
  const talentType = cond.conditionType === 'skill_ready' ? 'skill' : 'burst'
  const talentIcon =
    isCharCond && cond.characterKey ? talentIcons[cond.characterKey]?.[talentType] : undefined
  const condLabel =
    cond.conditionType === 'always'
      ? 'true'
      : cond.conditionType === 'never'
        ? 'false'
        : cond.conditionType === 'is_even'
          ? 'is_even(i)'
          : 'Ready'
  const charColor = cond.characterKey
    ? getElementColor(getCharElement(cond.characterKey))
    : 'var(--text-secondary)'

  const isInThen = insertionCtx?.type === 'then' && insertionCtx.condId === cond.id
  const isInElse = insertionCtx?.type === 'else' && insertionCtx.condId === cond.id
  const showSep = showSeparators && index > 0

  const thenScope: EntryScope = { scope: 'cond', condId: cond.id, field: 'ifSteps' }
  const elseScope: EntryScope = { scope: 'cond', condId: cond.id, field: 'elseSteps' }

  const isSelected = selectable && selectedIds.has(cond.id)
  const canDrag = draggable && (!hasSelection || isSelected)
  const dbefore = isDropAt(scope, index, 'before')
  const dafter = isDropAt(scope, index, 'after')
  const thenDropEnd = isEndDrop(cond.id, 'ifSteps', cond.ifSteps.length)
  const elseDropEnd = isEndDrop(cond.id, 'elseSteps', cond.elseSteps.length)
  const showTb = selectable && hasSelection && cond.id === lastSelectedId

  return (
    <div key={cond.id} style={{ display: 'contents' }}>
      {showSep && <div class="strip-separator">{'\u2192'}</div>}
      <div
        class="cond-outer"
        onMouseDown={(e: MouseEvent) => handleBlockMouseDown(scope, index, e)}
        onMouseEnter={() => handleBlockMouseEnter(scope, index)}
        onClick={(e: MouseEvent) => handleBlockClick(scope, index, cond.id, e)}
      >
        <button
          type="button"
          class="strip-delete"
          aria-label="Remove"
          onClick={(e) => {
            e.stopPropagation()
            onRemove(cond.id)
          }}
        >
          <Icon name="close" size={10} />
        </button>
        <div
          class={`cond-wrap${isSelected ? ' cond-selected' : ''}${dbefore ? ' strip-drop-before' : ''}${dafter ? ' strip-drop-after' : ''}`}
          draggable={canDrag}
          onDragStart={canDrag ? (e: DragEvent) => handleDragStart(cond.id, e) : undefined}
          onDragEnd={canDrag ? handleDragEnd : undefined}
          onDragOver={(e: DragEvent) => handleDragOver(e, scope, index)}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* IF section */}
          <div class="cond-side cond-side-if">if</div>
          <div class="cond-body cond-body-if">
            <div class="if-cond-blk">
              {cond.characterKey && (
                <div class="if-cond-char" style={{ color: charColor }}>
                  {formatCharName(cond.characterKey)}
                </div>
              )}
              <div class="if-cond-type">
                {talentIcon && <img src={talentIcon} alt={talentType} />}
                {condLabel}
              </div>
              <button
                type="button"
                class="if-gear"
                aria-label="Edit condition"
                aria-expanded={condOpenId === cond.id}
                aria-controls={`condition-popover-${cond.id}`}
                aria-haspopup="dialog"
                onClick={(e) => {
                  e.stopPropagation()
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                  onOpenCondition?.(cond.id, { left: rect.left, top: rect.bottom })
                }}
              >
                <Icon name="gear" size={10} />
              </button>
            </div>
          </div>

          {/* THEN section */}
          <div class="cond-side cond-side-then">then</div>
          <div
            class={`cond-body cond-body-then${isInThen ? ' cond-active' : ''}`}
            onDragOver={(e: DragEvent) => handleDragOverBody(e, thenScope, cond.ifSteps.length)}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {cond.ifSteps.map((s, i) => renderEntry(s, thenScope, i, cond.ifSteps))}
            <button
              type="button"
              class={`end-blk end-then${isInThen ? ' end-active' : ''}${thenDropEnd ? ' end-drop' : ''}`}
              aria-label="End condition block"
              onClick={(e) => {
                e.stopPropagation()
                onEndBlock?.(cond.id)
              }}
            >
              end
            </button>
          </div>

          {/* ELSE section */}
          <div class="cond-side cond-side-else">else</div>
          <div
            class={`cond-body cond-body-else${isInElse ? ' cond-active' : ''}`}
            onDragOver={(e: DragEvent) => handleDragOverBody(e, elseScope, cond.elseSteps.length)}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {cond.elseSteps.map((s, i) => renderEntry(s, elseScope, i, cond.elseSteps))}
            <button
              type="button"
              class={`end-blk end-else${isInElse ? ' end-active' : ''}${elseDropEnd ? ' end-drop' : ''}`}
              aria-label="End condition block"
              onClick={(e) => {
                e.stopPropagation()
                onEndBlock?.(cond.id)
              }}
            >
              end
            </button>
          </div>
        </div>
      </div>
      {showTb && <SelectionToolbar onDelete={onDeleteSelected} onDeselect={clearSelection} />}
    </div>
  )
}

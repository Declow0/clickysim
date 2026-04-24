import type { TalentIcons } from '@/shared/ui/action-icons'
import type { InsertionContext, MoveTarget } from '../tree'
import type { EntryScope } from './scope'

export interface StripContext {
  selectable: boolean
  draggable: boolean
  showSeparators: boolean
  talentIcons: TalentIcons
  selectedIds: Set<string>
  hasSelection: boolean
  lastSelectedId: string | null
  insertionCtx: InsertionContext | undefined
  openParamsId: string | null
  condOpenId: string | null
  onRemove: (id: string) => void
  onOpenParams: ((id: string, rect: { left: number; top: number }) => void) | undefined
  onOpenCondition: ((condId: string, rect: { left: number; top: number }) => void) | undefined
  onEndBlock: ((condId: string) => void) | undefined
  onMove: ((ids: string[], target: MoveTarget) => void) | undefined
  handleBlockMouseDown: (scope: EntryScope, index: number, e: MouseEvent) => void
  handleBlockMouseEnter: (scope: EntryScope, index: number) => void
  handleBlockClick: (scope: EntryScope, index: number, id: string, e: MouseEvent) => void
  handleDragStart: (id: string, e: DragEvent) => void
  handleDragEnd: () => void
  handleDragOver: (e: DragEvent, scope: EntryScope, index: number) => void
  handleDragOverBody: (e: DragEvent, scope: EntryScope, length: number) => void
  handleDragLeave: (e: DragEvent) => void
  handleDrop: (e: DragEvent) => void
  isDropAt: (scope: EntryScope, index: number, side: 'before' | 'after') => boolean
  isEndDrop: (condId: string, field: 'ifSteps' | 'elseSteps', length: number) => boolean
  onDeleteSelected: () => void
  clearSelection: () => void
}

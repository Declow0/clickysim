import { Icon } from '@/shared/ui/Icon'

interface SelectionToolbarProps {
  onDelete: () => void
  onDeselect: () => void
}

export function SelectionToolbar({ onDelete, onDeselect }: SelectionToolbarProps) {
  return (
    <div class="strip-toolbar">
      <button
        type="button"
        class="strip-toolbar-btn strip-toolbar-delete"
        onClick={onDelete}
        title="Delete selected"
        aria-label="Remove selected"
      >
        <Icon name="trash" size={12} />
      </button>
      <button
        type="button"
        class="strip-toolbar-btn strip-toolbar-deselect"
        onClick={onDeselect}
        title="Clear selection"
        aria-label="Deselect"
      >
        <Icon name="deselect" size={12} />
      </button>
    </div>
  )
}

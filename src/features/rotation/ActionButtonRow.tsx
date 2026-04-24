import type { GcsimAction } from '@/domain/rotation'
import { BOW_ACTIONS, MELEE_ACTIONS } from '@/domain/rotation'
import type { TalentIcons } from '@/shared/ui/action-icons'
import { ACTION_DISPLAY, ACTION_LABELS, getActionIcon } from '@/shared/ui/action-icons'
import { Icon } from '@/shared/ui/Icon'

interface ActionButtonRowProps {
  characterKey: string
  weaponType: string
  talentIcons: TalentIcons
  onAction: (action: GcsimAction) => void
  onCondition?: () => void
}

export function ActionButtonRow({
  characterKey,
  weaponType,
  talentIcons,
  onAction,
  onCondition,
}: ActionButtonRowProps) {
  const actions = weaponType === 'bow' ? BOW_ACTIONS : MELEE_ACTIONS

  return (
    <div class="action-buttons">
      {actions.map((action) => {
        const icon = getActionIcon(action, characterKey, talentIcons)
        const display = ACTION_DISPLAY[action]
        const ariaLabel = display ? `${ACTION_LABELS[action]} (${display})` : ACTION_LABELS[action]
        return (
          <button
            type="button"
            key={action}
            class="action-btn"
            onClick={() => onAction(action)}
            title={ACTION_LABELS[action]}
            aria-label={ariaLabel}
          >
            {icon ? <img src={icon} alt="" class="action-btn-icon" /> : null}
            <span class="action-btn-label">{ACTION_LABELS[action]}</span>
          </button>
        )
      })}
      {onCondition && (
        <button type="button" class="action-btn" onClick={onCondition} aria-label="Add condition">
          <Icon name="condition" size={18} />
          <span class="action-btn-label">Condition</span>
        </button>
      )}
    </div>
  )
}

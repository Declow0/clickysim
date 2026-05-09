import { useState } from 'preact/hooks'
import type { ConditionType } from '@/domain/rotation'
import type { TeamCharacterData } from '@/domain/team'
import type { TalentIcons } from '@/shared/ui/action-icons'
import { getElementColor } from '@/shared/ui/theme'
import { ParamsPopoverFrame } from './ParamsPopoverFrame'

type ConditionPopoverBaseProps = {
  conditionType: ConditionType
  cycles: number
  onApply: (conditionType: ConditionType, characterKey?: string) => void
  onClose: () => void
}

type ConditionPopoverFullProps = ConditionPopoverBaseProps & {
  mode: 'full'
  characterKey?: string
  characters: TeamCharacterData[]
  avatarUrls: Record<string, string>
  talentIcons: TalentIcons
}

type ConditionPopoverPresetProps = ConditionPopoverBaseProps & {
  mode: 'preset'
  fixedCharKey: string
  /** Talent icons for the preset's single character (needed for skill/burst ready icons). */
  talentIcons: TalentIcons
}

type ConditionPopoverProps = ConditionPopoverFullProps | ConditionPopoverPresetProps

/** Conditions that don't need a character */
const SIMPLE_CONDITIONS: { type: ConditionType; label: string }[] = [
  { type: 'always', label: 'true' },
  { type: 'never', label: 'false' },
  { type: 'is_even', label: 'is_even(i)' },
]

/** Conditions that need a character + talent icon */
const CHAR_CONDITIONS: { type: ConditionType; label: string; talent: 'skill' | 'burst' }[] = [
  { type: 'skill_ready', label: 'Skill Ready', talent: 'skill' },
  { type: 'burst_ready', label: 'Burst Ready', talent: 'burst' },
]

export function ConditionPopover(props: ConditionPopoverProps) {
  const [localType, setLocalType] = useState<ConditionType>(props.conditionType)
  const [localCharKey, setLocalCharKey] = useState<string | undefined>(
    props.mode === 'preset' ? props.fixedCharKey : props.characterKey,
  )

  const needsChar = localType === 'skill_ready' || localType === 'burst_ready'

  const handleApply = () => {
    if (props.mode === 'full' && needsChar && !localCharKey) return
    props.onApply(localType, needsChar ? localCharKey : undefined)
    props.onClose()
  }

  return (
    <ParamsPopoverFrame title="Condition" onApply={handleApply} onClose={props.onClose}>
      {/* Simple conditions: true / false / is_even */}
      <div class="cond-options">
        {SIMPLE_CONDITIONS.map((opt) => {
          const disabled = opt.type === 'is_even' && props.mode === 'full' && props.cycles <= 1
          return (
            <button
              type="button"
              key={opt.type}
              class={`cond-option${localType === opt.type ? ' active' : ''}${disabled ? ' disabled' : ''}`}
              disabled={disabled}
              onClick={() => {
                setLocalType(opt.type)
                setLocalCharKey(props.mode === 'preset' ? props.fixedCharKey : undefined)
              }}
              title={disabled ? 'Requires cycles > 1' : undefined}
            >
              {opt.label}
            </button>
          )
        })}
      </div>

      {props.mode === 'full' && (
        <div class="cond-char-select">
          {props.characters.map((char) => {
            const elemColor = getElementColor(char.element)
            const selected = needsChar && localCharKey === char.key
            return (
              <button
                type="button"
                key={char.key}
                class={`cond-char-btn rarity${char.rarity}${selected ? ' selected' : ''}`}
                style={selected ? { outlineColor: elemColor } : undefined}
                onClick={() => {
                  setLocalCharKey(char.key)
                  if (localType !== 'skill_ready' && localType !== 'burst_ready') {
                    setLocalType('skill_ready')
                  }
                }}
              >
                {props.avatarUrls[char.key] ? (
                  <img src={props.avatarUrls[char.key]} alt={char.key} />
                ) : (
                  <span style={{ color: elemColor }}>{char.key.slice(0, 2)}</span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {(props.mode === 'preset' || needsChar) && (
        <div class="cond-char-actions">
          {CHAR_CONDITIONS.map((opt) => {
            const icon = localCharKey ? props.talentIcons[localCharKey]?.[opt.talent] : undefined
            return (
              <button
                type="button"
                key={opt.type}
                class={`cond-option${localType === opt.type ? ' active' : ''}`}
                onClick={() => setLocalType(opt.type)}
              >
                {icon && <img src={icon} alt={opt.talent} class="cond-talent-icon" />}
                {opt.label}
              </button>
            )
          })}
        </div>
      )}
    </ParamsPopoverFrame>
  )
}

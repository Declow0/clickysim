import { charAssets } from '@/data/char-assets'
import type { GcsimAction, PresetEntry } from '@/domain/rotation'
import type { TeamCharacterData } from '@/domain/team'
import { formatCharName, type TalentIcons } from '@/shared/ui/action-icons'
import { getElementColor } from '@/shared/ui/theme'
import { ActionButtonRow } from './ActionButtonRow'
import { PresetButtons } from './PresetButtons'

interface ActionPaletteProps {
  characters: TeamCharacterData[]
  selectedCharIndex: number | null
  onSelectChar: (index: number) => void
  onAddAction: (charKey: string, action: GcsimAction) => void
  onAddCondition: () => void
  avatarUrls: Record<string, string>
  talentIcons: TalentIcons
  presets: PresetEntry[]
  onInsertPreset: (preset: PresetEntry) => void
  onDeletePreset: (index: number) => void
  onEditPreset: (index: number) => void
  onNewPreset: () => void
}

export function ActionPalette({
  characters,
  selectedCharIndex,
  onSelectChar,
  onAddAction,
  onAddCondition,
  avatarUrls,
  talentIcons,
  presets,
  onInsertPreset,
  onDeletePreset,
  onEditPreset,
  onNewPreset,
}: ActionPaletteProps) {
  const selectedChar = selectedCharIndex !== null ? characters[selectedCharIndex] : null
  const weaponType = selectedChar ? (charAssets[selectedChar.key]?.weaponType ?? 'sword') : 'sword'

  return (
    <div class="action-palette">
      <div class="char-select-bar">
        {characters.map((char, i) => {
          const elemColor = getElementColor(char.element)
          const isSelected = i === selectedCharIndex
          return (
            <button
              type="button"
              key={char.key}
              class={`char-select-btn rarity${char.rarity}${isSelected ? ' selected' : ''}`}
              style={isSelected ? { outlineColor: elemColor } : undefined}
              onClick={() => onSelectChar(i)}
              aria-label={`Select ${formatCharName(char.key)}`}
              aria-pressed={isSelected}
            >
              <div class="char-select-avatar">
                {avatarUrls[char.key] ? (
                  <img src={avatarUrls[char.key]} alt={char.key} />
                ) : (
                  <span style={{ color: elemColor }}>{char.key.slice(0, 2)}</span>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {selectedChar && (
        <>
          <ActionButtonRow
            characterKey={selectedChar.key}
            weaponType={weaponType}
            talentIcons={talentIcons}
            onAction={(action) => onAddAction(selectedChar.key, action)}
            onCondition={onAddCondition}
          />
          <PresetButtons
            presets={presets}
            elementColor={getElementColor(selectedChar.element)}
            onInsert={onInsertPreset}
            onDelete={onDeletePreset}
            onEdit={onEditPreset}
            onNew={onNewPreset}
          />
        </>
      )}
    </div>
  )
}

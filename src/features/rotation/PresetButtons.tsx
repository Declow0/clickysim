import type { PresetEntry } from '@/domain/rotation'
import { useTranslation } from '@/infrastructure/i18n/useTranslation'
import { Icon } from '@/shared/ui/Icon'

interface PresetButtonsProps {
  presets: PresetEntry[]
  elementColor: string
  onInsert: (preset: PresetEntry) => void
  onDelete: (index: number) => void
  onEdit: (index: number) => void
  onNew: () => void
}

export function PresetButtons({
  presets,
  elementColor,
  onInsert,
  onDelete,
  onEdit,
  onNew,
}: PresetButtonsProps) {
  const { t } = useTranslation()
  return (
    <div>
      <div class="preset-divider" />
      <div class="preset-label">{t('ui.savedSequences')}</div>
      <div class="preset-buttons">
        {presets.map((preset, i) => (
          <button
            type="button"
            key={`${preset.name}-${i}`}
            class="preset-btn"
            style={{
              background: `${elementColor}1a`,
              borderColor: `${elementColor}40`,
            }}
            onClick={() => onInsert(preset)}
          >
            <span
              class="preset-x"
              onClick={(e) => {
                e.stopPropagation()
                if (confirm(`Delete preset \u00ab${preset.name}\u00bb?`)) {
                  onDelete(i)
                }
              }}
            >
              {'\u00d7'}
            </span>
            <span class="preset-btn-name">{preset.name}</span>
            <span
              class="preset-edit"
              onClick={(e) => {
                e.stopPropagation()
                onEdit(i)
              }}
            >
              <Icon name="gear" size={10} />
            </span>
          </button>
        ))}
        <button type="button" class="preset-new" onClick={onNew}>
          + {t('ui.new')}
        </button>
      </div>
    </div>
  )
}

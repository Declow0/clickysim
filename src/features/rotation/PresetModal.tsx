import { useEffect, useRef, useState } from 'preact/hooks'
import { charAssets } from '@/data/char-assets'
import type { PresetEntry, RotationEntry } from '@/domain/rotation'
import { presetItemsToRotation, rotationToPresetItems } from '@/domain/rotation'
import { getCharElement } from '@/features/team/char-elements'
import { useTranslation } from '@/infrastructure/i18n/useTranslation'
import { formatCharName } from '@/shared/ui/action-icons'
import { Icon } from '@/shared/ui/Icon'
import { getElementColor } from '@/shared/ui/theme'
import { useFocusTrap } from '@/shared/ui/useFocusTrap'
import { ActionButtonRow } from './ActionButtonRow'
import { ActionParamsPopover } from './ActionParamsPopover'
import { ActionStrip } from './ActionStrip'
import { ConditionPopover } from './ConditionPopover'
import { FloatingPopover } from './FloatingPopover'
import { findConditionById, findStepById } from './tree'
import { usePopover } from './usePopover'
import { useRotationBuilder } from './useRotationBuilder'

interface PresetModalProps {
  characterKey: string
  talentIcons: { normal: string; skill: string; burst: string } | undefined
  editPreset?: PresetEntry | undefined
  onSave: (preset: PresetEntry) => void
  onClose: () => void
}

export function PresetModal({
  characterKey,
  talentIcons,
  editPreset,
  onSave,
  onClose,
}: PresetModalProps) {
  const { t } = useTranslation()
  const initialEntries: RotationEntry[] | undefined = editPreset
    ? presetItemsToRotation(
        editPreset.steps,
        characterKey,
        (() => {
          let n = 0
          return () => `tmp_${++n}`
        })(),
      )
    : undefined

  const builder = useRotationBuilder({
    ...(initialEntries ? { initialEntries } : {}),
    fixedCharKey: characterKey,
  })

  const [name, setName] = useState(editPreset?.name ?? '')
  const paramsPopover = usePopover()
  const condPopover = usePopover()

  const paramsStep = paramsPopover.openId
    ? findStepById(builder.rotation, paramsPopover.openId)
    : null
  const condBlock = condPopover.openId
    ? findConditionById(builder.rotation, condPopover.openId)
    : null

  const elemColor = getElementColor(getCharElement(characterKey))
  const charName = formatCharName(characterKey)
  const weaponType = charAssets[characterKey]?.weaponType ?? 'sword'
  const charTalentIcons = talentIcons ? { [characterKey]: talentIcons } : {}

  const canSave = builder.rotation.length > 0 && name.trim().length > 0

  const handleSave = () => {
    if (!canSave) return
    onSave({ name: name.trim(), steps: rotationToPresetItems(builder.rotation) })
  }

  const handleOverlayClick = (e: MouseEvent) => {
    if ((e.target as HTMLElement).classList.contains('modal-overlay')) onClose()
  }

  const overlayRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const [dialogWidth, setDialogWidth] = useState<number | undefined>(undefined)
  useEffect(() => {
    const root = overlayRef.current?.closest('.go-ext-root')
    if (root) setDialogWidth(root.clientWidth)
  }, [])
  useFocusTrap(dialogRef, onClose)

  return (
    <div class="modal-overlay" ref={overlayRef} onClick={handleOverlayClick}>
      <div
        class="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="preset-modal-title"
        ref={dialogRef}
        style={dialogWidth ? { width: `${dialogWidth}px`, maxWidth: '90vw' } : undefined}
      >
        <div
          class="modal-header"
          style={{
            background: `linear-gradient(135deg, var(--content-light) 0%, ${elemColor}1a 100%)`,
          }}
        >
          <h3 id="preset-modal-title">
            {editPreset ? 'Edit' : t('ui.new')} sequence —{' '}
            <span style={{ color: elemColor, fontWeight: 600 }}>{charName}</span>
          </h3>
          <button type="button" class="modal-close" aria-label="Close" onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </div>

        <div class="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div class="preset-name-row">
            <label>{t('ui.name')}:</label>
            <input
              class="preset-name-input"
              type="text"
              name="preset-name"
              placeholder="e.g. Burst combo"
              value={name}
              onInput={(e) => setName((e.target as HTMLInputElement).value)}
            />
          </div>

          <ActionButtonRow
            characterKey={characterKey}
            weaponType={weaponType}
            talentIcons={charTalentIcons}
            onAction={(action) => builder.addStep(characterKey, action)}
            onCondition={builder.addCondition}
          />

          <ActionStrip
            steps={builder.rotation}
            insertionCtx={builder.insertionCtx}
            onRemove={(id) => {
              builder.removeStep(id)
              if (paramsPopover.openId === id) paramsPopover.close()
              if (condPopover.openId === id) condPopover.close()
            }}
            onRemoveMultiple={(ids) => {
              builder.removeSteps(ids)
              paramsPopover.close()
              condPopover.close()
            }}
            onMove={builder.moveEntries}
            onOpenParams={(id, rect) => {
              condPopover.close()
              paramsPopover.open(id, rect)
            }}
            openParamsId={paramsPopover.openId}
            onOpenCondition={(id, rect) => {
              paramsPopover.close()
              condPopover.open(id, rect)
            }}
            condOpenId={condPopover.openId}
            onEndBlock={builder.endBlock}
            talentIcons={charTalentIcons}
            showSeparators={false}
            selectable={true}
            emptyText={t('ui.clickActionsBelowToBuildSequence')}
          />

          {paramsStep && paramsPopover.pos && (
            <FloatingPopover
              pos={paramsPopover.pos}
              ariaLabel="Action parameters"
              onClose={paramsPopover.close}
              id={`params-popover-${paramsStep.id}`}
            >
              <ActionParamsPopover
                action={paramsStep.action}
                characterKey={characterKey}
                currentParams={paramsStep.params}
                onApply={(params) => {
                  builder.updateParams(paramsStep.id, params)
                  paramsPopover.close()
                }}
                onClose={paramsPopover.close}
              />
            </FloatingPopover>
          )}

          {condBlock && condPopover.pos && (
            <FloatingPopover
              pos={condPopover.pos}
              ariaLabel="Condition"
              onClose={condPopover.close}
              id={`condition-popover-${condBlock.id}`}
            >
              <ConditionPopover
                mode="preset"
                fixedCharKey={characterKey}
                conditionType={condBlock.conditionType}
                talentIcons={charTalentIcons}
                cycles={1}
                onApply={(ct) => builder.updateCondition(condBlock.id, ct, characterKey)}
                onClose={condPopover.close}
              />
            </FloatingPopover>
          )}
        </div>

        <div class="modal-footer">
          <button type="button" class="btn-primary btn-secondary" onClick={onClose}>
            {t('ui.cancel')}
          </button>
          <button type="button" class="btn-primary" disabled={!canSave} onClick={handleSave}>
            {t('ui.save')}
          </button>
        </div>
      </div>
    </div>
  )
}

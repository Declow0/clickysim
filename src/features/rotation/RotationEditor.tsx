import type { ComponentChildren } from 'preact'
import { useRef } from 'preact/hooks'
import type { ConditionType, GcsimAction, PresetEntry, RotationEntry } from '@/domain/rotation'
import type { TeamCharacterData } from '@/domain/team'
import { useTranslation } from '@/infrastructure/i18n/useTranslation'
import { ActionPalette } from './ActionPalette'
import { ActionParamsPopover } from './ActionParamsPopover'
import { ActionStrip } from './ActionStrip'
import { ConditionPopover } from './ConditionPopover'
import { FloatingPopover } from './FloatingPopover'
import type { InsertionContext, MoveTarget } from './tree'
import { findConditionById, findStepById } from './tree'
import { usePopover } from './usePopover'

interface RotationEditorProps {
  characters: TeamCharacterData[]
  rotation: RotationEntry[]
  insertionCtx: InsertionContext
  selectedCharIndex: number | null
  onSelectChar: (index: number) => void
  onAddStep: (charKey: string, action: GcsimAction) => void
  onAddCondition: () => void
  onEndBlock: (condId: string) => void
  onUpdateCondition: (condId: string, conditionType: ConditionType, characterKey?: string) => void
  onRemoveStep: (id: string) => void
  onRemoveSteps: (ids: string[]) => void
  onMoveEntries: (ids: string[], target: MoveTarget) => void
  onUpdateParams: (id: string, params: Record<string, number | boolean>) => void
  avatarUrls: Record<string, string>
  talentIcons: Record<string, { normal: string; skill: string; burst: string }>
  presets: PresetEntry[]
  onInsertPreset: (preset: PresetEntry) => void
  onDeletePreset: (index: number) => void
  onEditPreset: (index: number) => void
  onNewPreset: () => void
  cycles: number
  headerRight?: ComponentChildren
}

export function RotationEditor({
  characters,
  rotation,
  insertionCtx,
  selectedCharIndex,
  onSelectChar,
  onAddStep,
  onAddCondition,
  onEndBlock,
  onUpdateCondition,
  onRemoveStep,
  onRemoveSteps,
  onMoveEntries,
  onUpdateParams,
  avatarUrls,
  talentIcons,
  presets,
  onInsertPreset,
  onDeletePreset,
  onEditPreset,
  onNewPreset,
  cycles,
  headerRight,
}: RotationEditorProps) {
  const { t } = useTranslation()
  const panelRef = useRef<HTMLDivElement>(null)
  const paramsPopover = usePopover()
  const condPopover = usePopover()

  const paramsStep = paramsPopover.openId ? findStepById(rotation, paramsPopover.openId) : null
  const condBlock = condPopover.openId ? findConditionById(rotation, condPopover.openId) : null

  return (
    <div class="rotation-editor-panel" ref={panelRef} style={{ position: 'relative' }}>
      <div class="rotation-header">
        <div class="section-label">Rotation</div>
        {headerRight}
      </div>
      <ActionPalette
        characters={characters}
        selectedCharIndex={selectedCharIndex}
        onSelectChar={onSelectChar}
        onAddAction={onAddStep}
        onAddCondition={onAddCondition}
        avatarUrls={avatarUrls}
        talentIcons={talentIcons}
        presets={presets}
        onInsertPreset={onInsertPreset}
        onDeletePreset={onDeletePreset}
        onEditPreset={onEditPreset}
        onNewPreset={onNewPreset}
      />
      <ActionStrip
        steps={rotation}
        insertionCtx={insertionCtx}
        onRemove={onRemoveStep}
        onRemoveMultiple={onRemoveSteps}
        onMove={onMoveEntries}
        onOpenParams={(id, rect) => paramsPopover.open(id, rect)}
        openParamsId={paramsPopover.openId}
        onOpenCondition={(id, rect) => condPopover.open(id, rect)}
        condOpenId={condPopover.openId}
        onEndBlock={onEndBlock}
        talentIcons={talentIcons}
        selectable={true}
        emptyText={t('ui.selectCharacterAndAddActions')}
      />
      {/* Popover uses fixed positioning to escape .ext-card overflow:hidden */}
      {paramsStep && paramsPopover.pos && (
        <FloatingPopover
          pos={paramsPopover.pos}
          ariaLabel="Action parameters"
          onClose={paramsPopover.close}
          id={`params-popover-${paramsStep.id}`}
        >
          <ActionParamsPopover
            action={paramsStep.action}
            characterKey={paramsStep.characterKey}
            currentParams={paramsStep.params}
            onApply={(params) => {
              onUpdateParams(paramsStep.id, params)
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
            mode="full"
            conditionType={condBlock.conditionType}
            {...(condBlock.characterKey !== undefined
              ? { characterKey: condBlock.characterKey }
              : {})}
            characters={characters}
            avatarUrls={avatarUrls}
            talentIcons={talentIcons}
            cycles={cycles}
            onApply={(ct, ck) => {
              onUpdateCondition(condBlock.id, ct, ck)
            }}
            onClose={condPopover.close}
          />
        </FloatingPopover>
      )}
    </div>
  )
}

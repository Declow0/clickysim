import { useState } from 'preact/hooks'
import type { GcsimAction } from '@/domain/rotation'
import { getActionParamDefs } from '@/domain/rotation'
import { BoolCheckbox } from './BoolCheckbox'
import { CrystallizeSelect } from './CrystallizeSelect'
import { NumberStepper } from './NumberStepper'
import { ParamsPopoverFrame } from './ParamsPopoverFrame'

interface ActionParamsPopoverProps {
  action: GcsimAction
  characterKey?: string
  currentParams: Record<string, number | boolean>
  onApply: (params: Record<string, number | boolean>) => void
  onClose: () => void
}

export function ActionParamsPopover({
  action,
  characterKey,
  currentParams,
  onApply,
  onClose,
}: ActionParamsPopoverProps) {
  const defs = getActionParamDefs(action, characterKey)
  const [values, setValues] = useState<Record<string, number | boolean>>({ ...currentParams })

  if (!defs || defs.length === 0) return null

  const handleApply = () => {
    onApply(values)
    onClose()
  }

  return (
    <ParamsPopoverFrame title={action} onApply={handleApply} onClose={onClose}>
      {defs.map((def) => (
        <div class="params-row" key={def.key}>
          <label>{def.label}</label>
          {def.key === 'element' && action === 'pick_up_crystallize' ? (
            <CrystallizeSelect
              value={(values[def.key] as number) ?? 0}
              onChange={(v) => setValues({ ...values, [def.key]: v })}
            />
          ) : def.type === 'number' ? (
            <NumberStepper
              value={(values[def.key] as number) ?? (def.default as number) ?? def.min ?? 1}
              min={def.min ?? 1}
              name={`param-${def.key}`}
              onChange={(v) => setValues({ ...values, [def.key]: v })}
            />
          ) : (
            <BoolCheckbox
              checked={(values[def.key] as boolean) ?? (def.default as boolean) ?? false}
              onChange={(v) => setValues({ ...values, [def.key]: v })}
            />
          )}
        </div>
      ))}
    </ParamsPopoverFrame>
  )
}

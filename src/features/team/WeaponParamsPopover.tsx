import { useState } from 'preact/hooks'
import type { ActionParamDef } from '@/domain/rotation'
import { getWeaponParamDefs } from '@/domain/rotation'
import { NumberStepper } from '@/features/rotation/NumberStepper'
import { ParamsPopoverFrame } from '@/features/rotation/ParamsPopoverFrame'

interface WeaponParamsPopoverProps {
  weaponKey: string
  currentParams: Record<string, number>
  onApply: (params: Record<string, number>) => void
  onClose: () => void
}

export function WeaponParamsPopover({
  weaponKey,
  currentParams,
  onApply,
  onClose,
}: WeaponParamsPopoverProps) {
  const defs = getWeaponParamDefs(weaponKey)
  const [values, setValues] = useState<Record<string, number>>({ ...currentParams })

  if (defs.length === 0) return null

  const getVal = (def: ActionParamDef): number =>
    values[def.key] ?? (def.default as number) ?? def.min ?? 0

  const handleApply = () => {
    onApply(values)
    onClose()
  }

  return (
    <ParamsPopoverFrame title="Weapon Params" onApply={handleApply} onClose={onClose}>
      {defs.map((def) => (
        <div class="params-row" key={def.key}>
          <label>{def.label}</label>
          <NumberStepper
            value={getVal(def)}
            min={def.min ?? 0}
            name={`weapon-param-${def.key}`}
            onChange={(v) => setValues({ ...values, [def.key]: v })}
          />
        </div>
      ))}
    </ParamsPopoverFrame>
  )
}

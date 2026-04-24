import { Icon } from '@/shared/ui/Icon'

interface BoolCheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
}

export function BoolCheckbox({ checked, onChange }: BoolCheckboxProps) {
  return (
    <button
      type="button"
      class="go-checkbox"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
    >
      <Icon name={checked ? 'check' : 'checkEmpty'} size={20} />
    </button>
  )
}

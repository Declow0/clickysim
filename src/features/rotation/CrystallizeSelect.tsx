import { CRYSTALLIZE_ELEMENTS } from '@/shared/ui/action-icons'

interface CrystallizeSelectProps {
  value: number
  onChange: (val: number) => void
}

export function CrystallizeSelect({ value, onChange }: CrystallizeSelectProps) {
  return (
    <select
      class="params-select"
      value={value}
      onChange={(e) => onChange(parseInt((e.target as HTMLSelectElement).value, 10))}
    >
      {CRYSTALLIZE_ELEMENTS.map((elem, i) => (
        <option key={elem} value={i}>
          {elem}
        </option>
      ))}
    </select>
  )
}

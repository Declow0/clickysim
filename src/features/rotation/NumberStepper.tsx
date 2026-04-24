import type { JSX } from 'preact'

interface NumberStepperProps {
  value: number
  min?: number
  step?: number
  name?: string
  onChange: (val: number) => void
}

export function NumberStepper({ value, min = 0, step = 1, name, onChange }: NumberStepperProps) {
  const clamp = (n: number) => Math.max(min, Math.round(n))
  const handleInput = (e: JSX.TargetedEvent<HTMLInputElement>) => {
    const raw = e.currentTarget.value
    if (raw === '' || raw === '-') return // allow transient empty / lone minus while typing
    const parsed = parseInt(raw, 10)
    if (Number.isFinite(parsed)) onChange(clamp(parsed))
  }
  const handleBlur = (e: JSX.TargetedFocusEvent<HTMLInputElement>) => {
    const raw = e.currentTarget.value
    const parsed = parseInt(raw, 10)
    if (!Number.isFinite(parsed)) onChange(min)
  }
  return (
    <div class="params-stepper">
      <button
        type="button"
        class="stepper-btn"
        disabled={value <= min}
        onClick={() => onChange(clamp(value - step))}
      >
        {'−'}
      </button>
      <input
        type="number"
        class="stepper-value"
        name={name}
        value={value}
        min={min}
        step={step}
        onInput={handleInput}
        onBlur={handleBlur}
      />
      <button type="button" class="stepper-btn" onClick={() => onChange(clamp(value + step))}>
        +
      </button>
    </div>
  )
}

// @vitest-environment happy-dom
import { fireEvent, render } from '@testing-library/preact'
import { describe, expect, it, vi } from 'vitest'
import { BoolCheckbox } from '@/features/rotation/BoolCheckbox'
import { CrystallizeSelect } from '@/features/rotation/CrystallizeSelect'
import { NumberStepper } from '@/features/rotation/NumberStepper'
import { ParamsPopoverFrame } from '@/features/rotation/ParamsPopoverFrame'

describe('<NumberStepper>', () => {
  it('renders current value in the input', () => {
    const { container } = render(<NumberStepper value={5} min={1} onChange={() => {}} />)
    const input = container.querySelector('.stepper-value') as HTMLInputElement
    expect(input.value).toBe('5')
  })

  it('disables minus at min', () => {
    const { container } = render(<NumberStepper value={1} min={1} onChange={() => {}} />)
    const minus = container.querySelector('.stepper-btn') as HTMLButtonElement
    expect(minus.disabled).toBe(true)
  })

  it('calls onChange with +1 on plus click', () => {
    const onChange = vi.fn()
    const { container } = render(<NumberStepper value={3} min={0} onChange={onChange} />)
    const plus = container.querySelectorAll('.stepper-btn')[1] as HTMLButtonElement
    fireEvent.click(plus)
    expect(onChange).toHaveBeenCalledWith(4)
  })

  it('calls onChange with -1 on minus click', () => {
    const onChange = vi.fn()
    const { container } = render(<NumberStepper value={3} min={0} onChange={onChange} />)
    const minus = container.querySelectorAll('.stepper-btn')[0] as HTMLButtonElement
    fireEvent.click(minus)
    expect(onChange).toHaveBeenCalledWith(2)
  })

  it('commits typed value via onInput, clamped to min', () => {
    const onChange = vi.fn()
    const { container } = render(<NumberStepper value={10} min={5} onChange={onChange} />)
    const input = container.querySelector('.stepper-value') as HTMLInputElement
    input.value = '120'
    fireEvent.input(input)
    expect(onChange).toHaveBeenCalledWith(120)
    input.value = '2'
    fireEvent.input(input)
    expect(onChange).toHaveBeenCalledWith(5)
  })

  it('resets empty input to min on blur', () => {
    const onChange = vi.fn()
    const { container } = render(<NumberStepper value={10} min={3} onChange={onChange} />)
    const input = container.querySelector('.stepper-value') as HTMLInputElement
    input.value = ''
    fireEvent.blur(input)
    expect(onChange).toHaveBeenCalledWith(3)
  })
})

describe('<BoolCheckbox>', () => {
  it('calls onChange toggling value', () => {
    const onChange = vi.fn()
    const { container } = render(<BoolCheckbox checked={false} onChange={onChange} />)
    fireEvent.click(container.querySelector('.go-checkbox') as HTMLElement)
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('reflects state via aria-pressed', () => {
    const { container } = render(<BoolCheckbox checked={true} onChange={() => {}} />)
    const btn = container.querySelector('.go-checkbox') as HTMLElement
    expect(btn.getAttribute('aria-pressed')).toBe('true')
  })
})

describe('<CrystallizeSelect>', () => {
  it('calls onChange with numeric index', () => {
    const onChange = vi.fn()
    const { container } = render(<CrystallizeSelect value={0} onChange={onChange} />)
    const select = container.querySelector('select') as HTMLSelectElement
    select.value = '2'
    fireEvent.change(select)
    expect(onChange).toHaveBeenCalledWith(2)
  })
})

describe('<ParamsPopoverFrame>', () => {
  it('renders title and children', () => {
    const { getByText } = render(
      <ParamsPopoverFrame title="Test" onApply={() => {}} onClose={() => {}}>
        <div>child content</div>
      </ParamsPopoverFrame>,
    )
    expect(getByText('Test')).toBeTruthy()
    expect(getByText('child content')).toBeTruthy()
  })

  it('calls onApply when Apply clicked', () => {
    const onApply = vi.fn()
    const { getByText } = render(
      <ParamsPopoverFrame title="T" onApply={onApply} onClose={() => {}}>
        <div />
      </ParamsPopoverFrame>,
    )
    fireEvent.click(getByText('Apply'))
    expect(onApply).toHaveBeenCalled()
  })

  it('calls onClose when close button clicked', () => {
    const onClose = vi.fn()
    const { container } = render(
      <ParamsPopoverFrame title="T" onApply={() => {}} onClose={onClose}>
        <div />
      </ParamsPopoverFrame>,
    )
    fireEvent.click(container.querySelector('.btn-icon-sm') as HTMLElement)
    expect(onClose).toHaveBeenCalled()
  })
})

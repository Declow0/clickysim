// @vitest-environment happy-dom

import { fireEvent, render } from '@testing-library/preact'
import { useRef } from 'preact/hooks'
import { useFocusTrap } from '../useFocusTrap'

function Dialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useFocusTrap(ref, onClose)
  return (
    <div ref={ref} tabIndex={-1} data-testid="dlg">
      <button type="button">A</button>
      <button type="button">B</button>
      <button type="button">C</button>
    </div>
  )
}

describe('useFocusTrap', () => {
  it('focuses the first focusable on mount', () => {
    const { getAllByRole } = render(<Dialog onClose={() => {}} />)
    expect(document.activeElement).toBe(getAllByRole('button')[0])
  })

  it('calls onClose on Escape', () => {
    const onClose = vi.fn()
    render(<Dialog onClose={onClose} />)
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })

  it('loops Tab from last back to first', () => {
    const { getAllByRole } = render(<Dialog onClose={() => {}} />)
    const btns = getAllByRole('button') as HTMLButtonElement[]
    btns[2]!.focus()
    fireEvent.keyDown(btns[2]!, { key: 'Tab' })
    expect(document.activeElement).toBe(btns[0])
  })

  it('loops Shift+Tab from first back to last', () => {
    const { getAllByRole } = render(<Dialog onClose={() => {}} />)
    const btns = getAllByRole('button') as HTMLButtonElement[]
    btns[0]!.focus()
    fireEvent.keyDown(btns[0]!, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(btns[2])
  })
})

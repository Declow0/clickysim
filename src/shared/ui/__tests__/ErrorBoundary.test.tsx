// @vitest-environment happy-dom
import { fireEvent, render, screen } from '@testing-library/preact'
import { useState } from 'preact/hooks'
import { describe, expect, it } from 'vitest'
import { ErrorBoundary } from '../ErrorBoundary'

function Bomb({ explode }: { explode: boolean }) {
  if (explode) throw new Error('boom')
  return <div data-testid="child">alive</div>
}

function Harness() {
  const [explode, setExplode] = useState(true)
  return (
    <ErrorBoundary title="Test panel" onReset={() => setExplode(false)}>
      <Bomb explode={explode} />
    </ErrorBoundary>
  )
}

describe('ErrorBoundary', () => {
  it('renders FeatureErrorCard when child throws', () => {
    const { container } = render(<Harness />)
    expect(screen.getByText(/Test panel/)).toBeTruthy()
    expect(container.querySelector('.feature-error-message')).toBeTruthy()
    expect(container.querySelector('.feature-error-message')?.textContent).toBe('boom')
  })

  it('remounts children after Reset', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: /reset/i }))
    expect(screen.getByTestId('child').textContent).toBe('alive')
  })
})

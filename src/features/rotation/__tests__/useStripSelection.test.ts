// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/preact'
import type { RotationEntry } from '@/domain/rotation'
import type { EntryScope } from '@/features/rotation/strip/scope'
import { useStripSelection } from '@/features/rotation/strip/useStripSelection'

function makeStep(id: string): RotationEntry {
  return { id, characterKey: 'Nahida', action: 'skill', params: {} }
}

describe('useStripSelection', () => {
  it('starts with empty selection', () => {
    const { result } = renderHook(() =>
      useStripSelection({ steps: [makeStep('a'), makeStep('b')], selectable: true }),
    )
    expect(result.current.selectedIds.size).toBe(0)
    expect(result.current.hasSelection).toBe(false)
    expect(result.current.lastSelectedId).toBeNull()
  })

  it('mouseDown sets a single-row selection', () => {
    const steps: RotationEntry[] = [makeStep('a'), makeStep('b'), makeStep('c')]
    const { result } = renderHook(() => useStripSelection({ steps, selectable: true }))
    const topScope: EntryScope = { scope: 'top' }
    const fakeEvent = {
      button: 0,
      target: document.createElement('div'),
      stopPropagation() {},
      preventDefault() {},
    } as unknown as MouseEvent
    act(() => result.current.handleBlockMouseDown(topScope, 1, fakeEvent))
    expect([...result.current.selectedIds].sort()).toEqual(['b'])
    expect(result.current.lastSelectedId).toBe('b')
  })

  it('clearSelection resets', () => {
    const steps: RotationEntry[] = [makeStep('a'), makeStep('b')]
    const { result } = renderHook(() => useStripSelection({ steps, selectable: true }))
    const topScope: EntryScope = { scope: 'top' }
    const fakeEvent = {
      button: 0,
      target: document.createElement('div'),
      stopPropagation() {},
      preventDefault() {},
    } as unknown as MouseEvent
    act(() => result.current.handleBlockMouseDown(topScope, 0, fakeEvent))
    act(() => result.current.clearSelection())
    expect(result.current.selectedIds.size).toBe(0)
  })

  it('sweep (mouseDown then mouseEnter) extends range within same scope', () => {
    const steps: RotationEntry[] = [makeStep('a'), makeStep('b'), makeStep('c'), makeStep('d')]
    const { result } = renderHook(() => useStripSelection({ steps, selectable: true }))
    const topScope: EntryScope = { scope: 'top' }
    const fakeEvent = {
      button: 0,
      target: document.createElement('div'),
      stopPropagation() {},
      preventDefault() {},
    } as unknown as MouseEvent
    act(() => result.current.handleBlockMouseDown(topScope, 0, fakeEvent))
    act(() => result.current.handleBlockMouseEnter(topScope, 2))
    expect([...result.current.selectedIds].sort()).toEqual(['a', 'b', 'c'])
  })

  it('selectable=false short-circuits mouseDown', () => {
    const steps: RotationEntry[] = [makeStep('a')]
    const { result } = renderHook(() => useStripSelection({ steps, selectable: false }))
    const topScope: EntryScope = { scope: 'top' }
    const fakeEvent = {
      button: 0,
      target: document.createElement('div'),
      stopPropagation() {},
      preventDefault() {},
    } as unknown as MouseEvent
    act(() => result.current.handleBlockMouseDown(topScope, 0, fakeEvent))
    expect(result.current.selectedIds.size).toBe(0)
  })
})

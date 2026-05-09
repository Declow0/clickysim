// @vitest-environment happy-dom
import { renderHook } from '@testing-library/preact'
import { vi } from 'vitest'
import type { EntryScope } from '@/features/rotation/strip/scope'
import { useStripDrag } from '@/features/rotation/strip/useStripDrag'

describe('useStripDrag', () => {
  it('isDropAt returns false when no drop target', () => {
    const { result } = renderHook(() =>
      useStripDrag({ onMove: vi.fn(), selectedIds: new Set(), clearSelection: vi.fn() }),
    )
    const topScope: EntryScope = { scope: 'top' }
    expect(result.current.isDropAt(topScope, 0, 'before')).toBe(false)
  })

  it('isEndDrop returns false when no drop target', () => {
    const { result } = renderHook(() =>
      useStripDrag({ onMove: vi.fn(), selectedIds: new Set(), clearSelection: vi.fn() }),
    )
    expect(result.current.isEndDrop('some-cond', 'ifSteps', 0)).toBe(false)
  })

  it('handleDragEnd clears state without calling onMove', () => {
    const onMove = vi.fn()
    const clearSelection = vi.fn()
    const { result } = renderHook(() =>
      useStripDrag({ onMove, selectedIds: new Set(), clearSelection }),
    )
    result.current.handleDragEnd()
    expect(onMove).not.toHaveBeenCalled()
    expect(clearSelection).not.toHaveBeenCalled()
  })
})

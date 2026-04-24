// @vitest-environment happy-dom

import { act, renderHook } from '@testing-library/preact'
import { describe, expect, it } from 'vitest'
import { usePopover } from '@/features/rotation/usePopover'

describe('usePopover', () => {
  it('starts closed', () => {
    const { result } = renderHook(() => usePopover())
    expect(result.current.openId).toBeNull()
    expect(result.current.pos).toBeNull()
  })

  it('opens with clamped position', () => {
    const { result } = renderHook(() => usePopover())
    act(() => {
      result.current.open('id1', { left: 50, top: 100 })
    })
    expect(result.current.openId).toBe('id1')
    expect(result.current.pos).toEqual({
      left: 50,
      top: 104, // top + 4 offset per clampPos
    })
  })

  it('clamps left to at least 4', () => {
    const { result } = renderHook(() => usePopover())
    act(() => {
      result.current.open('id1', { left: -100, top: 100 })
    })
    expect(result.current.pos?.left).toBe(4)
  })

  it('reopening same id closes', () => {
    const { result } = renderHook(() => usePopover())
    act(() => result.current.open('id1', { left: 10, top: 20 }))
    act(() => result.current.open('id1', { left: 10, top: 20 }))
    expect(result.current.openId).toBeNull()
  })

  it('opening different id swaps', () => {
    const { result } = renderHook(() => usePopover())
    act(() => result.current.open('id1', { left: 10, top: 20 }))
    act(() => result.current.open('id2', { left: 30, top: 40 }))
    expect(result.current.openId).toBe('id2')
  })

  it('close() resets state', () => {
    const { result } = renderHook(() => usePopover())
    act(() => result.current.open('id1', { left: 10, top: 20 }))
    act(() => result.current.close())
    expect(result.current.openId).toBeNull()
    expect(result.current.pos).toBeNull()
  })
})

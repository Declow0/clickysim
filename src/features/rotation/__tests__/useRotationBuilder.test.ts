// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/preact'
import type { RotationEntry, RotationStep } from '@/domain/rotation'
import { useRotationBuilder } from '@/features/rotation/useRotationBuilder'

describe('useRotationBuilder', () => {
  it('starts with empty rotation in default mode', () => {
    const { result } = renderHook(() => useRotationBuilder())
    expect(result.current.rotation).toEqual([])
  })

  it('addStep appends at top when insertionCtx is top', () => {
    const { result } = renderHook(() => useRotationBuilder())
    act(() => result.current.addStep('Nahida', 'skill'))
    expect(result.current.rotation).toHaveLength(1)
    const step = result.current.rotation[0] as RotationStep
    expect(step.characterKey).toBe('Nahida')
    expect(step.action).toBe('skill')
  })

  it('initialEntries option populates the initial rotation', () => {
    const initial: RotationEntry[] = [
      { id: 'pre1', characterKey: 'Nahida', action: 'skill', params: {} },
    ]
    const { result } = renderHook(() => useRotationBuilder({ initialEntries: initial }))
    expect(result.current.rotation).toHaveLength(1)
    expect(result.current.rotation[0]!.id).toBe('pre1')
  })

  it('fixedCharKey option uses that key for addStep ignoring first arg', () => {
    const { result } = renderHook(() => useRotationBuilder({ fixedCharKey: 'Zhongli' }))
    act(() => result.current.addStep('Nahida', 'skill'))
    const step = result.current.rotation[0] as RotationStep
    expect(step.characterKey).toBe('Zhongli')
  })

  it('addCondition moves insertion context into the new then-block', () => {
    const { result } = renderHook(() => useRotationBuilder())
    act(() => result.current.addCondition())
    expect(result.current.insertionCtx.type).toBe('then')
  })

  it('removeSteps resets insertion context if containing condition is removed', () => {
    const { result } = renderHook(() => useRotationBuilder())
    act(() => result.current.addCondition())
    const condId = result.current.rotation[0]!.id
    act(() => result.current.removeSteps([condId]))
    expect(result.current.insertionCtx.type).toBe('top')
  })

  it('reset clears rotation, selectedCharIndex, and insertionCtx', () => {
    const { result } = renderHook(() => useRotationBuilder())
    act(() => {
      result.current.addStep('Nahida', 'skill')
      result.current.setSelectedCharIndex(3)
      result.current.addCondition()
    })
    expect(result.current.rotation.length).toBeGreaterThan(0)
    expect(result.current.selectedCharIndex).toBe(3)
    expect(result.current.insertionCtx.type).toBe('then')

    act(() => result.current.reset())
    expect(result.current.rotation).toEqual([])
    expect(result.current.selectedCharIndex).toBe(0)
    expect(result.current.insertionCtx).toEqual({ type: 'top' })
  })
})

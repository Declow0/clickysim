import { useCallback, useRef, useState } from 'preact/hooks'
import type {
  ConditionBlock,
  ConditionType,
  GcsimAction,
  PresetEntry,
  RotationEntry,
  RotationStep,
} from '@/domain/rotation'
import { isConditionBlock, presetItemsToRotation } from '@/domain/rotation'
import type { InsertionContext, MoveTarget } from './tree'
import {
  collectById,
  containsId,
  filterDeep,
  findParentContext,
  mapDeep,
  replaceCondition,
} from './tree'

interface RotationBuilderOptions {
  initialEntries?: RotationEntry[]
  fixedCharKey?: string
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useRotationBuilder(options: RotationBuilderOptions = {}) {
  const [rotation, setRotation] = useState<RotationEntry[]>(options.initialEntries ?? [])
  const [selectedCharIndex, setSelectedCharIndex] = useState<number | null>(0)
  const [insertionCtx, setInsertionCtx] = useState<InsertionContext>({ type: 'top' })
  const rotationRef = useRef(rotation)
  rotationRef.current = rotation

  const idCounterRef = useRef(0)
  const nextId = useCallback(() => `step_${++idCounterRef.current}_${Date.now()}`, [])

  const addStep = useCallback(
    (charKey: string, action: GcsimAction) => {
      const effectiveChar = options.fixedCharKey ?? charKey
      const params: Record<string, number | boolean> = {}
      if (action === 'pick_up_crystallize') params.element = 0
      if (action === 'wait') params.count = 60
      const newStep: RotationStep = { id: nextId(), characterKey: effectiveChar, action, params }

      setRotation((prev) => {
        if (insertionCtx.type === 'top') {
          return [...prev, newStep]
        }
        const { condId } = insertionCtx
        const field = insertionCtx.type === 'then' ? 'ifSteps' : 'elseSteps'
        return replaceCondition(prev, condId, (cond) => ({
          ...cond,
          [field]: [...cond[field], newStep],
        }))
      })
    },
    [insertionCtx, options.fixedCharKey, nextId],
  )

  const addCondition = useCallback(() => {
    const id = nextId()
    const cond: ConditionBlock = {
      id,
      conditionType: 'always',
      ifSteps: [],
      elseSteps: [],
    }
    setRotation((prev) => {
      if (insertionCtx.type === 'top') {
        return [...prev, cond]
      }
      const { condId } = insertionCtx
      const field = insertionCtx.type === 'then' ? 'ifSteps' : 'elseSteps'
      return replaceCondition(prev, condId, (parent) => ({
        ...parent,
        [field]: [...parent[field], cond],
      }))
    })
    setInsertionCtx({ type: 'then', condId: id })
  }, [insertionCtx, nextId])

  const endBlock = useCallback(
    (condId: string) => {
      if (insertionCtx.type === 'then' && insertionCtx.condId === condId) {
        setInsertionCtx({ type: 'else', condId })
      } else {
        const parent = findParentContext(rotationRef.current, condId)
        setInsertionCtx(parent ?? { type: 'top' })
      }
    },
    [insertionCtx],
  )

  const updateCondition = useCallback(
    (condId: string, conditionType: ConditionType, characterKey?: string) => {
      setRotation((prev) =>
        replaceCondition(prev, condId, (cond) => {
          const updated: ConditionBlock = { ...cond, conditionType }
          if (conditionType === 'skill_ready' || conditionType === 'burst_ready') {
            if (characterKey !== undefined) updated.characterKey = characterKey
          } else {
            delete updated.characterKey
          }
          return updated
        }),
      )
    },
    [],
  )

  const removeStep = useCallback(
    (id: string) => {
      setRotation((prev) => {
        const next = filterDeep(prev, (e) => e.id !== id)
        if (insertionCtx.type !== 'top' && !containsId(next, insertionCtx.condId)) {
          setInsertionCtx({ type: 'top' })
        }
        return next
      })
    },
    [insertionCtx],
  )

  const removeSteps = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids)
      setRotation((prev) => {
        const next = filterDeep(prev, (e) => !idSet.has(e.id))
        if (insertionCtx.type !== 'top' && !containsId(next, insertionCtx.condId)) {
          setInsertionCtx({ type: 'top' })
        }
        return next
      })
    },
    [insertionCtx],
  )

  const updateParams = useCallback((id: string, params: Record<string, number | boolean>) => {
    setRotation((prev) =>
      mapDeep(prev, (entry) => {
        if (isConditionBlock(entry) || entry.id !== id) return entry
        return { ...entry, params }
      }),
    )
  }, [])

  const moveEntries = useCallback((ids: string[], target: MoveTarget) => {
    const idSet = new Set(ids)
    if (target.scope === 'cond' && idSet.has(target.condId)) return
    setRotation((prev) => {
      const moving = collectById(prev, idSet)
      if (moving.length === 0) return prev
      if (target.scope === 'cond') {
        for (const item of moving) {
          if (isConditionBlock(item) && containsId([item], target.condId)) return prev
        }
      }
      const cleaned = filterDeep(prev, (e) => !idSet.has(e.id))
      if (target.scope === 'top') {
        const result = [...cleaned]
        const insertAt = Math.min(target.index, result.length)
        result.splice(insertAt, 0, ...moving)
        return result
      }
      return replaceCondition(cleaned, target.condId, (cond) => {
        const arr = [...cond[target.field]]
        const insertAt = Math.min(target.index, arr.length)
        arr.splice(insertAt, 0, ...moving)
        return { ...cond, [target.field]: arr }
      })
    })
  }, [])

  const reset = useCallback(() => {
    setRotation([])
    setSelectedCharIndex(0)
    setInsertionCtx({ type: 'top' })
  }, [])

  const insertPreset = useCallback(
    (charKey: string, preset: PresetEntry) => {
      const effectiveChar = options.fixedCharKey ?? charKey
      const newEntries = presetItemsToRotation(preset.steps, effectiveChar, nextId)

      setRotation((prev) => {
        if (insertionCtx.type === 'top') {
          return [...prev, ...newEntries]
        }
        const { condId } = insertionCtx
        const field = insertionCtx.type === 'then' ? 'ifSteps' : 'elseSteps'
        return replaceCondition(prev, condId, (cond) => ({
          ...cond,
          [field]: [...cond[field], ...newEntries],
        }))
      })
    },
    [insertionCtx, options.fixedCharKey, nextId],
  )

  return {
    rotation,
    selectedCharIndex,
    setSelectedCharIndex,
    insertionCtx,
    addStep,
    addCondition,
    endBlock,
    updateCondition,
    removeStep,
    removeSteps,
    moveEntries,
    updateParams,
    insertPreset,
    reset,
  }
}

import { useCallback, useEffect, useState } from 'preact/hooks'
import type { PresetEntry } from '@/domain/rotation'
import { deletePreset, loadPresets, savePreset, updatePreset } from './preset-storage'

export function usePresets(charKey: string | undefined) {
  const [presets, setPresets] = useState<PresetEntry[]>([])
  const [showPresetModal, setShowPresetModal] = useState(false)
  const [editingPresetIndex, setEditingPresetIndex] = useState<number | null>(null)

  // Load presets when selected character changes
  useEffect(() => {
    if (charKey) {
      loadPresets(charKey).then(setPresets)
    } else {
      setPresets([])
    }
  }, [charKey])

  const handleSavePreset = useCallback(
    async (preset: PresetEntry) => {
      if (!charKey) return
      if (editingPresetIndex !== null) {
        await updatePreset(charKey, editingPresetIndex, preset)
      } else {
        await savePreset(charKey, preset)
      }
      setPresets(await loadPresets(charKey))
      setShowPresetModal(false)
      setEditingPresetIndex(null)
    },
    [charKey, editingPresetIndex],
  )

  const handleDeletePreset = useCallback(
    async (index: number) => {
      if (!charKey) return
      await deletePreset(charKey, index)
      setPresets(await loadPresets(charKey))
    },
    [charKey],
  )

  const handleEditPreset = useCallback((index: number) => {
    setEditingPresetIndex(index)
    setShowPresetModal(true)
  }, [])

  const handleNewPreset = useCallback(() => {
    setEditingPresetIndex(null)
    setShowPresetModal(true)
  }, [])

  return {
    presets,
    showPresetModal,
    setShowPresetModal,
    editingPresetIndex,
    setEditingPresetIndex,
    handleSavePreset,
    handleDeletePreset,
    handleEditPreset,
    handleNewPreset,
  }
}

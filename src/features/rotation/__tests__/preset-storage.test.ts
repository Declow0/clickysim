import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deletePreset, loadPresets, savePreset, updatePreset } from '../preset-storage'

// Mock chrome.storage.local
type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }
const store: Record<string, JsonValue> = {}
const mockStorage = {
  get: vi.fn((keys: string[]) => {
    const result: Record<string, JsonValue> = {}
    for (const k of keys) {
      if (k in store) result[k] = store[k]!
    }
    return Promise.resolve(result)
  }),
  set: vi.fn((items: Record<string, JsonValue>) => {
    Object.assign(store, items)
    return Promise.resolve()
  }),
}

vi.stubGlobal('chrome', { storage: { local: mockStorage } })

/** Helper to read store entries as preset objects for assertions */
function storedPresets(key: string): Array<{ name: string; steps: JsonValue[] }> {
  return store[key] as Array<{ name: string; steps: JsonValue[] }>
}

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k]
  vi.clearAllMocks()
})

describe('loadPresets', () => {
  it('returns empty array when no presets exist', async () => {
    const result = await loadPresets('Skirk')
    expect(result).toEqual([])
  })

  it('returns stored presets', async () => {
    store.presets_Skirk = [
      { name: 'Burst combo', steps: [{ action: 'skill' }, { action: 'burst' }] },
    ]
    const result = await loadPresets('Skirk')
    expect(result).toHaveLength(1)
    expect(result[0]!.name).toBe('Burst combo')
    expect(result[0]!.steps).toHaveLength(2)
  })

  it('filters out invalid entries (missing name)', async () => {
    store.presets_Skirk = [
      { name: '', steps: [{ action: 'skill' }] },
      { name: 'Valid', steps: [{ action: 'burst' }] },
    ]
    const result = await loadPresets('Skirk')
    expect(result).toHaveLength(1)
    expect(result[0]!.name).toBe('Valid')
  })

  it('filters out invalid entries (missing steps)', async () => {
    store.presets_Skirk = [
      { name: 'No steps', steps: [] },
      { name: 'Valid', steps: [{ action: 'burst' }] },
    ]
    const result = await loadPresets('Skirk')
    expect(result).toHaveLength(1)
  })

  it('filters out invalid entries (bad step action)', async () => {
    store.presets_Skirk = [
      { name: 'Bad', steps: [{ action: 123 }] },
      { name: 'Valid', steps: [{ action: 'burst' }] },
    ]
    const result = await loadPresets('Skirk')
    expect(result).toHaveLength(1)
  })

  it('filters out non-object entries', async () => {
    store.presets_Skirk = ['garbage', null, 42, { name: 'Valid', steps: [{ action: 'skill' }] }]
    const result = await loadPresets('Skirk')
    expect(result).toHaveLength(1)
    expect(result[0]!.name).toBe('Valid')
  })

  it('returns empty array when storage value is not an array', async () => {
    store.presets_Skirk = 'not an array'
    const result = await loadPresets('Skirk')
    expect(result).toEqual([])
  })

  it('filters out entries with invalid params', async () => {
    store.presets_Skirk = [
      { name: 'Bad params', steps: [{ action: 'skill', params: 'garbage' }] },
      { name: 'Valid', steps: [{ action: 'burst', params: { hold: true } }] },
    ]
    const result = await loadPresets('Skirk')
    expect(result).toHaveLength(1)
    expect(result[0]!.name).toBe('Valid')
  })

  it('accepts a valid condition step', async () => {
    store.presets_Skirk = [
      {
        name: 'Cond',
        steps: [
          {
            conditionType: 'skill_ready',
            ifSteps: [{ action: 'skill' }],
            elseSteps: [{ action: 'burst' }],
          },
        ],
      },
    ]
    const result = await loadPresets('Skirk')
    expect(result).toHaveLength(1)
  })

  it('rejects condition with unknown conditionType', async () => {
    store.presets_Skirk = [
      {
        name: 'Bad cond',
        steps: [{ conditionType: 'sometimes', ifSteps: [{ action: 'skill' }], elseSteps: [] }],
      },
      { name: 'Valid', steps: [{ action: 'skill' }] },
    ]
    const result = await loadPresets('Skirk')
    expect(result).toHaveLength(1)
    expect(result[0]!.name).toBe('Valid')
  })

  it('rejects condition with non-array branches', async () => {
    store.presets_Skirk = [
      {
        name: 'Bad cond',
        steps: [{ conditionType: 'always', ifSteps: 'oops', elseSteps: [] }],
      },
    ]
    expect(await loadPresets('Skirk')).toEqual([])
  })

  it('rejects steps that are not objects', async () => {
    store.presets_Skirk = [{ name: 'Bad', steps: ['just a string'] }]
    expect(await loadPresets('Skirk')).toEqual([])
  })

  it('rejects condition whose nested step is invalid', async () => {
    store.presets_Skirk = [
      {
        name: 'Bad nested',
        steps: [
          {
            conditionType: 'always',
            ifSteps: [{ action: 'not-a-real-action' }],
            elseSteps: [],
          },
        ],
      },
    ]
    expect(await loadPresets('Skirk')).toEqual([])
  })
})

describe('savePreset', () => {
  it('saves a preset to empty storage', async () => {
    await savePreset('Skirk', { name: 'Combo', steps: [{ action: 'skill' }] })
    expect(storedPresets('presets_Skirk')).toHaveLength(1)
    expect(storedPresets('presets_Skirk')[0]!.name).toBe('Combo')
  })

  it('appends to existing presets', async () => {
    store.presets_Skirk = [{ name: 'Old', steps: [{ action: 'burst' }] }]
    await savePreset('Skirk', { name: 'New', steps: [{ action: 'skill' }] })
    expect(storedPresets('presets_Skirk')).toHaveLength(2)
    expect(storedPresets('presets_Skirk')[1]!.name).toBe('New')
  })
})

describe('deletePreset', () => {
  it('removes a preset by index', async () => {
    store.presets_Skirk = [
      { name: 'A', steps: [{ action: 'skill' }] },
      { name: 'B', steps: [{ action: 'burst' }] },
      { name: 'C', steps: [{ action: 'attack' }] },
    ]
    await deletePreset('Skirk', 1)
    expect(storedPresets('presets_Skirk')).toHaveLength(2)
    expect(storedPresets('presets_Skirk')[0]!.name).toBe('A')
    expect(storedPresets('presets_Skirk')[1]!.name).toBe('C')
  })

  it('does nothing if index is out of bounds', async () => {
    store.presets_Skirk = [{ name: 'A', steps: [{ action: 'skill' }] }]
    await deletePreset('Skirk', 5)
    expect(storedPresets('presets_Skirk')).toHaveLength(1)
  })
})

describe('updatePreset', () => {
  it('replaces preset at given index', async () => {
    store.presets_Skirk = [
      { name: 'Old', steps: [{ action: 'skill' }] },
      { name: 'Keep', steps: [{ action: 'burst' }] },
    ]
    await updatePreset('Skirk', 0, { name: 'New', steps: [{ action: 'attack' }] })
    expect(storedPresets('presets_Skirk')[0]!.name).toBe('New')
    expect(storedPresets('presets_Skirk')[1]!.name).toBe('Keep')
  })

  it('does nothing if index is out of bounds', async () => {
    store.presets_Skirk = [{ name: 'A', steps: [{ action: 'skill' }] }]
    await updatePreset('Skirk', 5, { name: 'X', steps: [{ action: 'burst' }] })
    expect(storedPresets('presets_Skirk')).toHaveLength(1)
    expect(storedPresets('presets_Skirk')[0]!.name).toBe('A')
  })

  it('does nothing if index is negative', async () => {
    store.presets_Skirk = [{ name: 'A', steps: [{ action: 'skill' }] }]
    await updatePreset('Skirk', -1, { name: 'X', steps: [{ action: 'burst' }] })
    expect(storedPresets('presets_Skirk')[0]!.name).toBe('A')
  })
})

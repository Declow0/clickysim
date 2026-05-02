// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EnemyConfig, SimOptions } from '@/domain/rotation'
import type { GcsimRawResult } from '@/domain/simulation/types'
import type { TeamData } from '@/domain/team'
import { handleTestRun, mountTestHook, type TestRunPayload } from '../test-hook'

const teamData: TeamData = {
  teamId: 'fake',
  name: 'Fake Team',
  characters: [
    {
      key: 'Flins',
      element: 'electro',
      rarity: 5,
      level: 90,
      ascension: 6,
      constellation: 6,
      talent: { auto: 1, skill: 10, burst: 10 },
      weapon: { key: 'BloodsoakedRuins', level: 90, ascension: 6, refinement: 2 },
      artifacts: [],
      avatarUrl: '',
    },
  ],
}

const simOptions: SimOptions = {
  iterations: 1,
  swapDelay: 12,
  cycles: 1,
  energyInterval: [480, 720],
  energyAmount: 1,
  verdantDew: 0,
}

const enemyConfig: EnemyConfig = {
  level: 90,
  hp: 1000,
  resistance: {},
  position: { x: 0, y: 2.4 },
  radius: 2,
  frozen: false,
  immunityOverrides: {},
}

const fakeRawResult: GcsimRawResult = {
  stats: {
    dps: { mean: 100, min: 80, max: 120, Q1: 90, Q2: 100, Q3: 110, sd: 10 },
    duration: { mean: 20, min: 19, max: 21, Q1: 19.5, Q2: 20, Q3: 20.5, sd: 0.5 },
    character_dps: [{ mean: 100, min: 80, max: 120, sd: 10 }],
    source_dps: [
      {
        sources: {
          Burst: { mean: 100, min: 80, max: 120, sd: 10 },
        },
      },
    ],
    failed_actions: [],
    warnings: {},
  },
}

describe('handleTestRun', () => {
  const readerStub = {
    readTeam: vi.fn().mockReturnValue(null),
  } as unknown as Parameters<typeof handleTestRun>[1]

  it('returns ok=false when team cannot be read', async () => {
    const payload: TestRunPayload = {
      teamId: 'team_missing',
      rotation: [],
      simOptions,
      enemyConfig,
    }
    const detectTeam = vi.fn().mockReturnValue(null)
    const runSimulation = vi.fn()
    const result = await handleTestRun(payload, readerStub, detectTeam, runSimulation)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/team/i)
  })

  it('runs full pipeline and returns adapted breakdown when team is present', async () => {
    const detectTeam = vi.fn().mockReturnValue(teamData)
    const runSimulation = vi.fn().mockResolvedValue(fakeRawResult)
    const payload: TestRunPayload = {
      teamId: 'fake',
      rotation: [{ id: 's1', characterKey: 'Flins', action: 'burst', params: {} }],
      simOptions,
      enemyConfig,
    }
    const result = await handleTestRun(payload, readerStub, detectTeam, runSimulation)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.gcsimConfig).toMatch(/flins char lvl=90/)
      expect(result.data.breakdown).toHaveLength(1)
      expect(result.data.breakdown[0]?.characterKey).toBe('Flins')
      expect(result.data.rawDps.mean).toBe(100)
      expect(result.data.rawDuration.mean).toBe(20)
    }
    expect(runSimulation).toHaveBeenCalledOnce()
  })

  it('returns ok=false when simulation throws', async () => {
    const detectTeam = vi.fn().mockReturnValue(teamData)
    const runSimulation = vi.fn().mockRejectedValue(new Error('wasm exploded'))
    const payload: TestRunPayload = {
      teamId: 'fake',
      rotation: [{ id: 's1', characterKey: 'Flins', action: 'burst', params: {} }],
      simOptions,
      enemyConfig,
    }
    const result = await handleTestRun(payload, readerStub, detectTeam, runSimulation)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/wasm exploded/)
  })
})

describe('postMessage protocol', () => {
  let originalAddEventListener: typeof window.addEventListener
  let originalPostMessage: typeof window.postMessage
  let listeners: Array<(ev: MessageEvent) => void>

  beforeEach(() => {
    listeners = []
    originalAddEventListener = window.addEventListener.bind(window)
    originalPostMessage = window.postMessage.bind(window)
    window.addEventListener = ((type: string, fn: EventListener) => {
      if (type === 'message') listeners.push(fn as (ev: MessageEvent) => void)
    }) as typeof window.addEventListener
    window.postMessage = vi.fn() as unknown as typeof window.postMessage
  })
  afterEach(() => {
    window.addEventListener = originalAddEventListener
    window.postMessage = originalPostMessage
  })

  it('responds with matching requestId and passes payload to handler', async () => {
    const handler = vi.fn().mockResolvedValue({ ok: true, data: { foo: 'bar' } })
    mountTestHook(handler)
    const payload = {
      teamId: 'x',
      rotation: [],
      simOptions,
      enemyConfig,
    } as unknown as TestRunPayload
    listeners[0]?.({
      source: window,
      data: { type: 'CLICKYSIM_TEST_RUN', requestId: 'req-1', payload },
    } as unknown as MessageEvent)
    await new Promise((r) => setTimeout(r, 0))
    expect(handler).toHaveBeenCalledWith(payload)
    expect(window.postMessage).toHaveBeenCalledWith(
      { type: 'CLICKYSIM_TEST_RESULT', requestId: 'req-1', ok: true, data: { foo: 'bar' } },
      '*',
    )
  })

  it('ignores messages from other windows', async () => {
    const handler = vi.fn()
    mountTestHook(handler)
    listeners[0]?.({
      source: {} as Window,
      data: { type: 'CLICKYSIM_TEST_RUN', requestId: 'req-1', payload: {} },
    } as unknown as MessageEvent)
    expect(handler).not.toHaveBeenCalled()
  })

  it('ignores messages of other types', async () => {
    const handler = vi.fn()
    mountTestHook(handler)
    listeners[0]?.({
      source: window,
      data: { type: 'OTHER_MESSAGE', requestId: 'r', payload: {} },
    } as unknown as MessageEvent)
    expect(handler).not.toHaveBeenCalled()
  })
})

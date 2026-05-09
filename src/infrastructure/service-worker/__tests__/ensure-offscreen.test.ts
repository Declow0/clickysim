import { vi } from 'vitest'
import { createOffscreenHandshake } from '../handshake'

function makeChromeStub(existingContexts: unknown[] = []) {
  return {
    runtime: {
      id: 'ext-id',
      ContextType: { OFFSCREEN_DOCUMENT: 'OFFSCREEN_DOCUMENT' },
      getContexts: vi.fn().mockResolvedValue(existingContexts),
    },
    offscreen: {
      createDocument: vi.fn().mockResolvedValue(undefined),
      Reason: { WORKERS: 'WORKERS' },
    },
  } as unknown as typeof chrome
}

describe('createOffscreenHandshake', () => {
  it('resolves when signalReady is called before timeout', async () => {
    const hs = createOffscreenHandshake(makeChromeStub(), 5000)
    const p = hs.ensure()
    hs.signalReady()
    await expect(p).resolves.toBeUndefined()
  })

  it('short-circuits when an offscreen document already exists', async () => {
    const chromeStub = makeChromeStub([{ contextId: 'x' }])
    const hs = createOffscreenHandshake(chromeStub, 5000)
    await expect(hs.ensure()).resolves.toBeUndefined()
    expect(chromeStub.offscreen.createDocument).not.toHaveBeenCalled()
  })

  it('rejects with timeout when signalReady never fires', async () => {
    vi.useFakeTimers()
    try {
      const hs = createOffscreenHandshake(makeChromeStub(), 50)
      const p = hs.ensure()
      vi.advanceTimersByTime(60)
      await expect(p).rejects.toThrow(/handshake timeout/i)
    } finally {
      vi.useRealTimers()
    }
  })
})

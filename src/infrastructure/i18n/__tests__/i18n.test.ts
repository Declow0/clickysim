import { afterEach, beforeEach, vi } from 'vitest'

describe('ensureI18n', () => {
  const originalChrome = globalThis.chrome

  function mockChrome(sendMessage: (msg: unknown) => Promise<unknown>) {
    Object.defineProperty(globalThis, 'chrome', {
      value: { runtime: { sendMessage } },
      configurable: true,
    })
  }

  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    Object.defineProperty(globalThis, 'chrome', { value: originalChrome, configurable: true })
  })

  it('resolves even when sendMessage rejects (invalidated extension context)', async () => {
    mockChrome(() => Promise.reject(new Error('Extension context invalidated')))
    const { ensureI18n } = await import('../i18n')
    await expect(ensureI18n()).resolves.toBeUndefined()
  })

  it('resolves when SW returns null bundle', async () => {
    mockChrome(() => Promise.resolve({ bundle: null }))
    const { ensureI18n } = await import('../i18n')
    await expect(ensureI18n()).resolves.toBeUndefined()
  })

  it('requests the detected language and falls back to English when different', async () => {
    const storageMock = { getItem: vi.fn().mockReturnValue('ru') } as unknown as Storage
    Object.defineProperty(globalThis, 'localStorage', { value: storageMock, configurable: true })
    const sendMessage = vi.fn((_msg: { lng: string }) =>
      Promise.resolve({ bundle: { ui: { refresh: 'Test' } } }),
    )
    mockChrome(sendMessage as unknown as (msg: unknown) => Promise<unknown>)
    const { ensureI18n } = await import('../i18n')
    await ensureI18n()
    const langs = sendMessage.mock.calls.map((c) => c[0].lng)
    expect(langs).toEqual(['ru', 'en'])
  })
})

describe('detectInitialLanguage', () => {
  let originalLocalStorage: Storage
  beforeEach(() => {
    originalLocalStorage = globalThis.localStorage
  })
  afterEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: originalLocalStorage,
      configurable: true,
    })
  })

  it('returns stored language when supported', async () => {
    const mock = { getItem: vi.fn().mockReturnValue('ru') } as unknown as Storage
    Object.defineProperty(globalThis, 'localStorage', { value: mock, configurable: true })
    const { detectInitialLanguage } = await import('../i18n')
    expect(detectInitialLanguage()).toBe('ru')
  })

  it('falls back to en when stored value not supported', async () => {
    const mock = { getItem: vi.fn().mockReturnValue('xx') } as unknown as Storage
    Object.defineProperty(globalThis, 'localStorage', { value: mock, configurable: true })
    const { detectInitialLanguage } = await import('../i18n')
    expect(detectInitialLanguage()).toBe('en')
  })

  it('falls back to en when localStorage throws', async () => {
    const mock = {
      getItem: () => {
        throw new Error('denied')
      },
    } as unknown as Storage
    Object.defineProperty(globalThis, 'localStorage', { value: mock, configurable: true })
    const { detectInitialLanguage } = await import('../i18n')
    expect(detectInitialLanguage()).toBe('en')
  })
})

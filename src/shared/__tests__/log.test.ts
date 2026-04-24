import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('log', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.restoreAllMocks()
  })

  it('in DEV mode calls console.debug/info/warn/error with prefix', async () => {
    vi.stubEnv('DEV', true)
    const debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {})
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { log } = await import('../log')
    log.debug('hello', 1)
    log.info('x')
    log.warn('y')
    log.error('z')
    expect(debugSpy).toHaveBeenCalledWith('[clickysim]', 'hello', 1)
    expect(infoSpy).toHaveBeenCalledWith('[clickysim]', 'x')
    expect(warnSpy).toHaveBeenCalledWith('[clickysim]', 'y')
    expect(errorSpy).toHaveBeenCalledWith('[clickysim]', 'z')
  })

  it('in prod mode all methods are no-ops', async () => {
    vi.stubEnv('DEV', false)
    const debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { log } = await import('../log')
    log.debug('should not emit')
    log.error('should not emit either')
    expect(debugSpy).not.toHaveBeenCalled()
    expect(errorSpy).not.toHaveBeenCalled()
  })
})

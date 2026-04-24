export interface OffscreenHandshake {
  ensure(): Promise<void>
  signalReady(): void
}

export function createOffscreenHandshake(
  chromeLike: typeof chrome,
  timeoutMs = 5000,
): OffscreenHandshake {
  let offscreenReady = false
  let readyResolve: (() => void) | null = null
  let pendingSignal = false

  return {
    async ensure(): Promise<void> {
      if (offscreenReady) return

      const ready = new Promise<void>((resolve) => {
        if (pendingSignal) {
          pendingSignal = false
          resolve()
          return
        }
        readyResolve = resolve
      })

      const timeout = new Promise<void>((_, reject) =>
        setTimeout(() => reject(new Error('Offscreen handshake timeout')), timeoutMs),
      )

      const work = (async () => {
        const contexts = await chromeLike.runtime
          .getContexts({ contextTypes: [chromeLike.runtime.ContextType.OFFSCREEN_DOCUMENT] })
          .catch(() => [])

        if (contexts.length > 0) {
          return
        }

        await chromeLike.offscreen.createDocument({
          url: 'src/infrastructure/offscreen/offscreen.html',
          reasons: [chromeLike.offscreen.Reason.WORKERS],
          justification: 'Run gcsim WASM simulations',
        })

        await ready
      })()

      await Promise.race([work, timeout])
      offscreenReady = true
    },
    signalReady(): void {
      if (readyResolve) {
        readyResolve()
        readyResolve = null
      } else {
        pendingSignal = true
      }
    },
  }
}

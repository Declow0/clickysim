/**
 * DOM observation helpers for the preloader.
 *
 * `_Side_` (side-view avatar) is excluded everywhere — GO uses these for the
 * character tab strip, and matching them would resolve assets prematurely.
 */

const PAGE_LOAD_TIMEOUT = 2000 // ms

/** Wait until any <img> src contains `prefix` (excluding _Side_), or until timeout. */
export function waitForImage(prefix: string): Promise<void> {
  return new Promise((resolve) => {
    function check(): boolean {
      for (const img of document.querySelectorAll('img')) {
        const src = (img as HTMLImageElement).src
        if (src.includes(prefix) && !src.includes('_Side_')) return true
      }
      return false
    }
    if (check()) {
      resolve()
      return
    }
    const timeout = setTimeout(() => {
      observer.disconnect()
      resolve()
    }, PAGE_LOAD_TIMEOUT)
    const observer = new MutationObserver(() => {
      if (check()) {
        clearTimeout(timeout)
        observer.disconnect()
        resolve()
      }
    })
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src'],
    })
  })
}

/** Capture first img src matching a pattern from current DOM (excludes _Side_ avatars) */
export function captureImageSrc(pattern: string): string | null {
  for (const img of document.querySelectorAll('img')) {
    const src = (img as HTMLImageElement).src
    if (src?.includes(pattern) && !src.includes('_Side_')) return src
  }
  return null
}

/** Capture all unique img srcs matching a pattern from current DOM (excludes _Side_ avatars) */
export function captureAllImageSrcs(pattern: string): string[] {
  const results: string[] = []
  const seen = new Set<string>()
  for (const img of document.querySelectorAll('img')) {
    const src = (img as HTMLImageElement).src
    if (src?.includes(pattern) && !src.includes('_Side_') && !seen.has(src)) {
      seen.add(src)
      results.push(src)
    }
  }
  return results
}

/** One animation frame + 50ms — lets GO finish a route swap before we observe DOM. */
export function waitFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 50)))
}

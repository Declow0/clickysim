/** Full-screen "Loading data..." overlay shown while the preloader navigates GO. */

import i18next from 'i18next'

const OVERLAY_ID = 'go-ext-preload-overlay'

export function showOverlay(): void {
  if (document.getElementById(OVERLAY_ID)) return
  const overlay = document.createElement('div')
  overlay.id = OVERLAY_ID
  overlay.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background: #0C1020; z-index: 9999;
    display: flex; align-items: center; justify-content: center;
    color: rgba(255,255,255,0.7); font-family: 'Roboto', sans-serif; font-size: 14px;
  `
  const center = document.createElement('div')
  center.style.textAlign = 'center'
  const spinner = document.createElement('div')
  spinner.style.cssText =
    'border:2px solid rgba(255,255,255,0.1);border-top-color:#1e78c8;border-radius:50%;width:24px;height:24px;animation:go-ext-preload-spin .7s linear infinite;margin:0 auto 12px'
  center.appendChild(spinner)
  const loadingKey = 'ui.loading'
  const loadingText = i18next.t(loadingKey)
  center.appendChild(
    document.createTextNode(loadingText && loadingText !== loadingKey ? loadingText : 'Loading…'),
  )
  const style = document.createElement('style')
  style.textContent = '@keyframes go-ext-preload-spin{to{transform:rotate(360deg)}}'
  overlay.appendChild(center)
  overlay.appendChild(style)
  document.body.appendChild(overlay)
}

export function hideOverlay(): void {
  document.getElementById(OVERLAY_ID)?.remove()
}

import { h, render } from 'preact'
import { App } from '@/app/App'
import { styles } from '@/app/styles'
import { isPreloading } from '@/features/team/asset-preloader'
import { GOReader } from '@/features/team/go-reader'
import { changeLanguage, ensureI18n } from '@/infrastructure/i18n/i18n'
import { log } from '@/shared/log'

const MOUNT_ID = 'go-ext-rotations'

/**
 * GO is a SPA with hash routing: #/teams/:teamId
 * We inject when the URL matches a team page.
 * MUI uses dynamic class names, so we find the main content
 * container inside #root instead of matching a specific class.
 */
function isTeamPage(): boolean {
  return window.location.hash.includes('/teams/')
}

/**
 * Find the best injection point inside GO's page.
 * The team page structure is:
 *   MuiBox (main column container)
 *     └─ CardThemed (team name + character tabs)
 *     └─ ... (content below)
 *
 * We find the CardThemed that contains the team tabs,
 * then insert after it INSIDE its parent Box container.
 */
function findAnchor(): Element | null {
  // Find all tablists — the team character selector has one
  const tablists = document.querySelectorAll('[role="tablist"]')
  for (const tablist of tablists) {
    // Check if this tablist has a tab with "Team Settings" text or GroupsIcon
    const tabs = tablist.querySelectorAll('[role="tab"]')
    for (const tab of tabs) {
      if (tab.textContent?.includes('Team Setting')) {
        // Found the team tabs. Walk up to the CardThemed (MuiCard-root)
        const card = tablist.closest('.MuiCard-root')
        if (card) return card
      }
    }
  }
  return null
}

function tryInject() {
  if (!isTeamPage()) {
    // Not on a team page — remove mount if it exists
    document.getElementById(MOUNT_ID)?.remove()
    return
  }

  if (document.getElementById(MOUNT_ID)) return // already mounted

  const anchor = findAnchor()
  if (!anchor) return

  const host = document.createElement('div')
  host.id = MOUNT_ID
  anchor.parentElement?.insertBefore(host, anchor.nextSibling)

  const shadow = host.attachShadow({ mode: 'open' })

  const styleEl = document.createElement('style')
  styleEl.textContent = styles
  shadow.appendChild(styleEl)

  const appRoot = document.createElement('div')
  appRoot.className = 'go-ext-root'
  shadow.appendChild(appRoot)

  const reader = new GOReader()
  render(h(App, { reader }), appRoot)
  log.debug('UI injected')
}

async function init() {
  log.debug('Content script loaded')
  await ensureI18n().catch((err) => log.warn('i18n init failed', err))

  // Watch for DOM changes (SPA navigation, component renders)
  const observer = new MutationObserver(() => {
    if (!isPreloading) tryInject()
  })
  observer.observe(document.body, { childList: true, subtree: true })

  // Watch for hash changes (SPA navigation)
  window.addEventListener('hashchange', () => {
    // Don't remount during asset preloading — the preloader navigates GO pages
    // and we must preserve the running App's state
    if (isPreloading) return
    document.getElementById(MOUNT_ID)?.remove()
    // Small delay to let GO render the new page
    setTimeout(tryInject, 300)
  })

  // Forward GO language changes into our i18next runtime.
  // storage event only fires across tabs — same-tab writes are invisible, so
  // we poll localStorage.i18nextLng on an interval as well.
  const readLng = (): string | null => {
    try {
      return localStorage.getItem('i18nextLng')
    } catch {
      return null
    }
  }
  const applyLng = (lng: string) => {
    changeLanguage(lng).catch((err) => log.warn('i18n language change failed', err))
  }
  let lastKnownLng = readLng()
  window.addEventListener('storage', (e) => {
    if (e.key === 'i18nextLng' && e.newValue && e.newValue !== lastKnownLng) {
      lastKnownLng = e.newValue
      applyLng(e.newValue)
    }
  })
  setInterval(() => {
    const current = readLng()
    if (current && current !== lastKnownLng) {
      lastKnownLng = current
      applyLng(current)
    }
  }, 1000)

  tryInject()

  if (import.meta.env.MODE === 'e2e') {
    const [{ handleTestRun, mountTestHook }, { detectTeam }] = await Promise.all([
      import('./test-hook'),
      import('@/features/team/useTeamLoader'),
    ])
    type GcsimRawResult = import('@/domain/simulation/types').GcsimRawResult
    type ExtensionMessage = import('@/infrastructure/messaging/types').ExtensionMessage
    const reader = new GOReader()

    const runSimulation = (config: string): Promise<GcsimRawResult> =>
      new Promise<GcsimRawResult>((resolve, reject) => {
        const timeout = setTimeout(() => {
          chrome.runtime.onMessage.removeListener(listener)
          reject(new Error('WASM simulation timeout (600s)'))
        }, 600_000)
        function listener(msg: ExtensionMessage): void {
          if (msg.target !== 'content') return
          if (msg.type === 'SIM_RESULT' && msg.level === 'ideal') {
            clearTimeout(timeout)
            chrome.runtime.onMessage.removeListener(listener)
            resolve(msg.result)
          } else if (msg.type === 'SIM_ERROR' && msg.level === 'ideal') {
            clearTimeout(timeout)
            chrome.runtime.onMessage.removeListener(listener)
            reject(new Error(msg.error))
          }
        }
        chrome.runtime.onMessage.addListener(listener)
        chrome.runtime.sendMessage({
          target: 'offscreen',
          type: 'RUN_SIMULATION',
          configs: [{ level: 'ideal', config }],
        } satisfies ExtensionMessage)
      })

    mountTestHook((payload) => handleTestRun(payload, reader, detectTeam, runSimulation))
    log.debug('[E2E] test hook mounted')
  }
}

function start() {
  init().catch((err) => log.error('Content script init failed', err))
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start)
} else {
  start()
}

import type { ExtensionMessage, LoadLocaleResponse } from '@/infrastructure/messaging/types'
import { log } from '@/shared/log'
import { createOffscreenHandshake } from './handshake'

const SUPPORTED_LOCALES = new Set([
  'chs',
  'cht',
  'de',
  'en',
  'es',
  'fr',
  'id',
  'it',
  'ja',
  'ko',
  'pt',
  'ru',
  'th',
  'tr',
  'vi',
])

log.debug('Service worker loaded')

const handshake = createOffscreenHandshake(chrome, 5000)

chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false

  if (message.target === 'sw' && message.type === 'OFFSCREEN_READY') {
    handshake.signalReady()
    return false
  }

  if (message.target === 'sw' && message.type === 'LOAD_LOCALE') {
    if (!SUPPORTED_LOCALES.has(message.lng)) {
      sendResponse({ bundle: null } satisfies LoadLocaleResponse)
      return false
    }
    ;(async () => {
      try {
        const url = chrome.runtime.getURL(`locales/${message.lng}.json`)
        const res = await fetch(url)
        if (!res.ok) {
          sendResponse({ bundle: null } satisfies LoadLocaleResponse)
          return
        }
        const bundle = (await res.json()) as Record<string, unknown>
        sendResponse({ bundle } satisfies LoadLocaleResponse)
      } catch (err) {
        log.warn('LOAD_LOCALE failed', message.lng, err)
        sendResponse({ bundle: null } satisfies LoadLocaleResponse)
      }
    })()
    return true
  }

  if (message.target === 'offscreen' && message.type === 'RUN_SIMULATION') {
    ;(async () => {
      try {
        await handshake.ensure()
        log.debug('Offscreen ready, forwarding RUN_SIMULATION')
        const resp = await chrome.runtime.sendMessage(message)
        log.debug('Offscreen responded')
        sendResponse(resp)
      } catch (err) {
        log.error('Simulation failed:', err)
        sendResponse({ error: String(err) })
      }
    })()
    return true
  }

  if (message.target === 'content') {
    // E2E builds also accept localhost so the test harness's content script receives
    // SIM_RESULT / SIM_ERROR / SIM_PROGRESS broadcasts. Production stays GO-only.
    const tabUrls =
      import.meta.env.MODE === 'e2e'
        ? ['*://frzyc.github.io/genshin-optimizer/*', 'http://localhost:*/*']
        : ['*://frzyc.github.io/genshin-optimizer/*']
    chrome.tabs.query({ url: tabUrls }, (tabs) => {
      for (const tab of tabs) {
        if (tab.id) chrome.tabs.sendMessage(tab.id, message).catch(() => {})
      }
    })
    return false
  }

  return false
})

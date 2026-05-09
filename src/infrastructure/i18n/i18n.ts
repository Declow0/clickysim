import i18next from 'i18next'
import type { LoadLocaleResponse } from '@/infrastructure/messaging/types'
import { log } from '@/shared/log'
import type { I18nKey } from './keys'

const SUPPORTED = [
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
] as const
export type SupportedLng = (typeof SUPPORTED)[number]

function isSupported(lng: string | null): lng is SupportedLng {
  return !!lng && (SUPPORTED as readonly string[]).includes(lng)
}

export function detectInitialLanguage(): SupportedLng {
  try {
    const stored = localStorage.getItem('i18nextLng')
    if (isSupported(stored)) return stored
  } catch {
    // localStorage access denied — fall back
  }
  return 'en'
}

let initPromise: Promise<void> | null = null

export function ensureI18n(): Promise<void> {
  if (initPromise) return initPromise
  initPromise = i18next
    .init({
      lng: detectInitialLanguage(),
      fallbackLng: 'en',
      supportedLngs: SUPPORTED as unknown as string[],
      load: 'languageOnly',
      returnNull: false,
      resources: {},
      partialBundledLanguages: true,
    })
    .then(async () => {
      const lng = i18next.language as SupportedLng
      await loadLanguage(lng)
      if (lng !== 'en') await loadLanguage('en')
    })
  return initPromise
}

async function loadLanguage(lng: SupportedLng): Promise<void> {
  try {
    const resp = (await chrome.runtime.sendMessage({
      target: 'sw',
      type: 'LOAD_LOCALE',
      lng,
    })) as LoadLocaleResponse | undefined
    const bundle = resp?.bundle
    if (!bundle || typeof bundle !== 'object') return
    i18next.addResourceBundle(lng, 'translation', bundle, true, true)
  } catch (err) {
    log.warn('i18n loadLanguage failed', lng, err)
  }
}

export async function changeLanguage(lng: string): Promise<void> {
  if (!isSupported(lng)) return
  await loadLanguage(lng)
  await i18next.changeLanguage(lng)
}

export type { I18nKey }
export { i18next }

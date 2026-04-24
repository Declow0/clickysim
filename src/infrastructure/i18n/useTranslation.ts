import i18next from 'i18next'
import { useSyncExternalStore } from 'preact/compat'
import type { I18nKey } from './keys'

type TranslateFn = (key: I18nKey | string, params?: Record<string, string | number>) => string

function subscribe(callback: () => void): () => void {
  i18next.on('languageChanged', callback)
  i18next.on('loaded', callback)
  return () => {
    i18next.off('languageChanged', callback)
    i18next.off('loaded', callback)
  }
}

function getSnapshot(): string {
  return i18next.language
}

export function useTranslation(): { t: TranslateFn; language: string } {
  const language = useSyncExternalStore(subscribe, getSnapshot)
  const t: TranslateFn = (key, params) => {
    const translate = i18next.t as (k: string, opts?: Record<string, string | number>) => string
    return translate(key, params)
  }
  return { t, language }
}

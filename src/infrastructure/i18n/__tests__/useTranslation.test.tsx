// @vitest-environment happy-dom
import { render, screen } from '@testing-library/preact'
import i18next from 'i18next'
import { beforeEach } from 'vitest'
import { useTranslation } from '../useTranslation'

function Probe() {
  const { t } = useTranslation()
  return <div data-testid="probe">{t('hello')}</div>
}

describe('useTranslation', () => {
  beforeEach(async () => {
    await i18next.init({
      lng: 'en',
      fallbackLng: 'en',
      resources: {
        en: { translation: { hello: 'Hello' } },
        ru: { translation: { hello: 'Привет' } },
      },
    })
  })

  it('returns translated string for current language', () => {
    render(<Probe />)
    expect(screen.getByTestId('probe').textContent).toBe('Hello')
  })

  it('re-renders when languageChanged fires', async () => {
    render(<Probe />)
    await i18next.changeLanguage('ru')
    expect(screen.getByTestId('probe').textContent).toBe('Привет')
  })
})

import { useTranslation } from '@/infrastructure/i18n/useTranslation'

interface SimulateButtonsProps {
  onExport: () => void
  onSimulate: () => void
  isSimulating: boolean
  canSimulate: boolean
}

export function SimulateButtons({
  onExport,
  onSimulate,
  isSimulating,
  canSimulate,
}: SimulateButtonsProps) {
  const { t } = useTranslation()
  return (
    <div style={{ display: 'flex', gap: '6px' }}>
      <button type="button" class="btn-primary is-large btn-secondary" onClick={onExport}>
        <svg
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
        {t('ui.export')}
      </button>
      <button
        type="button"
        class="btn-primary is-large"
        onClick={onSimulate}
        disabled={!canSimulate}
      >
        {isSimulating ? (
          <span class="spinner" />
        ) : (
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
        {t('ui.simulate')}
      </button>
    </div>
  )
}

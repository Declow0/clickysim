interface FeatureErrorCardProps {
  title: string
  error: Error
  onReset: () => void
}

export function FeatureErrorCard({ title, error, onReset }: FeatureErrorCardProps) {
  const showDetails = import.meta.env.DEV
  return (
    <div class="rot-panel rot-panel--error" role="alert" aria-live="assertive">
      <div class="feature-error-title">{title} — error</div>
      <div class="feature-error-message">{error.message}</div>
      {showDetails && error.stack && (
        <details>
          <summary>Details</summary>
          <pre class="feature-error-stack">{error.stack}</pre>
        </details>
      )}
      <button type="button" class="btn-primary btn-secondary" onClick={onReset}>
        Reset
      </button>
    </div>
  )
}

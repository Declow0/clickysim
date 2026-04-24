import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import { useFocusTrap } from '@/shared/ui/useFocusTrap'

interface ExportModalProps {
  config: string
  onClose: () => void
}

export function ExportModal({ config, onClose }: ExportModalProps) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])
  useFocusTrap(dialogRef, onClose)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(config)
      setCopied(true)
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard API may fail if page is not focused
    }
  }, [config])

  const handleOverlayClick = useCallback(
    (e: MouseEvent) => {
      if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
        onClose()
      }
    },
    [onClose],
  )

  return (
    <div class="modal-overlay" onClick={handleOverlayClick}>
      <div
        class="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
        ref={dialogRef}
      >
        <div class="modal-header">
          <h3 id="export-modal-title">
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            gcsim Config
          </h3>
          <button type="button" class="modal-close" aria-label="Close" onClick={onClose}>
            {'\u00d7'}
          </button>
        </div>
        <div class="modal-body">
          <pre class="config-readonly">{config}</pre>
        </div>
        <div class="modal-footer">
          <button
            type="button"
            class={`btn-primary${copied ? ' copied' : ''}`}
            onClick={handleCopy}
          >
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>
    </div>
  )
}

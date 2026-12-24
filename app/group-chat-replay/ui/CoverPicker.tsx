import { CSSProperties, useEffect, useRef } from 'react'

// Opens over the first slide. Every choice is on screen at once, and picking one closes it.
export function CoverPicker({
  choices,
  photoUrls,
  chosen,
  compact,
  leaving,
  onChoose,
  onClose,
}: {
  choices: string[]
  photoUrls: Record<string, string>
  chosen?: string
  compact?: boolean
  onChoose: (path: string) => void
  leaving: boolean
  onClose: () => void
}) {
  const total = choices.length
  const gridRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const grid = gridRef.current
    ;(
      grid?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? grid?.querySelector('button')
    )?.focus()
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const columns = compact
    ? total > 4
      ? 3
      : Math.min(total, 2)
    : total > 4
      ? Math.ceil(total / 2)
      : total
  return (
    <div
      className={`gcw-step gcw-cover ${leaving ? 'is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Pick a cover photo"
      inert={leaving}
    >
      <div className="gcw-section-head">
        <h2>Pick a cover photo</h2>
        <p className="gcw-body">It goes on the first slide and the group’s share card</p>
      </div>
      <div className="gcw-cover-room">
        <div
          ref={gridRef}
          className="gcw-cover-grid"
          role="group"
          aria-label="Cover photos"
          style={{ '--cols': columns, '--rows': Math.ceil(total / columns) } as CSSProperties}
        >
          {choices.map((path, index) => (
            <button
              key={path}
              type="button"
              onClick={() => {
                onChoose(path)
                onClose()
              }}
              aria-pressed={chosen === path}
              aria-label={`Photo ${index + 1} of ${total}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrls[path]} alt="" />
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="12" fill="var(--gcw-accent)" />
                <path
                  d="M7 12.5l3.4 3.4L17 9"
                  fill="none"
                  stroke="#0b0b0d"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div className="gcw-step-foot">
        <button type="button" className="gcw-btn gcw-btn-secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}

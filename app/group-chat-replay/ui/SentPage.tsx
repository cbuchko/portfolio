import { DragEvent, useRef, useState } from 'react'
import { Brought, fromDropped, fromPicked } from '../backup/brought'
import { Mascot } from './Mascot'
import { Glimpses } from './OpeningPage'

/*
 * Where the link in the PDF goes. Whoever opens it has the PDF already, however it was sent to them.
 * All they have to do is choose it. It is also their first look at all this, so it is the opening
 * page with another button.
 */

export function SentPage({
  opening,
  error,
  onBring,
  onBack,
}: {
  opening: boolean
  error: string | null
  onBring: (brought: Brought) => void
  // Only for somebody who didn't come straight from the link.
  onBack?: () => void
}) {
  const [over, setOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setOver(false)
    onBring(fromDropped(event.dataTransfer, 'replay'))
  }

  return (
    <main
      className={`gcw-step gcw-open gcw-sent ${over ? 'is-over' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
      }}
      onDrop={onDrop}
    >
      <div className="gcw-open-words">
        <Mascot />
        <h1>Your group chat has a replay</h1>
        <p>The funniest messages, the biggest days and a celebration of your friendship</p>
        {/* No list of file types: iPhones grey out the ones they don't know. */}
        <input
          ref={inputRef}
          type="file"
          hidden
          onChange={(event) => {
            const [file] = event.target.files ?? []
            event.target.value = ''
            if (file) onBring(fromPicked([file], 'replay'))
          }}
        />
        <button
          type="button"
          className="gcw-btn gcw-btn-big"
          disabled={opening}
          onClick={() => inputRef.current?.click()}
        >
          {opening ? 'Opening…' : 'Choose the PDF'}
        </button>
        <p className={`gcw-open-note ${error ? 'gcw-error' : ''}`} role="status">
          {error ??
            (onBack ? 'It’s the PDF you were sent' : 'It’s the same PDF you used to get here')}
        </p>
        {onBack && (
          <button type="button" className="gcw-link" onClick={onBack}>
            Back
          </button>
        )}
      </div>
      <Glimpses />
    </main>
  )
}

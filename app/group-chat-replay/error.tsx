'use client'

import './styles.css'
import './setup.css'

export default function ReplayError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="gcw is-app">
      <main className="gcw-step gcw-broken">
        <h1>That didn’t work</h1>
        <p className="gcw-body">Your chat is still on your device. Start again to replay it.</p>
        <button type="button" className="gcw-btn" onClick={reset}>
          Start again
        </button>
      </main>
    </div>
  )
}

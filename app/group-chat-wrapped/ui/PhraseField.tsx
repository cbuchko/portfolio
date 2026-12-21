'use client'

import { PhraseHit } from '../stats/types'

const COLORS = ['#ff4fa3', '#f4f4f5', '#7dd3fc', '#fbbf24', '#c4b5fd', '#86efac', '#fda4af', '#fdba74']

export function PhraseField({ phrases }: { phrases: PhraseHit[] }) {
  const max = Math.max(...phrases.map((phrase) => phrase.count), 1)
  const min = Math.min(...phrases.map((phrase) => phrase.count), max)

  return (
    <div className="gcw-phrase-field" aria-label="Top phrases">
      {phrases.map((phrase, index) => {
        const span = Math.max(1, max - min)
        const weight = (phrase.count - min) / span
        return (
          <span
            key={phrase.label}
            className="gcw-phrase-word"
            style={{
              color: COLORS[index % COLORS.length],
              ['--gcw-phrase-weight' as string]: weight.toFixed(3),
              fontWeight: weight > 0.55 ? 700 : 400,
              opacity: 0.72 + weight * 0.28,
            }}
            title={`${phrase.count.toLocaleString()} times`}
          >
            {phrase.label}
          </span>
        )
      })}
    </div>
  )
}

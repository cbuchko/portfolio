'use client'

import { INKS } from './people'
import { memo, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { PhraseHit } from '../stats/types'
import { animatePhrases } from './phraseMotion'

const COLORS = ['#f4f4f5', ...INKS]

export const PhraseField = memo(function PhraseField({ phrases }: { phrases: PhraseHit[] }) {
  const fieldRef = useRef<HTMLUListElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const max = Math.max(...phrases.map((phrase) => phrase.count), 1)
  const min = Math.min(...phrases.map((phrase) => phrase.count), max)

  useEffect(() => {
    if (!fieldRef.current || !tipRef.current) return
    return animatePhrases(fieldRef.current, tipRef.current)
  }, [phrases])

  return (
    <>
      <ul className="gcw-phrase-field" aria-label="Top phrases" ref={fieldRef}>
        {phrases.map((phrase, index) => {
          const weight = (phrase.count - min) / Math.max(1, max - min)
          const color = COLORS[index % COLORS.length]
          return (
            <li
              key={phrase.label}
              className="gcw-phrase-word"
              data-count={phrase.count}
              data-color={color}
              style={{
                color,
                ['--gcw-phrase-weight' as string]: weight.toFixed(3),
                ['--gcw-phrase-fade' as string]: (0.72 + weight * 0.28).toFixed(2),
                // Uneven timings, so the drift never falls into step.
                ['--gcw-drift' as string]: `${5 + ((index * 7) % 5) * 0.7}s`,
                ['--gcw-drift-start' as string]: `${-((index * 13) % 9)}s`,
                fontWeight: weight > 0.55 ? 700 : 400,
              }}
            >
              <span className="gcw-sr">
                {phrase.label}, {phrase.count.toLocaleString()} {phrase.count === 1 ? 'time' : 'times'}
              </span>
              <span aria-hidden="true">
                {phrase.label.split(' ').map((word, wordIndex) => (
                  <span key={wordIndex}>
                    {wordIndex > 0 && ' '}
                    <span className="gcw-phrase-part">
                      {[...word].map((letter, letterIndex) => (
                        <span key={letterIndex} data-letter="">
                          {letter}
                        </span>
                      ))}
                    </span>
                  </span>
                ))}
              </span>
            </li>
          )
        })}
      </ul>
      {/* On the page itself: inside a slide it would be placed from the slide's edge, and cut off there. */}
      {createPortal(
        <div className="gcw-phrase-tip" ref={tipRef} aria-hidden="true">
          <div>
            <strong>0</strong> <span>times</span>
          </div>
        </div>,
        document.body
      )}
    </>
  )
})

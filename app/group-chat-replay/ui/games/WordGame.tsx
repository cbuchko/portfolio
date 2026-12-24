'use client'

import { KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'
import { GamePlay } from '../../stats/types'

const LENGTH = 5
const TRIES = 6
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']

type Mark = 'right' | 'near' | 'out'

// Right letters first, so a letter guessed twice is only marked as often as it is there.
const markGuess = (guess: string, word: string): Mark[] => {
  const left = word.split('')
  const marks: Mark[] = guess.split('').map((letter, index) => {
    if (word[index] !== letter) return 'out'
    left[index] = ''
    return 'right'
  })
  guess.split('').forEach((letter, index) => {
    const at = left.indexOf(letter)
    if (marks[index] === 'right' || at < 0) return
    marks[index] = 'near'
    left[at] = ''
  })
  return marks
}

// Words already played, so the next game has a new one.
const played = new Set<string>()
const pickWord = (words: GamePlay['words']) => {
  if (words.every(({ word }) => played.has(word))) played.clear()
  const fresh = words.filter(({ word }) => !played.has(word))
  return fresh[Math.floor(Math.random() * fresh.length)]
}

export function WordGame({
  play,
  onDone,
}: {
  play: GamePlay
  onDone: (result: { value: number; score: string }) => void
}) {
  const [answer] = useState(() => pickWord(play.words))
  const [guesses, setGuesses] = useState<string[]>([])
  const [typed, setTyped] = useState('')
  const [problem, setProblem] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const allowed = useMemo(() => new Set(play.guesses), [play.guesses])

  const won = guesses.includes(answer.word)
  const over = won || guesses.length === TRIES
  const marks = guesses.map((guess) => markGuess(guess, answer.word))
  const best = new Map<string, Mark>()
  guesses.forEach((guess, row) =>
    guess.split('').forEach((letter, index) => {
      const mark = marks[row][index]
      const before = best.get(letter)
      if (mark === 'right' || !before || (mark === 'near' && before === 'out'))
        best.set(letter, mark)
    })
  )

  useEffect(() => {
    played.add(answer.word)
    rootRef.current?.focus({ preventScroll: true })
  }, [answer])

  const press = (key: string) => {
    if (over) return
    setProblem('')
    if (key === 'delete') return setTyped(typed.slice(0, -1))
    if (key !== 'enter') return setTyped((typed + key).slice(0, LENGTH))
    if (typed.length < LENGTH) return setProblem('Not enough letters')
    if (!allowed.has(typed) && typed !== answer.word) return setProblem('Not in the word list')
    setGuesses([...guesses, typed])
    setTyped('')
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (over || event.metaKey || event.ctrlKey || event.altKey) return
    const key = event.key === 'Backspace' ? 'delete' : event.key.toLowerCase()
    if (key !== 'delete' && key !== 'enter' && !/^[a-z]$/.test(key)) return
    event.preventDefault()
    press(key)
  }

  return (
    <div className="gcw-word" ref={rootRef} tabIndex={-1} onKeyDown={onKeyDown}>
      <div className="gcw-word-board" aria-hidden="true">
        {Array.from({ length: TRIES * LENGTH }, (_, index) => {
          const row = Math.floor(index / LENGTH)
          const column = index % LENGTH
          const letter = (guesses[row] ?? (row === guesses.length ? typed : ''))[column] ?? ''
          return (
            <span
              key={index}
              className={marks[row] ? `is-${marks[row][column]}` : letter ? 'is-typed' : ''}
              style={{ transitionDelay: marks[row] ? `${column * 60}ms` : undefined }}
            >
              {letter}
            </span>
          )
        })}
      </div>
      <p className="gcw-word-note" role="status">
        {over
          ? `${won ? 'Got it.' : `It was “${answer.word}”.`} The chat has said it ${answer.count.toLocaleString()} times.`
          : problem}
      </p>
      {over ? (
        <button
          type="button"
          className="gcw-btn"
          autoFocus
          onClick={() =>
            onDone({
              value: won ? guesses.length : TRIES + 1,
              score: `${won ? guesses.length : 'X'}/${TRIES}`,
            })
          }
        >
          See how you did
        </button>
      ) : (
        <div className="gcw-word-keys">
          {ROWS.map((row, index) => (
            <div key={row}>
              {index === 2 && (
                <button type="button" className="is-wide" onClick={() => press('enter')}>
                  Enter
                </button>
              )}
              {row.split('').map((letter) => (
                <button
                  key={letter}
                  type="button"
                  className={best.has(letter) ? `is-${best.get(letter)}` : ''}
                  onClick={() => press(letter)}
                >
                  {letter}
                </button>
              ))}
              {index === 2 && (
                <button
                  type="button"
                  className="is-wide"
                  aria-label="Delete"
                  onClick={() => press('delete')}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9 5h11v14H9l-6-7Zm3.5 4.5 5 5m0-5-5 5" />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

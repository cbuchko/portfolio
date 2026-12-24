'use client'

import { CSSProperties, memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChatSnippet, WhoSaidStats } from '../../stats/types'
import { StorySection } from '../../story/slides'
import { MessageBubble } from '../MessageBubble'
import { useRemote } from '../remote'
import { Person } from '../Avatar'
import { lookAt, middleOf } from '../gaze'

const ROUNDS = 10
const SIZES = [1, 0.94, 0.88, 0.82, 0.76]

// A fixed shuffle, so a game stays the same while it is being played.
const shuffle = <T,>(items: T[], seed: number) => {
  const next = [...items]
  let state = seed * 7919 + 17
  for (let index = next.length - 1; index > 0; index -= 1) {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), state | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    const swap = ((mixed ^ (mixed >>> 14)) >>> 0) % (index + 1)
    ;[next[index], next[swap]] = [next[swap], next[index]]
  }
  return next
}

const dealGame = (stats: WhoSaidStats, game: number): ChatSnippet[] => {
  const games = Math.max(1, Math.floor(stats.rounds.length / ROUNDS))
  // Once every message has been played, they are dealt out in a new mix.
  const deal = Math.floor(game / games)
  const piles = stats.people.map((name) =>
    shuffle(
      stats.rounds.filter((round) => round.sender === name),
      deal + 1
    )
  )
  const deck: ChatSnippet[] = []
  const deepest = Math.max(...piles.map((pile) => pile.length))
  for (let depth = 0; depth < deepest; depth += 1) {
    shuffle(piles, deal * 31 + depth + 1).forEach((pile) => {
      if (pile[depth]) deck.push(pile[depth])
    })
  }
  const start = (game % games) * ROUNDS
  return shuffle(deck.slice(start, start + ROUNDS), game + 1)
}

const focusNow = (node: HTMLButtonElement | null) => node?.focus()

type Guess = { round: number; name: string; right: boolean }

export const WhoSaidIt = memo(function WhoSaidIt({
  section,
  stats,
  photoUrls,
}: {
  section: StorySection
  stats: WhoSaidStats
  photoUrls: Record<string, string>
}) {
  const [game, setGame] = useState(0)
  const [guesses, setGuesses] = useState<Guess[]>([])
  const [round, setRound] = useState(0)
  // Nobody's messages look different, so every bubble says who sent it.
  const cards = useMemo(
    () => dealGame(stats, game).map((card) => ({ ...card, sentByMe: false })),
    [stats, game]
  )
  const cast = useMemo(() => [...stats.people].sort((a, b) => a.localeCompare(b)), [stats.people])
  // Someone on a keyboard is carried on to the next button; everyone else is left alone.
  const [byKeyboard, setByKeyboard] = useState(false)

  const card = cards[round]
  const guess = guesses.find((item) => item.round === round)
  const over = round >= cards.length
  const score = guesses.filter((item) => item.right).length

  // Every round is on screen at once where it can be. Past the smallest size, the list scrolls.
  const roundsRef = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    const list = roundsRef.current
    if (!over || !list) return
    const fit = () => {
      for (const size of SIZES) {
        list.style.setProperty('--size', String(size))
        if (list.scrollHeight <= list.clientHeight + 1) break
      }
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(list)
    return () => observer.disconnect()
  }, [over, cards])

  // Everyone looks at the message, then at whoever sent it.
  const castRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const seats = castRef.current
    const table = seats?.previousElementSibling
    if (!seats || !table) return
    const aim = () =>
      lookAt(
        seats,
        middleOf(
          seats.querySelector('.gcw-person.is-winner .gcw-avatar') ??
            table.querySelector('.gcw-who-bubble')
        )
      )
    aim()
    const observer = new ResizeObserver(aim)
    observer.observe(seats)
    observer.observe(table)
    return () => observer.disconnect()
  }, [round, guess, game])

  const pick = (name: string) =>
    setGuesses((current) => [...current, { round, name, right: name === card.sender }])

  const next = () => setRound((current) => current + 1)
  // Guessing takes a click. After that it carries on like the rest.
  useRemote(section.id, {
    step: (direction) => {
      if (direction < 0 || over || !guess) return false
      next()
      return true
    },
  })
  const again = () => {
    setGame((current) => current + 1)
    setGuesses([])
    setRound(0)
  }

  return (
    <div className="gcw-who">
      <div className="gcw-section-head">
        <h2>{section.title}</h2>
        {!over && (
          <p className="gcw-body" style={{ visibility: guess ? 'hidden' : undefined }}>
            {section.body}
          </p>
        )}
        <ol className="gcw-who-score" aria-label={`${score} right out of ${guesses.length}`}>
          {cards.map((item, index) => {
            const done = guesses.find((entry) => entry.round === index)
            return (
              <li
                key={item.id}
                className={
                  done ? (done.right ? 'is-right' : 'is-wrong') : index === round ? 'is-now' : ''
                }
              />
            )
          })}
        </ol>
      </div>

      {over ? (
        <div className="gcw-who-over">
          <div className="gcw-who-total">
            <strong>
              {score}
              <small>/{cards.length}</small>
            </strong>
            <button type="button" className="gcw-btn" onClick={again}>
              Play again
            </button>
          </div>
          <ol className="gcw-who-rounds" ref={roundsRef}>
            {cards.map((item, index) => {
              const done = guesses.find((entry) => entry.round === index)
              return (
                <li key={item.id} className={`gcw-who-round ${done?.right ? 'is-right' : ''}`}>
                  <MessageBubble message={item} photoUrls={photoUrls} />
                  <p>
                    <svg
                      viewBox="0 0 24 24"
                      role="img"
                      aria-label={done?.right ? 'Right' : 'Wrong'}
                    >
                      <path d={done?.right ? 'm4 13 5.5 5.5L20 6' : 'M5 5l14 14M19 5 5 19'} />
                    </svg>
                    Guessed {done?.name}
                  </p>
                </li>
              )
            })}
          </ol>
        </div>
      ) : (
        <>
          <div className="gcw-who-table">
            {guess ? (
              <div
                className={`gcw-who-answer ${guess.right ? 'is-right' : 'is-wrong'}`}
                key={`answer-${card.id}`}
              >
                <p>
                  {guess.right
                    ? `It was ${card.sender}`
                    : `Not ${guess.name}. It was ${card.sender}`}
                </p>
                <MessageBubble message={card} photoUrls={photoUrls} showSender={false} />
                <button
                  type="button"
                  className="gcw-btn"
                  onClick={next}
                  ref={byKeyboard ? focusNow : undefined}
                >
                  {round === cards.length - 1 ? 'See score' : 'Next'}
                </button>
              </div>
            ) : (
              <div key={card.id} className="gcw-who-card">
                <div className="gcw-who-bubble">
                  <p className="gcw-who-mystery">???</p>
                  <p>{card.text}</p>
                </div>
              </div>
            )}
          </div>

          <div
            className="gcw-cast"
            ref={castRef}
            style={
              {
                '--people': cast.length,
                '--per-row': Math.min(5, Math.ceil(cast.length / (cast.length > 4 ? 2 : 1))),
              } as CSSProperties
            }
          >
            {cast.map((name) => {
              const answered = Boolean(guess)
              const correct = answered && name === card?.sender
              return (
                <button
                  key={name}
                  type="button"
                  className={`gcw-cast-seat ${
                    answered && !correct ? (guess?.name === name ? 'is-wrong' : 'is-out') : ''
                  }`}
                  aria-label={name}
                  disabled={answered}
                  onClick={(event) => {
                    setByKeyboard(event.detail === 0)
                    pick(name)
                  }}
                >
                  <Person
                    name={name}
                    mood={
                      correct ? 'winner' : answered && guess?.name === name ? 'asleep' : undefined
                    }
                  />
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
})

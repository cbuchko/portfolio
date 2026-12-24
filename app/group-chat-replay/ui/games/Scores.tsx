'use client'

import { CSSProperties } from 'react'
import { GameBoard, GameScore } from '../../stats/types'
import { Avatar } from '../Avatar'
import { useLook } from '../people'
import { useThreadFocus } from '../threadFocusContext'

const MOST_ROWS = 9
const MOST_STEPS = 9
// Room at each end of a lane, so the best and worst dots stay inside it.
const EDGE = 5

export type Result = { value: number; score: string }

const showValue = (board: GameBoard, value: number) => {
  if (board.unit === 'time') {
    const seconds = Math.round(value)
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  }
  if (board.id === 'wordle' && value > 6) return 'X'
  if (board.lowerWins) return String(Math.round(value * 10) / 10)
  return `${Math.round(value).toLocaleString()}${board.unit === 'metres' ? 'm' : ''}`
}

// How long a name is, so its text can be sized to fit.
export const nameSize = (...names: string[]) => ({
  '--long': Math.max(...names.map((name) => name.length)),
  '--word': Math.max(4, ...names.flatMap((name) => name.split(/\s+/)).map((word) => word.length)),
})

export const dayOf = (post: GameScore) =>
  new Date(post.snippet.timestampMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

// Whole numbers when there are only a few, or round ones when there are many.
const stepsBetween = (low: number, high: number, unit?: string) => {
  const span = high - low
  if (!span) return []
  const rough = span / 4
  const size = 10 ** Math.floor(Math.log10(rough))
  const step =
    span <= MOST_STEPS
      ? 1
      : unit === 'time'
        ? ([5, 10, 15, 30, 60, 120, 300, 600].find((item) => item >= rough) ?? 1200)
        : ([1, 2, 5, 10].find((item) => item * size >= rough) ?? 10) * size
  const steps: number[] = []
  for (let at = Math.ceil(low / step) * step; at <= high; at += step) steps.push(at)
  return steps
}

type Row = { name: string; average: number; posts: GameScore[]; mine?: string }

// Everyone's games on one scale, with the better scores further along.
export function Scores({ board, result }: { board: GameBoard; result: Result | null }) {
  const lookOf = useLook()
  const { openThread } = useThreadFocus()

  const values = board.posts.map((post) => post.value).concat(result ? result.value : [])
  const low = Math.min(...values)
  const high = Math.max(...values)
  const at = (value: number) => {
    const share = high === low ? 0.5 : (value - low) / (high - low)
    return EDGE + (board.lowerWins ? 1 - share : share) * (100 - EDGE * 2)
  }

  const rows: Row[] = board.players
    .flatMap(({ name, average }) =>
      average === undefined
        ? []
        : [{ name, average, posts: board.posts.filter((post) => post.name === name) }]
    )
    .slice(0, MOST_ROWS)
  if (result) {
    const place = rows.findIndex((row) =>
      board.lowerWins ? result.value <= row.average : result.value >= row.average
    )
    rows.splice(place < 0 ? rows.length : place, 0, {
      name: 'You, just now',
      average: result.value,
      posts: [],
      mine: result.score,
    })
  }

  const ends = [low, high].map((value) => ({
    value,
    // "57 guesses" is only "57" down here.
    label: (board.posts.find((post) => post.value === value)?.score ?? result?.score ?? '').replace(
      /^([\d,]+) [a-z]+$/,
      '$1'
    ),
  }))
  const steps = stepsBetween(low, high, board.unit).filter((value) =>
    ends.every((end) => Math.abs(at(end.value) - at(value)) > 11)
  )
  const ticks = [
    ...(high === low ? ends.slice(1) : ends),
    ...steps.map((value) => ({ value, label: showValue(board, value) })),
  ]

  return (
    <div className="gcw-scores">
      <p className="gcw-scores-head">
        <span>Every game, best to the right</span>
        <span>Average</span>
      </p>
      <ol>
        {rows.map((row) => {
          const look = lookOf(row.name)
          // The same score more than once is one bigger dot.
          const dots = new Map<number, GameScore[]>()
          row.posts.forEach((post) => dots.set(post.value, [...(dots.get(post.value) ?? []), post]))
          return (
            <li
              key={row.mine ? 'mine' : row.name}
              className={row.mine ? 'is-mine' : ''}
              style={
                {
                  ...nameSize(row.name),
                  '--who': row.mine ? 'var(--gcw-accent)' : look.color,
                  '--average': `${at(row.average)}%`,
                } as CSSProperties
              }
            >
              {row.mine ? <i aria-hidden="true" /> : <Avatar look={look} size="tiny" />}
              <span className="gcw-scores-name">{row.name}</span>
              <div className="gcw-scores-lane">
                {row.mine && <b className="gcw-scores-dot" style={{ left: 'var(--average)' }} />}
                {[...dots.entries()].map(([value, posts]) => {
                  const post = posts[posts.length - 1]
                  const label =
                    posts.length > 1 ? `${post.score}, ${posts.length} times` : post.score
                  return (
                    <button
                      key={value}
                      type="button"
                      className="gcw-scores-dot"
                      style={
                        {
                          left: `${at(value)}%`,
                          '--grow': Math.min(2, Math.sqrt(posts.length)),
                        } as CSSProperties
                      }
                      data-label={label}
                      aria-label={`${row.name}, ${label}, ${dayOf(post)}`}
                      onClick={() => openThread(post.snippet)}
                    />
                  )
                })}
              </div>
              <strong>{row.mine ?? showValue(board, row.average)}</strong>
            </li>
          )
        })}
      </ol>
      <div className="gcw-scores-axis" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick.value} style={{ left: `${at(tick.value)}%` }}>
            {tick.label}
          </span>
        ))}
      </div>
    </div>
  )
}

// For a game whose results have no score: how much everyone plays it.
export function Plays({ board }: { board: GameBoard }) {
  const lookOf = useLook()
  const rows = [...board.players].sort((a, b) => b.plays - a.plays).slice(0, MOST_ROWS)
  return (
    <div className="gcw-scores">
      <p className="gcw-scores-head">
        <span />
        <span>Games</span>
      </p>
      <ol>
        {rows.map((row) => {
          const look = lookOf(row.name)
          return (
            <li
              key={row.name}
              style={
                {
                  ...nameSize(row.name),
                  '--who': look.color,
                  '--average': `${(row.plays / rows[0].plays) * 100}%`,
                } as CSSProperties
              }
            >
              <Avatar look={look} size="tiny" />
              <span className="gcw-scores-name">{row.name}</span>
              <div className="gcw-scores-lane" />
              <strong>{row.plays.toLocaleString()}</strong>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

'use client'

import { CSSProperties, memo, useMemo, useRef } from 'react'
import { OrbitStats } from '../../stats/types'
import { Avatar } from '../Avatar'
import { useLook } from '../people'
import { useSize } from './hooks'

const ROW = 48
const ROW_COMPACT = 27
const MOST_ROWS = 10

// The pairs with the most conversations together so far. It counts up as the months go by, and
// pairs trade places as they overtake each other.
export const OrbitBoard = memo(function OrbitBoard({
  orbit,
  at,
  chosen,
  compact,
}: {
  orbit: OrbitStats
  at: number
  chosen: number | null
  compact?: boolean
}) {
  const { people, months } = orbit
  const listRef = useRef<HTMLOListElement>(null)
  const { height } = useSize(listRef)
  const lookOf = useLook()
  const row = compact ? ROW_COMPACT : ROW
  const places = Math.min(MOST_ROWS, Math.floor(height / row))

  // Running totals at the end of each month, starting from nothing.
  const totals = useMemo(() => {
    const running = [new Array<number>(people.length ** 2).fill(0)]
    months.forEach((entry, index) =>
      running.push(entry.together.map((value, cell) => running[index][cell] + value))
    )
    return running
  }, [people.length, months])

  // Only pairs that ever get near the board are drawn.
  const contenders = useMemo(() => {
    const all = people.flatMap((_, from) =>
      people.flatMap((__, to) =>
        to > from && (chosen == null || from === chosen || to === chosen)
          ? [{ from, to, cell: from * people.length + to }]
          : []
      )
    )
    const near = new Set<number>()
    totals.forEach((total) =>
      [...all]
        .sort((a, b) => total[b.cell] - total[a.cell])
        .slice(0, places + 3)
        .forEach((pair) => near.add(pair.cell))
    )
    return all.filter((pair) => near.has(pair.cell))
  }, [people, totals, places, chosen])

  const month = Math.min(months.length, Math.floor(at))
  const before = totals[month]
  const after = totals[Math.min(months.length, month + 1)]
  const countOf = (cell: number) => before[cell] + (after[cell] - before[cell]) * (at - month)
  const order = [...contenders].sort((a, b) => countOf(b.cell) - countOf(a.cell))
  const rankOf = new Map(order.map((pair, index) => [pair.cell, index]))
  const most = order.length ? countOf(order[0].cell) : 0
  const last = totals[months.length]
  const final = Math.max(1, ...contenders.map((pair) => last[pair.cell]))
  // Bars start empty and fill at the same rate. As the leader nears the end of its track, the track
  // stretches to hold it, so pulling ahead makes everyone else's bar shorter.
  const track = (count: number) => (count ** 4 + (final * 0.6) ** 4) ** 0.25
  const full = (track(most) * final) / track(final)

  return (
    <aside className="gcw-orbit-board" style={{ '--row': `${row}px` } as CSSProperties}>
      <h3>Conversations together so far</h3>
      <ol ref={listRef}>
        {contenders.map(({ from, to, cell }) => {
          const rank = rankOf.get(cell) ?? places
          const count = countOf(cell)
          // Whoever is picked is named first.
          const names = to === chosen ? [people[to], people[from]] : [people[from], people[to]]
          return (
            <li
              key={cell}
              className={rank < places && count >= 1 ? '' : 'is-off'}
              style={{ transform: `translateY(${Math.min(rank, places) * row}px)` }}
            >
              <b>{rank + 1}</b>
              <Avatar look={lookOf(names[0])} size="tiny" />
              <Avatar look={lookOf(names[1])} size="tiny" />
              <span>
                {names[0]} &amp; {names[1]}
              </span>
              <strong>{Math.floor(count).toLocaleString()}</strong>
              <em
                style={{
                  transform: `scaleX(${count / full})`,
                  background: `linear-gradient(90deg, ${lookOf(names[0]).color}, ${lookOf(names[1]).color})`,
                }}
              />
            </li>
          )
        })}
      </ol>
    </aside>
  )
})

'use client'

import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChatSnippet } from '../stats/types'
import { Carousel } from './Carousel'
import { MessageBubble } from './MessageBubble'

const GAP_X = 20
const GAP_Y = 30
// Room for the arrows beside the columns, or under them on a phone.
const ARROWS = 116
const ARROWS_BELOW = 64
// Room above the first message for its reactions, and a little below the last.
const PAD_TOP = 40
const PAD_BOTTOM = 12
// How far down the list to look for a message short enough to finish a column.
const LOOK_AHEAD = 6

const columnsFor = (width: number) => (width >= 860 ? 3 : width >= 560 ? 2 : 1)

// Fills each column from the top with whole messages, close to the order they came in.
const fillColumns = (messages: ChatSnippet[], heights: Record<string, number>, room: number) => {
  // One too long for the screen is left out rather than cut off.
  const whole = messages.filter((message) => (heights[message.id] ?? 0) <= room)
  const left = whole.length ? whole : [...messages]
  const columns: ChatSnippet[][] = []
  while (left.length) {
    const column = [left.shift()!]
    let used = heights[column[0].id] ?? 0
    for (;;) {
      const next = left
        .slice(0, LOOK_AHEAD)
        .findIndex((message) => used + GAP_Y + (heights[message.id] ?? 0) <= room)
      if (next < 0) break
      const [message] = left.splice(next, 1)
      used += GAP_Y + (heights[message.id] ?? 0)
      column.push(message)
    }
    columns.push(column)
  }
  return columns
}

// As many messages as fit in each column of a carousel, none of them cut off.
export const MessageColumns = memo(function MessageColumns({
  messages,
  photoUrls,
  label,
  compact,
}: {
  messages: ChatSnippet[]
  photoUrls: Record<string, string>
  label: string
  compact?: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 })
  const [measured, setMeasured] = useState<{
    width: number
    heights: Record<string, number>
  } | null>(null)

  // Measured straight away as well as on resize, so columns made ahead of time are ready when shown.
  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) return
    const measure = () => setSize({ width: host.clientWidth, height: host.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    return () => observer.disconnect()
  }, [])

  const inner = width - (compact ? 0 : ARROWS) - GAP_X
  const across = columnsFor(inner)
  const columnWidth = Math.floor((inner - GAP_X * (across - 1)) / across)
  const room = height - PAD_TOP - PAD_BOTTOM - (compact ? ARROWS_BELOW : 0)
  const isMeasured = measured?.width === columnWidth

  const measureHeights = useCallback(
    (list: HTMLDivElement | null) => {
      if (!list || columnWidth < 100) return
      const nodes = [...list.children] as HTMLElement[]
      setMeasured({
        width: columnWidth,
        heights: Object.fromEntries(
          messages.map((message, index) => [message.id, nodes[index].offsetHeight])
        ),
      })
    },
    [columnWidth, messages]
  )

  const columns = useMemo(
    () => (measured && room > 60 ? fillColumns(messages, measured.heights, room) : []),
    [messages, measured, room]
  )

  return (
    <div
      className="gcw-columns"
      ref={hostRef}
      style={{ ['--column' as string]: `${columnWidth}px` }}
    >
      {isMeasured ? (
        <Carousel label={label} compact={compact} resetKey={`${across}-${columns.length}`}>
          {columns.map((column) => (
            <div key={column[0].id} className="gcw-column">
              {column.map((message) => (
                <MessageBubble key={message.id} message={message} photoUrls={photoUrls} />
              ))}
            </div>
          ))}
        </Carousel>
      ) : (
        <div className="gcw-columns-measure" ref={measureHeights} aria-hidden="true" inert>
          {messages.map((message) => (
            <div key={message.id}>
              <MessageBubble message={message} photoUrls={photoUrls} showTapbacks={false} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
})

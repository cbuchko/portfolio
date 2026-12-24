'use client'

import { memo, useCallback, useDeferredValue, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChatMessage } from '../parse/types'
import { countedReactions, threadAround, toSnippet } from '../stats/helpers'
import { renameSnippet } from '../stats/rename'
import { buildSearch, searchParts, SearchRow, searchRows } from '../stats/search'
import { SnippetReaction } from '../stats/types'
import { StorySection } from '../story/slides'
import { MessageHead, MessageTime } from './MessageHead'
import { usePersonStyle } from './people'
import { SectionHead } from './RecapSections'
import { TapbackCluster } from './TapbackCluster'
import { ThreadDots } from './ThreadButton'
import { useThreadFocus } from './threadFocusContext'
import { useNear } from './useNear'
import { bigness, boxOf } from './bigScreen'

const GAP = 10
// More than any screen has room for.
const MOST = 140
const MOST_COMPACT = 50
type Found = SearchRow & { reactions: SnippetReaction[] }
const NO_ROWS: SearchRow[] = []
const NOBODY: string[] = []

// The fewer matches there are, the bigger they get. `width` is the narrowest a column can be.
type Size = { upTo: number; width: number; widest: number }
const SIZES: Size[] = [
  { upTo: 3, width: 340, widest: 420 },
  { upTo: 14, width: 270, widest: 340 },
  { upTo: 40, width: 200, widest: Infinity },
  { upTo: Infinity, width: 164, widest: Infinity },
]
// Fewer across, so they can be read from a couch.
const SIZES_BIG: Size[] = [
  { upTo: 3, width: 340, widest: 420 },
  { upTo: 14, width: 290, widest: 340 },
  { upTo: Infinity, width: 250, widest: Infinity },
]
const SIZES_COMPACT: Size[] = [
  { upTo: 3, width: 260, widest: 480 },
  { upTo: 6, width: 240, widest: 480 },
  { upTo: Infinity, width: 140, widest: Infinity },
]

type Spot = { column: number; y: number; height: number }
// `y` and `height` take in the reactions, which stick out `above` the message.
type Placed = Spot & { x: number; above: number; node: HTMLElement }

// The reactions sit on a message's top edge, beside the name.
const TAPBACK_OVERLAP = 7
const reactionsAbove = (node: HTMLElement) => {
  const float = node.querySelector<HTMLElement>('.gcw-tapback-float')
  const card = node.querySelector<HTMLElement>('.gcw-find-card')
  return float && card ? Math.max(0, float.offsetHeight - TAPBACK_OVERLAP - card.offsetTop) : 0
}

// The highest gap in any column that this fits in, or null when the page is full.
const findSpot = (columns: Spot[][], height: number, room: number): Spot | null => {
  let best: Spot | null = null
  columns.forEach((taken, column) => {
    let y = 0
    for (const spot of taken) {
      if (spot.y - y >= height + GAP) break
      y = Math.max(y, spot.y + spot.height + GAP)
    }
    if (y + height <= room && (!best || y < best.y)) best = { column, y, height }
  })
  return best
}

// The room above the keyboard, when a phone has one open.
const roomFor = (host: HTMLElement) => {
  const box = boxOf(host)
  const view = window.visualViewport
  const bottom = view ? Math.min(box.bottom, (view.offsetTop + view.height) / bigness() - 8) : box.bottom
  return Math.min(host.clientHeight, bottom - box.top)
}

// A page of messages. Ones that still match stay where they are, and the rest vanish around them.
const Wall = memo(function Wall({
  rows,
  total,
  query,
  compact,
  onOpen,
  onShown,
}: {
  rows: Found[]
  total: number
  query: string
  compact?: boolean
  onOpen: (message: ChatMessage) => void
  onShown: (ids: string[]) => void
}) {
  const personStyle = usePersonStyle()
  const hostRef = useRef<HTMLDivElement>(null)
  const ghostsRef = useRef<HTMLDivElement>(null)
  const placedRef = useRef({ grid: '', spots: new Map<string, Placed>() })

  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const arrange = () => {
      const width = host.clientWidth
      const room = roomFor(host)
      if (width < 100 || room < 40) return
      const nodes = [...host.querySelectorAll<HTMLElement>(':scope > .gcw-find')]
      const before = placedRef.current
      const sizes = compact ? SIZES_COMPACT : bigness() > 1 ? SIZES_BIG : SIZES
      let next = { grid: '', spots: new Map<string, Placed>() }

      for (let size = sizes.findIndex(({ upTo }) => total <= upTo); size < sizes.length; size += 1) {
        const { width: narrowest, widest } = sizes[size]
        const most = Math.max(1, Math.floor((width + GAP) / (narrowest + GAP)))
        const across = size < sizes.length - 1 ? Math.min(most, Math.max(1, nodes.length)) : most
        const column = Math.min(widest, Math.floor((width - GAP * (across - 1)) / across))
        const left = (width - column * across - GAP * (across - 1)) / 2
        const grid = `${size}-${across}-${column}`
        host.dataset.size = String(size)
        host.style.setProperty('--find', `${column}px`)
        const above = nodes.map(reactionsAbove)
        const heights = nodes.map((node, index) => node.offsetHeight + above[index])
        const columns: Spot[][] = Array.from({ length: across }, () => [])
        const spots = new Map<string, Placed>()
        const take = (index: number, spot: Spot) => {
          const taken = columns[spot.column]
          taken.push(spot)
          taken.sort((a, b) => a.y - b.y)
          spots.set(nodes[index].dataset.id!, {
            ...spot,
            x: left + spot.column * (column + GAP),
            above: above[index],
            node: nodes[index],
          })
        }
        const waiting: number[] = []
        nodes.forEach((node, index) => {
          const old = before.grid === grid ? before.spots.get(node.dataset.id!) : undefined
          if (old && old.height === heights[index] && old.y + old.height <= room) take(index, old)
          else waiting.push(index)
        })
        waiting.forEach((index) => {
          const spot = findSpot(columns, heights[index], room)
          if (spot) take(index, spot)
        })
        next = { grid, spots }
        if (spots.size === total) break
      }

      nodes.forEach((node) => {
        const spot = next.spots.get(node.dataset.id!)
        node.classList.toggle('is-placed', Boolean(spot))
        node.inert = !spot
        if (!spot) return
        const at = `translate(${spot.x}px, ${spot.y + spot.above}px)`
        const old = before.spots.get(node.dataset.id!)
        node.style.transform = at
        if (calm) return
        if (!old)
          node.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 160,
            // The first results wait for the bar to get out of their way.
            delay: before.spots.size ? 0 : 160,
            easing: 'ease-out',
            fill: 'backwards',
          })
        else if (old.x !== spot.x || old.y !== spot.y)
          node.animate([{ transform: `translate(${old.x}px, ${old.y + old.above}px)` }, { transform: at }], {
            duration: 260,
            easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
          })
      })
      if (!calm)
        before.spots.forEach(({ x, y, above, node }, id) => {
          if (next.spots.has(id) || !ghostsRef.current) return
          const ghost = node.cloneNode(true) as HTMLElement
          ghostsRef.current.append(ghost)
          const at = `translate(${x}px, ${y + above}px)`
          ghost.animate([{ opacity: 1, transform: at }, { opacity: 0, transform: `${at} scale(0.94)` }], {
            duration: 180,
            easing: 'ease-out',
            fill: 'forwards',
          }).onfinish = () => ghost.remove()
        })
      placedRef.current = next
      onShown([...next.spots.keys()])
    }

    arrange()
    const observer = new ResizeObserver(arrange)
    observer.observe(host)
    const view = window.visualViewport
    view?.addEventListener('resize', arrange)
    return () => {
      observer.disconnect()
      view?.removeEventListener('resize', arrange)
    }
  }, [compact, onShown, query, rows, total])

  return (
    <div className="gcw-finds" ref={hostRef}>
      {rows.map((row) => (
        // The dots do the same thing for a keyboard.
        <div
          key={row.message.id}
          className={`gcw-find ${row.reactions.length ? 'has-taps' : ''}`}
          data-id={row.message.id}
          style={personStyle(row.message.sender)}
          onClick={() => onOpen(row.message)}
        >
          <MessageHead name={row.message.sender} />
          <div className="gcw-find-card">
            <TapbackCluster
              reactions={row.reactions.map((reaction) => reaction.value)}
              details={row.reactions}
            />
            <span className="gcw-find-text">
              {searchParts(row, query).map((part, index) =>
                part.hit ? <mark key={index}>{part.text}</mark> : part.text
              )}
            </span>
            <span className="gcw-find-from">
              <MessageTime ms={row.message.timestampMs} />
              <ThreadDots onOpen={() => onOpen(row.message)} />
            </span>
          </div>
        </div>
      ))}
      <div className="gcw-find-ghosts" ref={ghostsRef} aria-hidden="true" inert />
    </div>
  )
})

export const SearchSection = memo(function SearchSection({
  section,
  messages,
  names,
  compact,
}: {
  section: StorySection
  messages: ChatMessage[]
  names: Record<string, string>
  compact?: boolean
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const near = useNear(rootRef, true)
  const { openThread } = useThreadFocus()
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const [shown, setShown] = useState(NOBODY)
  // Matches already looked at. A long one that didn't fit is still to come.
  const [seen, setSeen] = useState(NOBODY)
  // Typing never waits for the results.
  const wanted = useDeferredValue(query).trim()

  const all = useMemo(
    () =>
      near
        ? buildSearch(messages).map((row) => ({
            ...row,
            message: { ...row.message, sender: names[row.message.sender] ?? row.message.sender },
          }))
        : NO_ROWS,
    [messages, names, near]
  )
  const matches = useMemo(() => searchRows(all, wanted), [all, wanted])
  const rows = useMemo(() => {
    const done = new Set(seen)
    const left = done.size ? matches.filter((row) => !done.has(row.message.id)) : matches
    return left.slice(0, compact ? MOST_COMPACT : MOST).map(
      (row): Found => ({
        ...row,
        reactions: countedReactions(row.message).map(({ value, from }) => ({ value, from: names[from] ?? from })),
      })
    )
  }, [compact, matches, names, seen])

  const open = useCallback(
    ({ id }: ChatMessage) => {
      const index = new Map(messages.map((message, at) => [message.id, at]))
      const message = messages[index.get(id) ?? -1]
      if (!message) return
      openThread(renameSnippet({ ...toSnippet(message), thread: threadAround(message, messages, index) }, names))
    },
    [messages, names, openThread]
  )

  // Back to the start once everything has been shown.
  const showOthers = () =>
    setSeen(!shown.length || seen.length + shown.length >= total ? NOBODY : [...seen, ...shown])

  const searching = Boolean(query.trim())
  const total = matches.length

  return (
    <div
      ref={rootRef}
      className={`gcw-search ${searching ? 'is-searching' : ''} ${searching || (compact && focused) ? 'is-open' : ''}`}
    >
      <div className="gcw-search-top">
        <SectionHead section={section} />
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            // Puts a phone's keyboard away, so the results get the whole page.
            if (compact) inputRef.current?.blur()
          }}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="m12.8 12.8 4.2 4.2" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            placeholder="Search every message"
            aria-label="Search every message"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={80}
            enterKeyHint="search"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(event) => {
              setQuery(event.target.value)
              setSeen(NOBODY)
            }}
          />
        </form>
        <div className="gcw-search-count">
          <p role="status">
            {wanted && searching && total
              ? `${total.toLocaleString()} ${total === 1 ? 'message' : 'messages'}`
              : ''}
          </p>
          {searching && total > shown.length && (
            <button type="button" onClick={showOthers}>
              Show others
            </button>
          )}
        </div>
      </div>
      {wanted && searching && !total ? (
        <p className="gcw-search-none" role="status">
          Nobody has ever said <mark>{wanted}</mark>
        </p>
      ) : null}
      <Wall
        rows={rows}
        total={total}
        query={wanted}
        compact={compact}
        onOpen={open}
        onShown={setShown}
      />
    </div>
  )
})

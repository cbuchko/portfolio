'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { reactionGlyph } from '../stats/reactions'
import { SnippetReaction } from '../stats/types'
import { ReactionGlyph } from './ReactionGlyph'

const CLOSE_MS = 300
const EDGE = 8

// The full list opens above everything, so no thread, carousel or slide can cut it off. It starts at
// the message's corner and moves only as far as it must to stay on screen.
const liftOut = (float: HTMLElement, corner: DOMRect) => {
  const page = document.documentElement
  float.setAttribute('popover', 'manual')
  float.showPopover?.()
  // Some messages are drawn smaller to fit, which shrinks these lengths too.
  const zoom = (float as { currentCSSZoom?: number }).currentCSSZoom ?? 1
  const place = (style: Partial<CSSStyleDeclaration>) => Object.assign(float.style, style)
  place({
    position: 'fixed',
    inset: '0 auto auto 0',
    maxWidth: `${(page.clientWidth - EDGE * 2) / zoom}px`,
  })
  const { width, height } = float.getBoundingClientRect()
  const within = (at: number, size: number, room: number) =>
    Math.max(EDGE, Math.min(at, room - EDGE - size)) / zoom
  place({
    left: `${within(corner.right - width, width, page.clientWidth)}px`,
    top: `${within(corner.bottom - height, height, window.innerHeight)}px`,
  })
}

const putBack = (float: HTMLElement) => {
  float.removeAttribute('popover')
  float.removeAttribute('style')
}

const firstName = (name: string) => name.trim().split(/\s+/)[0]

const shortName = (name: string) => {
  const first = firstName(name)
  return first.length > 10 ? `${first.slice(0, 9)}…` : first
}

export function TapbackCluster({
  reactions,
  details,
}: {
  reactions: string[]
  details?: SnippetReaction[]
}) {
  const rawItems =
    details?.length
      ? details
      : reactions.map((value) => ({ value, from: '' }))
  const seenAuthors = new Set<string>()
  const items = rawItems.filter((item) => {
    const key = item.from.trim().toLowerCase()
    if (!key) return true
    if (seenAuthors.has(key)) return false
    seenAuthors.add(key)
    return true
  })
  const anchorRef = useRef<HTMLSpanElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const closeTimer = useRef<number>(0)
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const single = items.length === 1
  const counts = new Map<string, number>()
  items.forEach((item) => counts.set(item.value, (counts.get(item.value) ?? 0) + 1))
  const primary = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''

  const clearClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    closeTimer.current = 0
  }

  const openCluster = () => {
    if (single) return
    clearClose()
    setClosing(false)
    setOpen(true)
  }

  const closeCluster = () => {
    if (single || (!open && !closing)) return
    clearClose()
    setClosing(true)
    closeTimer.current = window.setTimeout(() => {
      setOpen(false)
      setClosing(false)
      closeTimer.current = 0
    }, CLOSE_MS)
  }

  useEffect(() => () => clearClose(), [])

  useEffect(() => {
    if (!open || single) return
    const close = (event: PointerEvent) => {
      if (!hostRef.current?.contains(event.target as Node)) closeCluster()
    }
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [open, single])

  useLayoutEffect(() => {
    const anchor = anchorRef.current
    const float = hostRef.current
    if (!open || !anchor || !float) return
    liftOut(float, anchor.getBoundingClientRect())
    // It no longer moves with its message, so it goes back as soon as the message does.
    const settle = () => {
      clearClose()
      setOpen(false)
      setClosing(false)
    }
    const onScroll = (event: Event) => {
      if ((event.target as Node).contains(anchor)) settle()
    }
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    window.addEventListener('resize', settle)
    return () => {
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', settle)
      putBack(float)
    }
  }, [open])

  if (!items.length) return null

  const body = single ? (
    <span className="gcw-tapback-item">
      {items[0].from ? <span className="gcw-tapback-author">{shortName(items[0].from)}</span> : null}
      <span className="gcw-tapback-bubble">
        <ReactionGlyph value={items[0].value} />
      </span>
    </span>
  ) : (
    <>
      <button
        type="button"
        className="gcw-tapback-summary"
        aria-expanded={open && !closing}
        aria-label={`${items.length} reactions`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation()
          if (open && !closing) closeCluster()
          else openCluster()
        }}
      >
        <span className="gcw-tapback-bubble">
          <ReactionGlyph value={primary} />
        </span>
        <span className="gcw-tapback-count">{items.length}</span>
      </button>
      <div className="gcw-tapback-detail">
        {items.map((item, index) => (
          <span
            key={`${item.value}-${item.from}-${index}`}
            className="gcw-tapback-item"
            style={{ ['--gcw-tapback-i' as string]: index, ['--gcw-tapback-n' as string]: items.length }}
          >
            {item.from ? <span className="gcw-tapback-author">{firstName(item.from)}</span> : null}
            <span className="gcw-tapback-bubble">
              <ReactionGlyph value={item.value} />
            </span>
          </span>
        ))}
      </div>
    </>
  )

  return (
    <>
      <span ref={anchorRef} className="gcw-tapback-anchor" aria-hidden="true" />
      <div
        ref={hostRef}
        className={`gcw-tapback-float ${single ? 'is-single' : ''} ${open ? 'is-open' : ''} ${
          closing ? 'is-closing' : ''
        }`}
        aria-label={
          single
            ? `${reactionGlyph(items[0].value)}${items[0].from ? ` from ${items[0].from}` : ''}`
            : items
                .map((item) => `${reactionGlyph(item.value)}${item.from ? ` from ${item.from}` : ''}`)
                .join(', ')
        }
        onMouseEnter={() => {
          if (!single && window.matchMedia('(hover: hover) and (pointer: fine)').matches) openCluster()
        }}
        onMouseLeave={() => {
          if (!single && window.matchMedia('(hover: hover) and (pointer: fine)').matches) closeCluster()
        }}
      >
        <div className="gcw-tapback-shift">{body}</div>
      </div>
    </>
  )
}

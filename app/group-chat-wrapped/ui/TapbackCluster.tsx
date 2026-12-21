'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { reactionGlyph } from '../stats/reactions'
import { SnippetReaction } from '../stats/types'
import { ReactionGlyph } from './ReactionGlyph'

const CLOSE_MS = 300

const shortName = (name: string) => {
  const trimmed = name.trim()
  if (!trimmed) return ''
  const first = trimmed.split(/\s+/)[0]
  return first.length > 10 ? `${first.slice(0, 9)}…` : first
}

export function TapbackCluster({
  reactions,
  details,
  sentByMe,
}: {
  reactions: string[]
  details?: SnippetReaction[]
  sentByMe?: boolean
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
  const hostRef = useRef<HTMLDivElement>(null)
  const closeTimer = useRef<number>(0)
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const single = items.length === 1
  const primary = useMemo(() => {
    const counts = new Map<string, number>()
    items.forEach((item) => counts.set(item.value, (counts.get(item.value) ?? 0) + 1))
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? items[0]?.value ?? ''
  }, [items])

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
    const host = hostRef.current
    if (!host) return

    const layout = () => {
      const nodes = [...host.querySelectorAll<HTMLElement>('.gcw-tapback-item')]
      nodes.forEach((item) => {
        const name = item.querySelector<HTMLElement>('.gcw-tapback-author')
        item.style.minWidth = `${Math.max(28, name?.offsetWidth ?? 0)}px`
      })

      host.classList.remove('is-wrap')
      host.style.maxWidth = ''
      host.style.transform = 'none'
    }

    layout()
    const settle = window.setTimeout(layout, open || closing ? 220 : 0)
    const anchor =
      host.closest('.gcw-bubble, .gcw-photo-plain, .gcw-share-embed') ??
      host.parentElement
    const observer = new ResizeObserver(layout)
    if (anchor) observer.observe(anchor)
    const images = [...(anchor?.querySelectorAll('img') ?? [])]
    images.forEach((image) => image.addEventListener('load', layout))
    return () => {
      window.clearTimeout(settle)
      observer.disconnect()
      images.forEach((image) => image.removeEventListener('load', layout))
    }
  }, [details, reactions, sentByMe, open, closing])

  if (!items.length) return null

  if (single) {
    const item = items[0]
    return (
      <div
        ref={hostRef}
        className={`gcw-tapback-float is-single ${sentByMe ? 'is-me' : ''}`}
        aria-label={`${reactionGlyph(item.value)}${item.from ? ` from ${item.from}` : ''}`}
      >
        <span className="gcw-tapback-item">
          {item.from ? <span className="gcw-tapback-author">{shortName(item.from)}</span> : null}
          <span className="gcw-tapback-bubble">
            <ReactionGlyph value={item.value} />
          </span>
        </span>
      </div>
    )
  }

  return (
    <div
      ref={hostRef}
      className={`gcw-tapback-float ${sentByMe ? 'is-me' : ''} ${open ? 'is-open' : ''} ${
        closing ? 'is-closing' : ''
      }`}
      aria-label={items
        .map((item) => `${reactionGlyph(item.value)}${item.from ? ` from ${item.from}` : ''}`)
        .join(', ')}
      onMouseEnter={() => {
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) openCluster()
      }}
      onMouseLeave={() => {
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) closeCluster()
      }}
    >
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
            {item.from ? <span className="gcw-tapback-author">{shortName(item.from)}</span> : null}
            <span className="gcw-tapback-bubble">
              <ReactionGlyph value={item.value} />
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

'use client'

import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChatSnippet } from '../stats/types'
import { MessageBubble } from './MessageBubble'

const THREAD_GAP_MS = 45 * 1000
const MAX_THREAD = 2

type Magnet = {
  id: string
  messages: ChatSnippet[]
}

type PlacedMagnet = Magnet & {
  x: number
  y: number
  rotate: number
  z: number
}

const hashSeed = (value: string) => {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

const mulberry32 = (seed: number) => {
  let state = seed || 1
  return () => {
    state += 0x6d2b79f5
    let next = Math.imul(state ^ (state >>> 15), 1 | state)
    next ^= next + Math.imul(next ^ (next >>> 7), 61 | next)
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296
  }
}

type Box = {
  x: number
  y: number
  w: number
  h: number
}

const overlapArea = (a: Box, b: Box) => {
  const width = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
  const height = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
  return width * height
}

const overlapRatio = (a: Box, b: Box) => overlapArea(a, b) / Math.max(1, Math.min(a.w * a.h, b.w * b.h))

const textCore = (box: Box, inset: number): Box => ({
  x: box.x + box.w * inset,
  y: box.y + box.h * inset,
  w: Math.max(8, box.w * (1 - inset * 2)),
  h: Math.max(8, box.h * (1 - inset * 2)),
})

const clampBox = (box: Box, width: number, height: number, pad: number) => ({
  ...box,
  x: Math.min(Math.max(pad, box.x), Math.max(pad, width - box.w - pad)),
  y: Math.min(Math.max(pad, box.y), Math.max(pad, height - box.h - pad)),
})

const rotatedOverflow = (
  x: number,
  y: number,
  w: number,
  h: number,
  rotate: number,
  width: number,
  height: number,
  pad: number
) => {
  const rad = (rotate * Math.PI) / 180
  const cx = x + w / 2
  const cy = y + h / 2
  const corners = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ].map(([dx, dy]) => ({
    x: cx + dx * Math.cos(rad) - dy * Math.sin(rad),
    y: cy + dx * Math.sin(rad) + dy * Math.cos(rad),
  }))
  const minX = Math.min(...corners.map((corner) => corner.x))
  const maxX = Math.max(...corners.map((corner) => corner.x))
  const minY = Math.min(...corners.map((corner) => corner.y))
  const maxY = Math.max(...corners.map((corner) => corner.y))
  return {
    x: x + (minX < pad ? pad - minX : 0) - (maxX > width - pad ? maxX - (width - pad) : 0),
    y: y + (minY < pad ? pad - minY : 0) - (maxY > height - pad ? maxY - (height - pad) : 0),
  }
}

const groupThreads = (messages: ChatSnippet[]) => {
  const ordered = [...messages].sort((a, b) => a.timestampMs - b.timestampMs)
  const groups: ChatSnippet[][] = []
  ordered.forEach((message) => {
    const current = groups[groups.length - 1]
    const previous = current?.[current.length - 1]
    const linked =
      previous &&
      current.length < MAX_THREAD &&
      (message.replyToId === previous.id ||
        previous.replyToId === message.id ||
        (message.sender === previous.sender &&
          message.timestampMs - previous.timestampMs <= THREAD_GAP_MS))
    if (linked) current.push(message)
    else groups.push([message])
  })
  return groups.map((group) => ({
    id: group.map((message) => message.id).join(':'),
    messages: group,
  }))
}

const magnetMaxWidth = (id: string, compact: boolean, thread: boolean, seed: string) => {
  const random = mulberry32(hashSeed(`${seed}:${id}:width`))
  if (compact) return Math.round((thread ? 128 : 112) + random() * (thread ? 42 : 48))
  return Math.round((thread ? 188 : 164) + random() * (thread ? 78 : 92))
}

export function MessageScatter({
  messages,
  photoUrls,
  photosExpected,
  compact,
  resetKey,
}: {
  messages: ChatSnippet[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
  resetKey?: string | number
}) {
  const boardRef = useRef<HTMLDivElement>(null)
  const magnets = useMemo(() => groupThreads(messages), [messages])
  const seed = `${resetKey ?? ''}:${magnets.map((magnet) => magnet.id).join('|')}`
  const widths = useMemo(
    () =>
      Object.fromEntries(
        magnets.map((magnet) => [
          magnet.id,
          magnetMaxWidth(magnet.id, Boolean(compact), magnet.messages.length > 1, seed),
        ])
      ),
    [compact, magnets, seed]
  )
  const [placed, setPlaced] = useState<PlacedMagnet[]>([])
  const [frontId, setFrontId] = useState<string | null>(null)

  useLayoutEffect(() => {
    const board = boardRef.current
    if (!board || !placed.length) return
    const bounds = board.getBoundingClientRect()
    const pad = compact ? 8 : 12
    setPlaced((current) => {
      let changed = false
      const next = current.map((magnet) => {
        const node = board.querySelector<HTMLElement>(`[data-magnet="${magnet.id}"]`)
        if (!node) return magnet
        const box = node.getBoundingClientRect()
        let dx = 0
        let dy = 0
        if (box.left < bounds.left + pad) dx = bounds.left + pad - box.left
        if (box.right > bounds.right - pad) dx = bounds.right - pad - box.right
        if (box.top < bounds.top + pad) dy = bounds.top + pad - box.top
        if (box.bottom > bounds.bottom - pad) dy = bounds.bottom - pad - box.bottom
        if (!dx && !dy) return magnet
        changed = true
        return { ...magnet, x: magnet.x + dx, y: magnet.y + dy }
      })
      return changed ? next : current
    })
  }, [compact, placed])

  useLayoutEffect(() => {
    const board = boardRef.current
    if (!board) return

    const layout = () => {
      const bounds = board.getBoundingClientRect()
      const width = bounds.width
      const height = Math.max(0, bounds.height - (compact ? 22 : 16))
      if (width < 40 || height < 40) return

      const nodes = [...board.querySelectorAll<HTMLElement>('.gcw-magnet')]
      const random = mulberry32(hashSeed(seed))
      const pad = compact ? 8 : 12
      const maxRotate = compact ? 8 : 13
      const coreInset = compact ? 0.18 : 0.15
      const maxCornerOverlap = compact ? 0.22 : 0.26

      const measured = nodes
        .map((node, index) => ({
          magnet: magnets[index],
          width: Math.min(node.offsetWidth, width - pad * 2),
          height: Math.min(node.offsetHeight, height - pad * 2),
        }))
        .filter((item) => item.magnet)

      const piles = Array.from({ length: compact ? 4 : 6 }, () => ({
        x: pad + random() * Math.max(1, width - pad * 2),
        y: pad + random() * Math.max(1, height - pad * 2),
      }))

      const fits = (candidate: Box, occupied: Box[], cornerLimit: number) => {
        const core = textCore(candidate, coreInset)
        return occupied.every((other) => {
          if (overlapArea(core, textCore(other, coreInset)) > 0) return false
          return overlapRatio(candidate, other) <= cornerLimit
        })
      }

      const placeOne = (
        boxW: number,
        boxH: number,
        occupied: Box[],
        cornerLimit: number
      ): Box | null => {
        let best: Box | null = null
        let bestScore = Number.POSITIVE_INFINITY
        const attempts = compact ? 90 : 140

        for (let attempt = 0; attempt < attempts; attempt += 1) {
          let x: number
          let y: number
          if (attempt < attempts * 0.72) {
            const pile = piles[Math.floor(random() * piles.length)]
            const angle = random() * Math.PI * 2
            const dist = random() * random() * (compact ? 78 : 168)
            x = pile.x + Math.cos(angle) * dist - boxW / 2
            y = pile.y + Math.sin(angle) * dist - boxH / 2
          } else {
            x = pad + random() * Math.max(1, width - boxW - pad * 2)
            y = pad + random() * Math.max(1, height - boxH - pad * 2)
          }
          const candidate = clampBox({ x, y, w: boxW, h: boxH }, width, height, pad)
          if (!fits(candidate, occupied, cornerLimit)) continue

          const aligned = occupied.reduce((count, other) => {
            const sameX = Math.abs(candidate.x - other.x) < 18
            const sameY = Math.abs(candidate.y - other.y) < 16
            return count + (sameX ? 1 : 0) + (sameY ? 1 : 0)
          }, 0)
          const score = aligned * 8 + random()
          if (score < bestScore) {
            bestScore = score
            best = candidate
          }
          if (aligned === 0 && attempt > 12) break
        }

        return best
      }

      const occupied: Box[] = []
      const next: PlacedMagnet[] = []
      const order = [...measured].sort((a, b) => b.width * b.height - a.width * a.height)

      order.forEach((item, index) => {
        const boxW = Math.max(64, item.width)
        const boxH = Math.max(40, item.height)
        const spot =
          placeOne(boxW, boxH, occupied, maxCornerOverlap) ??
          placeOne(boxW, boxH, occupied, maxCornerOverlap + 0.08)
        if (!spot) return

        const rotate = (random() * 2 - 1) * maxRotate
        occupied.push(spot)
        next.push({
          ...item.magnet,
          x: spot.x,
          y: spot.y,
          rotate,
          z: index + 1,
        })
      })

      next.forEach((magnet, index) => {
        const box = occupied[index]
        const origin = { x: box.x, y: box.y }
        let dx = 0
        let dy = 0
        occupied.forEach((other, otherIndex) => {
          if (index === otherIndex) return
          if (Math.abs(origin.x - other.x) < 16) dx += (random() > 0.5 ? 1 : -1) * (18 + random() * 16)
          if (Math.abs(origin.y - other.y) < 14) dy += (random() > 0.5 ? 1 : -1) * (16 + random() * 18)
        })
        const others = occupied.filter((_, otherIndex) => otherIndex !== index)
        const nudged = clampBox({ ...box, x: origin.x + dx, y: origin.y + dy }, width, height, pad)
        if ((dx || dy) && fits(nudged, others, maxCornerOverlap + 0.08)) {
          box.x = nudged.x
          box.y = nudged.y
        }
        const fitted = rotatedOverflow(box.x, box.y, box.w, box.h, magnet.rotate, width, height, pad)
        magnet.x = fitted.x
        magnet.y = fitted.y
        box.x = fitted.x
        box.y = fitted.y
      })

      setPlaced(next)
    }

    layout()
    const observer = new ResizeObserver(layout)
    observer.observe(board)
    const images = [...board.querySelectorAll('img')]
    images.forEach((image) => image.addEventListener('load', layout))
    return () => {
      observer.disconnect()
      images.forEach((image) => image.removeEventListener('load', layout))
    }
  }, [compact, magnets, photoUrls, seed])

  const placedById = new Map(placed.map((magnet) => [magnet.id, magnet]))

  return (
    <div className={`gcw-scatter ${compact ? 'is-compact' : ''}`} ref={boardRef} role="list">
      {magnets.map((magnet) => {
        const position = placedById.get(magnet.id)
        return (
          <article
            key={magnet.id}
            data-magnet={magnet.id}
            className={`gcw-magnet ${magnet.messages.length > 1 ? 'is-thread' : ''} ${
              frontId === magnet.id ? 'is-front' : ''
            }`}
            role="listitem"
            style={{
              maxWidth: widths[magnet.id],
              ...(position
                ? {
                    left: position.x,
                    top: position.y,
                    zIndex: frontId === magnet.id ? 40 : position.z,
                    transform: `rotate(${position.rotate}deg)`,
                  }
                : { visibility: 'hidden', pointerEvents: 'none' }),
            }}
            onPointerDown={() => setFrontId(magnet.id)}
            onMouseEnter={() => setFrontId(magnet.id)}
            onFocus={() => setFrontId(magnet.id)}
            tabIndex={0}
          >
            {magnet.messages.map((message, index) => (
              <MessageBubble
                key={message.id}
                message={message}
                photoUrls={photoUrls}
                photosExpected={photosExpected}
                compact={compact || magnet.messages.length > 1}
                thread={index > 0}
              />
            ))}
          </article>
        )
      })}
    </div>
  )
}

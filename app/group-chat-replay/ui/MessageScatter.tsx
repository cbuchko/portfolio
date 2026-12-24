'use client'

import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChatSnippet } from '../stats/types'
import { MessageBubble } from './MessageBubble'
import { boxOf } from './bigScreen'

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

const visualRect = (node: HTMLElement) => {
  const box = boxOf(node)
  let left = box.left
  let top = box.top
  let right = box.right
  let bottom = box.bottom
  node.querySelectorAll<HTMLElement>('.gcw-tapback-float').forEach((float) => {
    const tap = boxOf(float)
    if (tap.width < 1 || tap.height < 1) return
    left = Math.min(left, tap.left)
    top = Math.min(top, tap.top)
    right = Math.max(right, tap.right)
    bottom = Math.max(bottom, tap.bottom)
  })
  return {
    left,
    top,
    right,
    bottom,
    width: Math.max(box.width, right - left),
    height: Math.max(box.height, bottom - top),
  }
}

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

const magnetMaxWidth = (id: string, textLength: number, compact: boolean, seed: string) => {
  const random = mulberry32(hashSeed(`${seed}:${id}:width`))
  // Longer messages get wider on a phone, so the whole text doesn't become a thin column.
  if (compact) return Math.round(Math.min(240, 112 + random() * 48 + textLength * 0.7))
  return Math.round(164 + random() * 92)
}

const MOST_NUDGES = 6

export const MessageScatter = memo(function MessageScatter({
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
  const magnets = useMemo(
    () =>
      [...messages]
        .sort((a, b) => a.timestampMs - b.timestampMs)
        .map((message) => ({ id: message.id, messages: [message] })),
    [messages]
  )
  const seed = `${resetKey ?? ''}:${magnets.map((magnet) => magnet.id).join('|')}`
  const widths = useMemo(
    () =>
      Object.fromEntries(
        magnets.map((magnet) => [
          magnet.id,
          magnetMaxWidth(magnet.id, magnet.messages[0].text?.length ?? 0, Boolean(compact), seed),
        ])
      ),
    [compact, magnets, seed]
  )
  const [placed, setPlaced] = useState<PlacedMagnet[]>([])
  const [ready, setReady] = useState(false)
  const [frontId, setFrontId] = useState<string | null>(null)
  const imagesReadyRef = useRef(true)
  // How many times the current pile has been nudged back onto the board.
  const nudgesRef = useRef(0)

  useLayoutEffect(() => {
    const board = boardRef.current
    if (!board || !placed.length) return
    const bounds = boxOf(board)
    const pad = compact ? 8 : 12
    if (nudgesRef.current < MOST_NUDGES) {
      setPlaced((current) => {
        let changed = false
        const next = current.map((magnet) => {
          const node = board.querySelector<HTMLElement>(`[data-magnet="${magnet.id}"]`)
          if (!node) return magnet
          const box = visualRect(node)
          let dx = 0
          let dy = 0
          const minLeft = bounds.left + pad
          const maxRight = bounds.right - pad
          // Leave room above for the reaction badge and name.
          const minTop = bounds.top + pad + (magnet.messages[0].reactions.length ? 28 : 0)
          const maxBottom = bounds.bottom - pad
          if (box.width >= maxRight - minLeft) dx = minLeft - box.left
          else if (box.left < minLeft) dx = minLeft - box.left
          else if (box.right > maxRight) dx = maxRight - box.right
          if (box.height >= maxBottom - minTop) dy = minTop - box.top
          else if (box.top < minTop) dy = minTop - box.top
          else if (box.bottom > maxBottom) dy = maxBottom - box.bottom
          if (Math.abs(dx) < 0.5) dx = 0
          if (Math.abs(dy) < 0.5) dy = 0
          if (!dx && !dy) return magnet
          changed = true
          return { ...magnet, x: magnet.x + dx, y: magnet.y + dy }
        })
        return changed ? next : current
      })
    }
    nudgesRef.current += 1
    if (imagesReadyRef.current) setReady(true)
  }, [compact, placed])

  // Only this board's own photos rearrange it, not ones arriving for other slides.
  const loadedPhotos = magnets
    .flatMap((magnet) => magnet.messages.map((message) => message.photoPath))
    .filter((path) => path && photoUrls[path])
    .join()

  useLayoutEffect(() => {
    const board = boardRef.current
    if (!board) return

    const layout = () => {
      const bounds = boxOf(board)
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
        .map((node, index) => {
          const visual = visualRect(node)
          return {
            magnet: magnets[index],
            width: Math.min(Math.max(node.offsetWidth, visual.width), width - pad * 2),
            height: Math.min(Math.max(node.offsetHeight, visual.height), height - pad * 2),
            tall: node.offsetHeight,
          }
        })
        .filter((item) => item.magnet)
      // On a short screen, a message taller than the board is left out instead of cut off.
      const whole = measured.filter((item) => item.tall <= height - pad * 2)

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
        const attempts = compact ? 56 : 84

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
      const order = [...(whole.length ? whole : measured)].sort((a, b) => b.width * b.height - a.width * a.height)

      order.forEach((item, index) => {
        const boxW = Math.max(64, item.width)
        const boxH = Math.max(40, item.height)
        const spot =
          placeOne(boxW, boxH, occupied, maxCornerOverlap) ??
          placeOne(boxW, boxH, occupied, maxCornerOverlap + 0.08)
        if (!spot) return
        // Tilted only as far as there is room for its corners.
        const spare = Math.max(0, height - pad * 2 - item.tall) / boxW
        const tilt = Math.min(maxRotate, (Math.asin(Math.min(1, spare)) * 180) / Math.PI)
        const rotate = (random() * 2 - 1) * tilt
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

      nudgesRef.current = 0
      setPlaced(next)
    }

    let frame = 0
    let lastW = board.clientWidth
    let lastH = board.clientHeight
    const run = () => {
      layout()
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(run)
    }
    const onLoad = () => {
      imagesReadyRef.current = [...board.querySelectorAll('img')].every((image) => image.complete)
      schedule()
    }
    setReady(false)
    setPlaced([])
    const images = [...board.querySelectorAll('img')]
    const pending = images.filter((image) => !image.complete)
    imagesReadyRef.current = pending.length === 0
    if (!pending.length) run()
    else {
      pending.forEach((image) => {
        image.addEventListener('load', onLoad)
        image.addEventListener('error', onLoad)
      })
      schedule()
    }
    const observer = new ResizeObserver(() => {
      const width = board.clientWidth
      const height = board.clientHeight
      if (Math.abs(width - lastW) < 1 && Math.abs(height - lastH) < 1) return
      lastW = width
      lastH = height
      setReady(false)
      schedule()
    })
    observer.observe(board)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      pending.forEach((image) => {
        image.removeEventListener('load', onLoad)
        image.removeEventListener('error', onLoad)
      })
    }
  }, [compact, magnets, loadedPhotos, seed])

  const placedById = new Map(placed.map((magnet) => [magnet.id, magnet]))

  return (
    <div className={`gcw-scatter ${compact ? 'is-compact' : ''} ${ready ? 'is-ready' : ''}`} ref={boardRef} role="list">
      {magnets.map((magnet) => {
        const position = placedById.get(magnet.id)
        return (
          <article
            key={magnet.id}
            data-magnet={magnet.id}
            className={`gcw-magnet ${position ? 'is-placed' : ''} ${frontId === magnet.id ? 'is-front' : ''}`}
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
            {magnet.messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                photoUrls={photoUrls}
                photosExpected={photosExpected}
                compact={compact}
                showTapbacks={ready && Boolean(position)}
              />
            ))}
          </article>
        )
      })}
    </div>
  )
})

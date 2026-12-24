'use client'

import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { MemeHit } from '../stats/types'
import { useThreadFocus } from './threadFocusContext'

type PackedTile = {
  item: MemeHit
  x: number
  y: number
  w: number
  h: number
}

type CellTile = {
  item: MemeHit
  r: number
  c: number
  rs: number
  cs: number
}

const preferredSpan = (index: number, cols: number, rows: number) => {
  const cycle = index % 8
  if (cycle === 0 && cols >= 3 && rows >= 3) return { rs: 2, cs: 2 }
  if (cycle === 2 && cols >= 2) return { rs: 1, cs: 2 }
  if (cycle === 4 && rows >= 2) return { rs: 2, cs: 1 }
  if (cycle === 6 && cols >= 3) return { rs: 2, cs: 2 }
  if (cycle === 7 && cols >= 2) return { rs: 1, cs: 2 }
  return { rs: 1, cs: 1 }
}

const mosaicPack = (items: MemeHit[], availW: number, availH: number) => {
  const minCell = availW < 520 ? 72 : 92
  const cols = Math.max(2, Math.min(Math.max(items.length, 2), Math.floor(availW / minCell) || 2))
  const rows = Math.max(2, Math.floor(availH / minCell) || 2)
  const occupied = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false))

  const canPlace = (r: number, c: number, rs: number, cs: number) => {
    if (r < 0 || c < 0 || r + rs > rows || c + cs > cols) return false
    for (let y = r; y < r + rs; y += 1) {
      for (let x = c; x < c + cs; x += 1) {
        if (occupied[y][x]) return false
      }
    }
    return true
  }

  const mark = (r: number, c: number, rs: number, cs: number, value: boolean) => {
    for (let y = r; y < r + rs; y += 1) {
      for (let x = c; x < c + cs; x += 1) occupied[y][x] = value
    }
  }

  const findSlot = (rs: number, cs: number) => {
    for (let r = 0; r <= rows - rs; r += 1) {
      for (let c = 0; c <= cols - cs; c += 1) {
        if (canPlace(r, c, rs, cs)) return { r, c }
      }
    }
    return null
  }

  const placed: CellTile[] = []
  items.forEach((item, index) => {
    const span = preferredSpan(index, cols, rows)
    const wide = findSlot(span.rs, span.cs)
    const slot = wide ?? findSlot(1, 1)
    if (!slot) return
    const rs = wide ? span.rs : 1
    const cs = wide ? span.cs : 1
    mark(slot.r, slot.c, rs, cs, true)
    placed.push({ item, r: slot.r, c: slot.c, rs, cs })
  })

  let grew = true
  while (grew) {
    grew = false
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (occupied[r][c]) continue
        const neighbor = placed.find((tile) => {
          if (tile.c + tile.cs === c && r >= tile.r && r < tile.r + tile.rs) {
            return canPlace(tile.r, tile.c + tile.cs, tile.rs, 1)
          }
          if (tile.c === c + 1 && r >= tile.r && r < tile.r + tile.rs) {
            return canPlace(tile.r, tile.c - 1, tile.rs, 1)
          }
          if (tile.r + tile.rs === r && c >= tile.c && c < tile.c + tile.cs) {
            return canPlace(tile.r + tile.rs, tile.c, 1, tile.cs)
          }
          if (tile.r === r + 1 && c >= tile.c && c < tile.c + tile.cs) {
            return canPlace(tile.r - 1, tile.c, 1, tile.cs)
          }
          return false
        })
        if (!neighbor) continue
        mark(neighbor.r, neighbor.c, neighbor.rs, neighbor.cs, false)
        if (neighbor.c + neighbor.cs === c) neighbor.cs += 1
        else if (neighbor.c === c + 1) {
          neighbor.c -= 1
          neighbor.cs += 1
        } else if (neighbor.r + neighbor.rs === r) neighbor.rs += 1
        else {
          neighbor.r -= 1
          neighbor.rs += 1
        }
        mark(neighbor.r, neighbor.c, neighbor.rs, neighbor.cs, true)
        grew = true
      }
    }
  }

  const tiles: PackedTile[] = placed.map((tile) => {
    const x = Math.round((tile.c * availW) / cols)
    const y = Math.round((tile.r * availH) / rows)
    return {
      item: tile.item,
      x,
      y,
      w: Math.round(((tile.c + tile.cs) * availW) / cols) - x,
      h: Math.round(((tile.r + tile.rs) * availH) / rows) - y,
    }
  })

  return { width: availW, height: availH, tiles }
}

export function MemeCollage({
  items,
  photoUrls,
  photosExpected,
}: {
  items: MemeHit[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [pack, setPack] = useState<{ width: number; height: number; tiles: PackedTile[] }>({
    width: 0,
    height: 0,
    tiles: [],
  })
  const { openThread } = useThreadFocus()

  const loaded = useMemo(
    () => items.filter((item) => photoUrls[item.path] || !photosExpected),
    [items, photoUrls, photosExpected]
  )

  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) return

    const layout = () => {
      const availW = host.clientWidth
      const availH = host.clientHeight
      if (availW < 40 || availH < 40 || !loaded.length) return
      setPack(mosaicPack(loaded, availW, availH))
    }

    layout()
    const observer = new ResizeObserver(layout)
    observer.observe(host)
    return () => observer.disconnect()
  }, [loaded])

  if (!loaded.length && !photosExpected) {
    return (
      <div className="gcw-empty">
        <strong>None of these GIFs and memes could be found</strong>
        <p>They may only be saved in iCloud.</p>
      </div>
    )
  }
  if (!loaded.length) {
    return (
      <div className="gcw-empty">
        <strong>GIFs and memes are still loading</strong>
        <p>They’ll show up here in a moment.</p>
      </div>
    )
  }

  return (
    <div className="gcw-meme-collage" ref={hostRef}>
      <div
        className="gcw-meme-pack"
        style={{ width: pack.width || undefined, height: pack.height || undefined }}
      >
        {loaded.map((item) => {
          const tile = pack.tiles.find((entry) => entry.item.path === item.path)
          const url = photoUrls[item.path]
          const label = `${item.kind === 'gif' ? 'GIF' : 'Meme'} from ${item.snippet.sender}`
          return (
            <figure
              key={item.path}
              className="gcw-meme-tile"
              style={
                tile
                  ? { left: tile.x, top: tile.y, width: tile.w, height: tile.h }
                  : { visibility: 'hidden' }
              }
              tabIndex={0}
              role="button"
              aria-label={`Show thread for ${label}`}
              onClick={() => openThread(item.snippet)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                openThread(item.snippet)
              }}
            >
              {url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt={label} />
              ) : (
                <div className="gcw-photo-pending" />
              )}
            </figure>
          )
        })}
      </div>
    </div>
  )
}

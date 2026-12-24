'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { CountRow } from '../stats/types'

type EmojiMapProps = {
  emojis: CountRow[]
  selected: string
  onSelect: (label: string) => void
}

export function EmojiMap({ emojis, selected, onSelect }: EmojiMapProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [visibleLabels, setVisibleLabels] = useState(() => emojis.map((emoji) => emoji.label))
  const max = Math.max(...emojis.map((emoji) => emoji.count), 1)

  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) return

    const fit = () => {
      const styles = getComputedStyle(host)
      const gap = Number.parseFloat(styles.columnGap || styles.gap || '8') || 8
      const tile = host.querySelector<HTMLElement>('.gcw-emoji')
      const tileWidth = tile?.offsetWidth || 56
      const tileHeight = tile?.offsetHeight || 56
      const cols = Math.max(1, Math.floor((host.clientWidth + gap) / (tileWidth + gap)))
      const rows = Math.max(1, Math.floor((host.clientHeight + gap) / (tileHeight + gap)))
      const capacity = Math.max(1, cols * rows)
      const labels = emojis.map((emoji) => emoji.label)
      let next = labels.slice(0, capacity)
      if (selected && !next.includes(selected) && labels.includes(selected)) {
        next = [...next.slice(0, Math.max(0, capacity - 1)), selected]
      }
      setVisibleLabels(next)
    }

    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(host)
    return () => observer.disconnect()
  }, [emojis, selected])

  const visible = new Set(visibleLabels)

  return (
    <div ref={hostRef} className="gcw-emoji-map" role="list" aria-label="Emoji counts">
      {emojis.map((emoji) => {
        const heat = emoji.count / max
        return (
          <button
            key={emoji.label}
            type="button"
            role="listitem"
            hidden={!visible.has(emoji.label)}
            className={`gcw-emoji ${selected === emoji.label ? 'is-active' : ''}`}
            style={{ background: `rgba(255, 79, 163, ${0.1 + heat * 0.55})` }}
            onClick={() => onSelect(emoji.label)}
            aria-pressed={selected === emoji.label}
            aria-label={`${emoji.label}, ${emoji.count.toLocaleString()} ${
              emoji.count === 1 ? 'time' : 'times'
            }`}
          >
            <span>{emoji.label}</span>
            <small>{emoji.count.toLocaleString()}</small>
          </button>
        )
      })}
    </div>
  )
}

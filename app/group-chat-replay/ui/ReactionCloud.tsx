'use client'

import { hierarchy, pack } from 'd3-hierarchy'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { reactionGlyph } from '../stats/reactions'
import { CountRow } from '../stats/types'
import { ReactionGlyph } from './ReactionGlyph'

// A brand-new emoji this device has no artwork for would show as an empty box.
const canDraw = (glyph: string) => {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!context || /^[\x20-\x7e ]+$/.test(glyph)) return true
  const paint = (value: string) => {
    context.clearRect(0, 0, 32, 32)
    context.font = '24px sans-serif'
    context.textBaseline = 'top'
    context.fillText(value, 0, 0)
    return context.getImageData(0, 0, 32, 32).data.join()
  }
  return paint(glyph) !== paint('\u{10FFFD}')
}

type PackDatum = {
  label?: string
  count?: number
  value?: number
  children?: PackDatum[]
}

type PackedReaction = CountRow & {
  x: number
  y: number
  r: number
}

type Tip = {
  label: string
  count: number
  x: number
  y: number
  side: 'above' | 'below'
}

type ReactionCloudProps = {
  reactions: CountRow[]
  selected: string
  onSelect: (label: string) => void
}

const timesLabel = (count: number) => `${count.toLocaleString()} ${count === 1 ? 'time' : 'times'}`

export function ReactionCloud({ reactions, selected, onSelect }: ReactionCloudProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [packed, setPacked] = useState<PackedReaction[]>([])
  const [tip, setTip] = useState<Tip | null>(null)

  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) return

    const layout = () => {
      const width = host.clientWidth
      const height = host.clientHeight
      if (!width || !height || !reactions.length) {
        setPacked([])
        return
      }

      const compact = Math.min(width, height) < 280
      const minDiameter = compact ? 20 : 24
      let visible = reactions.filter((reaction) => canDraw(reactionGlyph(reaction.label)))
      let next: PackedReaction[] = []

      while (visible.length) {
        const max = Math.max(...visible.map((reaction) => reaction.count), 1)
        const root = hierarchy<PackDatum>({
          children: visible.map((reaction) => {
            const ratio = reaction.count / Math.max(max, 1)
            return {
              label: reaction.label,
              count: reaction.count,
              value: 8 + ratio ** 0.55 * (compact ? 180 : 360),
            }
          }),
        }).sum((node) => node.value ?? 0)

        const packedRoot = pack<PackDatum>().size([width, height]).padding(compact ? 3 : 5)(root)
        next = packedRoot.leaves().map((leaf) => ({
          label: leaf.data.label ?? '',
          count: leaf.data.count ?? 0,
          x: leaf.x,
          y: leaf.y,
          r: leaf.r,
        }))
        const smallest = Math.min(...next.map((reaction) => reaction.r * 2))
        if (smallest >= minDiameter || visible.length <= 8) break
        visible = visible.slice(0, -1)
      }

      setPacked(next)
    }

    layout()
    const observer = new ResizeObserver(layout)
    observer.observe(host)
    return () => observer.disconnect()
  }, [reactions])

  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!hostRef.current?.contains(event.target as Node)) setTip(null)
    }
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [])

  const showTip = (reaction: PackedReaction) => {
    const host = hostRef.current
    if (!host) return
    const above = reaction.y > 52
    setTip({
      label: reaction.label,
      count: reaction.count,
      x: Math.min(host.clientWidth - 64, Math.max(64, reaction.x)),
      y: above ? reaction.y - reaction.r : reaction.y + reaction.r,
      side: above ? 'above' : 'below',
    })
  }

  return (
    <div
      ref={hostRef}
      className="gcw-reaction-cloud"
      role="list"
      aria-label="Reaction types"
      onMouseLeave={() => setTip(null)}
    >
      {[...packed].sort((a, b) => b.r - a.r).map((reaction) => {
        const diameter = Math.max(18, reaction.r * 2)
        const hit = Math.max(44, diameter)
        return (
          <button
            key={reaction.label}
            type="button"
            role="listitem"
            className={`gcw-reaction-bubble ${selected === reaction.label ? 'is-active' : ''}`}
            style={{
              width: hit,
              height: hit,
              left: reaction.x - hit / 2,
              top: reaction.y - hit / 2,
            }}
            onClick={() => {
              onSelect(reaction.label)
              showTip(reaction)
            }}
            onMouseEnter={() => showTip(reaction)}
            onFocus={() => showTip(reaction)}
            aria-label={`${reactionGlyph(reaction.label)} ${timesLabel(reaction.count)}`}
            aria-pressed={selected === reaction.label}
          >
            <span
              className="gcw-reaction-face"
              style={{
                width: diameter,
                height: diameter,
                fontSize: Math.max(12, Math.min(42, diameter * 0.46)),
              }}
            >
              <ReactionGlyph value={reaction.label} />
            </span>
          </button>
        )
      })}
      {tip && (
        <div
          className={`gcw-reaction-tip is-${tip.side}`}
          role="tooltip"
          style={{ left: tip.x, top: tip.y }}
        >
          <strong>
            <ReactionGlyph value={tip.label} /> · {timesLabel(tip.count)}
          </strong>
        </div>
      )}
    </div>
  )
}

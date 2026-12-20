'use client'

import { hierarchy, pack } from 'd3-hierarchy'
import { useLayoutEffect, useRef, useState } from 'react'
import { reactionGlyph } from '../stats/reactions'
import { CountRow } from '../stats/types'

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

type ReactionCloudProps = {
  reactions: CountRow[]
  selected: string
  onSelect: (label: string) => void
}

export function ReactionCloud({ reactions, selected, onSelect }: ReactionCloudProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [packed, setPacked] = useState<PackedReaction[]>([])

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

      const max = Math.max(...reactions.map((reaction) => reaction.count), 1)
      const root = hierarchy<PackDatum>({
        children: reactions.map((reaction) => {
          const ratio = reaction.count / Math.max(max, 1)
          return {
            label: reaction.label,
            count: reaction.count,
            value: 6 + ratio ** 0.42 * 520,
          }
        }),
      }).sum((node) => node.value ?? 0)

      const packedRoot = pack<PackDatum>().size([width, height]).padding(8)(root)

      setPacked(
        packedRoot.leaves().map((leaf) => ({
          label: leaf.data.label ?? '',
          count: leaf.data.count ?? 0,
          x: leaf.x,
          y: leaf.y,
          r: Math.max(22, leaf.r),
        }))
      )
    }

    layout()
    const observer = new ResizeObserver(layout)
    observer.observe(host)
    return () => observer.disconnect()
  }, [reactions])

  return (
    <div ref={hostRef} className="gcw-reaction-cloud" role="list" aria-label="Reaction types">
      {packed.map((reaction) => {
        const diameter = reaction.r * 2
        return (
          <button
            key={reaction.label}
            type="button"
            role="listitem"
            className={`gcw-reaction-bubble ${selected === reaction.label ? 'is-active' : ''}`}
            style={{
              width: diameter,
              height: diameter,
              left: reaction.x - reaction.r,
              top: reaction.y - reaction.r,
              fontSize: Math.max(16, Math.min(42, diameter * 0.42)),
            }}
            onClick={() => onSelect(reaction.label)}
            aria-label={`${reactionGlyph(reaction.label)} ${reaction.count.toLocaleString()}`}
            aria-pressed={selected === reaction.label}
          >
            {reactionGlyph(reaction.label)}
          </button>
        )
      })}
    </div>
  )
}

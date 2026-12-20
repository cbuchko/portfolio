'use client'

import { reactionGlyph } from '../stats/reactions'
import { SnippetReaction } from '../stats/types'

const shortName = (name: string) => {
  const trimmed = name.trim()
  if (!trimmed) return ''
  const first = trimmed.split(/\s+/)[0]
  return first.length > 8 ? `${first.slice(0, 7)}…` : first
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
  const items =
    details?.length
      ? details
      : reactions.map((value) => ({ value, from: '' }))
  if (!items.length) return null

  return (
    <div
      className={`gcw-tapback-float ${sentByMe ? 'is-me' : ''}`}
      aria-label={items
        .map((item) => `${reactionGlyph(item.value)}${item.from ? ` from ${item.from}` : ''}`)
        .join(', ')}
    >
      {items.map((item, index) => (
        <span key={`${item.value}-${item.from}-${index}`} className="gcw-tapback-item">
          {item.from ? <span className="gcw-tapback-author">{shortName(item.from)}</span> : null}
          <span className="gcw-tapback-bubble">{reactionGlyph(item.value)}</span>
        </span>
      ))}
    </div>
  )
}

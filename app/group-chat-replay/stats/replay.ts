import { ChatMessage } from '../parse/types'
import { countedReactions, toSnippet } from './helpers'
import { ReplayStats } from './types'

const WINDOW_MS = 10 * 60 * 1000
const FEWEST = 12

// The busiest ten minutes the chat has had. Reactions and more people joining in make it wilder.
export const findReplay = (messages: ChatMessage[]): ReplayStats | null => {
  const dated = messages.filter((message) => message.timestampMs).sort((a, b) => a.timestampMs - b.timestampMs)
  const talking = new Map<string, number>()
  let reactions = 0
  let start = 0
  let best: { start: number; end: number; score: number } | null = null

  dated.forEach((message, end) => {
    talking.set(message.sender, (talking.get(message.sender) ?? 0) + 1)
    reactions += countedReactions(message).length
    while (message.timestampMs - dated[start].timestampMs > WINDOW_MS) {
      const gone = dated[start]
      const left = (talking.get(gone.sender) ?? 1) - 1
      if (left) talking.set(gone.sender, left)
      else talking.delete(gone.sender)
      reactions -= countedReactions(gone).length
      start += 1
    }
    const score = (end - start + 1 + reactions * 0.5) * (1 + talking.size * 0.12)
    if (!best || score > best.score) best = { start, end, score }
  })

  const found = best as { start: number; end: number; score: number } | null
  if (!found || found.end - found.start + 1 < FEWEST) return null
  const picked = dated.slice(found.start, found.end + 1)
  return {
    startMs: picked[0].timestampMs,
    endMs: picked[picked.length - 1].timestampMs,
    people: new Set(picked.map((message) => message.sender)).size,
    reactionCount: picked.reduce((sum, message) => sum + countedReactions(message).length, 0),
    messages: picked.map(toSnippet),
  }
}

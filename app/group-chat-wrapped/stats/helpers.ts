import { ChatMessage, NormalizedChat } from '../parse/types'
import {
  ChatSnippet,
  CountRow,
  PersonCount,
  PhraseHit,
  ReactedMessage,
  WrappedStats,
} from './types'

export const sortCounts = (map: Map<string, number>): PersonCount[] =>
  [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))

export const sortRows = (map: Map<string, number>): CountRow[] =>
  [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))

export const bump = (map: Map<string, number>, key: string, amount = 1) => {
  map.set(key, (map.get(key) ?? 0) + amount)
}

export const formatHour = (hour: number) => {
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const twelve = hour % 12 || 12
  return `${twelve} ${suffix}`
}

export const formatDay = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

export const formatShortDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

export const localIsoDate = (ms: number) => {
  const date = new Date(ms)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const formatTime = (ms: number) =>
  new Date(ms).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })

export const percent = (part: number, whole: number) =>
  whole <= 0 ? 0 : Math.round((part / whole) * 100)

export const MESSAGE_CHAR_LIMIT = 4000

export const clip = (text: string, max = MESSAGE_CHAR_LIMIT) =>
  text.length <= max ? text : `${text.slice(0, max - 1).trim()}…`

const STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'but',
  'to',
  'of',
  'in',
  'on',
  'for',
  'is',
  'it',
  'i',
  'you',
  'me',
  'my',
  'we',
  'our',
  'that',
  'this',
  'with',
  'at',
  'be',
  'was',
  'are',
  'so',
  'just',
  'like',
  'im',
  "i'm",
  'its',
  "it's",
  'not',
  'have',
  'do',
  'if',
])

export const messagePreview = (message: ChatMessage) => {
  if (message.text) return message.text
  const link = message.links[0]
  if (link?.caption) return link.caption
  if (link?.title) return link.title
  if (message.attachments.some((item) => item.kind === 'photo')) return 'a photo'
  if (message.attachments.some((item) => item.kind === 'video')) return 'a video'
  if (message.attachments.some((item) => item.kind === 'sticker')) return 'a sticker'
  if (message.attachments.some((item) => item.kind === 'audio')) return 'an audio message'
  if (message.attachments.some((item) => item.kind === 'other')) return 'an attachment'
  if (message.hasLink) return 'a link'
  return ''
}

export const toSnippet = (message: ChatMessage): ChatSnippet => ({
  id: message.id,
  sender: message.sender,
  text: messagePreview(message),
  timestampMs: message.timestampMs,
  sentByMe: message.sentByMe,
  photoPath: message.attachments.find((item) => item.kind === 'photo')?.path,
  reactions: message.reactions.map((reaction) => reaction.value),
  reactionDetails: message.reactions.map((reaction) => ({ value: reaction.value, from: reaction.from })),
  hasPhoto: message.attachments.some((item) => item.kind === 'photo'),
  linkTitle: message.links[0]?.caption || message.links[0]?.title,
  linkSource: message.links[0]?.source,
  replyToId: message.replyToId,
})

const IMMEDIATE_GAP_MS = 2 * 60 * 1000
const CONTEXT_COUNT = 3

const gapMs = (earlier: ChatMessage, later: ChatMessage) =>
  earlier.timestampMs && later.timestampMs ? later.timestampMs - earlier.timestampMs : Number.POSITIVE_INFINITY

export const contextBefore = (
  message: ChatMessage,
  messages: ChatMessage[],
  indexById: Map<string, number>
): ChatSnippet[] => {
  const index = indexById.get(message.id)
  if (index == null || index <= 0) return []

  const previous = messages[index - 1]
  const recent = gapMs(previous, message) <= IMMEDIATE_GAP_MS
  const isReply = Boolean(message.replyToId)
  if (!recent && !isReply) return []

  const picked: ChatMessage[] = []
  for (let cursor = index - 1; cursor >= 0 && picked.length < CONTEXT_COUNT; cursor -= 1) {
    const candidate = messages[cursor]
    const newer = messages[cursor + 1]
    if (gapMs(candidate, newer) > IMMEDIATE_GAP_MS) break
    picked.unshift(candidate)
  }

  if (isReply && message.replyToId && !picked.some((item) => item.id === message.replyToId)) {
    const replyIndex = indexById.get(message.replyToId)
    if (replyIndex != null && replyIndex < index) {
      const target = messages[replyIndex]
      const recentTail = picked.slice(-(CONTEXT_COUNT - 1))
      picked.length = 0
      picked.push(target, ...recentTail.filter((item) => item.id !== target.id))
    }
  }

  return picked.map(toSnippet)
}

export const withContext = (
  snippet: ChatSnippet,
  messages: ChatMessage[],
  indexById: Map<string, number>
): ChatSnippet => {
  const source = messages[indexById.get(snippet.id) ?? -1]
  if (!source) return snippet
  const context = contextBefore(source, messages, indexById)
  return context.length ? { ...snippet, context } : snippet
}

const withReactedContext = (
  message: ReactedMessage,
  messages: ChatMessage[],
  indexById: Map<string, number>
): ReactedMessage => {
  const source = messages[indexById.get(message.id) ?? -1]
  if (!source) return message
  const context = contextBefore(source, messages, indexById)
  return context.length ? { ...message, context } : message
}

export const attachChatContext = (stats: WrappedStats, chat: NormalizedChat): WrappedStats => {
  const indexById = new Map(chat.messages.map((message, index) => [message.id, index]))
  const snippet = (item: ChatSnippet) => withContext(item, chat.messages, indexById)
  const maybeSnippet = (item?: ChatSnippet | null) => (item ? snippet(item) : undefined)
  const reacted = (item: ReactedMessage) => withReactedContext(item, chat.messages, indexById)

  return {
    ...stats,
    peakHour: stats.peakHour
      ? { ...stats.peakHour, sampleMessages: stats.peakHour.sampleMessages.map(snippet) }
      : null,
    hourSamples: stats.hourSamples.map((samples) => samples.map(snippet)),
    busiestDay: stats.busiestDay
      ? { ...stats.busiestDay, sampleMessages: stats.busiestDay.sampleMessages.map(snippet) }
      : null,
    busiestDays: stats.busiestDays.map((day) => ({
      ...day,
      sampleMessages: day.sampleMessages.map(snippet),
    })),
    topReactionExample: stats.topReactionExample ? reacted(stats.topReactionExample) : null,
    topReactionExamples: stats.topReactionExamples.map(reacted),
    reactionExamples: Object.fromEntries(
      Object.entries(stats.reactionExamples).map(([label, examples]) => [label, examples.map(reacted)])
    ),
    mostReacted: stats.mostReacted.map(reacted),
    topPhrases: stats.topPhrases.map((phrase) => ({
      ...phrase,
      examples: phrase.examples.map(snippet),
    })),
    longestMessage: stats.longestMessage
      ? { ...stats.longestMessage, snippet: snippet(stats.longestMessage.snippet) }
      : null,
    awards: stats.awards.map((award) => ({
      ...award,
      evidence: maybeSnippet(award.evidence) ?? null,
    })),
    lore: stats.lore.map((item) => ({
      ...item,
      message: maybeSnippet(item.message),
      followup: maybeSnippet(item.followup),
    })),
    user: stats.user
      ? {
          ...stats.user,
          mostReacted: stats.user.mostReacted ? reacted(stats.user.mostReacted) : null,
        }
      : null,
  }
}

const gramsOf = (text: string) => {
  const words = text
    .toLowerCase()
    .replace(/['\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .map((word) => word.replace(/'/g, ''))
    .filter((word) => word.length > 1 && !STOPWORDS.has(word))
  const grams: string[] = []
  for (let i = 0; i < words.length - 1; i += 1) grams.push(`${words[i]} ${words[i + 1]}`)
  return grams
}

export const rankPhrases = (
  messages: ChatMessage[],
  minCount = 4,
  limit = 5,
  exampleLimit = 2,
  excludeIds?: Set<string>
): PhraseHit[] => {
  const counts = new Map<string, number>()
  const examples = new Map<string, ChatSnippet[]>()

  messages.forEach((message) => {
    if (!message.text) return
    const unique = new Set(gramsOf(message.text.replace(/^Edited\s+\d+\s+\w+\s+later\s*/i, '')))
    unique.forEach((gram) => {
      bump(counts, gram)
      const list = examples.get(gram) ?? []
      if (list.length < exampleLimit && !excludeIds?.has(message.id)) list.push(toSnippet(message))
      examples.set(gram, list)
    })
  })

  return sortRows(counts)
    .filter((row) => row.count >= minCount)
    .slice(0, limit)
    .map((row) => ({
      label: row.label,
      count: row.count,
      examples: examples.get(row.label) ?? [],
    }))
}

export const pickEvidence = (
  messages: ChatMessage[],
  limit = 4,
  preferPhrases: string[] = [],
  excludeIds?: Set<string>,
  replyCounts?: Map<string, number>
): ChatSnippet[] => {
  const needles = preferPhrases.map((phrase) => phrase.toLowerCase())
  const scored = messages
    .filter(
      (message) =>
        !excludeIds?.has(message.id) &&
        (messagePreview(message) || message.attachments.some((item) => item.kind === 'photo'))
    )
    .map((message) => {
      const text = message.text.toLowerCase()
      const phraseHits = needles.filter((phrase) => text.includes(phrase)).length
      return {
        message,
        score:
          message.reactions.length * 4 +
          (replyCounts?.get(message.id) ?? 0) * 3 +
          Math.min(message.text.length, 80) / 20 +
          phraseHits * 8,
      }
    })
    .sort((a, b) => b.score - a.score || a.message.timestampMs - b.message.timestampMs)

  const picked: ChatMessage[] = []
  scored.forEach(({ message }) => {
    if (picked.length >= limit) return
    if (picked.filter((item) => item.sender === message.sender).length >= 3) return
    picked.push(message)
  })

  if (picked.length < limit) {
    scored.forEach(({ message }) => {
      if (picked.length >= limit) return
      if (!picked.includes(message)) picked.push(message)
    })
  }

  return picked.sort((a, b) => a.timestampMs - b.timestampMs).map(toSnippet)
}

export const chronologicalWindow = (
  messages: ChatMessage[],
  limit = 18,
  excludeIds?: Set<string>
): ChatSnippet[] => {
  const ordered = messages
    .filter((message) => message.timestampMs && !excludeIds?.has(message.id))
    .sort((a, b) => a.timestampMs - b.timestampMs)
  if (ordered.length <= limit) return ordered.map(toSnippet)

  let bestStart = 0
  let bestSpan = Number.POSITIVE_INFINITY
  for (let start = 0; start <= ordered.length - limit; start += 1) {
    const span = ordered[start + limit - 1].timestampMs - ordered[start].timestampMs
    if (span < bestSpan) {
      bestSpan = span
      bestStart = start
    }
  }
  return ordered.slice(bestStart, bestStart + limit).map(toSnippet)
}

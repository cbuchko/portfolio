import { ChatMessage } from '../parse/types'
import { WORLD_LAUGH_RE } from './reactions'
import { SnippetResponse } from './types'

const RESPONSE_LOOKAHEAD = 5
const RESPONSE_GAP_MS = 12 * 60 * 60 * 1000
const RESPONSE_CHAR_LIMIT = 72
const RESPONSE_WORD_LIMIT = 12

const POSITIVE_RESPONSE_RE =
  /\b(l+o+l+|lmao+|lmfao+|rofl+|ha(?:ha)+h?|he(?:he)+|a+ha(?:ha)+|love (?:this|that|it|you)|great stuff|so funny|so good|so true|so unreal|this is (?:gold|hilarious|amazing|great)|i'?m dead|im dead|i'?m crying|too funny|hilarious|amazing|incredible|unreal|cackling|dying|deadass|no way|lets go|let's go|funny|great|perfect|nice|gold|sick|epic|legend|goat|fire|nasty|filthy|beaut(?:y|ies)?|looks great|well done|proud of)\b/i

const POSITIVE_EMOJI_RE = /(?:😂|🤣|💀|😭|❤️|🔥|😍|👏)+/u

const FILLER_RE =
  /^(a|ah|oh|omg|omfg|dude|bro|bruh|man|yo|ok|okay|yeah|yep|yup|yes|and|but|the|to|it|this|that|that's|thats|is|am|so|too|very|really|just|like|im|i'm|i|me|my|we|its|it's|true|tho|though)$/i

const normalizeResponse = (text: string) =>
  text
    .replace(/^Edited\s+\d+\s+\w+\s+later\s*/i, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

export const clipResponse = (text: string, max = 16) => {
  const cleaned = normalizeResponse(text)
  const compact = cleaned.replace(/\s+/g, '')
  if (/^[ha]{4,}$/i.test(compact) && /ha/i.test(compact)) return compact.slice(0, 6)
  if (/^(he)+h?$/i.test(compact)) return compact.slice(0, 6)
  if (/^(j[aei])+j?$/i.test(compact)) return compact.slice(0, 6)
  if (/^l+o+l+$/i.test(compact)) return 'LOL'
  if (/^lmao+$/i.test(compact)) return 'LMAO'
  if (/^lmfao+$/i.test(compact)) return 'LMFAO'
  return cleaned.length <= max ? cleaned : `${cleaned.slice(0, max - 1).trim()}…`
}

const wordsOf = (text: string) => normalizeResponse(text).split(' ').filter(Boolean)

const isLaughNoise = (text: string) => {
  const compact = text.replace(/[^a-z]/gi, '')
  if (compact.length < 4 || compact.length > 28) return false
  if (/^[ha]+$/i.test(compact) && /ha/i.test(compact)) return true
  if (/^(he)+h?$/i.test(compact)) return true
  return false
}

const readsPositive = (message: ChatMessage) => {
  if (message.attachments.length || message.hasLink) return false
  const text = normalizeResponse(message.text)
  if (!text) return false
  if (isLaughNoise(text)) return true
  const words = wordsOf(text)
  if (text.length > RESPONSE_CHAR_LIMIT || words.length > RESPONSE_WORD_LIMIT) return false
  const hasPositive = POSITIVE_RESPONSE_RE.test(text) || WORLD_LAUGH_RE.test(text) || POSITIVE_EMOJI_RE.test(text)
  if (!hasPositive) return false
  const leftover = text
    .replace(new RegExp(POSITIVE_RESPONSE_RE.source, 'gi'), ' ')
    .replace(new RegExp(WORLD_LAUGH_RE.source, 'gi'), ' ')
    .replace(POSITIVE_EMOJI_RE, ' ')
    .replace(/[^\p{L}\p{N}'\s]+/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .filter((word) => !FILLER_RE.test(word))
  if (leftover.length === 0) return true
  if (POSITIVE_EMOJI_RE.test(text) && words.length <= 8 && leftover.length <= 4) return true
  const laughLed = /^(l+o+l+|lmao+|lmfao+|ha(?:ha)+h?|he(?:he)+|[ha]{4,})\b/i.test(text) || text.search(WORLD_LAUGH_RE) === 0
  if (laughLed && leftover.length <= 3) return true
  return words.length <= 4 && leftover.length <= 1
}

// Asked about each message once for every message before it, so each answer is kept.
const known = new WeakMap<ChatMessage, boolean>()

export const isPositiveResponse = (message: ChatMessage) => {
  const before = known.get(message)
  if (before !== undefined) return before
  const positive = readsPositive(message)
  known.set(message, positive)
  return positive
}

const isNewMedia = (message: ChatMessage) =>
  message.attachments.some((item) => item.kind === 'photo' || item.kind === 'video') || message.hasLink

const gapMs = (earlier: ChatMessage, later: ChatMessage) =>
  earlier.timestampMs && later.timestampMs ? later.timestampMs - earlier.timestampMs : Number.POSITIVE_INFINITY

const toResponse = (message: ChatMessage): SnippetResponse => ({
  text: clipResponse(message.text),
  from: message.sender,
})

export const collectPositiveResponses = (messages: ChatMessage[]) => {
  const byId = new Map<string, SnippetResponse[]>()
  const indexById = new Map(messages.map((message, index) => [message.id, index]))

  messages.forEach((message, index) => {
    if (isPositiveResponse(message)) return
    const responses: SnippetResponse[] = []
    for (let offset = 1; offset <= RESPONSE_LOOKAHEAD; offset += 1) {
      const next = messages[index + offset]
      if (!next) break
      if (gapMs(message, next) > RESPONSE_GAP_MS) break
      if (isNewMedia(next)) break
      if (isPositiveResponse(next)) responses.push(toResponse(next))
    }
    if (responses.length) byId.set(message.id, responses)
  })

  messages.forEach((message) => {
    if (!message.replyToId || !isPositiveResponse(message)) return
    if (!indexById.has(message.replyToId)) return
    const list = byId.get(message.replyToId) ?? []
    const clipped = clipResponse(message.text)
    if (list.some((item) => item.text === clipped && item.from === message.sender)) return
    list.push(toResponse(message))
    byId.set(message.replyToId, list)
  })

  return byId
}

export const responseScore = (responses: SnippetResponse[] | undefined) => responses?.length ?? 0

export const engagementScore = (reactionCount: number, responses: SnippetResponse[] | undefined) =>
  reactionCount * 8 + responseScore(responses) * 2

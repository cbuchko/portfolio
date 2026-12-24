import { ChatMessage } from '../parse/types'
import { isGameMessage } from './games'
import { countedReactions, toSnippet } from './helpers'
import { isDislikeReaction, isLaughReaction, LAUGH_TEXT_RE } from './reactions'
import { isPositiveResponse } from './responses'
import { ChatSnippet } from './types'

/*
 * The funniest messages in the chat, best first.
 *
 * What counts is how many different people laughed. A laugh reaction is certain, and so is a laugh
 * typed as a reply to the message. A laugh typed soon after might be about something else, so it
 * only separates messages that are otherwise level, as do hearts and the rest.
 *
 * Only written messages count: photos, videos and links have slides of their own.
 */

const ANSWER_MS = 2 * 60 * 1000
const LONGEST = 320
const PER_PERSON = 24

const isWritten = (message: ChatMessage) =>
  Boolean(message.text.trim()) && !message.attachments.length && !message.hasLink && !isGameMessage(message)

const isLaugh = (message: ChatMessage) => isWritten(message) && LAUGH_TEXT_RE.test(message.text)

export const findMoments = (messages: ChatMessage[]): ChatSnippet[] => {
  const repliesTo = new Map<string, ChatMessage[]>()
  messages.forEach((message) => {
    if (message.replyToId) repliesTo.set(message.replyToId, [...(repliesTo.get(message.replyToId) ?? []), message])
  })

  const found = messages.flatMap((message, index) => {
    const text = message.text.trim()
    if (!isWritten(message) || text.length < 4 || text.length > LONGEST) return []
    // Laughing along isn't the joke.
    if (isPositiveResponse(message) || (LAUGH_TEXT_RE.test(text) && text.length < 24)) return []

    const reactions = countedReactions(message).filter((reaction) => reaction.from !== message.sender)
    const laughing = new Set(reactions.filter((item) => isLaughReaction(item.value)).map((item) => item.from))
    repliesTo.get(message.id)?.forEach((reply) => {
      if (reply.sender !== message.sender && isLaugh(reply)) laughing.add(reply.sender)
    })
    if (!laughing.size) return []

    const nearby = new Set<string>()
    for (let step = index + 1; step <= index + 4 && step < messages.length; step += 1) {
      const next = messages[step]
      if (next.timestampMs - message.timestampMs > ANSWER_MS || next.sender === message.sender) break
      if (!isLaugh(next) || next.replyToId) break
      if (!laughing.has(next.sender)) nearby.add(next.sender)
    }
    const others = new Set(
      reactions.filter((item) => !isDislikeReaction(item.value) && !laughing.has(item.from)).map((item) => item.from)
    )
    return [{ message, laughs: laughing.size, extra: nearby.size * 0.3 + others.size * 0.15 }]
  })

  const each = new Map<string, number>()
  return found
    .sort((a, b) => b.laughs - a.laughs || b.extra - a.extra || b.message.timestampMs - a.message.timestampMs)
    .filter(({ message }) => {
      const sent = each.get(message.sender) ?? 0
      each.set(message.sender, sent + 1)
      return sent < PER_PERSON
    })
    .map(({ message }) => toSnippet(message))
}

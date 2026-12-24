import { ChatMessage } from '../parse/types'
import { isGameMessage } from './games'
import { countedReactions, toSnippet } from './helpers'
import { isLaughReaction } from './reactions'
import { WhoSaidStats } from './types'

/*
 * Messages worth guessing: written in a way that points at whoever sent them, funny enough to be
 * remembered, and without a name in them that gives it away. Rounds take turns between people.
 * Everyone has more good messages than a game needs, so each recap draws its own.
 */

const MAX_PEOPLE = 9
const ROUNDS = 40
const FEWEST_ROUNDS = 6
// How many messages are in the running for each one that is drawn.
const CHOICES = 5
// How far luck can lift a message over a better one.
const LUCK = 1.2

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/[\u2018\u2019']/g, '')
    .match(/[a-z]{3,}/g) ?? []

// The better a message, the likelier it is drawn, but never certain.
const draw = <T extends { score: number }>(items: T[], count: number) =>
  items
    .slice(0, count * CHOICES)
    .map((item) => ({ item, luck: item.score - Math.log(-Math.log(Math.random() || 0.5)) * LUCK }))
    .sort((a, b) => b.luck - a.luck)
    .slice(0, count)
    .map(({ item }) => item)

export const pickWhoSaid = (
  messages: ChatMessage[],
  ranked: string[],
  self: string,
  avoid: Set<string>
): WhoSaidStats | null => {
  // It is played as a group, so whoever made the recap is always one of the suspects.
  const top = ranked.slice(0, MAX_PEOPLE)
  const people =
    ranked.includes(self) && !top.includes(self) ? [...top.slice(0, MAX_PEOPLE - 1), self] : top
  if (people.length < 2) return null

  const names = new Set(ranked.flatMap((name) => wordsOf(name)))
  const counts = new Map(people.map((name) => [name, new Map<string, number>()]))
  const totals = new Map<string, number>()
  const everyone = new Map<string, number>()
  let all = 0
  const pool = messages.filter((message) => counts.has(message.sender) && message.text && !isGameMessage(message))
  pool.forEach((message) =>
    new Set(wordsOf(message.text)).forEach((word) => {
      const own = counts.get(message.sender) as Map<string, number>
      own.set(word, (own.get(word) ?? 0) + 1)
      everyone.set(word, (everyone.get(word) ?? 0) + 1)
      totals.set(message.sender, (totals.get(message.sender) ?? 0) + 1)
      all += 1
    })
  )

  // How much more this person says these words than everybody does.
  const giveaway = (message: ChatMessage) => {
    const own = counts.get(message.sender) as Map<string, number>
    const words = [...new Set(wordsOf(message.text))]
    const scores = words
      .map((word) =>
        Math.log(
          (((own.get(word) ?? 0) + 0.5) / ((totals.get(message.sender) ?? 0) + 50)) /
            (((everyone.get(word) ?? 0) + 0.5) / (all + 50))
        )
      )
      .sort((a, b) => b - a)
    return scores.slice(0, 4).reduce((sum, score) => sum + score, 0) / 4
  }

  const laughs = (message: ChatMessage) =>
    countedReactions(message).filter((reaction) => isLaughReaction(reaction.value)).length

  const queues = people.map((name) => {
    const seen = new Set<string>()
    const good = pool
      .filter((message) => {
        if (message.sender !== name || avoid.has(message.id)) return false
        const text = message.text.trim()
        if (text.length < 24 || text.length > 170 || message.hasLink || message.attachments.length) return false
        if (/^Edited\s/i.test(text) || /\n.*\n.*\n/.test(text)) return false
        const words = wordsOf(text)
        return words.length >= 4 && !words.some((word) => names.has(word) || names.has(word.replace(/s$/, '')))
      })
      .map((message) => ({
        message,
        score: giveaway(message) * 2 + Math.min(5, countedReactions(message).length * 0.6 + laughs(message) * 0.9) + Math.min(1, message.text.length / 90),
      }))
      .sort((a, b) => b.score - a.score || a.message.timestampMs - b.message.timestampMs)
      .filter(({ message }) => {
        const key = wordsOf(message.text).join(' ')
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
    return draw(good, Math.ceil(ROUNDS / people.length)).map(({ message }) => message)
  })

  const suspects = people.filter((_, index) => queues[index].length >= 2)
  const rounds = queues.filter((queue) => queue.length >= 2).flat()
  if (suspects.length < 2 || rounds.length < FEWEST_ROUNDS) return null
  return { people: suspects, rounds: rounds.map(toSnippet) }
}

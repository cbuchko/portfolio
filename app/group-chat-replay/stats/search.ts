import { ChatMessage } from '../parse/types'

/*
 * Looks for words in every message, on every key press.
 *
 * Each message has a fixed place in a shuffled order, and matches are always listed in that order.
 * Typing more only ever takes messages away, so the ones that still match stay on screen.
 */

export type SearchRow = {
  message: ChatMessage
  text: string
  // The text as it is compared: lower case, with plain quotes.
  plain: string
}

export type SearchPart = { text: string; hit: boolean }

const LONGEST = 220
const LEAD_IN = 70

// Phones type curly quotes, and nobody searches for one.
const simplify = (text: string) =>
  text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s/g, ' ')

const shuffleKey = (index: number) => Math.imul(index + 1, 2654435761) >>> 0

export const buildSearch = (messages: ChatMessage[]): SearchRow[] =>
  messages
    .map((message, index) => ({
      key: shuffleKey(index),
      message,
      text: message.text || message.links[0]?.caption || message.links[0]?.title || '',
    }))
    .filter((row) => row.text.trim())
    .sort((a, b) => a.key - b.key)
    .map(({ message, text }) => ({ message, text, plain: simplify(text) }))

const wordsIn = (query: string) => simplify(query).split(' ').filter(Boolean)

// Every word has to be in the message. The exact phrase comes first, then words that start that way,
// so "art" finds "art" before "party".
export const searchRows = (rows: SearchRow[], query: string): SearchRow[] => {
  const words = wordsIn(query)
  if (!words.length) return []
  const phrase = words.join(' ')
  const groups: SearchRow[][] = [[], [], []]
  rows.forEach((row) => {
    if (!words.every((word) => row.plain.includes(word))) return
    const at = row.plain.indexOf(phrase)
    groups[at < 0 ? 2 : ` ${row.plain}`.includes(` ${phrase}`) ? 0 : 1].push(row)
  })
  return groups.flat()
}

const hitsIn = (plain: string, query: string) => {
  const words = wordsIn(query)
  const phrase = words.join(' ')
  const wanted = plain.includes(phrase) ? [phrase] : words
  const hits: Array<[number, number]> = []
  wanted.forEach((word) => {
    for (let at = plain.indexOf(word); at >= 0; at = plain.indexOf(word, at + word.length)) hits.push([at, at + word.length])
  })
  return hits.sort((a, b) => a[0] - b[0])
}

// The message split into what matched and what didn't. A very long one is cut down to the part
// around the match. Opening it shows the rest.
export const searchParts = ({ text, plain }: SearchRow, query: string): SearchPart[] => {
  // A few letters change length in lower case, and then the places don't line up.
  const hits = plain.length === text.length ? hitsIn(plain, query) : []
  let from = 0
  let to = text.length
  if (text.length > LONGEST) {
    const first = hits[0]?.[0] ?? 0
    if (first > LEAD_IN) from = Math.max(first - LEAD_IN, text.indexOf(' ', first - LEAD_IN) + 1)
    if (from > first) from = first
    to = Math.min(text.length, from + LONGEST)
    const space = text.lastIndexOf(' ', to)
    if (to < text.length && space > from + LONGEST / 2) to = space
  }
  const parts: SearchPart[] = []
  const add = (value: string, hit: boolean) => value && parts.push({ text: value, hit })
  if (from) add('…', false)
  let at = from
  hits.forEach(([start, end]) => {
    if (start < at || start >= to) return
    add(text.slice(at, start), false)
    add(text.slice(start, Math.min(end, to)), true)
    at = Math.min(end, to)
  })
  add(text.slice(at, to), false)
  if (to < text.length) add('…', false)
  return parts
}

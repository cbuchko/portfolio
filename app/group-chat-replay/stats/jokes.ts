import { ChatMessage } from '../parse/types'
import { isGameMessage } from './games'
import { toSnippet, countedReactions } from './helpers'
import { isLaughReaction, LAUGH_TEXT_RE } from './reactions'
import { EnglishFrequencies } from './slang/detect'
import { KNOWN_SLANG, MODERN_TERMS, SHORTHAND } from './slang/lexicon'
import { InsideJoke, JokeStats } from './types'

/*
 * Finds inside jokes and how long each one lived.
 *
 * A joke is a word or phrase that most people never say, that several people here picked up, that
 * gets laughs or is posted all by itself, and that had its time: it appeared, took off and faded.
 * Things the chat has always said ("lets go") are habits, so they are left out.
 */

const DAY_MS = 24 * 60 * 60 * 1000
const RAREST = 2.3
const LONGEST_PHRASE = 6
const LAUGH_WINDOW_MS = 5 * 60 * 1000
const NOISE = /^(?:[ahe]*(?:ha|he|ah|eh){2,}[ahe]*|l+m+f*a+o+|l+o+l+|a+h+|o+h+|u+h+|e+w+|m+h*m+|h+m+|y+a+y*|w+o+w*|n+o+|s+o+|g+o+)$/
// Ages, times and amounts. "7 30" is a plan, not a joke.
const NUMBER = /^\d+(?:am|pm|th|st|nd|rd|k|m)?$/
const CALENDAR = new Set(
  `monday tuesday wednesday thursday friday saturday sunday january february march april june july august september
   october november december birthday christmas halloween thanksgiving easter year years month months week weeks day
   days hour hours minute minutes min mins today tonight tomorrow yesterday morning weekend happy`.split(/\s+/)
)
const LOOSE_ENDS = new Set(
  `the a an and or but to of in on for is it i you me my we our that this with at be was are so just im its if as
   do have has had not he she they his her their your u ur when what how who then than from by about were been`.split(/\s+/)
)

// Sayings and errands everybody texts. A group didn't come up with these.
export const STOCK = new Set(
  `shut up|makes sense|that makes sense|jesus christ|holy smokes|holy shit|holy fuck|holy crap|holy cow|holy moly|one sec|
   one second|hang in there|ice cream|good luck|good job|good call|good point|good stuff|great job|great question|
   sounds good|sounds great|looks good|looks great|looks unreal|looks sick|looks amazing|pulling up|pull up|heading over|
   on my way|omw home|oh my god|oh god|oh man|oh boy|oh shit|my bad|no way|no problem|no worries|no idea|of course|
   for sure|hell yeah|fuck yeah|fuck off|fuck you|god damn|thank god|thank you|thanks boys|well done|nice work|nice one|
   congrats dude|lets go|lets fucking go|lets do it|come on|hold on|hurry up|wake up|call me|facetime me|send pic|send pics|
   send vid|send it|check out|checks out|fair enough|not bad|too bad|so good|so funny|so true|so sick|such a vibe|how was it|
   how are you|whats up|what happened|who is this|years ago|years ago today|last night|new phone|phone number|getting paid|
   get paid|getting laid|credit card|real estate|high school|video games|board games|board game|hot tub|air conditioning|
   life changing|grocery store|coming over|come over|come through|join us|let me know|cant wait|cant believe|miss you|
   love you|proud of you|take care|get well soon|feel better|safe travels|have fun|sleep well|sweet dreams|welcome back|
   happy for you|gmail com|google maps|google doc|group chat|united states|new york|public transit|parking lot|pre drink|okie|okie dokie|yurr|yippee|thanks babe|whats the address|throwback|food poisoning`
    .split('|')
    .map((phrase) => phrase.replace(/\s+/g, ' ').trim())
)
// Words that only add a mood to what follows: "yeah that makes sense" is still "makes sense".
export const PADDING = /^(?:(?:yeah|yea|ya|yes|yo|oh|ok|okay|well|and|but|so|just|bro|dude|boys|man|that|it|this|fucking|really|actually) )+/

type Use = { index: number; solo: boolean; mid: boolean; capital: boolean; spelling: string }

const wordsOf = (text: string) =>
  [...text.matchAll(/[A-Za-z0-9][A-Za-z0-9'’]*/g)].map((match) => match[0].replace(/['’]/g, ''))

export const findJokes = (
  messages: ChatMessage[],
  participants: string[],
  english: EnglishFrequencies,
  taken: Set<string>,
  limit = 8
): JokeStats | null => {
  const pool = messages.filter((message) => message.timestampMs && message.text && !isGameMessage(message))
  if (pool.length < 500) return null
  const startMs = pool[0].timestampMs
  const endMs = pool[pool.length - 1].timestampMs
  const span = endMs - startMs
  if (span < 60 * DAY_MS) return null

  const names = participants.flatMap((name) => name.toLowerCase().split(/[^a-z]+/)).filter((part) => part.length >= 3)
  const isName = (word: string) => names.some((name) => word === name || word === `${name}s`)
  const rarity = (word: string) => english.get(word) ?? RAREST
  // "Alexxxxx" is "alex" and "sheeeesh" is "sheesh", so every stretch of a word counts as that word.
  const fold = (raw: string) => {
    const word = raw.toLowerCase()
    if (!/(.)\1{2,}/.test(word)) return word
    const single = word.replace(/(.)\1+/g, '$1')
    const double = word.replace(/(.)\1{2,}/g, '$1$1')
    return rarity(double) > rarity(single) || KNOWN_SLANG.has(double) ? double : single
  }

  const phrases = new Map<string, Use[]>()
  pool.forEach((message, index) => {
    const text = message.text
      .replace(/^Edited\s+\d+\s+\w+\s+later\s*/i, '')
      .replace(/(?:https?:\/\/|www\.)\S+/gi, ' ')
    if (text.length > 400) return
    const raw = wordsOf(text)
    const words = raw.map(fold)
    const seen = new Set<string>()
    for (let size = 1; size <= LONGEST_PHRASE; size += 1) {
      for (let at = 0; at + size <= words.length; at += 1) {
        const phrase = words.slice(at, at + size).join(' ')
        if (seen.has(phrase)) continue
        seen.add(phrase)
        const uses = phrases.get(phrase) ?? []
        if (!uses.length) phrases.set(phrase, uses)
        // A capital at the start of a message says nothing, so only later ones count.
        const mid = at > 0
        const capital = mid && raw.slice(at, at + size).every((word) => /^[A-Z]/.test(word)) && !/^[^a-z]+$/.test(text)
        uses.push({ index, solo: words.length <= size + 1, mid, capital, spelling: raw.slice(at, at + size).join(' ').toLowerCase() })
      }
    }
  })

  const laughed = (index: number) =>
    countedReactions(pool[index]).some((reaction) => isLaughReaction(reaction.value)) ||
    [1, 2, 3].some((offset) => {
      const next = pool[index + offset]
      return (
        next && next.timestampMs - pool[index].timestampMs < LAUGH_WINDOW_MS && LAUGH_TEXT_RE.test(next.text)
      )
    })

  const candidates = [...phrases.entries()].flatMap(([phrase, all]) => {
    if (all.length < 4 || taken.has(phrase)) return []
    const words = phrase.split(' ')
    if (words.length < 3 && all.length < 5) return []
    if (STOCK.has(phrase) || STOCK.has(phrase.replace(PADDING, ''))) return []
    if (words.every((word) => NOISE.test(word) || NUMBER.test(word) || isName(word) || SHORTHAND.has(word))) return []
    if (words.some((word) => NUMBER.test(word) || CALENDAR.has(word))) return []
    if (words.length > 1 && SHORTHAND.has(words[words.length - 1])) return []
    if (LOOSE_ENDS.has(words[words.length - 1]) || (words.length < 4 && LOOSE_ENDS.has(words[0]))) return []
    // "hell yeah sam": a name stuck to something the chat says anyway.
    const nameless = words.filter((word) => !isName(word))
    if (nameless.length < words.length && (nameless.length < 2 || STOCK.has(nameless.join(' ')))) return []
    const known = words.map(rarity)
    if (words.length === 1) {
      const [word] = words
      if (word.length < 4 || known[0] > 3.4 || KNOWN_SLANG.has(word) || MODERN_TERMS.has(word)) return []
    } else {
      // Words that stick together far more than chance would have them.
      const chance = words.reduce((product, word) => product * ((phrases.get(word)?.length ?? 1) / pool.length), 1)
      const stick = Math.log2(all.length / pool.length / chance) / (words.length - 1)
      if (stick < 4.2 || Math.min(...known) > 5.1) return []
    }

    // Leave out a lone early or late use that is nowhere near the rest.
    const uses = [...all]
    const time = (use: Use) => pool[use.index].timestampMs
    const stray = Math.max(90 * DAY_MS, span * 0.14)
    if (uses.length > 5 && time(uses[1]) - time(uses[0]) > stray) uses.shift()
    if (uses.length > 5 && time(uses[uses.length - 1]) - time(uses[uses.length - 2]) > stray) uses.pop()
    const born = time(uses[0])
    const last = time(uses[uses.length - 1])
    const life = last - born
    const days = new Set(uses.map((use) => Math.floor(time(use) / DAY_MS))).size
    const people = new Set(uses.map((use) => pool[use.index].sender)).size
    if (days < 3 || people < 2 || life > span * 0.72 || life < 5 * DAY_MS) return []
    // Already being said when the chat starts: there is no telling when it began.
    if (born - startMs < Math.min(21 * DAY_MS, span * 0.04)) return []

    const share = (test: (use: Use) => boolean) => uses.filter(test).length / uses.length
    const solo = share((use) => use.solo)
    const laughs = share((use) => laughed(use.index))
    const mid = uses.filter((use) => use.mid)
    const capitals = mid.length > 1 ? mid.filter((use) => use.capital).length / mid.length : 0
    if (solo + laughs < 0.34) return []
    // Written like a name: someone they know or somewhere they went, unless it is shouted on its own.
    if (capitals > 0.34 && solo < 0.5) return []
    const odd = words.length === 1 ? (4.4 - known[0]) / 2.6 : 0.9 + Math.min(3, words.length - 1) * 0.16
    // The shorter its life, the more it belonged to its moment.
    const brief = 1 - (life / span) * 0.8
    const over = endMs - last > 45 * DAY_MS ? 1.25 : 1
    return [
      {
        phrase,
        uses,
        born,
        last,
        score: Math.log2(uses.length + 1) * Math.log2(1 + people) * (0.35 + solo + laughs * 1.3) * odd * brief * over * (1 - capitals * 0.5),
      },
    ]
  })

  // "soggy trombone", "trombone" and "its soggy trombone" are one joke. Keep the wording that says the most.
  const chosen: typeof candidates = []
  candidates
    .sort((a, b) => b.score - a.score)
    .forEach((candidate) => {
      const own = new Set(candidate.uses.map((use) => use.index))
      const twin = chosen.findIndex((other) => {
        const shared = other.uses.filter((use) => own.has(use.index)).length
        return shared / Math.min(own.size, other.uses.length) >= 0.5
      })
      if (twin < 0) {
        if (chosen.length < limit * 2) chosen.push(candidate)
        return
      }
      const other = chosen[twin]
      const longer = candidate.phrase.length > other.phrase.length && ` ${candidate.phrase} `.includes(` ${other.phrase} `)
      if (longer && candidate.uses.length >= other.uses.length * 0.7) {
        chosen[twin] = { ...candidate, score: other.score }
      }
    })

  const jokes = chosen.slice(0, limit).map(({ uses, born, last }): InsideJoke => {
    const said = uses.map((use) => pool[use.index])
    const people = new Map<string, number>()
    said.forEach((message) => people.set(message.sender, (people.get(message.sender) ?? 0) + 1))
    const gaps = said.slice(1).map((message, index) => message.timestampMs - said[index].timestampMs).sort((a, b) => a - b)
    const usualGap = gaps[Math.floor(gaps.length * 0.8)] ?? 0
    const spellings = new Map<string, number>()
    uses.forEach(({ spelling }) => spellings.set(spelling, (spellings.get(spelling) ?? 0) + 1))
    return {
      // Folding helps count it. Show it the way they usually type it.
      phrase: [...spellings.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0],
      count: said.length,
      people: [...people.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      bornMs: born,
      lastMs: last,
      alive: endMs - last < Math.max(45 * DAY_MS, usualGap * 1.5),
      times: said.map((message) => message.timestampMs),
      first: toSnippet(said[0]),
      last: toSnippet(said[said.length - 1]),
    }
  })
  if (jokes.length < 3) return null
  return { startMs, endMs, jokes: jokes.sort((a, b) => a.bornMs - b.bornMs) }
}

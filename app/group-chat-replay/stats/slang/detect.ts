import { ChatMessage, NormalizedChat } from '../../parse/types'
import { isGameMessage } from '../games'
import { countedReactions, toSnippet } from '../helpers'
import { SlangStats, SlangWord } from '../types'
import { DOUBLE_MEANING, KNOWN_SLANG, MODERN_TERMS, PLAIN_ADJECTIVES, SHORTHAND } from './lexicon'

/*
 * Finds the words a chat uses that most people rarely do. Everything runs on the device.
 *
 * 1. Count each word once per message, folding "broooo" into "bro".
 * 2. Compare its rate with everyday English (english.json). `overuse` is how many powers of ten
 *    more often this chat says it.
 * 3. Drop what is overused for other reasons: people, places, brands, typos, texting shorthand,
 *    words only one person says, and words from a single week.
 * 4. Keep what then behaves like slang. Known slang only needs overuse. A real word with a slang
 *    meaning ("fried") only counts where the sentence is not about the ordinary one. A word that
 *    is not in the English list has to be used like slang rather than like a topic. A real word
 *    has to be used against its grammar ("so dust") or shouted on its own ("login").
 * 5. Merge forms of one word (chud, chuds, chudda) and rank by use, rarity and spread.
 */

export type EnglishFrequencies = Map<string, number>

// Words missing from the list are at least this rare.
const RAREST = 2.3

export const readEnglish = (rows: Record<string, string>): EnglishFrequencies => {
  const map: EnglishFrequencies = new Map()
  Object.entries(rows).forEach(([zipf, words]) =>
    words.split(' ').forEach((word) => map.set(word, Number(zipf) / 10))
  )
  return map
}

const list = (words: string) => new Set(words.trim().split(/\s+/))

// "he's so ___", "kinda ___": a noun here is being used as slang.
const INTENSIFIERS = list('so soo kinda very pretty super too hella lowkey highkey mad thats absolutely extremely')
// "that's a ___", "you ___", "being ___": describing someone or something.
const DESCRIBING = list(`
  a an im hes shes ur youre is are was were such being getting get be feeling this theyre got actual lil little big
  absolute total real my you fucking freaking fuckin straight just actually really so kinda very pretty super too
  thats hella lowkey highkey holy
`)
// "at ___", "playing ___": usually a place, a game or a topic.
const TOPIC_BEFORE = list('at in to from on for with play playing the near via using of and into watch watching')

const LAUGH = /^(?:[ahe]*(?:ha|he|ah|eh){2,}[ahe]*|l+m+f*a+o+|l+o+l+|a+h+|o+h+|u+h+|e+w+|m+h*m+|h+m+)$/
const SHAREABLE_LENGTH = 600
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

type Token = { word: string; capital: boolean; midSentence: boolean }

type Use = { message: ChatMessage; before?: string; after?: string; solo: boolean; edge: boolean; words: Set<string> }

type Usage = { word: string; uses: Use[]; mid: number; capitals: number }

const cleanText = (text: string) =>
  text
    .replace(/^Edited\s+\d+\s+\w+\s+later\s*/i, '')
    .replace(/(?:https?:\/\/|www\.)\S+/gi, ' ')
    .replace(/\b[\w-]+\.(?:com|net|org|gg|io|co|app|ca)\b\S*/gi, ' ')
    .replace(/[\u2018\u2019]/g, "'")

// "sheeeesh" → "sheesh", "broooo" → "bro": keep whichever spelling English knows better.
const foldStretch = (word: string, english: EnglishFrequencies) => {
  let folded = word
  if (/(.)\1\1/.test(folded)) {
    const single = folded.replace(/(.)\1{2,}/g, '$1')
    const double = folded.replace(/(.)\1{2,}/g, '$1$1')
    const rate = (value: string) => (english.get(value) ?? 0) + (KNOWN_SLANG.has(value) ? 2 : 0)
    folded = rate(double) > rate(single) + 0.6 ? double : single
  }
  if (/(.)\1$/.test(folded) && !KNOWN_SLANG.has(folded)) {
    const shorter = folded.slice(0, -1)
    if ((english.get(shorter) ?? 0) > (english.get(folded) ?? RAREST) + 1.5 || KNOWN_SLANG.has(shorter)) return shorter
  }
  return folded
}

const tokenize = (text: string, english: EnglishFrequencies): Token[] =>
  [...text.matchAll(/(@?)([A-Za-z][A-Za-z']*)/g)]
    .filter((match) => !match[1])
    .map((match) => {
      const lead = text.slice(0, match.index).trimEnd()
      const raw = match[2]
      return {
        word: foldStretch(raw.toLowerCase().replace(/'s$/, '').replace(/'/g, ''), english),
        capital: /^[A-Z][a-z']/.test(raw),
        midSentence: Boolean(lead) && !/[.!?\n:]$/.test(lead),
      }
    })

// "workig" and "jsut": a common word with one letter missing or two swapped.
const looksLikeTypo = (word: string, english: EnglishFrequencies) => {
  if (word.length < 5) return false
  for (let index = 1; index < word.length; index += 1) {
    for (const letter of 'aeiourstlnghcdmpbyfkvw') {
      if ((english.get(word.slice(0, index) + letter + word.slice(index)) ?? 0) >= 4.3) return true
    }
    if (index < word.length - 1) {
      const swapped = word.slice(0, index) + word[index + 1] + word[index] + word.slice(index + 2)
      if (swapped !== word && (english.get(swapped) ?? 0) >= 4.3) return true
    }
  }
  return false
}

const nameParts = (names: string[]) =>
  names.flatMap((name) => name.toLowerCase().split(/[^a-z]+/)).filter((part) => part.length >= 3)

// "samtastic" from Sam, "rileyfied" from Riley, "lexi" from Alexi.
const soundsLikeName = (word: string, name: string) =>
  word.startsWith(name.slice(0, Math.max(4, name.length - 2))) ||
  (name.length >= 4 && word.includes(name)) ||
  (word.length >= 4 && name.includes(word))

const share = (uses: Use[], test: (use: Use) => boolean) =>
  uses.length ? uses.filter(test).length / uses.length : 0

const familyStem = (word: string, base: string) => {
  if (word.length <= base.length) return false
  if (base.length < 4) return word === `${base}s`
  const doubled = base + base[base.length - 1]
  const ending = word.startsWith(doubled)
    ? word.slice(doubled.length)
    : word.startsWith(base)
      ? word.slice(base.length)
      : null
  return ending != null && /^(?:s|es|z|ed|ing|in|er|ers|a|as|y|ie|ies|o|os)$/.test(ending)
}

type Candidate = {
  word: string
  forms: Set<string>
  uses: Use[]
  rarity: number
  overuse: number
}

const judge = (
  usage: Usage,
  tokenCount: number,
  people: number,
  english: EnglishFrequencies,
  nicknames: string[]
): Candidate | null => {
  const { word } = usage
  // Too few messages to tell a made-up word from a nickname.
  const canSpotNewWords = tokenCount >= 10000
  if (word.length < 2 || LAUGH.test(word)) return null
  const known = KNOWN_SLANG.has(word)
  // A plain lookup would find “constructor”, which every object has.
  const literal = Object.hasOwn(DOUBLE_MEANING, word) ? DOUBLE_MEANING[word] : undefined
  if (!known && !literal && (SHORTHAND.has(word) || MODERN_TERMS.has(word))) return null

  let everyday = english.get(word) ?? RAREST
  let uses = usage.uses
  if (literal) {
    uses = uses.filter(
      (use) =>
        ![...use.words].some((other) => literal.has(other)) &&
        (use.solo || use.edge || DESCRIBING.has(use.before ?? ''))
    )
    // The English rate covers every meaning, and the slang one is the smaller part of it.
    everyday -= 0.7
  }

  const senders = new Set(uses.map((use) => use.message.sender))
  const weeks = new Map<number, number>()
  uses.forEach((use) => {
    const week = Math.floor(use.message.timestampMs / WEEK_MS)
    weeks.set(week, (weeks.get(week) ?? 0) + 1)
  })
  const minUses = Math.max(3, Math.min(8, Math.round(tokenCount / 25000)))
  if (uses.length < minUses || senders.size < Math.min(2, people)) return null
  if (weeks.size < 3 || Math.max(...weeks.values()) / uses.length > 0.6) return null

  const overuse = Math.log10((uses.length / tokenCount) * 1e9) - everyday
  const capitals = usage.mid >= 2 ? usage.capitals / usage.mid : 0
  const rarity = Math.min(1, Math.max(0.12, (5 - everyday) / 2.4))
  const accept = (): Candidate => ({ word, forms: new Set([word]), uses, rarity, overuse })

  if (capitals > 0.5) return null
  if (known) return overuse >= 0.7 && everyday <= 4.7 ? accept() : null
  if (literal) return overuse >= 0.7 ? accept() : null
  if (!canSpotNewWords || capitals >= 0.15) return null

  const topic = share(uses, (use) => TOPIC_BEFORE.has(use.before ?? ''))
  const describing = share(uses, (use) => DESCRIBING.has(use.before ?? ''))
  const solo = share(uses, (use) => use.solo)
  const edge = share(uses, (use) => use.edge)

  if (everyday < 2.9) {
    // Not really English: made up by the group, too new for the list, or a name or typo.
    if (nicknames.some((name) => soundsLikeName(word, name))) return null
    if (looksLikeTypo(word, english) || uses.length < minUses + 1) return null
    if (topic > 0.3 && describing + solo < topic) return null
    return describing + solo + edge * 0.5 >= 0.35 ? accept() : null
  }

  if (PLAIN_ADJECTIVES.has(word) || uses.length < minUses * 2 || overuse < 0.8 || topic > 0.2) return null
  const intense = share(uses, (use) => INTENSIFIERS.has(use.before ?? ''))
  const describesAnyway = /(?:ed|ing|y|ous|ful|ive|able|ible|al|ic|less|ant|ent|ly|er|est)$/.test(word)
  // The word is ordinary but this meaning is theirs alone, so score it as a rare one.
  if (intense >= 0.18 && !describesAnyway) return { ...accept(), rarity: 1, overuse: Math.max(2, overuse) }
  const shouted = solo >= 0.3 && overuse >= 1.7 && everyday < 4
  const opener = edge >= 0.75 && overuse >= 1.8 && everyday < 3.2
  const rallyingCry = edge >= 0.5 && overuse >= 2 && uses.length >= minUses * 5 && senders.size >= people * 0.6
  return shouted || opener || rallyingCry ? accept() : null
}

const mergeFamilies = (candidates: Candidate[], usages: Map<string, Usage>, english: EnglishFrequencies): Candidate[] => {
  const byLength = [...candidates].sort((a, b) => a.word.length - b.word.length)
  const roots: Candidate[] = []
  byLength.forEach((candidate) => {
    const root = roots.find((item) => familyStem(candidate.word, item.word))
    if (!root) {
      roots.push(candidate)
      return
    }
    root.forms.add(candidate.word)
    root.uses = [...root.uses, ...candidate.uses]
    root.rarity = Math.max(root.rarity, candidate.rarity)
    root.overuse = Math.max(root.overuse, candidate.overuse)
  })
  // Rarer forms that missed the cut on their own still belong to their word.
  roots.forEach((root) => {
    if (root.word.length < 4 || root.rarity < 0.6) return
    usages.forEach((usage) => {
      if (root.forms.has(usage.word) || !familyStem(usage.word, root.word)) return
      if (candidates.some((item) => item.word === usage.word)) return
      if ((english.get(usage.word) ?? 0) >= 3.3) return
      if (usage.mid && usage.capitals / usage.mid > 0.5) return
      root.forms.add(usage.word)
      root.uses = [...root.uses, ...usage.uses]
    })
  })
  return roots
}

const bestExamples = (uses: Use[], limit: number, avoid?: Set<string>) => {
  const seen = new Set<string>()
  const perSender = new Map<string, number>()
  const cap = Math.max(3, Math.ceil(limit / 3))
  return [...uses]
    .map((use) => {
      const { message } = use
      const length = message.text.length
      return {
        message,
        score:
          countedReactions(message).length * 3 +
          (use.solo ? 0 : 2) +
          (DESCRIBING.has(use.before ?? '') ? 3 : 0) -
          (avoid?.has(message.id) ? 20 : 0) +
          (length >= 12 && length <= 140 ? 4 : length > 280 ? -6 : 0),
      }
    })
    .sort((a, b) => b.score - a.score || a.message.timestampMs - b.message.timestampMs)
    .filter(({ message }) => {
      const key = message.text.toLowerCase().replace(/[^a-z]/g, '')
      const sent = perSender.get(message.sender) ?? 0
      if (seen.has(key) || seen.has(message.id) || sent >= cap) return false
      seen.add(key)
      seen.add(message.id)
      perSender.set(message.sender, sent + 1)
      return true
    })
    .slice(0, limit)
    .map(({ message }) => toSnippet(message))
}

export const detectSlang = (
  chat: NormalizedChat,
  english: EnglishFrequencies,
  {
    limit = 14,
    exampleLimit = 16,
    avoid,
  }: {
    limit?: number
    exampleLimit?: number
    // Messages already shown on other slides, used as examples only if nothing else is left.
    avoid?: Set<string>
  } = {}
): SlangStats | null => {
  const usages = new Map<string, Usage>()
  const sent = new Map<string, number>()
  let tokenCount = 0
  let messageCount = 0

  chat.messages.forEach((message) => {
    if (!message.text || isGameMessage(message) || message.text.length > SHAREABLE_LENGTH) return
    const tokens = tokenize(cleanText(message.text), english)
    if (!tokens.length) return
    messageCount += 1
    sent.set(message.sender, (sent.get(message.sender) ?? 0) + 1)
    tokenCount += tokens.length
    const words = new Set(tokens.map((token) => token.word))
    const counted = new Set<string>()
    tokens.forEach((token, index) => {
      const usage = usages.get(token.word) ?? { word: token.word, uses: [], mid: 0, capitals: 0 }
      usages.set(token.word, usage)
      if (token.midSentence) {
        usage.mid += 1
        if (token.capital) usage.capitals += 1
      }
      if (counted.has(token.word)) return
      counted.add(token.word)
      usage.uses.push({
        message,
        words,
        before: tokens[index - 1]?.word,
        after: tokens[index + 1]?.word,
        solo: words.size === 1,
        edge: index === 0 || index === tokens.length - 1,
      })
    })
  })
  if (tokenCount < 1500) return null

  // The people in the chat, plus words the phone capitalises like a name.
  const nicknames = nameParts(chat.participants)
  usages.forEach((usage) => {
    if (usage.word.length < 3 || usage.uses.length < 8 || usage.mid < 4) return
    if (usage.capitals / usage.mid >= 0.2 && (english.get(usage.word) ?? RAREST) < 4.5) nicknames.push(usage.word)
  })
  const names = new Set(nicknames)

  const candidates = [...usages.values()].flatMap((usage) => {
    if (names.has(usage.word)) return []
    return judge(usage, tokenCount, sent.size, english, nicknames) ?? []
  })
  const families = mergeFamilies(candidates, usages, english)
  if (families.length < 3) return null

  const people = new Map<string, Set<string>>()
  const slangMessages = new Set<string>()
  const words = families
    .map((family) => {
      const uses = [...new Map(family.uses.map((use) => [use.message.id, use])).values()]
      const byPerson = new Map<string, number>()
      uses.forEach((use) => {
        const { id, sender } = use.message
        byPerson.set(sender, (byPerson.get(sender) ?? 0) + 1)
        slangMessages.add(id)
        people.set(sender, (people.get(sender) ?? new Set()).add(id))
      })
      const spread = Math.min(1, byPerson.size / Math.min(5, sent.size))
      return {
        family,
        uses,
        byPerson,
        score: Math.sqrt(uses.length) * family.rarity * (0.5 + spread * 0.5) * Math.min(1.4, family.overuse / 2),
      }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ family, uses, byPerson }): SlangWord => {
      const formCount = (form: string) => usages.get(form)?.uses.length ?? 0
      return {
        word: [...family.forms].sort((a, b) => formCount(b) - formCount(a))[0],
        forms: [...family.forms].sort((a, b) => formCount(b) - formCount(a)),
        count: uses.length,
        people: [...byPerson.entries()]
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
        examples: bestExamples(uses, exampleLimit, avoid),
      }
    })
    // The score picks the words. The slide then lists them by how often they are said.
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))

  return {
    words,
    vocabulary: families.length,
    messageCount: slangMessages.size,
    rate: slangMessages.size / messageCount,
    people: [...sent.entries()]
      .filter(([, total]) => total >= 50)
      .map(([name, total]) => {
        const count = people.get(name)?.size ?? 0
        return { name, count, rate: count / total }
      })
      .sort((a, b) => b.rate - a.rate || b.count - a.count),
  }
}

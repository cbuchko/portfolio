import { ChatMessage, NormalizedChat } from '../parse/types'
import { isGameMessage } from './games'
import { countedReactions, toSnippet } from './helpers'
import { isDislikeReaction, isLaughReaction, WORLD_LAUGH_RE } from './reactions'
import { EnglishFrequencies } from './slang/detect'
import { Award, SlangStats } from './types'
import { typoIn } from './typos'

/*
 * Bonus stars, one per person.
 *
 * There are many more stars than people. Each star ranks everybody on one thing, and only first
 * place can win it, so a star is always true. Most people come first at several things. They get
 * the one where they stand out most, and the rest of the stars go unused. Somebody who wins none of
 * them gets one from the bench, then one for a word or an hour that is theirs. Nobody is ever given
 * a star for coming second.
 */

const STAR_LIMIT = 15
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
// Same gap the rest of the recap uses for a new conversation.
const NEW_CONVERSATION = 45 * MINUTE
const CLIP_LENGTH = 220

type Person = {
  name: string
  messages: ChatMessage[]
  texts: string[]
  words: number
  tally: Record<string, number>
  silence: number
  run: number
  // Who this person reacts to, and how often they send each exact message.
  fanOf: Map<string, number>
  repeats: Map<string, number>
  oldestReply: { gap: number; message: ChatMessage } | null
  hanging: ChatMessage[]
  openers: ChatMessage[]
  // Slang this person said first and others then picked up, most used first.
  coined: Array<{ word: string; message: ChatMessage }>
  // Seconds taken to answer somebody else, for every quick answer.
  answers: number[]
  days: Set<string>
  hours: number[]
}

type Star = {
  title: string
  emblem: string
  // The row on the cereal box about the same thing, so both name the same person.
  habit?: string
  reason: string
  // How much people would want this one. The classics are above 1.
  weight: number
  // Bigger wins. Null means the person cannot win it.
  value: (person: Person) => number | null
  detail: (person: Person) => string
  // Another person named in the detail, where it says {name}.
  about?: (person: Person) => string
  // Messages worth quoting when the star is handed out.
  clip?: (message: ChatMessage, text: string) => boolean
  // Quote somebody else's message, or one exact message, instead of the winner's best.
  clipFrom?: (person: Person) => ChatMessage[]
  // Show the message as it was before it was edited too, best typo first.
  typo?: boolean
}

const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString()} ${count === 1 ? one : many}`

const share = (rate: number) =>
  rate >= 0.2 ? `${Math.round(rate * 100)}% of messages` : `1 in every ${Math.round(1 / rate).toLocaleString()} messages`

const duration = (ms: number) => {
  if (ms < 90 * 1000) return plural(Math.max(1, Math.round(ms / 1000)), 'second')
  if (ms < 90 * MINUTE) return plural(Math.round(ms / MINUTE), 'minute')
  if (ms < 36 * HOUR) return plural(Math.round(ms / HOUR), 'hour')
  return plural(Math.round(ms / DAY), 'day')
}

const median = (values: number[]) => {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

// Words said in a chat's first weeks were around before it, so nobody here introduced them.
const SETTLING_IN = 30 * DAY
const ADOPTERS = 2

// Who said each slang word first, for the words that then caught on.
const coinedSlang = (messages: ChatMessage[], slang: SlangStats | null) => {
  const dated = messages.filter((message) => message.timestampMs && !isGameMessage(message))
  const startMs = dated[0]?.timestampMs ?? 0
  const spanMs = (dated[dated.length - 1]?.timestampMs ?? 0) - startMs
  const settled = startMs + Math.min(SETTLING_IN, spanMs * 0.1)
  return (slang?.words ?? []).flatMap(({ word, forms }) => {
    const said = new RegExp(`\\b(?:${forms.map((form) => form.replace(/[^\p{L}\p{N}' ]/gu, '')).join('|')})\\b`, 'iu')
    const uses = dated.filter((message) => said.test(message.text))
    const first = uses[0]
    if (!first || first.timestampMs < settled) return []
    const adopters = new Set(uses.map((message) => message.sender))
    return adopters.size > ADOPTERS ? [{ word, message: first }] : []
  })
}

export const plainText = (message: ChatMessage) => message.text.replace(/https?:\/\/\S+/g, '').trim()

const SWEARS = /\b(?:fuck\w*|shit\w*|bullshit|damn|goddamn|hell|crap)\b/i
const SORRY = /\b(?:sorry|my bad|apolog\w+)\b/i
const BIRTHDAY = /\bhappy (?:[a-z]+ ){0,2}(?:b(?:irth)?-?day|bday)|\bhbd\b/i
export const LAUGHING = new RegExp(
  `\\b(?:lo+l|lma+o+|lmfa+o+|rofl|(?:ha){2,}h?|(?:he){2,})\\b|${WORLD_LAUGH_RE.source}`,
  'i'
)
// "brooo", "nooooo". Laughing and "www" are something else.
const STRETCHED = /\b(?!www)[a-z]*([a-gi-z])\1{2,}[a-z]*\b/i

const shouts = (text: string) => {
  const letters = text.replace(/[^a-z]/gi, '')
  return letters.length >= 6 && letters === letters.toUpperCase()
}

const isOnTheClock = (message: ChatMessage) => {
  const date = new Date(message.timestampMs)
  return date.getDay() > 0 && date.getDay() < 6 && date.getHours() >= 9 && date.getHours() < 17
}

const namePattern = (name: string, english?: EnglishFrequencies) => {
  if (name === 'Me') return null
  const parts = name
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((part) => part.length >= 3 && (english?.get(part) ?? 0) < 5)
  return parts.length ? new RegExp(`\\b(?:${parts.join('|')})\\b`, 'i') : null
}

export type Profiles = Map<string, Person>

export const profilePeople = (chat: NormalizedChat, english?: EnglishFrequencies, heavy?: Set<string>): Profiles => {
  const people = new Map<string, Person>()
  const get = (name: string) => {
    const found = people.get(name)
    if (found) return found
    const person: Person = {
      name,
      messages: [],
      texts: [],
      words: 0,
      tally: {},
      silence: 0,
      run: 0,
      fanOf: new Map(),
      repeats: new Map(),
      oldestReply: null,
      hanging: [],
      openers: [],
      coined: [],
      answers: [],
      days: new Set(),
      hours: new Array<number>(24).fill(0),
    }
    people.set(name, person)
    return person
  }
  const add = (person: Person, key: string, amount = 1) => {
    person.tally[key] = (person.tally[key] ?? 0) + amount
  }

  const byId = new Map(chat.messages.map((message) => [message.id, message]))
  const patterns = chat.participants.flatMap((name) => {
    const pattern = namePattern(name, english)
    return pattern ? [{ name, pattern }] : []
  })
  let previous: ChatMessage | null = null
  let run = 0
  const lastSeen = new Map<string, number>()

  chat.messages.forEach((message) => {
    const person = get(message.sender)
    countedReactions(message).forEach((reaction) => {
      if (reaction.from === message.sender) return
      const reactor = get(reaction.from)
      add(reactor, 'given')
      add(person, 'received')
      reactor.fanOf.set(message.sender, (reactor.fanOf.get(message.sender) ?? 0) + 1)
      if (isDislikeReaction(reaction.value)) add(reactor, 'dislikes')
      if (isLaughReaction(reaction.value)) {
        add(person, 'laughs')
        add(reactor, 'laughsGiven')
      }
    })
    if (isGameMessage(message)) return

    const text = plainText(message)
    person.messages.push(message)
    if (text) {
      person.texts.push(text)
      person.words += text.split(/\s+/).length
      if (shouts(text)) add(person, 'shouts')
      if (SWEARS.test(text)) add(person, 'swears')
      if (BIRTHDAY.test(text)) add(person, 'birthdays')
      if (STRETCHED.test(text)) add(person, 'stretched')
      if (text.includes('?')) add(person, 'questions')
      if (/!/.test(text)) add(person, 'exclaims')
      if (/\.{3}|…/.test(text)) add(person, 'trailing')
      if (SORRY.test(text)) add(person, 'sorry')
      if (LAUGHING.test(text)) add(person, 'laughing')
      if (/\p{Extended_Pictographic}/u.test(text)) add(person, 'emoji')
      const said = text.toLowerCase().replace(/\s+/g, ' ')
      if (!heavy?.has(message.id) && said.length >= 3 && said.length <= 40 && !LAUGHING.test(said)) person.repeats.set(said, (person.repeats.get(said) ?? 0) + 1)
      patterns.forEach(({ name, pattern }) => {
        if (name === message.sender || !pattern.test(text)) return
        add(get(name), 'mentioned')
        add(person, 'names')
      })
    }
    if (message.edited) add(person, 'edits')
    if (message.links.some((link) => link.source !== 'other')) add(person, 'links')
    message.attachments.forEach((item) => {
      if (item.kind === 'photo') add(person, 'photos')
      if (item.kind === 'video') add(person, 'videos')
    })
    if (message.replyToId) {
      const original = byId.get(message.replyToId)
      const gap = original ? message.timestampMs - original.timestampMs : 0
      if (original && original.sender !== message.sender && gap > (person.oldestReply?.gap ?? 0))
        person.oldestReply = { gap, message }
    }
    if (!message.timestampMs) return
    if (isOnTheClock(message)) add(person, 'work')
    const date = new Date(message.timestampMs)
    const hour = date.getHours()
    person.hours[hour] += 1
    person.days.add(date.toDateString())
    if (hour < 5) add(person, 'late')
    if (hour >= 5 && hour < 8) add(person, 'early')
    if (date.getDay() % 6 === 0) add(person, 'weekend')

    const gap: number = previous ? message.timestampMs - previous.timestampMs : Number.POSITIVE_INFINITY
    if (!message.replyToId && gap > NEW_CONVERSATION) {
      add(person, 'starts')
      person.openers.push(message)
    }
    if (previous && gap > 3 * HOUR) add(get(previous.sender), 'lastWords')
    if (previous && previous.sender !== message.sender && gap < 10 * MINUTE) person.answers.push(gap)
    run = previous?.sender === message.sender && gap < 10 * MINUTE ? run + 1 : 1
    person.run = Math.max(person.run, run)
    const seen = lastSeen.get(message.sender)
    if (seen) person.silence = Math.max(person.silence, message.timestampMs - seen)
    lastSeen.set(message.sender, message.timestampMs)
    previous = message
  })

  // A question is left hanging when nobody reacts, replies, or says anything for an hour.
  const answered = new Set(chat.messages.flatMap((message) => (message.replyToId ? [message.replyToId] : [])))
  let next: ChatMessage | null = null
  let nextOther: ChatMessage | null = null
  for (let index = chat.messages.length - 1; index >= 0; index -= 1) {
    const message = chat.messages[index]
    const other: ChatMessage | null = next && next.sender !== message.sender ? next : nextOther
    next = message
    nextOther = other
    if (!message.timestampMs || isGameMessage(message) || !plainText(message).endsWith('?')) continue
    if (answered.has(message.id) || countedReactions(message).length) continue
    if (other && other.timestampMs - message.timestampMs <= HOUR) continue
    get(message.sender).hanging.push(message)
  }
  return people
}

// Averages from a handful of messages say nothing.
export const enoughMessages = (counts: number[]) => Math.min(40, Math.max(8, median(counts) * 0.15))

const buildStars = (people: Person[]): Star[] => {
  const counts = people.map((person) => person.messages.length)
  const typical = median(counts)
  const enough = enoughMessages(counts)
  const count = (key: string, floor = 5) => (person: Person) =>
    (person.tally[key] ?? 0) >= floor ? person.tally[key] : null
  const rate = (key: string, floor = 5) => (person: Person) =>
    person.messages.length >= enough && (person.tally[key] ?? 0) >= floor
      ? person.tally[key] / person.messages.length
      : null
  const rateDetail = (key: string) => (person: Person) => share(person.tally[key] / person.messages.length)
  const favourite = (map: Map<string, number>) =>
    [...map.entries()].sort((a, b) => b[1] - a[1])[0] ?? (['', 0] as [string, number])
  const totalOf = (map: Map<string, number>) => [...map.values()].reduce((sum, value) => sum + value, 0)
  const laughsInChat = people.reduce((sum, person) => sum + (person.tally.laughsGiven ?? 0), 0)
  const laughRate = (person: Person) => (person.tally.laughsGiven ?? 0) / person.messages.length
  const typicalLaughRate = median(people.map(laughRate))

  return [
    {
      title: 'Class Clown',
      habit: 'laughs',
      emblem: '🤡',
      reason: 'Got the most laughs',
      weight: 1.6,
      value: count('laughs'),
      detail: (person) => plural(person.tally.laughs, 'laugh reaction'),
      clip: (message) => countedReactions(message).some((reaction) => isLaughReaction(reaction.value)),
    },
    {
      title: 'Essay Writer',
      emblem: '📝',
      reason: 'Sends the longest messages',
      weight: 1.6,
      value: (person) => (person.texts.length >= enough ? person.words / person.texts.length : null),
      detail: (person) => `${(person.words / person.texts.length).toFixed(1)} words on average`,
      clip: (_, text) => text.length >= 120,
    },
    {
      title: 'Mr. Nonchalant',
      emblem: '😎',
      reason: 'Sends the shortest messages',
      weight: 1.6,
      value: (person) => (person.texts.length >= enough ? person.texts.length / person.words : null),
      detail: (person) => `${(person.words / person.texts.length).toFixed(1)} words on average`,
      clip: (_, text) => text.length <= 12,
    },
    {
      title: 'Tastemaker',
      emblem: '💅',
      reason: 'Introduced the most slang',
      weight: 1.6,
      value: (person) => (person.coined.length >= 2 ? person.coined.length : null),
      detail: (person) =>
        `Said ${person.coined
          .slice(0, 3)
          .map(({ word }) => `“${word}”`)
          .join(', ')} before anyone else`,
      clipFrom: (person) => person.coined.map(({ message }) => message),
    },
    {
      title: 'Glue Guy',
      habit: 'starts',
      emblem: '🧲',
      reason: 'Starts the most conversations',
      weight: 1.6,
      value: count('starts'),
      detail: (person) => plural(person.tally.starts, 'conversation'),
      clipFrom: (person) => person.openers,
    },
    {
      title: 'Number One Fan',
      emblem: '🥹',
      reason: 'Saves their reactions for one person the most',
      weight: 1.3,
      value: (person) => {
        const [, most] = favourite(person.fanOf)
        return people.length > 2 && most >= 15 ? most / totalOf(person.fanOf) : null
      },
      detail: (person) => {
        const [, most] = favourite(person.fanOf)
        return `${Math.round((most / totalOf(person.fanOf)) * 100)}% of their reactions go to {name}`
      },
      about: (person) => favourite(person.fanOf)[0],
    },
    {
      title: 'The Hater',
      habit: 'dislikes',
      emblem: '👎',
      reason: 'Gives the most thumbs down',
      weight: 1.3,
      // A few thumbs down is only honesty.
      value: count('dislikes', 25),
      detail: (person) => plural(person.tally.dislikes, 'thumbs down', 'thumbs down'),
    },
    {
      title: 'Tough Crowd',
      emblem: '🗿',
      reason: 'Laughs at everyone else the least',
      weight: 1.15,
      value: (person) =>
        laughsInChat >= 30 && person.messages.length >= enough && laughRate(person) <= typicalLaughRate * 0.7
          ? 1 / (laughRate(person) + 0.001)
          : null,
      detail: (person) =>
        `${plural(person.tally.laughsGiven ?? 0, 'laugh')} given across ${plural(person.messages.length, 'message')}`,
    },
    {
      title: 'Left Hanging',
      habit: 'hanging',
      emblem: '🦗',
      reason: 'Asks the most questions nobody answers',
      weight: 1.3,
      value: (person) => (person.hanging.length >= 4 ? person.hanging.length : null),
      detail: (person) => `${plural(person.hanging.length, 'question')} met with silence`,
      clipFrom: (person) => person.hanging,
    },
    {
      title: 'Broken Record',
      habit: 'repeats',
      emblem: '📼',
      reason: 'Repeats one message the most',
      weight: 1.25,
      value: (person) => {
        const [, times] = favourite(person.repeats)
        return times >= 8 ? times : null
      },
      detail: (person) => {
        const [said, times] = favourite(person.repeats)
        return `Sent “${said}” ${plural(times, 'time')}`
      },
    },
    {
      title: 'Butterfingers',
      emblem: '🧈',
      reason: 'Edited the most messages',
      weight: 1.3,
      value: count('edits'),
      detail: (person) => `Fixed ${plural(person.tally.edits, 'message')} after sending`,
      clip: (message) => Boolean(typoIn(message)),
      typo: true,
    },
    {
      title: 'Extra Lettersss',
      habit: 'stretched',
      emblem: '🐍',
      reason: 'Stretches words out the most',
      weight: 1.15,
      value: rate('stretched'),
      detail: rateDetail('stretched'),
      clip: (_, text) => STRETCHED.test(text),
    },
    {
      title: 'Birthday Bot',
      habit: 'birthdays',
      emblem: '🎂',
      reason: 'Says happy birthday the most',
      weight: 1.3,
      value: count('birthdays', 4),
      detail: (person) => plural(person.tally.birthdays, 'happy birthday', 'happy birthdays'),
      clip: (_, text) => BIRTHDAY.test(text),
    },
    {
      title: 'Pass the mic bro',
      emblem: '🎤',
      reason: 'Sent the most messages in a row',
      weight: 1.2,
      value: (person) => (person.run >= 6 ? person.run : null),
      detail: (person) => `${person.run} in a row`,
    },
    {
      title: 'Conversation Killer',
      habit: 'lastWords',
      emblem: '🪦',
      reason: 'Had the last word the most',
      weight: 1.2,
      value: count('lastWords'),
      detail: (person) => `Silence followed ${plural(person.tally.lastWords, 'time')}`,
    },
    {
      title: 'Houdini',
      emblem: '🎩',
      reason: 'Pulled the longest disappearance',
      weight: 1.15,
      value: (person) => (person.silence >= 5 * DAY ? person.silence : null),
      detail: (person) => `Silent for ${duration(person.silence)}`,
    },
    {
      title: 'The Ghost',
      emblem: '👻',
      reason: 'Sent the fewest messages',
      weight: 1,
      value: (person) => (person.messages.length <= typical * 0.5 ? 1 / (person.messages.length + 1) : null),
      detail: (person) => plural(person.messages.length, 'message'),
    },
    {
      title: 'Archaeologist',
      emblem: '🦴',
      reason: 'Replied to the oldest message',
      weight: 1.15,
      value: (person) => (person.oldestReply && person.oldestReply.gap >= DAY ? person.oldestReply.gap : null),
      detail: (person) => `${duration(person.oldestReply?.gap ?? 0)} later`,
      clipFrom: (person) => (person.oldestReply ? [person.oldestReply.message] : []),
    },
    {
      title: 'Main Character',
      emblem: '🎬',
      reason: 'Gets talked about the most',
      weight: 1.2,
      value: count('mentioned', 8),
      detail: (person) => `Named by others ${plural(person.tally.mentioned, 'time')}`,
    },
    {
      title: 'Sailor Mouth',
      habit: 'swears',
      emblem: '🧼',
      reason: 'Swears the most',
      weight: 1.1,
      value: rate('swears'),
      detail: rateDetail('swears'),
      clip: (_, text) => SWEARS.test(text),
    },
    {
      title: 'Overcompensating',
      habit: 'shouts',
      emblem: '📢',
      reason: 'Yells the most',
      weight: 1.15,
      value: rate('shouts'),
      detail: (person) => `${share(person.tally.shouts / person.messages.length)} in all caps`,
      clip: (_, text) => shouts(text) && text.length >= 10,
    },
    {
      title: 'Unemployed',
      habit: 'work',
      emblem: '💼',
      reason: 'Texts the most during work hours',
      weight: 1.1,
      value: rate('work', 10),
      detail: (person) => `${Math.round((person.tally.work / person.messages.length) * 100)}% on weekdays, 9 to 5`,
      clip: isOnTheClock,
    },
  ]
}

// Handed out only to somebody who won none of the stars above.
const buildBench = (people: Person[]): Star[] => {
  const enough = Math.min(15, enoughMessages(people.map((person) => person.messages.length)))
  const count = (key: string, floor = 3) => (person: Person) =>
    (person.tally[key] ?? 0) >= floor ? person.tally[key] : null
  const rate = (key: string, floor = 3) => (person: Person) =>
    person.messages.length >= enough && (person.tally[key] ?? 0) >= floor
      ? person.tally[key] / person.messages.length
      : null
  const part = (key: string) => (person: Person) => share(person.tally[key] / person.messages.length)
  const says = (test: RegExp) => (_: ChatMessage, text: string) => test.test(text)
  const at = (test: (date: Date) => boolean) => (message: ChatMessage) => test(new Date(message.timestampMs))

  return [
    {
      title: 'Easy Crowd',
      emblem: '😂',
      reason: 'Laughs at everyone else the most',
      weight: 1.3,
      value: rate('laughsGiven', 5),
      detail: (person) => `${plural(person.tally.laughsGiven, 'laugh')} given`,
    },
    {
      title: 'Hype Man',
      emblem: '📣',
      reason: 'Reacts to the most messages',
      weight: 1.3,
      value: count('given', 10),
      detail: (person) => plural(person.tally.given, 'reaction'),
    },
    {
      title: 'All Killer, No Filler',
      emblem: '🎯',
      reason: 'Gets the most reactions per message',
      weight: 1.3,
      value: rate('received', 8),
      detail: (person) => `${(person.tally.received / person.messages.length).toFixed(1)} per message`,
      clip: (message) => countedReactions(message).length > 1,
    },
    {
      title: 'Vampire',
      emblem: '🧛',
      reason: 'Texts the most after midnight',
      weight: 1.25,
      value: rate('late', 5),
      detail: part('late'),
      clip: at((date) => date.getHours() < 5),
    },
    {
      title: 'Up With the Birds',
      emblem: '🐓',
      reason: 'Texts the most before 8 AM',
      weight: 1.2,
      value: rate('early', 5),
      detail: part('early'),
      clip: at((date) => date.getHours() >= 5 && date.getHours() < 8),
    },
    {
      title: 'Phone in Hand',
      emblem: '⚡',
      reason: 'Answers the fastest',
      weight: 1.2,
      value: (person) => (person.answers.length >= 15 ? 1 / Math.max(1000, median(person.answers)) : null),
      detail: (person) => `Usually within ${duration(median(person.answers))}`,
    },
    {
      title: 'The Detective',
      emblem: '🕵️',
      reason: 'Asks the most questions',
      weight: 1.2,
      value: rate('questions', 5),
      detail: part('questions'),
      clip: says(/\?$/),
    },
    {
      title: 'Tabloid Photographer',
      emblem: '📸',
      reason: 'Sent the most photos',
      weight: 1.15,
      value: count('photos', 5),
      detail: (person) => plural(person.tally.photos, 'photo'),
    },
    {
      title: 'Documentary Crew',
      emblem: '🎥',
      reason: 'Sent the most videos',
      weight: 1.15,
      value: count('videos'),
      detail: (person) => plural(person.tally.videos, 'video'),
    },
    {
      title: 'Allergic to Grass',
      emblem: '📱',
      reason: 'Shares the most posts from other apps',
      weight: 1.2,
      value: count('links', 5),
      detail: (person) => plural(person.tally.links, 'post'),
    },
    {
      title: 'Had Too Much Coffee',
      emblem: '☕',
      reason: 'Uses the most exclamation marks',
      weight: 1.15,
      value: rate('exclaims', 5),
      detail: part('exclaims'),
      clip: says(/!/),
    },
    {
      title: 'To Be Continued…',
      emblem: '🎭',
      reason: 'Trails off the most',
      weight: 1.15,
      value: rate('trailing', 4),
      detail: part('trailing'),
      clip: says(/\.{3}|…/),
    },
    {
      title: 'Fluent in Emoji',
      emblem: '🎨',
      reason: 'Uses the most emoji',
      weight: 1.1,
      value: rate('emoji', 4),
      detail: part('emoji'),
      clip: says(/\p{Extended_Pictographic}/u),
    },
    {
      title: 'Laughs Out Loud',
      emblem: '🔊',
      reason: 'Types out the most laughing',
      weight: 1.1,
      value: rate('laughing', 5),
      detail: part('laughing'),
    },
    {
      title: 'Sorry About That',
      emblem: '🙏',
      reason: 'Apologizes the most',
      weight: 1.15,
      value: count('sorry'),
      detail: (person) => plural(person.tally.sorry, 'apology', 'apologies'),
      clip: says(SORRY),
    },
    {
      title: 'Lives for the Weekend',
      emblem: '🏖️',
      reason: 'Saves the most for weekends',
      weight: 1.1,
      value: rate('weekend', 5),
      detail: part('weekend'),
      clip: at((date) => date.getDay() % 6 === 0),
    },
    {
      title: 'Name Dropper',
      emblem: '🏷️',
      reason: 'Names other people the most',
      weight: 1.1,
      value: rate('names', 5),
      detail: part('names'),
    },
    {
      title: 'Perfect Attendance',
      emblem: '📅',
      reason: 'Showed up on the most days',
      weight: 1,
      value: (person) => (person.days.size >= 5 ? person.days.size : null),
      detail: (person) => plural(person.days.size, 'day'),
    },
    {
      title: 'Thumbs of Steel',
      emblem: '👍',
      reason: 'Sent the most messages',
      weight: 1,
      value: (person) => person.messages.length,
      detail: (person) => plural(person.messages.length, 'message'),
    },
  ]
}

const formatHour = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`

// A star made for one person: a word they say more than anybody does, somebody they react to more
// than anybody does, or an hour that belongs to them. Each is given out only once.
const personalStars = (people: Person[], english?: EnglishFrequencies) => {
  const said = new Map<string, Map<Person, number>>()
  people.forEach((person) =>
    person.texts.forEach((text) =>
      new Set(text.toLowerCase().replace(/[‘’]/g, "'").match(/[a-z][a-z']{3,}/g) ?? []).forEach((word) => {
        const counts = said.get(word) ?? new Map<Person, number>()
        said.set(word, counts.set(person, (counts.get(person) ?? 0) + 1))
      })
    )
  )
  const claimed = new Set<string>()
  const alone = (person: Person, counts: Map<Person, number>, own: number) =>
    [...counts].every(([other, count]) => other === person || count < own)

  const voice = (person: Person, times: number): Star | null => {
    const word = [...said]
      .flatMap(([label, counts]) => {
        const own = counts.get(person) ?? 0
        const total = [...counts.values()].reduce((sum, count) => sum + count, 0)
        if (own < times || claimed.has(label) || !alone(person, counts, own)) return []
        const common = english?.get(label) ?? 2.5
        // Everyday words say nothing about anybody.
        return common > 5.2 ? [] : [{ label, own, score: Math.sqrt(own) * (own / total) * (7 - common) }]
      })
      .sort((a, b) => b.score - a.score)[0]
    if (!word) return null
    claimed.add(word.label)
    return {
      title: `The Voice of “${word.label}”`,
      emblem: '🗣️',
      reason: `Says “${word.label}” the most`,
      weight: 1,
      value: () => word.own,
      detail: () => plural(word.own, 'time'),
      clip: (_, text) => text.toLowerCase().replace(/[‘’]/g, "'").split(/[^a-z']+/).includes(word.label),
    }
  }

  const fan = (person: Person): Star | null => {
    const idol = [...person.fanOf]
      .filter(
        ([name, own]) =>
          own >= 3 &&
          !claimed.has(`fan of ${name}`) &&
          people.every((other) => other === person || (other.fanOf.get(name) ?? 0) < own)
      )
      .sort((a, b) => b[1] - a[1])[0]
    if (!idol) return null
    claimed.add(`fan of ${idol[0]}`)
    return {
      title: '{name}’s Biggest Fan',
      emblem: '🙌',
      reason: 'Reacts to {name} the most',
      weight: 1,
      value: () => idol[1],
      detail: () => plural(idol[1], 'reaction'),
      about: () => idol[0],
    }
  }

  const mayor = (person: Person): Star | null => {
    const hour = person.hours
      .map((own, at) => ({ own, at }))
      .filter(
        ({ own, at }) =>
          own > 0 &&
          !claimed.has(String(at)) &&
          people.every((other) => other === person || other.hours[at] < own)
      )
      .sort((a, b) => b.own - a.own)[0]
    if (!hour) return null
    claimed.add(String(hour.at))
    return {
      title: `Mayor of ${formatHour(hour.at)}`,
      emblem: '🎩',
      reason: `Sent the most messages at ${formatHour(hour.at)}`,
      weight: 1,
      value: () => hour.own,
      detail: () => plural(hour.own, 'message'),
    }
  }

  return (person: Person) => voice(person, 4) ?? fan(person) ?? mayor(person) ?? voice(person, 2)
}

// Who each habit belongs to, by the same count that hands out its star.
export type HabitOwners = Map<string, { name: string; starred: boolean }>

export const awardStars = (
  chat: NormalizedChat,
  slang: SlangStats | null,
  profiles: Profiles,
  // Messages already shown on other slides.
  shown: Set<string>,
  heavy: Set<string>,
  english?: EnglishFrequencies
): { awards: Award[]; owners: HabitOwners } => {
  const people = [...profiles.values()].filter((person) => person.messages.length)
  coinedSlang(chat.messages, slang).forEach((coined) => profiles.get(coined.message.sender)?.coined.push(coined))
  const owners: HabitOwners = new Map()
  if (people.length < 2) return { awards: [], owners }

  const rank = (star: Star) => {
    const rows = people
      .flatMap((person) => {
        const value = star.value(person)
        return value == null ? [] : [{ person, value }]
      })
      .sort((a, b) => b.value - a.value)
    // Anybody who didn't qualify counts as well under the lowest who did, so being one of few stands out.
    const lowest = (rows[rows.length - 1]?.value ?? 0) / 2
    const everybody = people.map((_, index) => rows[index]?.value ?? lowest)
    // A tie has no single winner.
    const winner = rows[0] && rows[0].value !== rows[1]?.value ? rows[0].person : null
    return { star, rows, winner, middle: median(everybody) }
  }
  type Ranked = ReturnType<typeof rank>

  const fit = ({ star, rows, middle }: Ranked) => {
    const { value } = rows[0]
    const next = rows[1]?.value ?? value / 2
    const lead = Math.min(1, Math.log2(value / next))
    const standout = Math.max(0, Math.min(1, Math.log2(value / middle) / 2.5))
    return star.weight * (1 + lead * 0.5 + standout * 0.7)
  }

  const winners: Array<{ person: Person; star: Star; score: number }> = []
  const settle = (person: Person, stars: Ranked[]) => {
    const best = stars
      .filter(({ winner }) => winner === person)
      .map((entry) => ({ person, star: entry.star, score: fit(entry) }))
      .sort((a, b) => b.score - a.score)[0]
    if (best) winners.push(best)
  }
  // A very big chat gives stars to its regulars.
  const invited = [...people].sort((a, b) => b.messages.length - a.messages.length).slice(0, STAR_LIMIT)
  const waiting = () => invited.filter((person) => !winners.some((winner) => winner.person === person))
  const ranked = buildStars(people).map(rank)
  invited.forEach((person) => settle(person, ranked))
  const bench = buildBench(people).map(rank)
  waiting().forEach((person) => settle(person, bench))
  const personal = personalStars(people, english)
  waiting().forEach((person) => {
    const star = personal(person)
    if (star) winners.push({ person, star, score: 0 })
  })

  ranked.forEach(({ star, rows }) => {
    if (!star.habit || !rows.length) return
    owners.set(star.habit, {
      name: rows[0].person.name,
      starred: winners.some((entry) => entry.star === star),
    })
  })

  const used = new Set(shown)
  // The clearest win is handed out last.
  const awards = winners
    .sort((a, b) => b.score - a.score)
    .map(({ person, star }): Award => {
      const pool = star.clipFrom?.(person) ?? person.messages.filter((message) => star.clip?.(message, plainText(message)))
      const quote = pool
        .filter((message) => {
          const text = plainText(message)
          return (
            // Nobody has seen how it was first sent, even if another slide has the fixed one.
            (star.typo || !used.has(message.id)) &&
            !heavy.has(message.id) &&
            text.length >= 2 &&
            text.length <= CLIP_LENGTH &&
            !message.attachments.length &&
            !message.hasLink &&
            !isGameMessage(message)
          )
        })
        .map((message) => ({
          message,
          score:
            countedReactions(message).length * 3 +
            (star.typo ? (typoIn(message)?.score ?? 0) * 2 : Math.min(80, message.text.length) / 20),
        }))
        .sort((a, b) => b.score - a.score || a.message.timestampMs - b.message.timestampMs)[0]?.message
      if (quote) used.add(quote.id)
      return {
        title: star.title,
        emblem: star.emblem,
        reason: star.reason,
        winner: person.name,
        detail: star.detail(person),
        about: star.about?.(person),
        evidence: quote ? toSnippet(quote) : null,
        before: (star.typo && quote && typoIn(quote)?.parts) || undefined,
      }
    })
    .reverse()
  return { awards, owners }
}

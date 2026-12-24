import { extractEmojis } from '../parse/emoji'
import { ChatMessage, NormalizedChat } from '../parse/types'
import { isGameMessage } from './games'
import { bump, countedReactions, localIsoDate, plainWords, sortRows } from './helpers'
import { isLaughReaction } from './reactions'
import { enoughMessages, HabitOwners, LAUGHING, plainText, Profiles } from './stars'
import { CardFriend, CardHabit, CardRank, CardStats, CardYou, CountRow } from './types'

/*
 * Numbers that only the share cards show.
 *
 * The group card adds up everybody, the personal card only ever shows somebody's best places, and
 * the cereal box counts habits nobody would brag about, each with whoever is most to blame.
 * Blame goes by how often somebody does it for how much they text, the way the bonus stars do, so
 * the biggest talkers don't take every row.
 */

const CONVERSATION_GAP = 30 * 60 * 1000
const DAY = 24 * 60 * 60 * 1000
const RANKS = 6
const FRIENDS = 4
const HABITS = 12
// Rows one person can take. Small chats have to share them out more.
const PER_PERSON = 3
// Enough to find one with somebody in it.
// More than the card needs, since some turn out to be screenshots.
const PHOTOS = 30
const QUOTE_LENGTH = 110

const SWEAR_WORDS = /\b(?:fuck\w*|shit\w*|bullshit|damn|goddamn|hell|crap)\b/gi
const BROS = /\b(?:bro+|bruh+|dude|boys|boyz|lads|brother)\b/gi
const DRINKS = /\b(?:beers?|drinks?|drinking|wine|shots|brews?|brewskis?|cocktails?|pints?|hungover|drunk)\b/gi
const SORRY = /\b(?:sorry|my bad|apologies)\b/i
const CORRECTION = /^\*[a-z' ]{2,24}$|^[a-z' ]{2,24}\*$/i
const PLANS = /\bwe should\b/i

type Tally = {
  messages: number
  words: number
  photos: number
  laughs: number
  received: number
  given: number
  emoji: number
  late: number
  days: Set<string>
  habits: Record<string, number>
}

const HABIT_LABELS: Array<[string, string]> = [
  ['work', 'Texts sent on the clock'],
  ['late', 'Texts after 1 AM'],
  ['bros', '“Bro”, “dude”, “boys”'],
  ['shouts', 'ALL CAPS'],
  ['stretched', 'Extra lettersss'],
  ['hanging', 'Questions nobody answered'],
  ['laughing', 'Laughing out loud'],
  ['drinks', 'Drinks mentioned'],
  ['oneWord', 'One-word texts'],
  ['plans', '“We should…”'],
  ['sorry', 'Apologies'],
  ['corrections', 'Typos owned up to*'],
  ['dislikes', 'Thumbs down given'],
  ['birthdays', 'Happy birthdays'],
  ['starts', 'Conversations started'],
  ['lastWords', 'Conversations killed'],
  ['laughs', 'Laughs earned'],
  ['repeats', 'Same text, sent again'],
]

const matches = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0

const longestStreak = (days: Iterable<string>) => {
  const sorted = [...days].map((day) => Date.parse(`${day}T00:00:00Z`)).sort((a, b) => a - b)
  let best = 0
  let run = 0
  sorted.forEach((day, index) => {
    run = index && day - sorted[index - 1] === DAY ? run + 1 : 1
    best = Math.max(best, run)
  })
  return best
}

export const buildCards = (
  chat: NormalizedChat,
  profiles: Profiles,
  owners: HabitOwners,
  self: string | null,
  coverPath: string | undefined,
  // Counted, but never shown.
  heavy: Set<string>
): CardStats => {
  const tallies = new Map<string, Tally>()
  const get = (name: string) => {
    const found = tallies.get(name)
    if (found) return found
    const tally: Tally = {
      messages: 0,
      words: 0,
      photos: 0,
      laughs: 0,
      received: 0,
      given: 0,
      emoji: 0,
      late: 0,
      days: new Set(),
      habits: {},
    }
    tallies.set(name, tally)
    return tally
  }

  const days = new Set<string>()
  const months = new Map<number, number>()
  let swears = 0

  chat.messages.forEach((message) => {
    const tally = get(message.sender)
    const habit = (key: string, amount = 1) => {
      if (amount) tally.habits[key] = (tally.habits[key] ?? 0) + amount
    }
    tally.photos += message.attachments.filter((item) => item.kind === 'photo').length
    countedReactions(message).forEach((reaction) => {
      if (reaction.from === message.sender) return
      tally.received += 1
      get(reaction.from).given += 1
      if (isLaughReaction(reaction.value)) tally.laughs += 1
    })
    if (message.timestampMs) {
      const date = new Date(message.timestampMs)
      const day = localIsoDate(message.timestampMs)
      days.add(day)
      tally.days.add(day)
      const month = date.getFullYear() * 12 + date.getMonth()
      months.set(month, (months.get(month) ?? 0) + 1)
      if (date.getHours() >= 1 && date.getHours() < 5) habit('late')
    }
    if (isGameMessage(message)) return
    tally.messages += 1
    const text = plainText(message)
    if (!text) return
    const words = text.split(/\s+/).length
    tally.words += words
    tally.emoji += extractEmojis(text).length
    swears += matches(text, SWEAR_WORDS)
    habit('bros', matches(text, BROS))
    habit('drinks', matches(text, DRINKS))
    if (LAUGHING.test(text)) habit('laughing')
    if (SORRY.test(text)) habit('sorry')
    if (CORRECTION.test(text)) habit('corrections')
    if (PLANS.test(text)) habit('plans')
    if (words === 1 && /\p{L}/u.test(text)) habit('oneWord')
  })
  profiles.forEach((person, name) => {
    const { habits } = get(name)
    ;['work', 'shouts', 'stretched', 'dislikes', 'birthdays', 'starts', 'lastWords', 'swears', 'laughs'].forEach((key) => {
      if (person.tally[key]) habits[key] = person.tally[key]
    })
    if (person.hanging.length) habits.hanging = person.hanging.length
    const again = [...person.repeats.values()].reduce((sum, times) => sum + times - 1, 0)
    if (again) habits.repeats = again
  })

  const talkers = [...tallies.entries()].filter(([, tally]) => tally.messages)
  const enough = enoughMessages(talkers.map(([, tally]) => tally.messages))
  const ownerOf = (key: string) => {
    if (owners.has(key)) return owners.get(key)!
    const rows = talkers.map(([name, tally]) => ({ name, messages: tally.messages, count: tally.habits[key] ?? 0 }))
    const regulars = rows.filter((row) => row.messages >= enough && row.count >= 5)
    const top = regulars.length
      ? regulars.sort((a, b) => b.count / b.messages - a.count / a.messages)[0]
      : rows.sort((a, b) => b.count - a.count)[0]
    return top?.count ? { name: top.name, starred: false } : null
  }

  // Stars go first, since each belongs to somebody else. After that, whoever is on the box least.
  const waiting = HABIT_LABELS.flatMap(([key, label]) => {
    const count = [...tallies.values()].reduce((sum, tally) => sum + (tally.habits[key] ?? 0), 0)
    const owner = count >= 3 ? ownerOf(key) : null
    return owner ? [{ label, count, by: owner.name, starred: owner.starred }] : []
  }).sort((a, b) => Number(b.starred) - Number(a.starred))
  const limit = Math.max(PER_PERSON, Math.ceil(HABITS / talkers.length) + 1)
  const habits: CardHabit[] = []
  while (waiting.length && habits.length < HABITS) {
    const rowsOf = (name: string) => habits.filter((habit) => habit.by === name).length
    const fewest = Math.min(...waiting.map((row) => rowsOf(row.by)))
    if (fewest >= limit) break
    const [{ label, count, by }] = waiting.splice(waiting.findIndex((row) => rowsOf(row.by) === fewest), 1)
    habits.push({ label, count, by })
  }
  habits.sort((a, b) => b.count - a.count)

  const keys = [...months.keys()]
  const firstMonth = Math.min(...keys)
  const lastMonth = Math.max(...keys)
  const all = [...tallies.values()]
  const total = (pick: (tally: Tally) => number) => all.reduce((sum, tally) => sum + pick(tally), 0)

  return {
    words: total((tally) => tally.words),
    laughs: total((tally) => tally.laughs),
    activeDays: days.size,
    streak: longestStreak(days),
    months: keys.length
      ? Array.from({ length: lastMonth - firstMonth + 1 }, (_, index) => months.get(firstMonth + index) ?? 0)
      : [],
    people: chat.participants
      .map((name) => {
        const { messages, laughs, received, photos } = get(name)
        return { name, messages, laughs, received, photos }
      })
      .sort((a, b) => b.messages - a.messages),
    swears: { count: swears, by: ownerOf('swears')?.name ?? null },
    habits,
    you: self && tallies.get(self)?.messages ? buildYou(chat, profiles, tallies, self, coverPath, heavy) : null,
  }
}

const buildYou = (
  chat: NormalizedChat,
  profiles: Profiles,
  tallies: Map<string, Tally>,
  self: string,
  coverPath: string | undefined,
  heavy: Set<string>
): CardYou => {
  const mine = chat.messages.filter((message) => message.sender === self)
  const showable = mine.filter((message) => !heavy.has(message.id))
  const own = tallies.get(self)!
  const profile = profiles.get(self)

  const whole = (value: number) => Math.round(value).toLocaleString()
  // In the order that ties are shown.
  const contests: Array<[string, (name: string, tally: Tally) => number, ((value: number) => string)?]> = [
    ['laughs earned', (_, tally) => tally.laughs],
    ['reactions received', (_, tally) => tally.received],
    ['messages sent', (_, tally) => tally.messages],
    ['reactions given', (_, tally) => tally.given],
    ['photos sent', (_, tally) => tally.photos],
    ['words written', (_, tally) => tally.words],
    ['conversations started', (name) => profiles.get(name)?.tally.starts ?? 0],
    ['posts shared', (name) => profiles.get(name)?.tally.links ?? 0],
    ['days active', (_, tally) => tally.days.size],
    ['emoji sent', (_, tally) => tally.emoji],
    ['times mentioned', (name) => profiles.get(name)?.tally.mentioned ?? 0],
    ['happy birthdays', (_, tally) => tally.habits.birthdays ?? 0],
    [
      'laughs per 100 texts',
      (_, tally) => (tally.messages >= 50 ? (tally.laughs / tally.messages) * 100 : 0),
      (value) => value.toFixed(1),
    ],
    [
      'words per text',
      (_, tally) => (tally.messages >= 50 ? tally.words / tally.messages : 0),
      (value) => value.toFixed(1),
    ],
    [
      'reactions per text',
      (_, tally) => (tally.messages >= 50 ? tally.received / tally.messages : 0),
      (value) => value.toFixed(2),
    ],
  ]
  const ranks = contests
    .flatMap(([label, valueOf, show = whole]): CardRank[] => {
      const value = valueOf(self, own)
      if (!value) return []
      const above = [...tallies.entries()].filter(([name, tally]) => valueOf(name, tally) > value).length
      return [{ label, value: show(value), place: above + 1 }]
    })
    .sort((a, b) => a.place - b.place)
    .slice(0, RANKS)

  const friends = new Map<string, CardFriend>()
  const friend = (name: string) => {
    const found = friends.get(name) ?? { name, together: 0, toYou: 0, fromYou: 0 }
    friends.set(name, found)
    return found
  }
  let here = new Set<string>()
  let last = 0
  const finish = () => {
    if (here.has(self)) here.forEach((name) => name !== self && (friend(name).together += 1))
    here = new Set()
  }
  chat.messages.forEach((message) => {
    countedReactions(message).forEach((reaction) => {
      if (message.sender === self && reaction.from !== self) friend(reaction.from).toYou += 1
      if (reaction.from === self && message.sender !== self) friend(message.sender).fromYou += 1
    })
    if (!message.timestampMs) return
    if (message.timestampMs - last > CONVERSATION_GAP) finish()
    last = message.timestampMs
    here.add(message.sender)
  })
  finish()

  const week = Array.from({ length: 7 }, () => new Array<number>(24).fill(0))
  const perDay = new Map<string, number>()
  const emojis = new Map<string, number>()
  mine.forEach((message) => {
    if (!isGameMessage(message)) extractEmojis(message.text).forEach((emoji) => bump(emojis, emoji))
    if (!message.timestampMs) return
    const date = new Date(message.timestampMs)
    week[(date.getDay() + 6) % 7][date.getHours()] += 1
    bump(perDay, localIsoDate(message.timestampMs))
  })
  const bestDay = sortRows(perDay)[0]

  const quote = showable
    .filter((message) => {
      const text = plainText(message)
      return (
        text.length >= 3 &&
        text.length <= QUOTE_LENGTH &&
        !/\n/.test(text) &&
        !message.attachments.length &&
        !message.hasLink &&
        !isGameMessage(message) &&
        countedReactions(message).length > 0
      )
    })
    .sort((a, b) => countedReactions(b).length - countedReactions(a).length || b.text.length - a.text.length)[0]

  const photos = showable
    .flatMap((message) =>
      message.links.length
        ? []
        : message.attachments
            .filter((item) => item.kind === 'photo' && /\.(heic|heif|jpe?g)$/i.test(item.path) && item.path !== coverPath)
            .map((item) => ({ path: item.path, score: countedReactions(message).length }))
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, PHOTOS)

  return {
    laughs: own.laughs,
    received: own.received,
    words: own.words,
    photos: own.photos,
    activeDays: own.days.size,
    streak: longestStreak(own.days),
    run: profile?.run ?? 0,
    bestDay: bestDay ? { isoDate: bestDay.label, count: bestDay.count } : null,
    ranks,
    friends: [...friends.values()]
      .sort((a, b) => b.toYou + b.fromYou - (a.toYou + a.fromYou) || b.together - a.together)
      .slice(0, FRIENDS),
    week,
    emojis: sortRows(emojis).slice(0, 6),
    phrases: signaturePhrases(chat.messages.filter((message) => !heavy.has(message.id)), self),
    quote: quote
      ? { text: plainText(quote), reactions: countedReactions(quote).map((reaction) => reaction.value) }
      : null,
    photoPaths: photos.map((photo) => photo.path),
  }
}

const wordsOf = (message: ChatMessage) =>
  isGameMessage(message)
    ? []
    : plainText(message)
        .toLowerCase()
        .replace(/[‘’]/g, "'")
        .replace(/[^\p{L}\p{N}'\s]/gu, ' ')
        .split(/\s+/)
        .filter(Boolean)

// A phrase that stops on one of these was cut off halfway.
const LOOSE_ENDS = new Set(
  "i i'm i'll i'd i've a an the to with be is are was and or but of for in on at it it's that that's you your my we if so not just like have get gonna wanna".split(' ')
)

const ARTICLES = new Set(['a', 'an', 'the', 'to', 'of', 'and', 'or'])

const wordRuns = (words: string[]) => {
  const runs = new Set<string>()
  for (let size = 2; size <= 4; size += 1)
    for (let at = 0; at + size <= words.length; at += 1) runs.add(words.slice(at, at + size).join(' '))
  return runs
}

// What this person says far more than the rest of the chat does, word for word.
const signaturePhrases = (messages: ChatMessage[], self: string) => {
  const mine = new Map<string, number>()
  const others = new Map<string, number>()
  const own = messages.filter((message) => message.sender === self)
  own.forEach((message) => wordRuns(wordsOf(message)).forEach((run) => bump(mine, run)))
  mine.forEach((count, run) => count < 5 && mine.delete(run))
  messages.forEach((message) => {
    if (message.sender === self) return
    wordRuns(wordsOf(message)).forEach((run) => mine.has(run) && bump(others, run))
  })
  const elsewhere = Math.max(1, messages.length - own.length)
  const picked: CountRow[] = []
  ;[...mine.entries()]
    .flatMap(([label, count]) => {
      // How many times more often than everybody else, going easy on phrases nobody else uses.
      const lift = count / own.length / (((others.get(label) ?? 0) + 2) / elsewhere)
      const words = label.split(' ')
      const said = !ARTICLES.has(words[0]) && !LOOSE_ENDS.has(words[words.length - 1]) && words.some((word) => word.length >= 4) && plainWords(label).length > 0
      return said && lift >= 2 ? [{ label, count, score: Math.sqrt(count) * Math.log2(lift) * (1 + words.length * 0.15) }] : []
    })
    .sort((a, b) => b.score - a.score)
    .forEach(({ label, count }) => {
      const words = label.split(' ')
      const repeats = picked.some((row) => row.label.split(' ').filter((word) => words.includes(word)).length >= 2)
      if (picked.length < 4 && !repeats) picked.push({ label, count })
    })
  return picked.sort((a, b) => b.count - a.count)
}

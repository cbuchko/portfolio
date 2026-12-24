import { ChatMessage } from '../parse/types'

/*
 * Finds results from daily games. Each known game has the header its share button writes and a way
 * to read the score under it. The layouts come from real results, in the languages they are
 * translated to. Anything else laid out like a daily game is still counted, under its own name.
 */

export type ScoreUnit = 'time' | 'metres'

export type DetectedGame = {
  id: string
  name: string
  // Which day's puzzle it was, so results for the same one can be compared.
  round?: string
  score?: string
  value?: number
  // Fewer is better, like guesses or seconds.
  lowerWins?: boolean
  unit?: ScoreUnit
  // The rows of emoji it was shared with.
  art?: string[]
}

type Result = { score: string; value: number }

type KnownGame = {
  id: string
  name: string
  // The first group that matches is the puzzle's number or date.
  header: RegExp
  // Reads what comes after the header.
  result: (text: string) => Result | null
  lowerWins?: boolean
  unit?: ScoreUnit
  // The score comes before the header, not after.
  before?: boolean
  // What shows it is a real result when there is no score, such as after giving up.
  played?: RegExp
}

const numberOf = (text: string) => Number(text.replace(/[^\d]/g, ''))
const NUMBER = String.raw`\d{1,3}(?:[., \u00a0\u202f]\d{3})+(?!\d)|\d+`

const points =
  (pattern: RegExp, unit = '') =>
  (text: string): Result | null => {
    const found = text.match(pattern)?.[1]
    if (!found) return null
    const value = numberOf(found)
    return { score: `${value.toLocaleString()}${unit}`, value }
  }

// "3/6", where a miss counts as one more than the most allowed.
const tries = (text: string): Result | null => {
  const found = text.match(/(?<![\d/.])(\d{1,2}|X)\/(\d{1,2})(?![\d/])/i)
  if (!found) return null
  const missed = /x/i.test(found[1])
  return {
    score: `${found[1].toUpperCase()}/${found[2]}`,
    value: missed ? Number(found[2]) + 1 : Number(found[1]),
  }
}

// "3/5" where more is better.
const outOf = (text: string): Result | null => {
  const found = tries(text)
  return found && { ...found, value: found.score.startsWith('X') ? 0 : found.value }
}

const showTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

const time = (text: string): Result | null => {
  const found = text.match(/(?<![\d:])(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?![\d:])/)
  if (!found) return null
  const value = Number(found[1] ?? 0) * 3600 + Number(found[2]) * 60 + Number(found[3])
  return { score: showTime(value), value }
}

const counted = (value: number, one: string, many: string): Result => ({
  score: `${value.toLocaleString()} ${value === 1 ? one : many}`,
  value,
})

const guesses =
  (pattern: RegExp, gaveUp?: RegExp) =>
  (text: string): Result | null => {
    if (gaveUp?.test(text)) return null
    const found = text.match(pattern)?.[1]
    return found ? counted(numberOf(found), 'guess', 'guesses') : null
  }

const SQUARES = /[⬛⬜⚫⚪🔴🔵\u{1F7E0}-\u{1F7EB}✅❌]/gu
const isRight = (mark: string) => mark === '🟩' || mark === '🟢' || mark === '✅'

// One square per guess, up to the green one. Some show a whole row for each guess instead.
const greenSquare =
  (most: number) =>
  (text: string): Result | null => {
    const rows = text
      .split('\n')
      .map((row) => row.match(SQUARES) ?? [])
      .filter((row) => row.length)
    if (!rows.length) return null
    const byRow = rows.length > 1
    const at = byRow
      ? rows.findIndex((row) => row.every(isRight))
      : rows[0].findIndex((mark) => isRight(mark))
    return at < 0
      ? { score: `X/${most}`, value: most + 1 }
      : { score: `${at + 1}/${most}`, value: at + 1 }
  }

// Each row is a guess at four that belong together. Only a real result has rows like these.
const CONNECTIONS_ROW = /^[\u{1F7E8}\u{1F7E9}\u{1F7E6}\u{1F7EA}]{4}$/u
const connections = (text: string): Result | null => {
  const rows = text
    .split('\n')
    .map((row) => row.trim())
    .filter((row) => CONNECTIONS_ROW.test(row))
  if (rows.length < 4) return null
  const solved = rows.filter((row) => new Set(row).size === 1).length
  const mistakes = rows.length - solved
  if (solved < 4) return { score: 'Missed it', value: 5 }
  return mistakes ? counted(mistakes, 'mistake', 'mistakes') : { score: 'Perfect', value: 0 }
}

const strands = (text: string): Result | null => {
  if (!/[🔵🟡]/u.test(text)) return null
  const hints = text.match(/💡/gu)?.length ?? 0
  return hints ? counted(hints, 'hint', 'hints') : { score: 'No hints', value: 0 }
}

// "3️⃣" and "🔟" as plain numbers.
const CLOCKS: Record<string, string> = { '🔟': '10', '🕚': '11', '🕛': '12', '🕐': '13' }
const plainDigits = (text: string) =>
  text.replace(/(\d)\uFE0F?\u20E3/gu, '$1').replace(/🔟|🕚|🕛|🕐/gu, (clock) => CLOCKS[clock])

// The guesses all four words took. A missed one counts as one more than the most allowed.
const quordle = (text: string): Result | null => {
  const words = text.match(/\d\uFE0F?\u20E3|🟥/gu)?.slice(0, 4) ?? []
  if (words.length < 4) return null
  const missed = words.filter((word) => word === '🟥').length
  const value = words.reduce((sum, word) => sum + (word === '🟥' ? 10 : Number(word[0])), 0)
  return { score: missed ? `${missed} missed` : String(value), value }
}

const pinpoint = (text: string): Result | null => {
  const tried = tries(text)
  if (tried) return tried
  const rows = [...text.matchAll(/(\d{1,3})\s?%/g)].map((row) => Number(row[1]))
  const told = text.match(/^\s*\|\s*(\d)\b/)?.[1]
  if (rows.length && !rows.includes(100)) return { score: 'X/5', value: 6 }
  const value = told ? Number(told) : rows.length ? rows.indexOf(100) + 1 : 0
  return value ? { score: `${value}/5`, value } : null
}

// How many more guesses than needed, or how far off they ended up.
const travle = (text: string): Result | null => {
  const extra = text.match(/^\s*\+(\d+)/)?.[1]
  if (extra) return { score: `+${extra}`, value: Number(extra) }
  const away = text.match(/\((\d+) away\)/i)?.[1]
  return away ? { score: `${away} away`, value: 10 + Number(away) } : null
}

const trophies = (text: string): Result | null => {
  const marks = text.match(/🏆|❌/gu) ?? []
  if (marks.length < 4) return null
  const value = marks.filter((mark) => mark === '🏆').length
  return { score: `${value}/${marks.length}`, value }
}

const decimal =
  (pattern: RegExp) =>
  (text: string): Result | null => {
    const found = text.match(pattern)?.[1]
    return found ? { score: String(Number(found)), value: Number(found) } : null
  }

// A line that starts with the game's name, however it is written, then the puzzle's number.
const START = String.raw`(?:^|\n)[^\p{L}\p{N}\n]*`
const numbered = (name: string) =>
  new RegExp(String.raw`${START}(?:daily\s+)?${name}(?![\p{L}])[^\p{N}\n]{0,24}?(${NUMBER})`, 'iu')
const DATE = String.raw`[a-z]{3,9}\.?\s+\d{1,2}(?:,?\s+\d{4})?|\d{1,4}[./-]\d{1,2}[./-]\d{1,4}`

// LinkedIn's games have everyday names, so the layout has to match too: "Zip #335 | 0:19", or the
// time on the next line. "#" is "n." or "Nr." in other languages.
const linkedIn = (name: string) =>
  new RegExp(
    String.raw`${START}${name}\s+(?:#|n\.?\s?º?|nr\.?|no\.?|第)\s*(\d+)(?=\s*(?:\||\n))`,
    'iu'
  )

const timed = (id: string, name: string): KnownGame => ({
  id,
  name,
  header: linkedIn(name),
  result: time,
  lowerWins: true,
  unit: 'time',
})

const guessed = (id: string, name: string, header = numbered(name.toLowerCase())): KnownGame => ({
  id,
  name,
  header,
  result: tries,
  lowerWins: true,
})

const spotted = (id: string, name: string, most: number, header: RegExp): KnownGame => ({
  id,
  name,
  header,
  result: greenSquare(most),
  lowerWins: true,
})

const pips = (level: string): KnownGame => ({
  id: `pips-${level.toLowerCase()}`,
  name: `Pips ${level}`,
  header: new RegExp(String.raw`${START}pips\s*#(\d+)(?=[^]{0,60}?\b${level}\b)`, 'iu'),
  result: (text) => time(text.slice(text.search(new RegExp(level, 'i')))),
  lowerWins: true,
  unit: 'time',
})

// Four or more coloured shapes, ticks or crosses together.
const MARKS = /(?:[⬛⬜✅❌⚫⚪🔴🔵⭐\u{1F7E0}-\u{1F7EB}]\uFE0F?\s?){4,}/u

const GAMES: KnownGame[] = [
  // The New York Times
  guessed(
    'wordle',
    'Wordle',
    new RegExp(String.raw`(?<![\p{L}])wordle\s+(${NUMBER})(?=\s+[1-6X]\/6)`, 'iu')
  ),
  {
    id: 'connections-sports',
    name: 'Sports Connections',
    header: /connections:?\s*sports edition\s*puzzle\s*#?\s*([\d,]+)/i,
    result: connections,
    lowerWins: true,
  },
  {
    id: 'connections',
    name: 'Connections',
    header: /(?:^|\n)\W*connections\s*puzzle\s*#?\s*([\d,]+)/i,
    result: connections,
    lowerWins: true,
  },
  {
    id: 'strands',
    name: 'Strands',
    header: new RegExp(String.raw`${START}strands\s*#\s*(${NUMBER})`, 'iu'),
    result: strands,
    lowerWins: true,
  },
  {
    id: 'mini',
    name: 'The Mini',
    header:
      /solved the ([\d/]+) new york times\s+mini crossword|mini crossword\s+(?=completed in)/i,
    result: time,
    lowerWins: true,
    unit: 'time',
  },
  {
    // What the Mini shares now: a link, with the seconds in it.
    id: 'mini',
    name: 'The Mini',
    header: /nytimes\.com\/badges\/games\/mini\.html\?(?:[^\s"]*?&)?d=(\d{4}-\d{2}-\d{2})/i,
    result: (text) => {
      const seconds = text.match(/^[^\s"]*?[&;]t=(\d+)/)?.[1]
      return seconds ? { score: showTime(Number(seconds)), value: Number(seconds) } : null
    },
    lowerWins: true,
    unit: 'time',
  },
  pips('Hard'),
  pips('Medium'),
  pips('Easy'),
  {
    id: 'spelling-bee',
    name: 'Spelling Bee',
    header: new RegExp(
      String.raw`${START}(?:nyt\s+)?spelling bee\b[\s:|·-]*(${DATE})?(?=[^]{0,60}?score:\s*\d)`,
      'iu'
    ),
    result: points(/score:?\s*([\d,]+)/i),
  },

  // LinkedIn
  timed('queens', 'Queens'),
  timed('tango', 'Tango'),
  timed('zip', 'Zip'),
  timed('crossclimb', 'Crossclimb'),
  timed('mini-sudoku', 'Mini Sudoku'),
  timed('patches', 'Patches'),
  timed('wend', 'Wend'),
  {
    id: 'pinpoint',
    name: 'Pinpoint',
    header: linkedIn('Pinpoint'),
    result: pinpoint,
    lowerWins: true,
  },

  // Words
  {
    id: 'quordle',
    name: 'Quordle',
    header: numbered('(?:weekly\\s+)?quordle'),
    result: quordle,
    lowerWins: true,
  },
  {
    id: 'octordle',
    name: 'Octordle',
    header: numbered('octordle'),
    result: (text) => points(/score:?\s*(\d+)/i)(text),
    lowerWins: true,
  },
  {
    // Counts the swaps left over, so more is better.
    id: 'waffle',
    name: 'Waffle',
    header: new RegExp(String.raw`${START}(?:deluxe)?waffle\s*#?(\d+)`, 'iu'),
    result: outOf,
  },
  guessed('nerdle', 'Nerdle', numbered('nerdle(?:game)?')),
  guessed('canuckle', 'Canuckle'),
  guessed('stepdle', 'Stepdle'),
  guessed('angle', 'Angle'),
  guessed('termo', 'Termo', numbered('(?:joguei\\s+)?term(?:o\\.pt|\\.ooo|o)')),
  {
    id: 'contexto',
    name: 'Contexto',
    header: new RegExp(String.raw`contexto(?:\.me)?\s+(?:#\s*)?(${DATE}|\d+)`, 'iu'),
    result: guesses(/in\s+(\d+)\s+guess/i, /gave up/i),
    lowerWins: true,
    played: /gave up in \d+/i,
  },
  {
    id: 'semantle',
    name: 'Semantle',
    header: numbered('(?:i solved\\s+)?semantle'),
    result: guesses(/(\d[\d,]*)\s+guess/i, /❌|gave up/i),
    lowerWins: true,
    played: /semantle[^]*❌[^]*guess/iu,
  },
  {
    id: 'redactle',
    name: 'Redactle',
    header: /redactle\s*\(?#(\d+)/i,
    result: guesses(/in\s+(\d+)\s+guess/i),
    lowerWins: true,
  },
  {
    id: 'bracket-city',
    name: 'Bracket City',
    header: new RegExp(String.raw`bracket city\]?\s+(${DATE})`, 'iu'),
    result: decimal(/total score:?\s*(\d+(?:\.\d+)?)/i),
  },
  {
    id: 'murdle',
    name: 'Murdle',
    header: /murdle for (\d{1,2}\/\d{1,2}\/\d{4})/i,
    result: (text) => time(plainDigits(text)),
    lowerWins: true,
    unit: 'time',
  },
  {
    id: 'clues-by-sam',
    name: 'Clues by Sam',
    header: /clues\s?by\s?sam[\s,(–—-]+([a-z]{3,9}\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4})/i,
    result: (text) => {
      const minutes = text.match(/less than (\d+) minutes?/i)?.[1]
      return minutes ? { score: `Under ${minutes} min`, value: Number(minutes) * 60 } : time(text)
    },
    lowerWins: true,
    unit: 'time',
    played: MARKS,
  },
  {
    id: 'minute-cryptic',
    name: 'Minute Cryptic',
    header: /minute cryptic\s*[-–—]\s*(\d{1,2} [a-z]+,? \d{4})/i,
    result: () => null,
    played: MARKS,
  },

  // Places
  guessed('worldle', 'Worldle'),
  guessed('tradle', 'Tradle'),
  guessed('flagle', 'Flagle'),
  guessed('where-taken', 'WhereTaken', numbered('where\\s?taken')),
  {
    id: 'countryle',
    name: 'Countryle',
    header: numbered('countryle'),
    result: guesses(/in\s+(\d+)\s+tr/i),
    lowerWins: true,
  },
  guessed('unzoomed', 'Unzoomed'),
  {
    id: 'globle-capitals',
    name: 'Globle Capitals',
    header: /🌎\s*([a-z]{3} \d{1,2}, \d{4})\s*🌍(?=[^]*globle-capitals)/iu,
    result: guesses(/=\s*(\d+)/),
    lowerWins: true,
  },
  {
    id: 'globle',
    name: 'Globle',
    header: /🌎\s*([a-z]{3} \d{1,2}, \d{4})\s*🌍/iu,
    result: guesses(/=\s*(\d+)/),
    lowerWins: true,
  },
  {
    id: 'travle',
    name: 'Travle',
    header: /#?travle(?:_[a-z]+)?\s+#(\d+)/i,
    result: travle,
    lowerWins: true,
    played: MARKS,
  },
  {
    id: 'timeguessr',
    name: 'TimeGuessr',
    header: numbered('time\\s?guessr'),
    result: points(new RegExp(String.raw`(${NUMBER})\s*\/\s*50[.,\s]?000`)),
  },
  {
    id: 'foodguessr',
    name: 'FoodGuessr',
    header: /food\s?guessr\s*(?:[-–—][^\d\n]*(\d{1,2} [a-z]+ \d{4})?|daily!)/i,
    result: (text) =>
      points(new RegExp(String.raw`total score:?\s*(${NUMBER})`, 'i'))(text) ??
      points(new RegExp(String.raw`i got (${NUMBER}) on the`, 'i'))(text),
    before: true,
  },
  {
    id: 'whentaken',
    name: 'WhenTaken',
    header: numbered('when\\s?taken'),
    result: points(/scored ([\d,]+)\/1,?000/i),
  },
  {
    id: 'geoguessr',
    name: 'GeoGuessr',
    header: /geoguessr[^\n]{0,20}daily challenge/i,
    result: points(new RegExp(String.raw`(${NUMBER})\s*(?:\/\s*25[.,\s]?000|points|pts)`, 'i')),
  },
  {
    id: 'chronophoto',
    name: 'Chronophoto',
    header: /chronophoto:?\s*(\d{1,2}[\s/][a-z\d]+[\s/]\d{4})/i,
    result: points(/score of ([\d,]+)/i),
    before: true,
  },
  {
    id: 'maptap',
    name: 'MapTap',
    header: new RegExp(String.raw`map\s?tap(?:\.gg)?\s+(${DATE}|#?\d+)`, 'iu'),
    result: points(/final score:?\s*([\d,]+)/i),
  },

  // Films, games and music
  spotted('framed', 'Framed', 6, /(?:^|\n)\W*framed\s*#(\d+)/i),
  spotted('guess-the-game', 'GuessTheGame', 6, numbered('guess\\s?the\\s?game')),
  spotted('guess-the-movie', 'GuessTheMovie', 6, numbered('guess\\s?the\\s?movie')),
  spotted('moviedle', 'Moviedle', 6, new RegExp(String.raw`#?moviedle\s*#?(${DATE}|\d+)`, 'iu')),
  spotted('artle', 'Artle', 4, numbered('artle')),
  {
    ...spotted(
      'heardle',
      'Heardle',
      6,
      new RegExp(String.raw`heardle[a-z]*(?:\s+[a-z0-9]+s)?\s*#?\s*(${DATE}|\d+)`, 'iu')
    ),
    before: true,
  },
  spotted('spotle', 'Spotle', 10, /spotle(?:\.io)?\s*#(\d+)/i),
  guessed('bandle', 'Bandle'),

  // Everything else
  {
    id: 'krillion',
    name: 'Krillion',
    header: new RegExp(String.raw`krillion\s*#(${NUMBER})|krillion\s*·(?=[^]{0,60}?\/700)`, 'iu'),
    result: (text) => points(/🦐\s*([\d,]+)/u)(text) ?? points(/(\d+)\/700/)(text),
  },
  {
    id: 'noillirk',
    name: 'Noillirk',
    header: /noillirk[^\n]*?no\.?\s*(\d+)/iu,
    result: points(new RegExp(String.raw`(${NUMBER})\s*m\b`), 'm'),
    unit: 'metres',
  },
  guessed('costcodle', 'Costcodle'),
  {
    id: 'daily-tens',
    name: 'Daily Tens',
    header: /daily\s?tens\s*#(\d+)/i,
    result: trophies,
  },
  {
    id: 'immaculate',
    name: 'Immaculate Grid',
    header: numbered('immaculate grid'),
    result: points(/(\d)\/9/, '/9'),
  },
  {
    id: 'catfishing',
    name: 'Catfishing',
    header: /catfishing(?:\.net)?\s*#(\d+)/i,
    result: (text) => decimal(/^\W*(\d+(?:\.5)?)\/10/)(text),
  },
  {
    id: 'metazooa',
    name: 'Metazooa',
    header: /animal #(\d+)(?=[^]*metazooa)/i,
    result: guesses(/in\s+(\d+)\s+guess/i, /stumped/i),
    lowerWins: true,
    played: /stumped by/i,
  },
  {
    id: 'loldle',
    name: 'LoLdle',
    header: /#?loldle\b[^\n]*?#(\d+)/i,
    result: guesses(/in\s+(\d+)\s+(?:attempt|guess|tr)/i),
    lowerWins: true,
  },
  {
    id: 'hexcodle',
    name: 'Hexcodle',
    header: /(?:didn.t get|got) hexcodle #(\d+)/i,
    result: guesses(/in\s+(\d+)!/i),
    lowerWins: true,
    played: /didn.t get hexcodle/i,
  },
]

// A name and a number or date, as nearly every daily game puts at the top of a result.
const ANY_HEADER = new RegExp(
  String.raw`${START}(\p{L}[\p{L}\p{N}’'!?&. ]{2,26}?)(?:\s*[-–—|·:]\s*|\s+|(?=#))(?:puzzle\s*)?(?:(?:no\.?\s*|#\s?)(${DATE}|${NUMBER})|(${NUMBER})(?=\s+(?:\d{1,2}|X)\/\d{1,2}))`,
  'iu'
)
// Headers that say nothing about which game it is. Its link does.
const VAGUE = /^(?:board|challenge|day|flag|game|puzzle|round|week)$/i
const HOST = /https?:\/\/(?:www\.|play\.)?([a-z\d-]{3,})\./i
const BIG_TOTAL = new RegExp(String.raw`(${NUMBER})\s*\/\s*(?:\d{3,}|\d{1,2}[., ]\d{3})(?!\d)`)

// One we haven't heard of, laid out the way they all are.
const findUnknown = (text: string): DetectedGame | null => {
  const header = text.match(ANY_HEADER)
  if (!header || /^connections/i.test(header[1])) return null
  const rest = text.slice((header.index ?? 0) + header[0].length)
  const host = text.match(HOST)?.[1]
  const total = points(BIG_TOTAL)(rest)
  if (!MARKS.test(text) && !(host && total)) return null

  const name = (VAGUE.test(header[1].trim()) ? (host ?? '') : header[1])
    .trim()
    .replace(/^(?:the\s+)?daily\s+|\.(?:com|net|org|me|io|dev|app)$/gi, '')
  if (name.length < 3) return null
  const scored =
    total ??
    points(/(?:score|total|points):?\s*([\d,]+)/i)(rest) ??
    points(/([\d,]+)\s*(?:pts|points)\b/i)(rest)
  // Out of six, seven or eight is guesses. Out of anything else could be either way round.
  const guess = scored ? null : tries(rest)
  const known = guess && /\/[678]$/.test(guess.score) ? guess : null
  return {
    id: name.toLowerCase(),
    name: name[0].toUpperCase() + name.slice(1),
    round: header[2] ?? header[3],
    ...(scored ?? known),
    lowerWins: Boolean(known),
    art: artIn(rest),
  }
}

const PICTURE = /\p{Extended_Pictographic}|\u20E3/gu
const MOST_ART_ROWS = 8

// The first block of lines that are only emoji and numbers. Longer ones are too small to read.
const artIn = (text: string) => {
  const lines = text.split('\n').map((line) => line.trim())
  const isArt = (line: string) => !/\p{L}/u.test(line) && (line.match(PICTURE)?.length ?? 0) >= 3
  const start = lines.findIndex(isArt)
  if (start < 0) return undefined
  const rest = lines.slice(start)
  const end = rest.findIndex((line) => !isArt(line))
  const art = end < 0 ? rest : rest.slice(0, end)
  return art.length <= MOST_ART_ROWS ? art : undefined
}

type Found = { game: KnownGame; round?: string; start: number; end: number }

const findGames = (message: ChatMessage): DetectedGame[] => {
  // Some scores only exist in the link they were shared as.
  const links = message.links
    .map((link) => link.url)
    .filter((url) => url?.includes('/badges/games/'))
  const text = [message.text, ...links].filter(Boolean).join('\n').replace(/&amp;/g, '&')
  if (!/\d/.test(text)) return []

  const headers: Found[] = []
  GAMES.forEach((game) => {
    const header = text.match(game.header)
    if (!header) return
    const start = header.index ?? 0
    const end = start + header[0].length
    // The most exact name wins, as in "Globle Capitals" over "Globle".
    if (
      headers.some((other) => other.game.id === game.id || (start < other.end && end > other.start))
    )
      return
    headers.push({ game, round: header.slice(1).find(Boolean), start, end })
  })
  headers.sort((a, b) => a.start - b.start)

  // People often post a few at once, so each score is looked for before the next game starts.
  const games = headers.flatMap(({ game, round, start, end }, index): DetectedGame[] => {
    const after = text.slice(end, headers[index + 1]?.start)
    const before = text.slice(headers[index - 1]?.end ?? 0, start)
    const result = (game.before ? game.result(before) : null) ?? game.result(after)
    // Without a score it has to show the marks of a result, or it is only talk about the game.
    if (!result && !game.played?.test(text)) return []
    return [
      {
        id: game.id,
        name: game.name,
        round: round
          ?.replace(/^#/, '')
          .replace(/(\d)[.,\s\u00a0\u202f](?=\d{3}$)/, '$1')
          .toLowerCase(),
        ...result,
        lowerWins: game.lowerWins,
        unit: game.unit,
        art: artIn(after) ?? (game.before ? artIn(before) : undefined),
      },
    ]
  })
  if (games.length || headers.length) return games
  const unknown = findUnknown(text)
  return unknown ? [unknown] : []
}

// Most of the stats ask this about every message, so each answer is kept.
const known = new WeakMap<ChatMessage, DetectedGame[]>()

export const gamesIn = (message: ChatMessage) => {
  const before = known.get(message)
  if (before) return before
  const games = findGames(message)
  known.set(message, games)
  return games
}

export const isGameMessage = (message: ChatMessage) => gamesIn(message).length > 0

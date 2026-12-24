import { ChatMessage } from '../parse/types'
import { gamesIn, isGameMessage, ScoreUnit } from './games'
import { toSnippet } from './helpers'
import { answersIn, PROMPT_IDS, PROMPTS_PER_GAME, PromptId } from './prompts'
import { EnglishFrequencies } from './slang/detect'
import { GameBoard, GamePlay, GameScore, GameStats, PromptAnswer } from './types'

// A game counts once it is something the chat does, not something a few people tried.
const FEWEST_RESULTS = 10
const FEWEST_DAYS = 5
const FEWEST_PLAYERS = 2

const FEWEST_ANSWERS = 9
const WORDS = 60
const FEWEST_WORDS = 5

type Post = GameScore & { round: string }

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

// The day one person beat another by the most, on the same puzzle.
const biggestWin = (posts: Post[], lowerWins: boolean): GameBoard['win'] => {
  const rounds = new Map<string, Map<string, Post>>()
  posts.forEach((post) => {
    const round = rounds.get(post.round) ?? new Map<string, Post>()
    // Only their first go counts.
    if (!round.has(post.name)) round.set(post.name, post)
    rounds.set(post.round, round)
  })
  let best: GameBoard['win'] = undefined
  let widest = 0
  rounds.forEach((round) => {
    const ranked = [...round.values()].sort((a, b) =>
      lowerWins ? a.value - b.value : b.value - a.value
    )
    const gap = Math.abs(ranked[0].value - ranked[ranked.length - 1].value)
    if (ranked.length < 2 || gap <= widest) return
    widest = gap
    best = { winner: ranked[0], loser: ranked[ranked.length - 1], gap }
  })
  return best
}

const buildBoards = (messages: ChatMessage[]): GameBoard[] => {
  const boards = new Map<
    string,
    {
      name: string
      lowerWins: boolean
      unit?: ScoreUnit
      plays: Map<string, number>
      days: Set<string>
      posts: Post[]
    }
  >()
  messages.forEach((message) =>
    gamesIn(message).forEach((game) => {
      const board = boards.get(game.id) ?? {
        name: game.name,
        lowerWins: Boolean(game.lowerWins),
        unit: game.unit,
        plays: new Map<string, number>(),
        days: new Set<string>(),
        posts: [],
      }
      boards.set(game.id, board)
      board.plays.set(message.sender, (board.plays.get(message.sender) ?? 0) + 1)
      board.days.add(new Date(message.timestampMs).toDateString())
      if (game.score === undefined || game.value === undefined) return
      board.posts.push({
        name: message.sender,
        score: game.score,
        value: game.value,
        snippet: toSnippet(message),
        art: game.art,
        round: game.round ?? new Date(message.timestampMs).toDateString(),
      })
    })
  )

  return [...boards.entries()]
    .filter(([, { plays, days }]) => {
      const results = [...plays.values()].reduce((sum, count) => sum + count, 0)
      return results >= FEWEST_RESULTS && days.size >= FEWEST_DAYS && plays.size >= FEWEST_PLAYERS
    })
    .map(([id, { name, lowerWins, unit, plays, posts }]) => {
      const ranked = [...posts].sort((a, b) => (lowerWins ? a.value - b.value : b.value - a.value))
      const best = ranked[0]
      const worst = ranked[ranked.length - 1]
      return {
        id,
        name,
        lowerWins,
        unit,
        count: [...plays.values()].reduce((sum, count) => sum + count, 0),
        players: [...plays.entries()]
          .map(([player, count]) => {
            const own = posts.filter((post) => post.name === player).map((post) => post.value)
            return { name: player, plays: count, average: own.length ? average(own) : undefined }
          })
          .sort((a, b) =>
            a.average === undefined || b.average === undefined
              ? Number(a.average === undefined) - Number(b.average === undefined) ||
                b.plays - a.plays
              : lowerWins
                ? a.average - b.average
                : b.average - a.average
          ),
        posts,
        high: best,
        low: worst && worst.value !== best.value ? worst : undefined,
        win: biggestWin(posts, lowerWins),
      }
    })
    .sort((a, b) => b.count - a.count)
}

// How often the chat has mentioned each animal, food and so on, most first.
const countAnswers = (messages: ChatMessage[]) => {
  const counts = new Map<PromptId, Map<string, PromptAnswer>>(
    PROMPT_IDS.map((id) => [id, new Map()])
  )
  messages.forEach((message) => {
    if (!message.text || isGameMessage(message)) return
    answersIn(message.text).forEach(({ prompt, answer }) => {
      const answers = counts.get(prompt) as Map<string, PromptAnswer>
      const before = answers.get(answer)
      answers.set(answer, { answer, count: (before?.count ?? 0) + 1, last: message.sender })
    })
  })
  return Object.fromEntries(
    [...counts.entries()]
      .filter(([, answers]) => answers.size >= FEWEST_ANSWERS)
      .map(([prompt, answers]) => [prompt, [...answers.values()].sort((a, b) => b.count - a.count)])
  ) as GamePlay['answers']
}

// Five-letter words this chat says far more than most people do, and everything that can be guessed.
const pickWords = (messages: ChatMessage[], names: string[], english: EnglishFrequencies) => {
  const avoid = new Set(names.flatMap((name) => name.toLowerCase().split(/[^a-z]+/)))
  const said = new Map<string, { count: number; capitals: number; people: Set<string> }>()
  let total = 0
  messages.forEach((message) => {
    if (!message.text || isGameMessage(message)) return
    const words = message.text.replace(/https?:\S+/g, '').match(/[\p{L}’']+/gu) ?? []
    total += words.length
    new Set(words).forEach((word) => {
      // The first word is often a capital anyway, so only the rest show what is a name.
      const capital = word !== words[0] && /^[A-Z][a-z]/.test(word)
      if (!/^[A-Za-z]{5}$/.test(word)) return
      const lower = word.toLowerCase()
      const entry = said.get(lower) ?? { count: 0, capitals: 0, people: new Set() }
      entry.count += 1
      if (capital) entry.capitals += 1
      entry.people.add(message.sender)
      said.set(lower, entry)
    })
  })
  const words = [...said.entries()]
    .filter(([word, { count, capitals, people }]) => {
      const common = english.get(word) ?? 0
      return (
        count >= 5 &&
        people.size > 1 &&
        common >= 3.2 &&
        capitals / count < 0.12 &&
        !avoid.has(word)
      )
    })
    .map(([word, { count }]) => ({
      word,
      count,
      score:
        Math.log10((count / total) * 1e9) - (english.get(word) as number) + Math.log10(count) / 2,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, WORDS)
    .map(({ word, count }) => ({ word, count }))
  const guesses = [...english.keys()].filter((word) => /^[a-z]{5}$/.test(word))
  said.forEach(({ count }, word) => {
    if (count > 1 && !english.has(word)) guesses.push(word)
  })
  return { words, guesses }
}

export const buildGames = (
  messages: ChatMessage[],
  names: string[],
  english?: EnglishFrequencies
): GameStats | null => {
  const boards = buildBoards(messages)
  if (!boards.length) return null
  const ids = new Set(boards.map((board) => board.id))

  const play: GamePlay = { answers: {}, words: [], guesses: [] }
  if (ids.has('krillion') || ids.has('noillirk')) {
    const answers = countAnswers(messages)
    if (Object.keys(answers).length >= PROMPTS_PER_GAME) play.answers = answers
  }
  if (ids.has('wordle') && english) {
    const { words, guesses } = pickWords(messages, names, english)
    if (words.length >= FEWEST_WORDS) Object.assign(play, { words, guesses })
  }

  const players = new Map<string, number>()
  boards.forEach((board) =>
    board.players.forEach(({ name, plays }) => players.set(name, (players.get(name) ?? 0) + plays))
  )
  return {
    playCount: boards.reduce((sum, board) => sum + board.count, 0),
    boards,
    players: [...players.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    play,
  }
}

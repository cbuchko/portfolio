import { ChatMessage } from '../parse/types'

export type DetectedGame = {
  id: string
  name: string
  puzzle?: string
  scoreLabel?: string
  scoreValue?: number
  higherIsBetter?: boolean
}

const GAME_PATTERNS: Array<{
  id: string
  name: string
  test: RegExp
  puzzle?: RegExp
  score?: RegExp
}> = [
  {
    id: 'wordle',
    name: 'Wordle',
    test: /\bwordle\b/i,
    puzzle: /wordle\s+([\d,]+)/i,
    score: /\b([1-6X])\/6\*?/i,
  },
  {
    id: 'connections',
    name: 'Connections',
    test: /\bconnections\b/i,
    puzzle: /connections\s+(?:puzzle\s+)?#?([\d,]+)/i,
  },
  {
    id: 'krillion',
    name: 'Krillion',
    test: /\bkrillion\b/i,
    puzzle: /krillion\s+#?([\d,]+)/i,
    score: /(?:🦐\s*|score[:\s]*)(\d{2,4})/i,
  },
  {
    id: 'maptap',
    name: 'MapTap',
    test: /\bmap\s*tap\b/i,
    puzzle: /map\s*tap\s+#?([\d,]+)/i,
  },
  {
    id: 'worldle',
    name: 'Worldle',
    test: /\bworldle\b/i,
    puzzle: /worldle\s+#?([\d,]+)/i,
  },
  {
    id: 'framed',
    name: 'Framed',
    test: /\bframed\b/i,
    puzzle: /framed\s+#?([\d,]+)/i,
  },
  {
    id: 'heardle',
    name: 'Heardle',
    test: /\bheardle\b/i,
    puzzle: /heardle\s+#?([\d,]+)/i,
  },
  {
    id: 'contexto',
    name: 'Contexto',
    test: /\bcontexto\b/i,
    puzzle: /contexto\s+#?([\d,]+)/i,
  },
]

const GRID_SQUARES = ['⬛', '⬜', '🟨', '🟩', '🟦', '🟪', '🟧']

export const countGridSquares = (text: string) =>
  GRID_SQUARES.reduce((count, square) => count + (text.split(square).length - 1), 0)

const looksLikeShare = (text: string, game: (typeof GAME_PATTERNS)[number]) =>
  Boolean(game.puzzle?.test(text)) ||
  countGridSquares(text) >= 4 ||
  /[1-6X]\/[4-6]/.test(text) ||
  /#\d+/.test(text)

export const detectGame = (message: ChatMessage): DetectedGame | null => {
  const text = message.text || ''
  if (!text) return null

  for (const game of GAME_PATTERNS) {
    if (!game.test.test(text) || !looksLikeShare(text, game)) continue
    const scoreLabel = text.match(game.score ?? /$^/)?.[1]
    const wordleGuesses = game.id === 'wordle' ? scoreLabel : undefined
    return {
      id: game.id,
      name: game.name,
      puzzle: text.match(game.puzzle ?? /$^/)?.[1],
      scoreLabel:
        game.id === 'wordle' && scoreLabel
          ? `${scoreLabel}/6`
          : game.id === 'krillion' && scoreLabel
            ? scoreLabel
            : scoreLabel,
      scoreValue:
        game.id === 'wordle' && wordleGuesses
          ? wordleGuesses === 'X'
            ? 7
            : Number(wordleGuesses)
          : scoreLabel
            ? Number(scoreLabel)
            : undefined,
      higherIsBetter: game.id !== 'wordle',
    }
  }

  if (countGridSquares(text) >= 8) {
    return { id: 'grid-game', name: 'Daily grid game' }
  }

  return null
}

export const isGameMessage = (message: ChatMessage) => Boolean(detectGame(message))

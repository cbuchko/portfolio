import { ChatMessage } from '../parse/types'
import { TypoPart } from './types'

// More than this is somebody changing their mind.
const MOST_WORDS = 2
const LONGEST = 160

const bare = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

// The words both versions share, in order. The rest of each is what changed.
const changedWords = (before: string[], after: string[]) => {
  const a = before.map(bare)
  const b = after.map(bare)
  const best = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      best[i][j] = a[i] === b[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1])
    }
  }
  const wrong: number[] = []
  const right: number[] = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i += 1
      j += 1
    } else if (j >= b.length || (i < a.length && best[i + 1][j] >= best[i][j + 1])) {
      wrong.push(i)
      i += 1
    } else {
      right.push(j)
      j += 1
    }
  }
  return { wrong, right }
}

// How many letters have to change to turn one word into the other. Two swapped letters are one slip.
const distance = (from: string, to: string) => {
  const rows = [Array.from({ length: to.length + 1 }, (_, index) => index)]
  for (let i = 1; i <= from.length; i += 1) {
    const row = [i]
    for (let j = 1; j <= to.length; j += 1) {
      const same = from[i - 1] === to[j - 1]
      row[j] = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + (same ? 0 : 1))
      if (i > 1 && j > 1 && from[i - 1] === to[j - 2] && from[i - 2] === to[j - 1]) {
        row[j] = Math.min(row[j], rows[i - 2][j - 2] + 1)
      }
    }
    rows.push(row)
  }
  return rows[from.length][to.length]
}

/**
 * The message as it was first sent, if all that changed was a word or two that came out wrong.
 * Rewritten messages, new times and fixed commas aren't typos.
 */
export const typoIn = (message: ChatMessage): { parts: TypoPart[]; score: number } | null => {
  const { before, text } = message
  if (!before || before.length > LONGEST || text.length > LONGEST) return null
  if (/https?:\/\//i.test(before + text)) return null
  const was = before.split(/\s+/).filter(Boolean)
  const now = text.split(/\s+/).filter(Boolean)
  const { wrong, right } = changedWords(was, now)
  if (!wrong.length || !right.length || wrong.length > MOST_WORDS || right.length > MOST_WORDS) {
    return null
  }
  const from = wrong.map((index) => bare(was[index])).join('')
  const to = right.map((index) => bare(now[index])).join('')
  // Only a space was missing.
  if (!from || !to || from === to || /\p{N}/u.test(from + to)) return null
  const alike = 1 - distance(from, to) / Math.max(from.length, to.length)
  const kept = was.length - wrong.length
  // Autocorrect can put in any word at all, so it counts when everything around it stayed.
  if (alike < 0.4 && kept < 3) return null
  const parts: TypoPart[] = []
  was.forEach((word, index) => {
    const isWrong = wrong.includes(index)
    const last = parts[parts.length - 1]
    if (last && last.wrong === isWrong) last.text += ` ${word}`
    else parts.push({ text: word, wrong: isWrong })
  })
  return { parts, score: alike * 4 + Math.min(kept, 6) / 2 - wrong.length }
}

import { ChatMessage } from '../parse/types'
import { OrbitStats } from './types'

/*
 * Who ends up in the same conversations, month by month.
 *
 * A conversation is a run of messages with no long silence in it. Two people were in it together if
 * both sent something, whoever they were replying to.
 */

const SILENCE_MS = 30 * 60 * 1000
const MAX_PEOPLE = 14

const monthKey = (ms: number) => {
  const date = new Date(ms)
  return date.getFullYear() * 12 + date.getMonth()
}

export const buildOrbit = (messages: ChatMessage[], ranked: string[]): OrbitStats | null => {
  const people = ranked.slice(0, MAX_PEOPLE)
  const dated = messages
    .filter((message) => message.timestampMs)
    .sort((a, b) => a.timestampMs - b.timestampMs)
  if (people.length < 3 || dated.length < 200) return null

  const size = people.length
  const seat = new Map(people.map((name, index) => [name, index]))
  const first = monthKey(dated[0].timestampMs)
  const last = monthKey(dated[dated.length - 1].timestampMs)
  const months = Array.from({ length: last - first + 1 }, (_, index) => ({
    startMs: new Date(Math.floor((first + index) / 12), (first + index) % 12, 1).getTime(),
    sent: new Array<number>(size).fill(0),
    together: new Array<number>(size * size).fill(0),
  }))

  let here = new Set<number>()
  let began = dated[0].timestampMs
  const finish = () => {
    const { together } = months[monthKey(began) - first]
    here.forEach((from) => here.forEach((to) => (together[from * size + to] += 1)))
  }

  dated.forEach((message, index) => {
    if (index && message.timestampMs - dated[index - 1].timestampMs > SILENCE_MS) {
      finish()
      here = new Set()
      began = message.timestampMs
    }
    const from = seat.get(message.sender)
    if (from == null) return
    months[monthKey(message.timestampMs) - first].sent[from] += 1
    here.add(from)
  })
  finish()

  return { people, months }
}

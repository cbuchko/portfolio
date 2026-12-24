'use client'

import { FormEvent, useState } from 'react'
import { matchAnswer, PROMPTS, PROMPTS_PER_GAME, PromptId } from '../../stats/prompts'
import { GamePlay, PromptAnswer } from '../../stats/types'
import { Countdown } from './Countdown'

const SECONDS = 25

type Turn = {
  points: number
  mark: string
  title: string
  said?: PromptAnswer
  answer: string
  note: string
  best: string
}

const times = (count: number) =>
  count === 1 ? 'once' : count === 2 ? 'twice' : `${count.toLocaleString()} times`

// The points Krillion gives, by how rarely the chat has said it.
const dive = (count: number) => {
  if (count === 1) return { points: 85, mark: '🏮' }
  if (count <= 3) return { points: 60, mark: '🦑' }
  if (count <= 12) return { points: 30, mark: '🐟' }
  return { points: 10, mark: '🫧' }
}

// The points Noillirk gives, by where the answer comes on the chat's own list.
const climb = (place: number) => {
  if (place === 0) return 100
  if (place <= 3) return 64
  if (place <= 8) return 32
  if (place <= 15) return 16
  return 8
}
const METRES = 20

const shuffle = <T,>(items: T[]) => {
  const deck = [...items]
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[deck[index], deck[swap]] = [deck[swap], deck[index]]
  }
  return deck
}

// Places are written with capitals. Everything else reads fine without.
const written = (prompt: PromptId, answer: string) =>
  prompt === 'place' ? answer.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()) : answer

const deal = (answers: GamePlay['answers']) =>
  shuffle(Object.keys(answers) as PromptId[]).slice(0, PROMPTS_PER_GAME)

export function AnswerGame({
  play,
  climb: climbing,
  onDone,
}: {
  play: GamePlay
  climb: boolean
  onDone: (result: { value: number; score: string }) => void
}) {
  const [prompts] = useState(() => deal(play.answers))
  const [turns, setTurns] = useState<Turn[]>([])
  const [round, setRound] = useState(0)
  const [typed, setTyped] = useState('')
  const [problem, setProblem] = useState('')

  const prompt = prompts[round]
  const answers = play.answers[prompt] ?? []
  const turn = turns[round]
  const total = turns.reduce((sum, item) => sum + item.points, 0)
  const showTotal = climbing ? `${(total * METRES).toLocaleString()}m` : total.toLocaleString()

  // Nothing but a right answer scores, so running out of time or skipping is worth zero.
  const take = (answer: string | null, note = '') => {
    const place = answers.findIndex((row) => row.answer === answer)
    const said = answers[place]
    const fewest = answers[answers.length - 1].count
    const best = climbing
      ? answers.slice(0, 3)
      : shuffle(answers.filter((row) => row.count === fewest)).slice(0, 3)
    const scored = !said
      ? { points: 0, mark: '⬛' }
      : climbing
        ? { points: climb(place), mark: '' }
        : dive(said.count)
    setTurns((current) => [
      ...current,
      {
        ...scored,
        mark: climbing ? String(scored.points) : scored.mark,
        answer: written(prompt, answer ?? ''),
        note,
        best: best
          .map((row) => `${written(prompt, row.answer)} (${row.count.toLocaleString()})`)
          .join(', '),
        said,
        title: climbing
          ? `+${(scored.points * METRES).toLocaleString()}m`
          : `${scored.mark} +${scored.points}`,
      },
    ])
    setProblem('')
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!typed.trim()) return
    const answer = matchAnswer(prompt, typed)
    if (answer && answers.some((row) => row.answer === answer)) return take(answer)
    // A miss costs nothing but time.
    setProblem(
      answer
        ? `Nobody has ever said “${written(prompt, answer)}”. Try another.`
        : `“${typed.trim()}” isn’t ${PROMPTS[prompt].wrong} we know. Try another.`
    )
    setTyped('')
  }

  const next = () => {
    if (round === prompts.length - 1)
      return onDone({ value: climbing ? total * METRES : total, score: showTotal })
    setRound(round + 1)
    setTyped('')
  }

  return (
    <div className="gcw-answers">
      <div className="gcw-answers-top">
        <ol aria-label={`Question ${round + 1} of ${prompts.length}`}>
          {prompts.map((id, index) => (
            <li key={id} className={index === round ? 'is-now' : ''}>
              {turns[index] && (
                <>
                  <b>{turns[index].mark}</b>
                  <span>{turns[index].answer || turns[index].note}</span>
                </>
              )}
            </li>
          ))}
        </ol>
        <strong>{showTotal}</strong>
      </div>

      {turn ? (
        <div className="gcw-answers-result" key="result" role="status">
          <h3>{turn.title}</h3>
          <p>
            {turn.said
              ? `The chat has said “${turn.answer}” ${times(turn.said.count)}, last by ${turn.said.last}.`
              : `${turn.note}.`}
          </p>
          <p className="gcw-answers-best">
            {climbing ? 'Said the most: ' : 'Said the least: '}
            {turn.best}
          </p>
          <button type="button" className="gcw-btn" onClick={next} autoFocus>
            {round === prompts.length - 1 ? 'See how you did' : 'Next'}
          </button>
        </div>
      ) : (
        <form className="gcw-answers-ask" key={prompt} onSubmit={submit}>
          <h3>
            {climbing
              ? `What’s ${PROMPTS[prompt].common} this chat says most?`
              : `${PROMPTS[prompt].rare} this chat has mentioned`}
          </h3>
          <div className="gcw-answers-field">
            <Countdown seconds={SECONDS} onEnd={() => take(null, 'Out of time')} />
            <input
              type="text"
              value={typed}
              aria-label="Your answer"
              placeholder={climbing ? 'Most common wins' : 'Rarest wins'}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={40}
              enterKeyHint="go"
              autoFocus
              onChange={(event) => {
                setTyped(event.target.value)
                setProblem('')
              }}
            />
            <button type="submit" className="gcw-btn" disabled={!typed.trim()}>
              Go
            </button>
          </div>
          <p role="status">{problem}</p>
          <button type="button" className="gcw-answers-skip" onClick={() => take(null, 'Skipped')}>
            Skip
          </button>
        </form>
      )}
    </div>
  )
}

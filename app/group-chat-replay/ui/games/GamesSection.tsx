'use client'

import { CSSProperties, useState } from 'react'
import { PROMPTS_PER_GAME } from '../../stats/prompts'
import { GameBoard, GamePlay, GameScore, GameStats } from '../../stats/types'
import { StorySection } from '../../story/slides'
import { Avatar } from '../Avatar'
import { useLook } from '../people'
import { SectionHead } from '../RecapSections'
import { beside, useRemote } from '../remote'
import { useThreadFocus } from '../threadFocusContext'
import { Toggle } from '../Toggle'
import { AnswerGame } from './AnswerGame'
import { dayOf, nameSize, Plays, Result, Scores } from './Scores'
import { WordGame } from './WordGame'

const MOST_GAMES = 8

// The emoji it was shared with, drawn as big as its rows allow.
function Art({ rows }: { rows: string[] }) {
  return (
    <span
      className={`gcw-match-art ${rows.length > 1 ? 'is-grid' : ''}`}
      style={{ '--rows': rows.length } as CSSProperties}
      aria-hidden="true"
    >
      {rows.map((row, index) => (
        <span key={index}>{row}</span>
      ))}
    </span>
  )
}

function Callout({ label, post, beaten }: { label: string; post: GameScore; beaten?: GameScore }) {
  const lookOf = useLook()
  const { openThread } = useThreadFocus()
  const art = beaten ? undefined : post.art
  return (
    <button
      type="button"
      className={`gcw-match-callout ${art && art.length > 1 ? 'has-grid' : ''}`}
      onClick={() => openThread(post.snippet)}
    >
      <span className="gcw-match-label">
        {label}
        <time>{dayOf(post)}</time>
      </span>
      <strong className={post.score.length > 7 ? 'is-long' : ''}>
        {post.score}
        {beaten && <small> to {beaten.score}</small>}
      </strong>
      {art && <Art rows={art} />}
      <span
        className="gcw-match-who"
        style={nameSize(post.name, beaten?.name ?? '') as CSSProperties}
      >
        <span className="gcw-match-faces">
          <Avatar look={lookOf(post.name)} size="tiny" />
          {beaten && <Avatar look={lookOf(beaten.name)} size="tiny" />}
        </span>
        <span>{beaten ? `${post.name} beat ${beaten.name}` : post.name}</span>
      </span>
    </button>
  )
}

const canPlay = (board: GameBoard, play: GamePlay) =>
  board.id === 'wordle'
    ? play.words.length > 0
    : (board.id === 'krillion' || board.id === 'noillirk') &&
      Object.keys(play.answers).length >= PROMPTS_PER_GAME

const RULES: Record<string, string> = {
  krillion: 'Name things this chat has talked about. The rarer, the better.',
  noillirk: 'Guess what this chat talks about the most.',
  wordle: 'The answer is a word this chat says a lot.',
}

// One game: what happened in the chat, or a round of it to play.
function Game({ board, play }: { board: GameBoard; play: GamePlay }) {
  const [playing, setPlaying] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const finish = (value: Result) => {
    setResult(value)
    setPlaying(false)
  }

  if (playing)
    return (
      <div className="gcw-match is-playing">
        <div className="gcw-match-table">
          <button type="button" className="gcw-match-back" onClick={() => setPlaying(false)}>
            Back to scores
          </button>
          {board.id === 'wordle' ? (
            <WordGame play={play} onDone={finish} />
          ) : (
            <AnswerGame play={play} climb={board.id === 'noillirk'} onDone={finish} />
          )}
        </div>
      </div>
    )

  const rows = Math.min(board.players.length, 9) + (result ? 1 : 0)
  return (
    <div className="gcw-match">
      {board.high && (
        <div className="gcw-match-callouts">
          <Callout label="Best score" post={board.high} />
          {board.low && <Callout label="Worst score" post={board.low} />}
          {board.win && (
            <Callout label="Biggest win" post={board.win.winner} beaten={board.win.loser} />
          )}
        </div>
      )}
      {canPlay(board, play) && (
        <button type="button" className="gcw-match-play" onClick={() => setPlaying(true)}>
          <span>{RULES[board.id]}</span>
          <strong>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" />
            </svg>
            {result ? 'Play again' : `Play your chat’s ${board.name}`}
          </strong>
        </button>
      )}
      <div className="gcw-match-table" style={{ '--rows': rows } as CSSProperties}>
        {board.high ? <Scores board={board} result={result} /> : <Plays board={board} />}
      </div>
    </div>
  )
}

export function GamesSection({ section, stats }: { section: StorySection; stats: GameStats }) {
  const [picked, setPicked] = useState(stats.boards[0].id)
  const board = stats.boards.find((item) => item.id === picked) ?? stats.boards[0]
  useRemote(section.id, {
    step: (direction) => {
      const next = beside(stats.boards.slice(0, MOST_GAMES), board, direction)
      if (next) setPicked(next.id)
      return Boolean(next)
    },
  })
  return (
    <>
      <SectionHead section={section} />
      {stats.boards.length > 1 && (
        <Toggle
          label="Game"
          value={board.id}
          onChange={setPicked}
          options={stats.boards
            .slice(0, MOST_GAMES)
            .map((item) => ({ value: item.id, label: item.name }))}
        />
      )}
      <Game key={board.id} board={board} play={stats.play} />
    </>
  )
}

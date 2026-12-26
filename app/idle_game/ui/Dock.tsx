import { useEffect, useRef, useState } from 'react'
import * as bugs from '../game/jobs/bugs'
import { FRIEND_NAMES } from '../game/story'
import { Desk } from './Desk'
import { Friendly, Portrait, Words } from './parts'
import { useFrame, useGame, useRunner } from './runner'
import { goTo } from './Site'
import { Wanted } from './Wanted'

/**
 * Everything that's said, and everything that wants an answer. It stays put at the bottom of the
 * screen, whatever the website behind it is doing.
 */

const History = ({ close }: { close: () => void }) => {
  const log = useGame(({ state }) => state.log)
  const end = useRef<HTMLDivElement>(null)
  // Newer browsers give a promise back from this, and an effect mustn't.
  useEffect(() => {
    const list = end.current?.parentElement
    if (list) list.scrollTop = list.scrollHeight
  }, [log])
  return (
    <div className="history card">
      <button className="shut" onClick={close} aria-label="Close">
        ×
      </button>
      <div className="history-in">
        {log.map(({ who, text }, at) => (
          <p key={at}>
            <b>{who === 'rummage' ? 'Rummage' : FRIEND_NAMES[who]}</b>
            {text}
          </p>
        ))}
        <div ref={end} />
      </div>
    </div>
  )
}

const Asides = () => {
  const asides = useGame(({ state }) => state.asides)
  const last = asides.at(-1)
  if (!last) return null
  return (
    <div className="aside card" key={last.id}>
      <Friendly who={last.who} sharp={60} />
      <p>
        <b>{FRIEND_NAMES[last.who]}</b>
        {last.text}
      </p>
    </div>
  )
}

// ————————————————————————————————————————————————— things that have come loose

const PARTS: Record<string, string> = {
  hero: 'The top of the page is',
  photos: 'The photos are',
  answers: 'The answers are',
  blog: 'The blog is',
  shop: 'The shop is',
  sponsors: 'The sponsors are',
  films: 'The films are',
}

/** What's broken where nobody can see it, with a way to get there. */
const Broken = ({ small }: { small: boolean }) => {
  const { act, game } = useRunner()
  const list = useGame(({ state }) => state.bugs.list)
  const [seen, setSeen] = useState('')
  const next = useRef(0)
  useFrame((_, now) => {
    if (now < next.current) return
    next.current = now + 250
    const view = document.querySelector('.pc .view')?.getBoundingClientRect()
    const dock = document.querySelector('.pc .dock')?.getBoundingClientRect()
    if (!view) return
    const floor = dock?.top ?? view.bottom
    const here = game.state.bugs.list
      .filter(({ part }) => {
        const box = document.querySelector(`.site #part-${part}`)?.getBoundingClientRect()
        return box && box.top + Math.min(box.height / 2, 200) < floor && box.bottom > view.top + 90
      })
      .map(({ id }) => id)
      .join()
    if (here !== seen) setSeen(here)
  })
  const near = seen.split(',')
  const away = list.filter(({ id }) => small || !near.includes(String(id)))
  if (!away.length) return null
  return (
    <div className="broken-list">
      {away.map(({ id, part, lucky }) => (
        <button
          key={id}
          className="broken-chip"
          data-lucky={lucky || undefined}
          onClick={() => (small ? act((now) => bugs.fix(now, id)) : goTo(part))}
        >
          {PARTS[part]} {lucky ? 'golden' : 'broken'}
          <b>{small ? (lucky ? 'Grab it' : 'Fix it') : 'Show me'}</b>
        </button>
      ))}
    </div>
  )
}

export const Dock = ({ small }: { small: boolean }) => {
  const talking = useGame(({ state }) => state.line.text !== '')
  // To begin with he's only some words at the top of the page. The box has to be bought.
  const boxed = useGame((game) => game.shows('box'))
  const mood = useGame(({ state }) => state.line.mood)
  const crowned = useGame((game) => game.shows('crown') && !game.shows('u-election'))
  const back = useGame(({ state }) => state.stage === 'ending')
  const [history, setHistory] = useState(false)
  if (!talking) return null
  return (
    <div className="lower">
      <div className="cards">
        <div className="cards-left">
          <Broken small={small} />
          <Wanted />
          {history && <History close={() => setHistory(false)} />}
        </div>
        <Asides />
      </div>
      <Desk />
      {boxed && (
        <div className="dock">
          <div className="dock-face">
            <Portrait mood={mood} sharp={320} />
          </div>
          <div className="dock-words">
            <p className="dock-name">
              {crowned ? 'King Rummage' : 'Rummage'}
              {!back && (
                <button onClick={() => setHistory(!history)} aria-expanded={history}>
                  {history ? 'Close' : 'What was that?'}
                </button>
              )}
            </p>
            <Words />
          </div>
        </div>
      )}
    </div>
  )
}

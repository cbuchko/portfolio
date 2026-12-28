import { useEffect, useRef, useState } from 'react'
import * as bugs from '../game/jobs/bugs'
import * as friends from '../game/jobs/friends'
import * as shopping from '../game/jobs/shop'
import { money } from '../game/numbers'
import { FRIEND_NAMES } from '../game/story'
import type { Who } from '../game/types'
import { GOODS_NAMES } from '../game/words'
import { Desk } from './Desk'
import { Friendly, Portrait, Words } from './parts'
import { useFrame, useGame, useGameEvent, useRunner } from './runner'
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
    <div className="history slip">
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
    <div className="aside slip" key={last.id}>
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

/** Shelves with nothing on them, unless there's somebody whose job that is. */
const SoldOut = () => {
  const { act } = useRunner()
  const list = useGame(({ state }) => {
    const { goose } = state.friends
    if (goose && !goose.asleep && !goose.shared) return ''
    return Object.keys(state.shop.products)
      .filter((id) => state.shop.products[+id].stock <= 0)
      .join()
  })
  const ids = list.split(',').filter(Boolean).map(Number)
  const cost = useGame((game) =>
    ids.reduce((sum, id) => sum + shopping.stockCost(game, id, game.state.shop.products[id]), 0)
  )
  if (!ids.length) return null
  return (
    <button
      className="news-chip"
      data-kind="bad"
      onClick={() => act((game) => ids.forEach((id) => shopping.restock(game, id)))}
    >
      {ids.length > 1 ? `${ids.length} things have` : `${GOODS_NAMES[ids[0]][0]}s have`} sold out
      <b>Restock {cost < 1 ? '' : money(cost)}</b>
    </button>
  )
}

const Asleep = () => {
  const { act } = useRunner()
  const list = useGame(({ state }) =>
    friends.EVERYBODY.filter((who) => state.friends[who]?.asleep).join()
  )
  if (!list) return null
  const who = list.split(',') as Who[]
  return (
    <button
      className="news-chip"
      data-kind="bad"
      onClick={() => act((game) => who.forEach((one) => friends.wake(game, one)))}
    >
      {who.length > 1 ? `${who.length} friends are asleep` : `${FRIEND_NAMES[who[0]]} is asleep`}
      <b>Wake {who.length > 1 ? 'them' : 'up'}</b>
    </button>
  )
}

/** What's broken where nobody can see it, with a way to get there. */
const Broken = ({ small }: { small: boolean }) => {
  const { act, game } = useRunner()
  const list = useGame(({ state }) => state.bugs.list)
  const [seen, setSeen] = useState('')
  useFrame(() => {
    if (small || !game.state.bugs.list.length) {
      if (seen) setSeen('')
      return 0.25
    }
    const view = document.querySelector('.pc .view')?.getBoundingClientRect()
    const dock = document.querySelector('.pc .dock')?.getBoundingClientRect()
    if (!view) return 0.25
    const floor = dock?.top ?? view.bottom
    const here = game.state.bugs.list
      .filter(({ part }) => {
        const box = document.querySelector(`.site #part-${part}`)?.getBoundingClientRect()
        return box && box.top + Math.min(box.height / 2, 200) < floor && box.bottom > view.top + 90
      })
      .map(({ id }) => id)
      .join()
    if (here !== seen) setSeen(here)
    return 0.25
  })
  const near = seen.split(',')
  const away = list.filter(({ id }) => small || !near.includes(String(id)))
  return (
    <>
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
    </>
  )
}

export const Dock = ({ small }: { small: boolean }) => {
  const talking = useGame(({ state }) => state.line.text !== '')
  // To begin with he's only some words at the top of the page. The box has to be bought.
  const boxed = useGame((game) => game.shows('box'))
  const mood = useGame(({ state }) => state.line.mood)
  const crowned = useGame((game) => game.shows('crown') && !game.shows('u-election'))
  const back = useGame(({ state }) => state.stage === 'ending')
  const late = useGame(({ state }) => state.stage === 'planet' || state.stage === 'ending')
  const beat = useGame((game) => !!game.state.line.beat && game.telling())
  const [history, setHistory] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const face = useRef<HTMLDivElement>(null)
  // He sits up whenever he's got something to say, and further when it matters.
  useGameEvent((event) => {
    if (event.type !== 'said' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const up = event.beat ? 16 : 7
    face.current?.firstElementChild?.animate(
      [
        { transform: 'none' },
        { transform: `translateY(${up * 0.6}px) scale(1.04, 0.94)`, offset: 0.2 },
        { transform: `translateY(-${up}px) scale(0.98, 1.05)`, offset: 0.5 },
        { transform: 'none' },
      ],
      { duration: event.beat ? 620 : 420, easing: 'ease-out' }
    )
    box.current?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: event.beat ? 1600 : 900,
      easing: 'ease-in',
      pseudoElement: '::after',
    })
  })
  if (!talking) return null
  return (
    <>
      {boxed && !back && <div className="hush" data-on={beat || undefined} aria-hidden />}
      <div className="lower">
        <div className="cards">
          <div className="cards-left">
            {/* It's a bit late to be putting anything right once he's got a crown on. */}
            {!late && (
              <div className="broken-list">
                <SoldOut />
                <Asleep />
                <Broken small={small} />
              </div>
            )}
            <Wanted />
            {history && <History close={() => setHistory(false)} />}
          </div>
          <Asides />
        </div>
        <Desk />
        {boxed && (
          <div className="dock" ref={box} data-beat={beat || undefined}>
            <div className="dock-face" ref={face}>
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
    </>
  )
}

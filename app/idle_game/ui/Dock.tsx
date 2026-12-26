import { useEffect, useRef, useState } from 'react'
import { money, short } from '../game/numbers'
import * as blogging from '../game/jobs/blog'
import * as sponsors from '../game/jobs/sponsors'
import * as bugs from '../game/jobs/bugs'
import * as world from '../game/jobs/world'
import { FRIEND_NAMES, NERVES, PROTESTS, SPEECHES } from '../game/story'
import type { Nerve } from '../game/types'
import { draft, TEMPERS } from '../game/words'
import { company, Friendly, Logo, Portrait } from './parts'
import { useFrame, useGame, useRunner } from './runner'
import { goTo, Refresh } from './Site'

/**
 * Everything that's said, and everything that wants an answer. It stays put at the bottom of the
 * screen, whatever the website behind it is doing.
 */

const TYPES = 42

const Words = () => {
  const { game } = useRunner()
  const text = useGame(({ state }) => state.line.text)
  const shown = useRef<HTMLSpanElement>(null)
  const rest = useRef<HTMLSpanElement>(null)
  useFrame(() => {
    if (!shown.current || !rest.current) return
    const { line, lineAge } = game.state
    const at = Math.min(line.text.length, Math.floor(lineAge * TYPES))
    if (shown.current.textContent?.length === at && at === line.text.length) return
    // What's still to come takes up its room already, so the words don't jump about.
    shown.current.textContent = line.text.slice(0, at)
    rest.current.textContent = line.text.slice(at)
  })
  return (
    <p className="words" aria-live="polite" aria-label={text}>
      <span ref={shown} aria-hidden />
      <span ref={rest} className="to-come" aria-hidden />
    </p>
  )
}

const History = ({ close }: { close: () => void }) => {
  const log = useGame(({ state }) => state.log)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => end.current?.scrollIntoView({ block: 'end' }), [log])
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

// ————————————————————————————————————————————————— things that want an answer

const Left = ({ part }: { part: number }) => (
  <i className="left" style={{ transform: `scaleX(${Math.max(0, part)})` }} />
)

const PhoneCall = () => {
  const { act } = useRunner()
  const call = useGame(({ state }) => state.sponsors.call)
  const now = useGame((game) =>
    game.state.sponsors.call ? money(sponsors.upfront(game, game.state.sponsors.call.offer)) : ''
  )
  const later = useGame((game) =>
    game.state.sponsors.call ? money(sponsors.retainer(game, game.state.sponsors.call.offer)) : ''
  )
  const reads = useGame((game) => game.has('patter'))
  const selling = useGame(
    (game) => !!game.state.friends.parrot && !game.state.friends.parrot.asleep
  )
  const rival = useGame(({ state }) => {
    const { signed, call: on } = state.sponsors
    return signed.length ? company(signed[on ? on.id % signed.length : 0]) : 'Pepsi'
  })
  if (!call) return null
  const risk = (move: 'ask' | 'bluff') =>
    reads ? <small>{Math.round(sponsors.risk(call, move) * 100)}% hang up</small> : null
  return (
    <div className="call card" role="dialog" aria-label="Phone call">
      <Left part={call.left / 40} />
      <div className="call-who">
        <Logo brand={call.brand} />
        <p>
          <b>{company(call.brand)}</b>
          <small>{TEMPERS[call.temper].name}</small>
        </p>
        <span className="call-says">“{call.reply}”</span>
        <span className="patience" title="Patience">
          <small>Patience</small>
          <i style={{ transform: `scaleX(${call.patience})` }} />
        </span>
      </div>
      <p className="offer">
        <b>{now}</b> now and <b>{later}</b> every second
        {selling && <small className="helping">Sal’s got this one, unless you want it</small>}
      </p>
      <div className="call-do">
        <button className="btn go" onClick={() => act((game) => sponsors.sign(game))}>
          Shake on it
        </button>
        <button className="btn" onClick={() => act((game) => sponsors.haggle(game, 'ask'))}>
          Ask for more {risk('ask')}
        </button>
        <button className="btn" onClick={() => act((game) => sponsors.haggle(game, 'flatter'))}>
          Admire the logo
        </button>
        <button className="btn" onClick={() => act((game) => sponsors.haggle(game, 'bluff'))}>
          Say {rival} called {risk('bluff')}
        </button>
      </div>
    </div>
  )
}

const LIFT = ['+2%', '+3%', '+5%']
const Headlines = () => {
  const { act } = useRunner()
  const choosing = useGame(({ state }) => state.blog.choosing)
  const at = useGame(({ state }) => state.blog.draft)
  const trust = useGame(({ state }) => Math.round(state.blog.trust * 100))
  const odds = useGame((game) =>
    ([0, 1, 2] as Nerve[]).map((nerve) => Math.round(blogging.odds(game, nerve) * 100)).join()
  ).split(',')
  if (!choosing) return null
  return (
    <div className="headlines card" role="dialog" aria-label="Choose a headline">
      <p className="card-top">
        <b>What shall we call it?</b>
        <small>{trust}% of people trust the blog</small>
      </p>
      <div className="options">
        {draft(at).titles.map((title, nerve) => (
          <button
            key={title}
            className="option"
            data-nerve={nerve}
            onClick={() => act((game) => blogging.publish(game, nerve as Nerve))}
          >
            <b>{title}</b>
            <small>
              {NERVES[nerve as Nerve]}. {LIFT[nerve]} visits, {odds[nerve]}% believe it
            </small>
          </button>
        ))}
      </div>
    </div>
  )
}

const Speech = () => {
  const { act } = useRunner()
  const speech = useGame(({ state }) => state.world.speech)
  const votes = useGame((game) =>
    [0, 1, 2].map((option) => short(world.votesFor(game, option))).join()
  ).split(',')
  if (!speech) return null
  const { crowd, options } = SPEECHES[speech.crowd]
  return (
    <div className="speech card" role="dialog" aria-label="A speech">
      <Left part={speech.left / 24} />
      <p className="card-top">
        <b>{crowd}</b>
        <small>What do I tell them?</small>
      </p>
      <div className="options">
        {speech.options.map((option) => (
          <button
            key={option}
            className="option"
            onClick={() => act((game) => world.speak(game, option))}
          >
            <b>“{options[option]}”</b>
            <small>
              +{votes[option]} votes
              {['', ', and a few complaints later', ', and trouble later'][option]}
            </small>
          </button>
        ))}
      </div>
    </div>
  )
}

const Protest = () => {
  const { act } = useRunner()
  const protest = useGame(({ state }) => state.world.protest)
  const cost = useGame((game) => world.listenCost(game))
  const can = useGame(({ state }) => state.money >= cost)
  if (!protest) return null
  const { what, listen, crush } = PROTESTS[protest.about]
  return (
    <div className="protest card" role="dialog" aria-label="A protest">
      <Left part={protest.left / 26} />
      <p>{what}</p>
      <div className="options">
        <button
          className="option"
          aria-disabled={!can}
          onClick={() => act((game) => world.settle(game, true))}
        >
          <b>{listen}</b>
          <small>{money(cost)}. They’ll remember it</small>
        </button>
        <button className="option bad" onClick={() => act((game) => world.settle(game, false))}>
          <b>{crush}</b>
          <small>Costs nothing. They’ll remember it</small>
        </button>
      </div>
    </div>
  )
}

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

/** One thing at a time, the most pressing first. The rest wait their turn. */
const Wanted = () => {
  const what = useGame(({ state: { world: now, sponsors: phone, blog } }) =>
    now.protest
      ? 'protest'
      : now.speech
        ? 'speech'
        : phone.call
          ? 'call'
          : blog.choosing
            ? 'blog'
            : ''
  )
  if (what === 'protest') return <Protest />
  if (what === 'speech') return <Speech />
  if (what === 'call') return <PhoneCall />
  return what ? <Headlines /> : null
}

export const Dock = ({ small }: { small: boolean }) => {
  const talking = useGame(({ state }) => state.line.text !== '')
  const mood = useGame(({ state }) => state.line.mood)
  const crowned = useGame((game) => game.state.stage === 'planet')
  const [history, setHistory] = useState(false)
  const [away, setAway] = useState(false)
  const next = useRef(0)
  // The button's always to hand. When the one on the page is out of sight, there's one down here.
  useFrame((_, now) => {
    if (now < next.current) return
    next.current = now + 200
    const button = document.querySelector('.site .refresh')?.getBoundingClientRect()
    const dock = document.querySelector('.pc .dock')?.getBoundingClientRect()
    const view = document.querySelector('.pc .view')?.getBoundingClientRect()
    if (!view) return
    const gone =
      small ||
      !button ||
      button.bottom < view.top + 24 ||
      button.top + button.height / 2 > (dock?.top ?? view.bottom)
    if (gone !== away) setAway(gone)
  })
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
      <div className="dock">
        <div className="dock-face">
          <Portrait mood={mood} sharp={320} />
        </div>
        <div className="dock-words">
          <p className="dock-name">
            {crowned ? 'King Rummage' : 'Rummage'}
            <button onClick={() => setHistory(!history)} aria-expanded={history}>
              {history ? 'Close' : 'What was that?'}
            </button>
          </p>
          <Words />
        </div>
        <div className="dock-button" data-out={away || undefined}>
          {away && <Refresh small />}
        </div>
      </div>
    </div>
  )
}

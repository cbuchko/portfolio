import { useEffect, useRef, useState } from 'react'
import { money, short } from '../game/numbers'
import * as blogging from '../game/jobs/blog'
import * as friends from '../game/jobs/friends'
import * as sponsors from '../game/jobs/sponsors'
import * as bugs from '../game/jobs/bugs'
import * as world from '../game/jobs/world'
import { FRIEND_NAMES, NERVES, CAUSES, SPEECHES } from '../game/story'
import type { Nerve } from '../game/types'
import { draft, TEMPERS } from '../game/words'
import { company, Friendly, Logo, Portrait, Words } from './parts'
import { Bidding, Deciding } from './Rivals'
import { useFrame, useGame, useRunner } from './runner'
import { goTo } from './Site'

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
  const first = useGame((game) => sponsors.first(game))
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
      {!first && <Left part={call.left / 40} />}
      {first && (
        <p className="lesson">
          Your first sponsor! Take the offer, or push for more. Push too far and they’ll hang up.
        </p>
      )}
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
        <b>{now}</b> now, <b>+{later}</b> per second
        {selling && <small className="helping">Sal’s got this one, unless you want it</small>}
      </p>
      <div className="call-do">
        <button className="btn go" onClick={() => act((game) => sponsors.sign(game))}>
          Accept
        </button>
        <button className="btn" onClick={() => act((game) => sponsors.haggle(game, 'ask'))}>
          Ask for more {risk('ask')}
        </button>
        <button className="btn" onClick={() => act((game) => sponsors.haggle(game, 'flatter'))}>
          Flatter them
        </button>
        <button className="btn" onClick={() => act((game) => sponsors.haggle(game, 'bluff'))}>
          Say {rival} offered more {risk('bluff')}
        </button>
      </div>
    </div>
  )
}

const LIFT = ['+2%', '+3%', '+5%']
/** How many times choosing a headline gets explained. */
const EXPLAINED = 3
const Headlines = () => {
  const { act } = useRunner()
  const choosing = useGame(({ state }) => state.blog.choosing)
  const at = useGame(({ state }) => state.blog.draft)
  const trust = useGame(({ state }) => Math.round(state.blog.trust * 100))
  const learning = useGame(({ state }) => state.blog.chosen < EXPLAINED)
  const gus = useGame((game) => friends.picksIn(game))
  const odds = useGame((game) =>
    ([0, 1, 2] as Nerve[]).map((nerve) => Math.round(blogging.odds(game, nerve) * 100)).join()
  ).split(',')
  if (!choosing) return null
  return (
    <div className="headlines card" role="dialog" aria-label="Pick a headline">
      <p className="card-top">
        <b>Your post is written. Pick a headline!</b>
        <span>
          {learning
            ? 'Bigger claims bring more visits, but if nobody believes it you get nothing.'
            : `${trust}% of people trust the blog.`}
          {gus >= 0 && ` Gus will pick the honest one in ${gus}s.`}
        </span>
      </p>
      <div className="options">
        {draft(at).titles.map((title, nerve) => (
          <button
            key={title}
            className="option"
            data-nerve={nerve}
            onClick={() => act((game) => blogging.choose(game, nerve as Nerve))}
          >
            <small>{NERVES[nerve as Nerve]}</small>
            <b>{title}</b>
            <span>
              <em>{LIFT[nerve]} visits</em>
              {nerve ? `${odds[nerve]}% chance` : 'Always works'}
            </span>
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
        <span>Bigger promises win more votes, and cause more unrest later.</span>
      </p>
      <div className="options">
        {speech.options.map((option) => (
          <button
            key={option}
            className="option"
            onClick={() => act((game) => world.speak(game, option))}
          >
            <b>“{options[option]}”</b>
            <span>
              <em>+{votes[option]} votes</em>
              {['No trouble', 'Some unrest', 'Lots of unrest'][option]}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

const Protest = () => {
  const { act } = useRunner()
  const protest = useGame(({ state }) => state.world.protest)
  const cost = useGame((game) => (protest ? world.listenCost(game, protest.about) : 0))
  const learning = useGame(({ state }) => state.world.listened + state.world.crushed < 2)
  const can = useGame(({ state }) => state.money >= cost)
  if (!protest) return null
  const { what, listen, crush, about } = CAUSES[protest.about]
  return (
    <div className="protest card" role="dialog" aria-label="A protest">
      <Left part={protest.left / 26} />
      {learning && (
        <p className="lesson">
          It’s a protest. If you do nothing they’ll go home crosser than they came.
        </p>
      )}
      <p>{what}</p>
      <div className="options">
        <button
          className="option"
          aria-disabled={!can}
          onClick={() => act((game) => world.settle(game, true))}
        >
          <b>{listen}</b>
          <span>
            <em>Costs {money(cost)}</em> Ends the unrest about: {about.toLowerCase()}
          </span>
        </button>
        <button className="option bad" onClick={() => act((game) => world.settle(game, false))}>
          <b>{crush}</b>
          <span>
            <em>Pays visits</em> Causes more unrest
          </span>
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
  const what = useGame(({ state: { world: now, sponsors: phone, blog, rivals } }) =>
    rivals.auction && rivals.auction.stage !== 'ready'
      ? 'auction'
      : now.protest
        ? 'protest'
        : now.speech
          ? 'speech'
          : phone.call
            ? 'call'
            : blog.choosing
              ? 'blog'
              : rivals.auction
                ? 'auction'
                : rivals.deciding !== null
                  ? 'deciding'
                  : ''
  )
  if (what === 'protest') return <Protest />
  if (what === 'speech') return <Speech />
  if (what === 'call') return <PhoneCall />
  if (what === 'auction') return <Bidding />
  if (what === 'deciding') return <Deciding />
  return what ? <Headlines /> : null
}

export const Dock = ({ small }: { small: boolean }) => {
  const talking = useGame(({ state }) => state.line.text !== '')
  // To begin with he's only some words at the top of the page. The box has to be bought.
  const boxed = useGame((game) => game.has('box'))
  const mood = useGame(({ state }) => state.line.mood)
  const crowned = useGame((game) => game.state.stage === 'planet')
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
      {boxed && (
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
        </div>
      )}
    </div>
  )
}

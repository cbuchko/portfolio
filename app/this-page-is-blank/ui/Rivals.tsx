import { useState, type CSSProperties, type ReactNode } from 'react'
import * as rivals from '../game/jobs/rivals'
import { money, short } from '../game/numbers'
import type { Card } from '../game/types'
import {
  ALL,
  BUYERS,
  combined,
  comboOf,
  COMBOS,
  EVERY_KIND,
  KINDS,
  rank,
  SOME,
  website,
  WEBSITES,
} from '../game/websites'
import { MiniSite } from './MiniSite'
import { useGame, useRunner } from './runner'
import { Box, Mark, nameOf, percent, rarity, Sign, SiteCard } from './SiteCard'

// ————————————————————————————————————————————————— what there is to buy

const BuyBox = () => {
  const { act } = useRunner()
  const cost = useGame((game) => rivals.boxCost(game))
  const part = useGame(({ state }) =>
    cost ? Math.min(1, Math.round((state.money / cost) * 50) / 50) : 1
  )
  const can = useGame((game) => rivals.canOpen(game))
  const size = useGame((game) => (game.has('bigbox') ? 4 : 3))
  return (
    <button
      className="buy box-buy"
      data-can={can || undefined}
      aria-disabled={!can}
      onClick={() => can && act((game) => rivals.openBox(game))}
    >
      <Box />
      <span className="what">
        <b>Box of websites</b>
        <span>{size} inside, and one’s always rare or better</span>
      </span>
      <span className="price-tag" data-purse="cash" style={{ '--part': part } as CSSProperties}>
        {cost ? money(cost) : 'Free'}
        <small>{cost ? 'cash' : 'this once'}</small>
      </span>
    </button>
  )
}

const Lot = () => {
  const { act } = useRunner()
  const lot = useGame(({ state }) => state.rivals.lot)
  const busy = useGame(({ state }) => !!state.rivals.auction || !!state.rivals.showing)
  const part = useGame(({ state }) =>
    lot ? Math.min(1, Math.round((state.money / lot.worth) * 50) / 50) : 0
  )
  const has = useGame(({ state }) => !!lot && lot.site in state.rivals.seen)
  if (!lot) return null
  const { name, trait, about } = website(lot.site)
  const can = part >= 1 && !busy
  return (
    <>
      <div className="heading">
        <h2>At auction</h2>
      </div>
      <button
        className="buy for-sale"
        data-can={can || undefined}
        data-rank={rank(lot.site)}
        aria-disabled={!can}
        onClick={() => can && act((game) => rivals.enter(game))}
      >
        <MiniSite site={lot.site} />
        <span className="what">
          <b>{name}</b>
          <span>{trait ? trait.does : about}</span>
          <small>
            <Mark rank={rank(lot.site)} /> {rarity(rank(lot.site))}
            {!has && <mark>New</mark>}
          </small>
        </span>
        <span className="price-tag" data-purse="cash" style={{ '--part': part } as CSSProperties}>
          {money(lot.worth)}
          <small>or so</small>
        </span>
      </button>
    </>
  )
}

// ————————————————————————————————————————————————— what there is already

const useTimes = () => useGame((game) => rivals.helped(game))

const Pile = ({
  cards,
  on,
  pick,
  empty = 0,
}: {
  cards: Card[]
  on: number[]
  pick: (id: number) => void
  empty?: number
}) => {
  const times = useTimes()
  return (
    <ul className="pile">
      {cards.map((card) => (
        <li key={card.id}>
          <button
            aria-pressed={on.includes(card.id)}
            aria-label={nameOf(card)}
            onClick={() => pick(card.id)}
          >
            <SiteCard card={card} small times={times} />
          </button>
        </li>
      ))}
      {Array.from({ length: empty }, (_, at) => (
        <li key={at} className="gap" aria-hidden />
      ))}
    </ul>
  )
}

/** Everything there is to be done with one of them, or with two. */
const Mine = () => {
  const { act } = useRunner()
  const cards = useGame(({ state }) => state.rivals.cards)
  const room = useGame((game) => rivals.room(game))
  const tape = useGame((game) => game.has('mash'))
  const [picked, setPicked] = useState<number[]>([])
  const best = [...cards].sort((a, b) => rivals.power(b) - rivals.power(a))
  const live = best.filter((one) => one.live)
  const spare = best.filter((one) => !one.live)
  const on = picked.filter((id) => cards.some((one) => one.id === id))
  const pick = (id: number) =>
    setPicked(
      on.includes(id) ? on.filter((one) => one !== id) : [...(tape ? on.slice(-1) : []), id]
    )
  if (!cards.length) return null
  const chosen = on.map((id) => cards.find((one) => one.id === id)!)
  return (
    <>
      <div className="heading">
        <h2>Running</h2>
        <span className="makes">
          {live.length} of {room}
        </span>
      </div>
      <Pile cards={live} on={on} pick={pick} empty={Math.max(0, room - live.length)} />
      {spare.length > 0 && (
        <>
          <div className="heading">
            <h2>Spare</h2>
          </div>
          <Pile cards={spare} on={on} pick={pick} />
        </>
      )}
      {chosen.length === 0 && (
        <p className="about">
          {tape
            ? 'Pick one to see what you can do, or two to combine them.'
            : 'Pick one to see what you can do.'}
        </p>
      )}
      {chosen.length === 1 && (
        <One key={chosen[0].id} card={chosen[0]} done={() => setPicked([])} />
      )}
      {chosen.length === 2 && (
        <Two
          a={chosen[0]}
          b={chosen[1]}
          go={() => {
            act((game) => rivals.combine(game, chosen[0].id, chosen[1].id))
            setPicked([])
          }}
        />
      )}
    </>
  )
}

const One = ({ card, done }: { card: Card; done: () => void }) => {
  const { act } = useRunner()
  const full = useGame((game) => rivals.live(game).length >= rivals.room(game))
  const runs = useGame((game) => percent(rivals.running(game, card)))
  const shuts = useGame((game) => percent(rivals.shutting(game, card)))
  const crowd = useGame((game) => short(rivals.crowd(game, card)))
  const does = rivals.traitsOf(card)
  return (
    <div className="holding">
      <p>
        <b>{nameOf(card)}</b>
        <span>
          {does.length ? does.map((one) => one.does).join(' and ') : website(card.site).about}
        </span>
      </p>
      <div className="holding-do">
        <button
          onClick={() => {
            act((game) => (card.live ? rivals.rest(game, card.id) : rivals.run(game, card.id)))
            done()
          }}
        >
          <b>{card.live ? 'Give it a rest' : 'Run it'}</b>
          <span>
            {card.live ? `Loses the ${runs}` : `Visits ${runs}${full ? ', swaps one out' : ''}`}
          </span>
        </button>
        <button
          data-shut
          onClick={() => {
            act((game) => rivals.shutDown(game, card.id))
            done()
          }}
        >
          <b>Shut it down</b>
          <span>
            {shuts} for good, and {crowd} visits now
          </span>
        </button>
      </div>
    </div>
  )
}

const Two = ({ a, b, go }: { a: Card; b: Card; go: () => void }) => {
  const can = useGame((game) => rivals.canCombine(game, a.id, b.id))
  const from = useGame((game) => percent(rivals.running(game, a) + rivals.running(game, b)))
  const to = useGame((game) => percent(rivals.running(game, rivals.mixed(game, a, b))))
  const id = comboOf(website(a.site).kind, website(b.site).kind)
  const known = useGame((game) => rivals.known(game, id))
  if (!can)
    return <p className="about">One of those is two websites already. There’s only so much tape.</p>
  return (
    <div className="holding">
      <p>
        <b>{combined(a.site, b.site)}</b>
        <span>
          {from} turns into <em>{to}</em>, and it only takes up one space
        </span>
        <span>
          {known ? COMBOS[id].does : 'And something else, but you haven’t tried this one yet'}
        </span>
      </p>
      <button className="btn go" onClick={go}>
        Combine them
      </button>
    </div>
  )
}

// ————————————————————————————————————————————————— the album

const Album = () => {
  const seen = useGame(({ state }) => state.rivals.seen)
  const many = Object.keys(seen).length
  return (
    <>
      <div className="heading">
        <h2>Collection</h2>
        <span className="makes">
          {many} of {WEBSITES.length}
        </span>
      </div>
      <ul className="album">
        {EVERY_KIND.map((kind) => {
          const { name, does, more } = KINDS[kind]
          const all = WEBSITES.flatMap((one, at) => (one.kind === kind ? [at] : [])).sort(
            (a, b) => rank(a) - rank(b)
          )
          const has = all.filter((at) => at in seen).length
          return (
            <li key={kind} data-kind={kind}>
              <p>
                <b>
                  <Sign kind={kind} />
                  {name} {has}/{ALL}
                </b>
                <span data-on={has >= SOME || undefined}>
                  {has >= ALL
                    ? more
                    : has >= SOME
                      ? `${does}. All ${ALL}: ${more}`
                      : `Find ${SOME}: ${does}`}
                </span>
              </p>
              <ol>
                {all.map((at) => (
                  <li
                    key={at}
                    data-rank={rank(at)}
                    data-found={at in seen || undefined}
                    title={at in seen ? website(at).name : `${rarity(rank(at))}, not found yet`}
                  >
                    {at in seen ? <MiniSite site={at} /> : <Mark rank={rank(at)} />}
                  </li>
                ))}
              </ol>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/** Every pair there is, and what the ones that have been tried turned out to do. */
const Book = () => {
  const tape = useGame((game) => game.has('mash'))
  const known = useGame(({ state }) => state.rivals.combos)
  if (!tape) return null
  return (
    <>
      <div className="heading">
        <h2>Combinations</h2>
        <span className="makes">
          {Object.keys(known).length} of {Object.keys(COMBOS).length}
        </span>
      </div>
      <ul className="combos">
        {Object.keys(COMBOS).map((id) => {
          const [a, b] = id.split('+') as (keyof typeof KINDS)[]
          return (
            <li key={id} data-found={id in known || undefined}>
              <b>{id in known ? COMBOS[id].name : `${KINDS[a].name} + ${KINDS[b].name}`}</b>
              <span>{id in known ? COMBOS[id].does : '?'}</span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/** `children` is whatever else there is to buy that goes with them. */
export const RivalsTab = ({ children }: { children: ReactNode }) => {
  const shut = useGame(({ state }) => state.rivals.shut.length)
  const adds = useGame((game) => Math.round(rivals.lift(game) * 100))
  return (
    <>
      <div className="heading">
        <h2>Other websites</h2>
        {adds > 0 && <span className="makes">visits +{adds}%</span>}
      </div>
      <BuyBox />
      <Mine />
      <Lot />
      {children}
      <Album />
      <Book />
      {shut > 0 && <p className="tally">You’ve shut {shut} so far.</p>}
    </>
  )
}

// ————————————————————————————————————————————————— the bidding

const CALLS = ['', 'Going once…', 'Going twice…', 'Gone!']
const WAIT = [3, 2, 1, 0]

export const Bidding = () => {
  const { act } = useRunner()
  const auction = useGame(({ state }) => state.rivals.auction)
  const learning = useGame(({ state }) => !state.rivals.bought && !state.rivals.lost)
  const whispers = useGame((game) => game.has('whispers'))
  const small = useGame((game) => rivals.canBid(game))
  const big = useGame((game) => rivals.canBid(game, true))
  if (!auction) return null
  const { site, stage, leader, price, buyers, since } = auction
  const over = stage === 'won' || stage === 'lost'
  const ours = leader === 'us'
  const called = Math.min(3, Math.floor(since / rivals.GOING))
  const calls = stage === 'live' ? CALLS[called] : ''
  const short = !ours && !small && !over
  const them = typeof leader === 'number' ? BUYERS[leader].name : 'Nobody'
  // Whichever it is, it's in the same place, it's a different colour, and it says what to do.
  const how =
    stage === 'won' || (stage === 'live' && ours) ? 'up' : stage === 'ready' ? 'open' : 'down'
  const [says, then] =
    stage === 'ready'
      ? ['Nobody’s bid yet', 'It starts when you do']
      : stage === 'won'
        ? ['Sold to you!', '']
        : stage === 'lost'
          ? [`${them} got it`, 'There’ll be another one along']
          : ours
            ? ['You’re winning', 'Nothing to do but wait']
            : [
                `${them} is beating you`,
                short ? 'You can’t afford the next bid' : 'Bid again or lose it',
              ]
  const paddles = [
    {
      name: 'You',
      number: 1,
      out: false,
      leads: ours,
      says: ours ? 'You have the last bid' : 'Your turn',
    },
    ...buyers.map(({ out, limit }, at) => ({
      name: BUYERS[at].name,
      number: at + 2,
      out,
      leads: leader === at,
      says: out
        ? BUYERS[at].out
        : whispers && limit < price * 1.35
          ? 'Nearly out of money'
          : leader === at
            ? 'Has the last bid'
            : 'Still in',
    })),
  ]
  return (
    <div
      className="room"
      role="dialog"
      aria-label="An auction"
      data-how={how}
      data-over={over ? stage : undefined}
    >
      {learning && !over && (
        <p className="room-lesson">
          Your first auction! Whoever bid last when the hammer comes down gets the website.
        </p>
      )}
      <div className="room-how" key={`${how}${stage}`}>
        <p>
          <b>{says}</b>
          <span>{then}</span>
        </p>
        {stage === 'live' && (
          <p className="room-count" key={called}>
            <span>{ours ? 'Yours in' : 'Gone in'}</span>
            <b>{WAIT[called]}</b>
          </p>
        )}
      </div>
      <div className="room-stage">
        <div className="lot">
          <SiteCard card={{ id: 0, site, level: 1, live: false, at: 0 }} small />
        </div>
        <div className="room-price">
          <span>
            {stage === 'ready'
              ? 'Starts at'
              : over
                ? 'Went for'
                : ours
                  ? 'Your bid'
                  : `${them}’s bid`}
          </span>
          <b key={price}>{money(price)}</b>
          <em>{calls}</em>
        </div>
        <Gavel
          key={calls || stage}
          part={stage === 'live' ? Math.min(1, since / rivals.GONE) : +over}
          falls={calls !== '' || over}
        />
      </div>
      <ul className="paddles">
        {paddles.map((one) => (
          <li
            key={one.number}
            data-out={one.out || undefined}
            data-leads={one.leads || undefined}
            data-you={one.number === 1 || undefined}
          >
            <i>{one.number}</i>
            <span>
              <b>{one.name}</b>
              <small>{one.says}</small>
            </span>
          </li>
        ))}
      </ul>
      {!over && (
        <div className="room-do">
          <button aria-disabled={!small} onClick={() => act((game) => rivals.bid(game))}>
            {ours ? 'Your bid’s in' : `Bid ${money(rivals.nextBid(auction))}`}
          </button>
          <button aria-disabled={!big} onClick={() => act((game) => rivals.bid(game, true))}>
            {ours ? 'Bid big' : `Bid big, ${money(rivals.nextBid(auction, true))}`}{' '}
            <small>might scare them off</small>
          </button>
          <button aria-disabled={ours} onClick={() => act((game) => rivals.walkAway(game))}>
            Let it go
          </button>
        </div>
      )}
    </div>
  )
}

/** It comes down three times, and it's on its way for as long as nobody bids. */
const Gavel = ({ part, falls }: { part: number; falls: boolean }) => (
  <svg className="gavel" viewBox="0 0 120 92" data-falls={falls || undefined} aria-hidden>
    <ellipse cx="42" cy="82" rx="34" ry="8" className="gavel-block" />
    <path d="M8 76 V82 A34 8 0 0 0 76 82 V76" className="gavel-block" />
    <ellipse cx="42" cy="76" rx="34" ry="8" className="gavel-top" />
    <g className="gavel-swing">
      <path d="M52 56 L112 34 L114.500 40.500 L54.500 62.500z" className="gavel-top" />
      <path d="M28 38 L50 30 L62 64 L40 72z" className="gavel-block" />
      <path
        d="M26.500 34 L49 26 L51 32 L28.500 40z M38.500 68 L61 60 L63 66 L40.500 74z"
        className="gavel-gold"
      />
    </g>
    <rect x="0" y="0" width="120" height="5" rx="2.500" className="gavel-rail" />
    <rect x="0" y="0" width={120 * part} height="5" rx="2.500" className="gavel-gold" />
  </svg>
)

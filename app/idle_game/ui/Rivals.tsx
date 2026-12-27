import { useState, type CSSProperties, type ReactNode } from 'react'
import * as rivals from '../game/jobs/rivals'
import { money } from '../game/numbers'
import { BUYERS, combined, comboOf, COMBOS, EVERY_KIND, KINDS, website } from '../game/websites'
import { Mashed, MiniSite } from './MiniSite'
import { useGame, useRunner } from './runner'

// ————————————————————————————————————————————————— the list

const ForSale = ({ site }: { site: number }) => {
  const { act } = useRunner()
  const { name, about, kind } = website(site)
  const cost = useGame((game) => rivals.worth(game, site))
  const part = useGame(({ state }) => Math.min(1, Math.round((state.money / cost) * 50) / 50))
  const busy = useGame(({ state }) => !!state.rivals.auction || state.rivals.deciding !== null)
  const has = useGame((game) => rivals.owned(game, kind))
  const makes = useGame((game) => rivals.wouldMake(game, site))
  const can = part >= 1 && !busy
  return (
    <li>
      <button
        className="buy for-sale"
        data-can={can || undefined}
        aria-disabled={!can}
        onClick={() => can && act((game) => rivals.enter(game, site))}
      >
        <MiniSite site={site} />
        <span className="what">
          <b>{name}</b>
          <span>{about}</span>
          <small>
            {KINDS[kind].name}
            {has === 2 ? <mark>Finishes the set</mark> : has < 2 ? ` ${has + 1} of 3` : null}
            {makes && <mark data-new>New combination</mark>}
          </small>
        </span>
        <span className="price-tag" data-purse="cash" style={{ '--part': part } as CSSProperties}>
          {money(cost)}
          <small>or so</small>
        </span>
      </button>
    </li>
  )
}

const Sets = () => {
  const counts = useGame((game) => EVERY_KIND.map((kind) => rivals.owned(game, kind)).join())
  return (
    <ul className="sets">
      {counts.split(',').map((count, at) => {
        const { name, does } = KINDS[EVERY_KIND[at]]
        return (
          <li key={name} data-whole={+count > 2 || undefined}>
            <b>{name}</b>
            <span className="pips" role="img" aria-label={`${count} of 3`}>
              {[0, 1, 2].map((pip) => (
                <i key={pip} data-on={pip < +count || undefined} />
              ))}
            </span>
            <span>{does}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** Pick two that are still running, and see what they turn into. */
const Combine = () => {
  const { act } = useRunner()
  const can = useGame((game) => game.has('mash'))
  const list = useGame((game) => rivals.loose(game).join())
  const known = useGame((game) => [...rivals.found(game)].join())
  const [picked, setPicked] = useState<number[]>([])
  if (!can) return null
  const free = list ? list.split(',').map(Number) : []
  const on = picked.filter((site) => free.includes(site))
  const [a, b] = on
  const both = on.length === 2 && comboOf(website(a).kind, website(b).kind)
  const pick = (site: number) =>
    setPicked(on.includes(site) ? on.filter((one) => one !== site) : [...on.slice(-1), site])
  return (
    <>
      <div className="heading">
        <h2>Combine two</h2>
        <span className="makes">both bring ×2</span>
      </div>
      {free.length < 2 ? (
        <p className="about">
          You need two websites that are still running. Win one more and keep it open.
        </p>
      ) : (
        <ul className="spares">
          {free.map((site) => (
            <li key={site}>
              <button aria-pressed={on.includes(site)} onClick={() => pick(site)}>
                <MiniSite site={site} />
                <span>{KINDS[website(site).kind].name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {both && (
        <div className="mixing" key={on.join()}>
          <Mashed a={a} b={b} />
          <span>
            <b>{combined(a, b)}</b>
            <span>
              {known.includes(both) ? COMBOS[both].does : 'You haven’t tried this one yet'}
            </span>
          </span>
          <button
            className="btn go"
            onClick={() => {
              act((game) => rivals.combine(game, a, b))
              setPicked([])
            }}
          >
            Combine
          </button>
        </div>
      )}
      <Book known={known.split(',')} />
    </>
  )
}

/** Every pair there is, and what the ones that have been tried turned out to do. */
const Book = ({ known }: { known: string[] }) => (
  <ul className="combos" aria-label="Combinations">
    {Object.keys(COMBOS).map((id) => {
      const [a, b] = id.split('+') as (keyof typeof KINDS)[]
      const found = known.includes(id)
      return (
        <li key={id} data-found={found || undefined}>
          <b>{found ? COMBOS[id].name : `${KINDS[a].name} + ${KINDS[b].name}`}</b>
          <span>{found ? COMBOS[id].does : '?'}</span>
        </li>
      )
    })}
  </ul>
)

/** `children` is whatever else there is to buy that goes with them. */
export const RivalsTab = ({ children }: { children: ReactNode }) => {
  const sale = useGame((game) => rivals.forSale(game).join())
  const kept = useGame((game) => rivals.kept(game))
  const shut = useGame((game) => rivals.shut(game))
  const adds = useGame((game) =>
    Math.round(rivals.lift(game) * (game.has('redirect') ? 2 : 1) * 100)
  )
  return (
    <>
      <div className="heading">
        <h2>For sale</h2>
        {adds > 0 && <span className="makes">visits +{adds}%</span>}
      </div>
      {kept + shut === 0 && (
        <p className="about">Pick one to bid on it. Every website you win brings its visitors.</p>
      )}
      <ul className="rows">
        {sale.split(',').map((site) => (
          <ForSale key={site} site={Number(site)} />
        ))}
      </ul>
      <div className="heading">
        <h2>Collect 3 of a kind</h2>
      </div>
      <Sets />
      <Combine />
      {children}
      {kept + shut > 0 && (
        <p className="tally">
          You own {kept + shut}. {kept} still running, {shut} shut.
        </p>
      )}
    </>
  )
}

// ————————————————————————————————————————————————— the bidding

const CALLS = ['', 'Going once…', 'Going twice…', 'Gone!']
const WAIT = [3, 2, 1, 0]

export const Bidding = () => {
  const { act } = useRunner()
  const auction = useGame(({ state }) => state.rivals.auction)
  const learning = useGame(({ state }) => !state.rivals.sites.length && !state.rivals.lost)
  const whispers = useGame((game) => game.has('whispers'))
  const small = useGame((game) => rivals.canBid(game))
  const big = useGame((game) => rivals.canBid(game, true))
  if (!auction) return null
  const { site, stage, leader, price, buyers, since } = auction
  const { name } = website(site)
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
          ? [`${them} got it`, 'It’ll be back']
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
          <MiniSite site={site} />
          <p>{name}</p>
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

/** It's ours. What happens to it is up to you, and he's got a favourite. */
export const Deciding = () => {
  const { act } = useRunner()
  const site = useGame(({ state }) => state.rivals.deciding)
  const times = useGame((game) => (game.has('redirect') ? 2 : 1))
  if (site === null) return null
  const { name } = website(site)
  const adds = (by: number) => `+${Math.round(by * 100 * times)}%`
  return (
    <div className="room" role="dialog" aria-label={`What to do with ${name}`}>
      <p className="room-sold">
        <i>Sold</i>
        <b>{name} is yours. What now?</b>
      </p>
      <div className="room-choice">
        <button onClick={() => act((game) => rivals.decide(game, true))}>
          <MiniSite site={site} state="kept" />
          <b>Keep it running</b>
          <span>
            <em>Visits {adds(rivals.KEEPS.lift)}</em> Slowly grows to {adds(rivals.KEEPS.most)}
          </span>
        </button>
        <button onClick={() => act((game) => rivals.decide(game, false))}>
          <MiniSite site={site} state="shut" />
          <b>Shut it and send them here</b>
          <span>
            <em>Visits {adds(rivals.SHUTS.lift)}</em> And a crowd of visitors right now
          </span>
        </button>
      </div>
    </div>
  )
}

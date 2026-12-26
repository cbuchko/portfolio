import { type CSSProperties, type ReactNode } from 'react'
import * as rivals from '../game/jobs/rivals'
import { money } from '../game/numbers'
import { BUYERS, EVERY_KIND, KINDS, LIBRARY, website } from '../game/websites'
import { MiniSite } from './MiniSite'
import { useGame, useRunner } from './runner'

// ————————————————————————————————————————————————— the list

const ForSale = ({ site }: { site: number }) => {
  const { act } = useRunner()
  const { name, about, kind } = website(site)
  const cost = useGame((game) => rivals.worth(game, site))
  const part = useGame(({ state }) => Math.min(1, Math.round((state.money / cost) * 50) / 50))
  const busy = useGame(({ state }) => !!state.rivals.auction || state.rivals.deciding !== null)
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
          <small>{KINDS[kind].name}</small>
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

/** `children` is whatever else there is to buy that goes with them. */
export const RivalsTab = ({ children }: { children: ReactNode }) => {
  const sale = useGame((game) => rivals.forSale(game).join())
  const kept = useGame((game) => rivals.kept(game))
  const shut = useGame((game) => rivals.shut(game))
  const adds = useGame((game) => Math.round(rivals.lift(game, game.has('redirect')) * 100))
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
        <li className="buy for-sale not-for-sale">
          <MiniSite site={0} of={LIBRARY} />
          <span className="what">
            <b>{LIBRARY.name}</b>
            <span>{LIBRARY.about}</span>
          </span>
        </li>
      </ul>
      <div className="heading">
        <h2>Collect 3 of a kind</h2>
      </div>
      <Sets />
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
  const calls = stage === 'live' ? CALLS[Math.min(3, Math.floor(since / rivals.GOING))] : ''
  const says =
    stage === 'ready'
      ? 'Nobody’s bid yet'
      : stage === 'won'
        ? 'Sold to you!'
        : stage === 'lost'
          ? 'Somebody else got it'
          : ours
            ? 'You’re winning'
            : `${typeof leader === 'number' ? BUYERS[leader].name : 'Nobody'} is winning`
  return (
    <div
      className="auction card"
      role="dialog"
      aria-label="An auction"
      data-ours={ours || undefined}
      data-over={over ? stage : undefined}
    >
      {learning && !over && (
        <p className="lesson">
          Your first auction! Whoever bid last when the hammer comes down gets the website.
        </p>
      )}
      <MiniSite site={site} />
      <div className="auction-now">
        <p>{name}</p>
        <p className="auction-price">
          <b key={price}>{money(price)}</b>
          <span>{says}</span>
        </p>
        <span className="hammer" aria-hidden>
          {[1, 2, 3].map((call) => (
            <i
              key={call}
              style={
                {
                  '--part':
                    stage === 'live'
                      ? Math.max(0, Math.min(1, since / rivals.GOING - call + 1))
                      : +over,
                } as CSSProperties
              }
            />
          ))}
        </span>
        <p className="auction-calls">{calls}</p>
      </div>
      <ul className="buyers">
        {buyers.map(({ out, limit }, at) => (
          <li key={at} data-out={out || undefined} data-leads={leader === at || undefined}>
            <i>{at + 2}</i>
            <span>
              <b>{BUYERS[at].name}</b>
              <small>
                {out
                  ? BUYERS[at].out
                  : whispers && limit < price * 1.35
                    ? 'nearly out of money'
                    : leader === at
                      ? 'has the last bid'
                      : 'still in'}
              </small>
            </span>
          </li>
        ))}
      </ul>
      {!over && (
        <div className="call-do">
          <button
            className="btn go"
            aria-disabled={!small}
            onClick={() => act((game) => rivals.bid(game))}
          >
            {ours ? 'Your bid’s in' : `Bid ${money(rivals.nextBid(auction))}`}
          </button>
          <button
            className="btn"
            aria-disabled={!big}
            onClick={() => act((game) => rivals.bid(game, true))}
          >
            Bid {money(rivals.nextBid(auction, true))} <small>might scare them off</small>
          </button>
          <button
            className="btn"
            aria-disabled={ours}
            onClick={() => act((game) => rivals.walkAway(game))}
          >
            Let it go
          </button>
        </div>
      )}
    </div>
  )
}

/** It's ours. What happens to it is up to you, and he's got a favourite. */
export const Deciding = () => {
  const { act } = useRunner()
  const site = useGame(({ state }) => state.rivals.deciding)
  const times = useGame((game) => (game.has('redirect') ? 2 : 1))
  if (site === null) return null
  const { name } = website(site)
  const adds = (by: number) => `+${Math.round(by * 100 * times)}%`
  return (
    <div className="deciding card" role="dialog" aria-label={`What to do with ${name}`}>
      <p className="card-top">
        <b>{name} is yours. What now?</b>
      </p>
      <div className="options">
        <button className="option" onClick={() => act((game) => rivals.decide(game, true))}>
          <MiniSite site={site} state="kept" />
          <b>Keep it running</b>
          <span>
            <em>Visits {adds(rivals.KEEPS.lift)}</em> Slowly grows to {adds(rivals.KEEPS.most)}
          </span>
        </button>
        <button className="option" onClick={() => act((game) => rivals.decide(game, false))}>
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

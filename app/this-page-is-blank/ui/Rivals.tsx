import { useState, type CSSProperties, type ReactNode } from 'react'
import * as rivals from '../game/jobs/rivals'
import { money, short } from '../game/numbers'
import type { Card } from '../game/types'
import {
  ALL,
  BEATS,
  beatenBy,
  combined,
  comboOf,
  COMBOS,
  EVERY_KIND,
  KINDS,
  kindsOf,
  rank,
  SOME,
  weakTo,
  website,
  WEBSITES,
} from '../game/websites'
import { MiniSite } from './MiniSite'
import { useGame, useRunner } from './runner'
import { Challengers } from './Battle'
import { Box, KindTag, Mark, nameOf, Ours, percent, rarity, Sign } from './SiteCard'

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

// ————————————————————————————————————————————————— what there is already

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
  return (
    <ul className="pile">
      {cards.map((card) => (
        <li key={card.id}>
          <button
            aria-pressed={on.includes(card.id)}
            aria-label={nameOf(card)}
            onClick={() => pick(card.id)}
          >
            <Ours card={card} small />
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

/** Everything there is to know about one of them, in words, and what can be done with it. */
const One = ({ card, done }: { card: Card; done: () => void }) => {
  const { act } = useRunner()
  const full = useGame((game) => rivals.live(game).length >= rivals.room(game))
  const runs = useGame((game) => percent(rivals.running(game, card)))
  const shuts = useGame((game) => percent(rivals.shutting(game, card)))
  const crowd = useGame((game) => short(rivals.crowd(game, card)))
  const cares = useGame((game) => rivals.canCare(game, card))
  const cost = useGame((game) => rivals.careCost(game, card))
  const rich = useGame(({ state }) => state.money >= cost)
  const next = useGame((game) => percent(rivals.running(game, { ...card, level: card.level + 1 })))
  const busy = useGame(({ state }) => !!state.rivals.match)
  const does = rivals.traitsOf(card)
  if (busy) return null
  return (
    <div className="holding">
      <button className="holding-shut" aria-label="Close" onClick={done}>
        ×
      </button>
      <p>
        <b>{nameOf(card)}</b>
        {card.with === undefined && <span>{website(card.site).about}</span>}
      </p>
      <dl className="facts">
        <dt>Kind</dt>
        <dd>
          {kindsOf(card).map((kind) => (
            <KindTag key={kind} kind={kind} />
          ))}
        </dd>
        <dt>Rarity</dt>
        <dd>
          <Mark rank={rivals.grade(card)} /> {rarity(rivals.grade(card))}, level {card.level}
        </dd>
        <dt>Running</dt>
        <dd>
          <em>{runs} visits</em>
          {does.map((one, at) => (
            <em key={at}>{one.does}</em>
          ))}
        </dd>
        <dt>Beats</dt>
        <dd>
          {beatenBy(card).map((kind) => (
            <KindTag key={kind} kind={kind} />
          ))}
        </dd>
        <dt>Loses to</dt>
        <dd>
          <KindTag kind={weakTo(card)} />
        </dd>
      </dl>
      <div className="holding-do">
        {cares && (
          <button
            data-care
            aria-disabled={!rich}
            onClick={() => act((game) => rivals.care(game, card.id))}
          >
            <b>Level up, {money(cost)}</b>
            <span>
              {runs} becomes {next}
            </span>
          </button>
        )}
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
    return (
      <p className="holding">One of those is two websites already. There’s only so much tape.</p>
    )
  return (
    <div className="holding">
      <p>
        <b>{combined(a.site, b.site)}</b>
        <span>
          {from} turns into <em>{to}</em>, and it only takes up one space
        </span>
        <span className="two-beats">
          In battle it beats
          {beatenBy({ site: a.site, with: b.site }).map((kind) => (
            <KindTag key={kind} kind={kind} />
          ))}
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
  const [about, setAbout] = useState(-1)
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
                  <li key={at} data-rank={rank(at)} data-found={at in seen || undefined}>
                    <button
                      aria-pressed={about === at}
                      aria-label={at in seen ? website(at).name : 'Not found yet'}
                      onClick={() => setAbout(about === at ? -1 : at)}
                    >
                      {at in seen ? <MiniSite site={at} /> : <Mark rank={rank(at)} />}
                    </button>
                  </li>
                ))}
              </ol>
              {all.includes(about) && (
                <p className="album-about">
                  <b>{about in seen ? website(about).name : 'Not found yet'}</b>
                  <span>
                    {rarity(rank(about))}.{' '}
                    {about in seen && (website(about).trait?.does ?? website(about).about)}
                  </span>
                </p>
              )}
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

/** What beats what, which is a circle, so it can be read from anywhere. */
const Circle = () => {
  const round = [EVERY_KIND[0]]
  while (round.length < EVERY_KIND.length) round.push(BEATS[round[round.length - 1]])
  return (
    <p className="circle">
      <span>What beats what</span>
      {[...round, round[0]].map((kind, at) => (
        <span key={at}>
          {at > 0 && <i aria-label="beats">→</i>}
          <KindTag kind={kind} />
        </span>
      ))}
    </p>
  )
}

/** `children` is whatever else there is to buy that goes with them. */
export const RivalsTab = ({ children }: { children: ReactNode }) => {
  const shut = useGame(({ state }) => state.rivals.shut.length)
  const adds = useGame((game) => Math.round(rivals.lift(game) * 100))
  const boxes = useGame(({ state }) => state.rivals.boxes)
  return (
    <>
      <div className="heading">
        <h2>Other websites</h2>
        {adds > 0 && <span className="makes">visits +{short(adds)}%</span>}
      </div>
      <BuyBox />
      {boxes > 0 && (
        <>
          <Challengers />
          <Circle />
        </>
      )}
      {children}
      <Mine />
      <Album />
      <Book />
      {shut > 0 && <p className="tally">You’ve shut {shut} so far.</p>}
    </>
  )
}

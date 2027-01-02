import { useState, type CSSProperties, type ReactNode } from 'react'
import * as battle from '../game/jobs/battle'
import * as rivals from '../game/jobs/rivals'
import { money, short } from '../game/numbers'
import type { Card } from '../game/types'
import { BEATS, EVERY_KIND, KINDS, rank, website, WEBSITES } from '../game/websites'
import { Challengers } from './Battle'
import { MiniSite } from './MiniSite'
import { useGame, useRunner } from './runner'
import { at, Box, KindTag, Mark, nameOf, rarity, Sign } from './SiteCard'

// ————————————————————————————————————————————————— what there is to buy

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

const BuyBox = () => {
  const { act } = useRunner()
  const cost = useGame((game) => rivals.boxCost(game))
  const free = useGame(({ state }) => state.rivals.free)
  const part = useGame(({ state }) =>
    cost ? Math.min(1, Math.round((state.money / cost) * 50) / 50) : 1
  )
  const can = useGame((game) => rivals.canOpen(game))
  const size = useGame((game) => rivals.size(game))
  const keeps = useGame((game) => rivals.keeps(game))
  const wait = useGame(({ state }) =>
    state.rivals.free ? 0 : Math.max(0, Math.ceil(state.rivals.nextBox))
  )
  const over = useGame((game) => !rivals.missing(game).length)
  if (over) return null
  return (
    <button
      className="buy box-buy"
      data-can={can || undefined}
      aria-disabled={!can}
      onClick={() => can && act((game) => rivals.openBox(game))}
    >
      <Box />
      <span className="what">
        <b>
          Box of websites
          {free > 1 && <em> ×{free}</em>}
        </b>
        <span>{keeps < size ? `${size} inside. Keep ${keeps}` : `Keep all ${size}`}</span>
      </span>
      <span
        className="price-tag"
        data-purse="cash"
        style={{ '--part': wait ? 0 : part } as CSSProperties}
      >
        {wait ? clock(wait) : cost ? money(cost) : 'Free'}
        {(wait > 0 || cost > 0) && <small>{wait ? 'next one' : 'cash'}</small>}
      </span>
    </button>
  )
}

// ————————————————————————————————————————————————— what there is already

/** One of them in a line, with the only thing that matters about it: what it does. */
const Row = ({ card, children }: { card: Card; children?: ReactNode }) => {
  const { does } = website(card.site)
  return (
    <li className="site-row" data-rank={rank(card.site)} data-live={card.live || undefined}>
      <MiniSite site={card.site} />
      <p>
        <b>
          <Mark rank={rank(card.site)} /> {nameOf(card)}
        </b>
        <span>{does}</span>
      </p>
      {children}
    </li>
  )
}

/** Gets one going. If there's no room then it asks which of the others to give a rest. */
export const Swap = ({ id, no }: { id: number; no?: () => void }) => {
  const { act } = useRunner()
  const cards = useGame(({ state }) => state.rivals.cards)
  const live = cards.filter((one) => one.live)
  const done = (out: number) => {
    act((game) => rivals.run(game, id, out))
    no?.()
  }
  return (
    <div className="swap">
      <p>Run it instead of</p>
      <ul>
        {live.map((one) => (
          <li key={one.id}>
            <button onClick={() => done(one.id)}>
              <b>{nameOf(one)}</b>
              <span>{website(one.site).does}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The one with a button on it. Everybody else's just gets on with it. */
const Today = () => {
  const { act } = useRunner()
  const wait = useGame(({ state }) => Math.ceil(state.rivals.again))
  const visits = useGame((game) => short(rivals.todayComes(game).visits))
  return (
    <button
      className="mini go"
      aria-disabled={wait > 0}
      onClick={() => act((game) => rivals.today(game))}
    >
      {wait > 0 ? clock(wait) : `+${visits}`}
    </button>
  )
}

const Running = () => {
  const cards = useGame(({ state }) => state.rivals.cards)
  const room = useGame((game) => rivals.room(game))
  const live = cards.filter((one) => one.live)
  if (!cards.length) return null
  return (
    <>
      <div className="heading">
        <h2>Running</h2>
        <span className="makes">
          {live.length} of {room}
        </span>
      </div>
      <ul className="site-rows">
        {live.map((card) => (
          <Row key={card.id} card={card}>
            {website(card.site).power === 'today' && <Today />}
          </Row>
        ))}
        {Array.from({ length: Math.max(0, room - live.length) }, (_, gap) => (
          <li key={gap} className="site-gap">
            Room for another
          </li>
        ))}
      </ul>
    </>
  )
}

const Spare = () => {
  const { act } = useRunner()
  const cards = useGame(({ state }) => state.rivals.cards)
  const full = useGame((game) => rivals.live(game).length >= rivals.room(game))
  const busy = useGame(({ state }) => !!state.rivals.match)
  const [asked, setAsked] = useState(-1)
  const spare = cards.filter((one) => !one.live).sort((a, b) => rank(b.site) - rank(a.site))
  if (!spare.length || busy) return null
  return (
    <>
      <div className="heading">
        <h2>Spare</h2>
      </div>
      <ul className="site-rows">
        {spare.map((card) => (
          <Row key={card.id} card={card}>
            <button
              className="mini"
              aria-expanded={full ? asked === card.id : undefined}
              onClick={() =>
                full
                  ? setAsked(asked === card.id ? -1 : card.id)
                  : act((game) => rivals.run(game, card.id))
              }
            >
              {asked === card.id ? 'Never mind' : full ? 'Swap in' : 'Run it'}
            </button>
            {full && asked === card.id && <Swap id={card.id} no={() => setAsked(-1)} />}
          </Row>
        ))}
      </ul>
    </>
  )
}

// ————————————————————————————————————————————————— the album

const SITES = WEBSITES.map((_, site) => site)
const Album = () => {
  const cards = useGame(({ state }) => state.rivals.cards)
  const [about, setAbout] = useState(-1)
  const ours = new Set(cards.map(({ site }) => site))
  return (
    <>
      <div className="heading">
        <h2>Collection</h2>
        <span className="makes">
          {ours.size} of {WEBSITES.length}
        </span>
      </div>
      <ul className="album">
        {EVERY_KIND.map((kind) => {
          const all = SITES.filter((site) => website(site).kind === kind).sort(
            (a, b) => rank(a) - rank(b)
          )
          return (
            <li key={kind} data-kind={kind}>
              <p>
                <b>
                  <Sign kind={kind} />
                  {KINDS[kind].name}
                </b>
              </p>
              <ol>
                {all.map((site) => (
                  <li key={site} data-rank={rank(site)} data-found={ours.has(site) || undefined}>
                    <button
                      aria-pressed={about === site}
                      aria-label={ours.has(site) ? website(site).name : 'Not found yet'}
                      onClick={() => setAbout(about === site ? -1 : site)}
                    >
                      {ours.has(site) ? <MiniSite site={site} /> : <Mark rank={rank(site)} />}
                    </button>
                  </li>
                ))}
              </ol>
              {all.includes(about) && (
                <p className="album-about">
                  <b>{ours.has(about) ? website(about).name : 'Not found yet'}</b>
                  <span>{ours.has(about) ? website(about).does : rarity(rank(about))}</span>
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

/** What beats what, which is a circle, so it can be read from anywhere. */
const Circle = () => {
  const shows = useGame(({ state }) => state.rivals.cards.length >= battle.LEAST)
  if (!shows) return null
  const round = [EVERY_KIND[0]]
  while (round.length < EVERY_KIND.length) round.push(BEATS[round[round.length - 1]])
  return (
    <p className="circle">
      <span>What beats what</span>
      {[...round, round[0]].map((kind, index) => (
        <span key={index} style={at(index)}>
          {index > 0 && <i aria-label="beats">→</i>}
          <KindTag kind={kind} />
        </span>
      ))}
    </p>
  )
}

/** `children` is whatever else there is to buy that goes with them. */
export const RivalsTab = ({ children }: { children: ReactNode }) => {
  const boxes = useGame(({ state }) => state.rivals.boxes)
  return (
    <>
      <div className="heading">
        <h2>Other websites</h2>
      </div>
      <BuyBox />
      <Running />
      {boxes > 0 && (
        <>
          <Challengers />
          <Circle />
        </>
      )}
      {children}
      <Spare />
      {boxes > 0 && <Album />}
    </>
  )
}

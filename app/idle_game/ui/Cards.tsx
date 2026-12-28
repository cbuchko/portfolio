import * as rivals from '../game/jobs/rivals'
import { money, short } from '../game/numbers'
import type { Card, Pull, Showing } from '../game/types'
import { comboOf, COMBOS, rank, website } from '../game/websites'
import { useGame, useRunner } from './runner'
import { at, Box, CardBack, nameOf, percent, SiteCard } from './SiteCard'

/**
 * Whatever's just come out of a box, held up where it can be looked at. Everything else waits, because
 * this is what the money was for.
 */
export const Cards = () => {
  const showing = useGame(({ state }) => state.rivals.showing)
  if (!showing) return null
  if (showing.mix) return <Mixing key={showing.id} {...showing.mix} />
  return <Opening key={showing.id} showing={showing} />
}

const useTimes = () => useGame((game) => rivals.helped(game))

// ————————————————————————————————————————————————— a box

const Opening = ({ showing: { sort, pulls } }: { showing: Showing }) => {
  const { act } = useRunner()
  const cost = useGame((game) => rivals.boxCost(game))
  const can = useGame((game) => rivals.canOpen(game))
  const all = pulls.every(({ turned }) => turned)
  const fresh = pulls.filter((one) => one.fresh).length
  const best = Math.max(...pulls.map(({ site }) => rank(site)))
  const says =
    sort === 'lot'
      ? 'Sold to you!'
      : sort === 'prize'
        ? 'It’s all yours'
        : !all
          ? 'Turn them over'
          : fresh
            ? `${fresh === pulls.length ? 'All' : fresh} new!`
            : 'You had all of those'
  return (
    <div className="opening" data-sort={sort} role="dialog" aria-label="A box of websites">
      {sort === 'box' && (
        <div className="unboxing" data-best={best}>
          <Box />
        </div>
      )}
      <h2 key={says}>{says}</h2>
      <ul className="hand" data-many={pulls.length}>
        {pulls.map((pull, index) => (
          <li key={pull.id} style={at(index)}>
            <Turning pull={pull} />
            {pull.turned && <Choice pull={pull} />}
          </li>
        ))}
      </ul>
      <p className="opening-do">
        {all ? (
          <button className="btn go" onClick={() => act((game) => rivals.finish(game))}>
            Done
          </button>
        ) : (
          <button
            className="btn"
            onClick={() =>
              act((game) => {
                for (const { id } of pulls) rivals.turn(game, id)
              })
            }
          >
            {pulls.length > 1 ? 'Turn them all over' : 'Turn it over'}
          </button>
        )}
        {all && sort === 'box' && (
          <button
            className="btn"
            aria-disabled={!can}
            onClick={() => can && act((game) => rivals.openBox(game))}
          >
            Another box <b>{money(cost)}</b>
          </button>
        )}
      </p>
    </div>
  )
}

const Turning = ({ pull: { id, site, turned, fresh, up, card } }: { pull: Pull }) => {
  const { act } = useRunner()
  const times = useTimes()
  const cards = useGame(({ state }) => state.rivals.cards)
  const mine = cards.find((one) => one.id === card)
  const shown: Card = mine ?? { id, site, level: Math.max(1, up), live: false, at: 0 }
  return (
    <button
      className="turning"
      data-pull={id}
      data-rank={rank(site)}
      data-turned={turned || undefined}
      aria-label={turned ? website(site).name : 'Turn it over'}
      onClick={() => act((game) => rivals.turn(game, id))}
    >
      <i className="rays" />
      <span className="turning-in">
        <CardBack />
        <SiteCard card={shown} shut={turned && !mine} times={times} />
      </span>
      {turned && fresh && <mark>New</mark>}
      {turned && up > 0 && <mark data-up>Level {up}!</mark>}
    </button>
  )
}

/** Run it or shut it. One of them goes on for ever and the other one's all at once. */
const Choice = ({ pull: { card, up } }: { pull: Pull }) => {
  const { act } = useRunner()
  const what = useGame((game) => {
    const one = card === null ? undefined : rivals.card(game, card)
    if (!one) return ''
    const full = rivals.live(game).length >= rivals.room(game)
    const out = full && rivals.weakest(game)
    return [
      one.live ? 'live' : full ? 'swap' : 'free',
      percent(rivals.running(game, one)),
      percent(rivals.shutting(game, one)),
      short(rivals.crowd(game, one)),
      out ? nameOf(out) : '',
    ].join('|')
  })
  if (up)
    return (
      <p className="chosen">
        <b>Got better</b> You had one already
      </p>
    )
  if (!what)
    return (
      <p className="chosen">
        <b>Shut</b> Everybody’s come here
      </p>
    )
  const [how, runs, shuts, crowd, out] = what.split('|')
  if (how === 'live')
    return (
      <p className="chosen">
        <b>Running</b> Visits {runs}
      </p>
    )
  return (
    <div className="choice">
      <button onClick={() => act((game) => rivals.run(game, card!))}>
        <b>Run it</b>
        <span>
          Visits <em>{runs}</em>
        </span>
        {how === 'swap' && <small>Gives {out} a rest</small>}
      </button>
      <button data-shut onClick={() => act((game) => rivals.shutDown(game, card!))}>
        <b>Shut it down</b>
        <span>
          <em>{shuts}</em> for good, and {crowd} visits now
        </span>
      </button>
    </div>
  )
}

// ————————————————————————————————————————————————— two into one

/** They slide together, there's a lot of shaking, and then it's something else. */
const Mixing = ({ a, b, made, fresh }: NonNullable<Showing['mix']>) => {
  const { act } = useRunner()
  const times = useTimes()
  const cards = useGame(({ state }) => state.rivals.cards)
  const card = cards.find((one) => one.id === made)
  const combo = COMBOS[comboOf(website(a.site).kind, website(b.site).kind)]
  if (!card) return null
  return (
    <div className="opening" data-sort="mix" role="dialog" aria-label="Combining two websites">
      <div className="mixer" data-rank={rivals.grade(card)}>
        <i className="rays" />
        <span className="mix-a">
          <SiteCard card={a} times={times} />
        </span>
        <span className="mix-b">
          <SiteCard card={b} times={times} />
        </span>
        <span className="mix-made">
          <SiteCard card={card} times={times} />
        </span>
        <i className="mix-flash" />
      </div>
      <div className="mix-says">
        <small>{fresh ? 'New combination' : 'You’ve made'}</small>
        <h2>{combo.name}</h2>
        <p>{combo.does}</p>
      </div>
      <p className="opening-do">
        <button className="btn go" onClick={() => act((game) => rivals.finish(game))}>
          Done
        </button>
      </p>
    </div>
  )
}

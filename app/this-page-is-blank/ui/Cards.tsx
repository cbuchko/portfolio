import { useState } from 'react'
import * as rivals from '../game/jobs/rivals'
import { money } from '../game/numbers'
import type { Pull, Showing } from '../game/types'
import { rank, website } from '../game/websites'
import { Swap } from './Rivals'
import { useGame, useRunner } from './runner'
import { at, Box, CardBack, SiteCard } from './SiteCard'

/**
 * Whatever's just come out of a box, held up where it can be looked at. Everything else waits, because
 * this is what the money was for.
 */
export const Cards = () => {
  const showing = useGame(({ state }) => state.rivals.showing)
  if (!showing) return null
  return <Opening key={showing.id} showing={showing} />
}

const Opening = ({ showing: { pulls, keep, looks } }: { showing: Showing }) => {
  const { act } = useRunner()
  const cost = useGame((game) => rivals.boxCost(game))
  const can = useGame((game) => rivals.canOpen(game))
  const left = useGame((game) => rivals.toKeep(game))
  const cards = useGame(({ state }) => state.rivals.cards)
  const [settled, setSettled] = useState(false)
  const all = pulls.every(({ turned }) => turned)
  const every = keep >= pulls.length
  const best = Math.max(...pulls.map(({ site }) => rank(site)))
  const says = !all
    ? 'Turn them over'
    : every
      ? 'All yours!'
      : left
        ? `Keep ${left === 1 ? (keep > 1 ? 'one more' : 'one') : left}`
        : 'It’s yours!'
  // Whatever's been kept that there wasn't any room for.
  const waiting = every
    ? undefined
    : cards.find(({ live, site }) => !live && pulls.some((one) => one.kept && one.site === site))
  return (
    <div className="opening" data-sort="box" role="dialog" aria-label="A box of websites">
      <div className="unboxing" data-best={best}>
        <Box />
      </div>
      <h2 key={says}>{says}</h2>
      <ul className="hand" data-many={pulls.length}>
        {pulls.map((pull, index) => (
          <li
            key={pull.id}
            style={at(index)}
            data-kept={pull.kept || undefined}
            data-gone={(all && !left && !pull.kept) || undefined}
          >
            <Turning pull={pull} />
            {all && !every && left > 0 && !pull.kept && (
              <button
                className="btn go keep"
                aria-label={`Keep ${website(pull.site).name}`}
                onClick={() => act((game) => rivals.keep(game, pull.id))}
              >
                Keep this
              </button>
            )}
          </li>
        ))}
      </ul>
      {all && !left && waiting && !settled && <Swap id={waiting.id} no={() => setSettled(true)} />}
      <p className="opening-do">
        {!all && (
          <button
            className="btn"
            onClick={() =>
              act((game) => {
                for (const { id } of pulls) rivals.turn(game, id)
              })
            }
          >
            Turn them all over
          </button>
        )}
        {all && left > 0 && looks > 0 && !pulls.some((one) => one.kept) && (
          <button className="btn" onClick={() => act((game) => rivals.lookAgain(game))}>
            Shake the box
          </button>
        )}
        {all && !left && (
          <button className="btn go" onClick={() => act((game) => rivals.finish(game))}>
            {waiting && !settled ? 'Keep it spare' : 'Done'}
          </button>
        )}
        {all && !left && can && (!waiting || settled) && (
          <button className="btn" onClick={() => act((game) => rivals.openBox(game))}>
            Another box <b>{cost ? money(cost) : 'free'}</b>
          </button>
        )}
      </p>
    </div>
  )
}

const Turning = ({ pull: { id, site, turned } }: { pull: Pull }) => {
  const { act } = useRunner()
  return (
    <button
      className="turning"
      data-pull={id}
      data-rank={rank(site)}
      data-turned={turned || undefined}
      aria-label={turned ? `${website(site).name}. ${website(site).does}` : 'Turn it over'}
      onClick={() => act((game) => rivals.turn(game, id))}
    >
      <i className="rays" />
      <span className="turning-in">
        <CardBack />
        <SiteCard card={{ site }} />
      </span>
    </button>
  )
}

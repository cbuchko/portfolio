import type { CSSProperties } from 'react'
import * as blogging from '../game/jobs/blog'
import * as friends from '../game/jobs/friends'
import { short } from '../game/numbers'
import { NERVES } from '../game/story'
import type { Nerve } from '../game/types'
import { draft } from '../game/words'
import { useGame, useRunner } from './runner'

/**
 * Where the blog gets written. The blog itself is a long way down the page, so when it's time for
 * another one it comes out here, with something to write about and somewhere to type. All anybody has
 * to do is start.
 */

const NERVE: Nerve[] = [0, 1, 2]
/** How many posts everything gets explained for. */
const TAUGHT = 3
const percent = (part: number) => `${Math.round(part * 1000) / 10}%`

/** What else it could be about, up until they've started. */
const Ideas = () => {
  const { act } = useRunner()
  const ideas = useGame(({ state }) => state.blog.ideas)
  const topic = useGame(({ state }) => state.blog.topic)
  const hot = useGame(({ state }) => state.blog.hot?.draft ?? -1)
  return (
    <div className="desk-ideas">
      <span>Or write about</span>
      {ideas
        .filter((one) => one !== topic)
        .map((one) => (
          <button
            key={one}
            data-hot={one === hot || undefined}
            onClick={() => act((game) => blogging.about(game, one))}
          >
            {draft(one).titles[0]}
          </button>
        ))}
      <button className="desk-later" onClick={() => act((game) => blogging.putAway(game))}>
        Not now
      </button>
    </div>
  )
}

/** Somewhere to type, that looks like somewhere to type. */
const Typing = () => {
  const { act } = useRunner()
  const topic = useGame(({ state }) => state.blog.topic)
  const typed = useGame(({ state }) => Math.floor(state.blog.typed))
  const flowing = useGame(({ state }) => state.blog.flowing)
  const pause = useGame(
    ({ state }) => Math.round((1 - state.blog.pause / blogging.PAUSE) * 20) / 20
  )
  const hot = useGame((game) => blogging.isHot(game))
  const worth = useGame((game) => short(blogging.worth(game, blogging.isHot(game))))
  const lift = useGame((game) => percent(blogging.adds(game, 0, blogging.isHot(game))))
  if (topic === null) return null
  const { text, titles } = draft(topic)
  return (
    <div className="desk-page">
      <p className="desk-title">
        <small>New post</small>
        <b>{titles[0]}</b>
        {hot && <em>Popular ×{blogging.HOT.brings}</em>}
      </p>
      <button
        className="desk-box"
        aria-label="Write the post"
        onClick={() => act((game) => blogging.type(game, 9))}
      >
        <span>
          {text.slice(0, typed)}
          <i className="caret" />
          {!typed && (
            <span className="desk-hint">
              <span className="keys">Type anything on your keyboard</span>
              <span className="taps">Tap here to write it</span>
            </span>
          )}
        </span>
      </button>
      <p className="desk-worth">
        <b>+{worth}</b>
        <span>visits, and +{lift} for good</span>
      </p>
      {typed ? (
        <div className="desk-going">
          <i className="desk-done" style={{ '--part': typed / text.length } as CSSProperties} />
          <span className="desk-flow" data-lost={!flowing || undefined}>
            {flowing ? `Don’t stop! ×${blogging.FLOWS}` : 'Keep going'}
            {flowing && <i style={{ '--part': Math.max(0, pause) } as CSSProperties} />}
          </span>
        </div>
      ) : (
        <Ideas />
      )}
    </div>
  )
}

/** All there is of it once they've said not now, or while somebody else is seeing to it. */
const Ready = () => {
  const { act } = useRunner()
  const worth = useGame((game) => short(blogging.worth(game, !!game.state.blog.hot)))
  return (
    <button className="desk-ready" onClick={() => act((game) => blogging.takeOut(game))}>
      <Pen />
      Write a post <b>+{worth} visits</b>
    </button>
  )
}

const Pen = () => (
  <i className="desk-pen" aria-hidden>
    <svg viewBox="0 0 24 24">
      <path d="M4 20l1.200-5L16 4.200a1.700 1.700 0 0 1 2.400 0l1.400 1.400a1.700 1.700 0 0 1 0 2.400L9 18.800z" />
      <path d="M14 6.200L17.800 10" />
    </svg>
  </i>
)

const Headlines = () => {
  const { act } = useRunner()
  const topic = useGame(({ state }) => state.blog.topic)
  const learning = useGame(({ state }) => state.blog.chosen < TAUGHT)
  const trust = useGame(({ state }) => Math.round(state.blog.trust * 100))
  const gus = useGame((game) => friends.picksIn(game))
  const odds = useGame((game) =>
    NERVE.map((nerve) => Math.round(blogging.odds(game, nerve) * 100)).join()
  ).split(',')
  const adds = useGame((game) =>
    NERVE.map((nerve) => percent(blogging.adds(game, nerve, blogging.isHot(game)))).join()
  ).split(',')
  if (topic === null) return null
  return (
    <>
      <p className="desk-ask">
        <b>Pick a headline!</b>
        <span>
          {learning
            ? 'Bigger claims bring more visits, but if nobody believes it you get nothing.'
            : `${trust}% of people trust the blog.`}
          {gus >= 0 && ` Gus will pick the honest one in ${gus}s.`}
        </span>
      </p>
      <div className="desk-headlines">
        {NERVE.map((nerve) => (
          <button
            key={nerve}
            data-nerve={nerve}
            onClick={() => act((game) => blogging.choose(game, nerve))}
          >
            <small>
              <kbd>{nerve + 1}</kbd> {NERVES[nerve]}
            </small>
            <b>{draft(topic).titles[nerve]}</b>
            <span>
              <em>+{adds[nerve]} visits</em>
              {nerve ? `${odds[nerve]}% chance` : 'Always works'}
            </span>
          </button>
        ))}
      </div>
    </>
  )
}

const Result = () => {
  const last = useGame(({ state }) => state.blog.last)
  if (!last) return null
  return (
    <p className="desk-result" data-flop={!last.worked || undefined}>
      <b>
        {last.his && 'Rummage wrote this one. '}
        {last.worked ? `${short(last.brings)} people read it!` : 'Nobody believed a word of it.'}
      </b>
      {last.worked && <span>All visits +{percent(last.lift)} for good</span>}
      {last.worked && last.hot && <em>Popular ×{blogging.HOT.brings}</em>}
      {last.worked && last.flowing && <em>Written in one go ×{blogging.FLOWS}</em>}
    </p>
  )
}

export const Desk = () => {
  const open = useGame((game) => blogging.open(game))
  const now = useGame(({ state: { blog } }) =>
    blog.choosing
      ? 'headlines'
      : blog.rest > 0
        ? blog.last && blog.waits - blog.rest < blogging.TELLS
          ? 'result'
          : ''
        : blog.out && blog.topic !== null
          ? 'typing'
          : 'ready'
  )
  // While they're all still reading the last one, there isn't anything here at all.
  if (!open || !now) return null
  if (now === 'ready') return <Ready />
  return (
    <section className="desk" data-now={now} aria-label="Write a post">
      <Pen />
      <div className="desk-in" key={now}>
        {now === 'typing' && <Typing />}
        {now === 'headlines' && <Headlines />}
        {now === 'result' && <Result />}
      </div>
    </section>
  )
}

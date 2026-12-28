'use client'

import { useEffect, useState } from 'react'
import { freshState } from '../game/engine'
import type { GameState, Purse } from '../game/types'
import { useFrame, useGame, useRunner } from '../ui/runner'
import {
  buyEverything,
  change,
  cheating,
  fill,
  keepPrices,
  letGo,
  mine,
  putBy,
  setFinished,
  trainEverybody,
  useCheating,
} from './cheating'
import './cheats.css'
import { PLACES, type Place } from './places'
import { playOn } from './player'

/**
 * For trying things out: money that doesn't run out, and a way to any part of the game without having
 * to play all of it again. It's only ever here on the computer that's making it.
 */

const HOME = ['localhost', '127.0.0.1', '[::1]']
const KEY = '`'
const PURSES: [purse: Purse, name: string][] = [
  ['visits', 'Visits'],
  ['cash', 'Cash'],
  ['votes', 'Votes'],
  ['mine', 'Boss clicks'],
]
const SPEEDS = [1, 2, 5, 20]
const MINUTES = [1, 5, 15]
/** Milliseconds for the page to turn up before anything happens on it. */
const ARRIVES = 1200

const Cheats = () => {
  const runner = useRunner()
  const { game, act } = runner
  const { open, endless, speed } = useCheating()
  /** What it's in the middle of skipping to, and how far it's got. */
  const [going, setGoing] = useState<{ title: string; minutes: number } | null>(null)
  const [failed, setFailed] = useState('')
  const [before, setBefore] = useState(mine)
  const [sure, setSure] = useState(false)
  const minutes = useGame(({ state }) => Math.floor(state.playedFor / 60))
  const stage = useGame(({ state }) => state.stage)

  useEffect(() => keepPrices(game), [game])
  useEffect(() => {
    const timer = setTimeout(() => {
      const { buys } = cheating()
      if (!buys) return
      change({ buys: null })
      act((now) => now.buy(buys))
    }, ARRIVES)
    return () => clearTimeout(timer)
  }, [act])
  useEffect(() => {
    // It's before the game gets to hear about it, or he'd think it was the start of a blog post.
    const press = (event: KeyboardEvent) => {
      if (event.key !== KEY || event.metaKey || event.ctrlKey || event.altKey) return
      event.stopPropagation()
      event.preventDefault()
      if (!event.repeat) change({ open: !cheating().open })
    }
    window.addEventListener('keydown', press, true)
    return () => window.removeEventListener('keydown', press, true)
  }, [])

  const wake = useFrame((dt) => {
    if (game.state.stage === 'ending' || (speed === 1 && !endless.length)) return Infinity
    for (let left = dt * (speed - 1); left > 0; left -= 0.1) game.tick(Math.min(left, 0.1))
    fill(game, endless)
  })
  useEffect(wake, [wake, speed, endless])

  /** Anything that changes the game. Theirs is put somewhere safe first. */
  const cheat = (what: () => void) => {
    putBy(game)
    setBefore(mine())
    setFailed('')
    what()
  }
  const arrive = (state: GameState, buys?: string) => {
    // Out of the way, so they can see where they are.
    change({ buys: buys ?? null, open: false })
    runner.replace(state)
  }
  const skipTo = async (place: Place) => {
    const title = place.title
    const tell = (minutes: number) => setGoing({ title, minutes })
    if (place === PLACES[0]) return arrive(freshState())
    tell(minutes)
    // On from here if it's still to come, and from the beginning if it isn't.
    let state = place.past(game) ? null : await playOn(game.state, place.there, tell, place.buys)
    state ??= await playOn(undefined, place.there, tell, place.buys)
    setGoing(null)
    if (state) arrive(state, place.buys)
    else setFailed(`Couldn’t get to ${title}. Try it again.`)
  }
  const skipOn = async (many: number) => {
    const title = `${many} min on`
    const tell = (minutes: number) => setGoing({ title, minutes })
    tell(minutes)
    const state = await playOn(game.state, (_, seconds) => seconds >= many * 60, tell)
    setGoing(null)
    if (state) arrive(state)
  }
  const putBack = () => {
    const kept = mine()
    if (!kept) return
    setFinished(kept.finished)
    letGo()
    change({ endless: [], speed: 1 })
    arrive(kept.state ?? freshState())
  }

  if (!open)
    return (
      <button className="cheats-open" onClick={() => change({ open: true })}>
        Cheats
      </button>
    )
  const over = stage === 'ending'
  const busy = !!going
  return (
    <aside
      className="cheats"
      aria-label="Cheats"
      onKeyDown={(event) => event.stopPropagation()}
      aria-busy={busy}
    >
      <header>
        <b>Cheats</b>
        <span>{minutes} min in</span>
        <button onClick={() => change({ open: false })} aria-label="Close">
          ×
        </button>
      </header>

      {before && (
        <section>
          <p>
            Your own game is safe
            {before.state && `, ${Math.floor(before.state.playedFor / 60)} min in`}.
          </p>
          <div className="cheats-row">
            <button disabled={busy} onClick={putBack}>
              Go back to it
            </button>
            <button
              disabled={busy}
              onClick={() => {
                if (!sure) return setSure(true)
                letGo()
                setBefore(null)
                setSure(false)
              }}
            >
              {sure ? 'Delete it for good?' : 'Delete it'}
            </button>
          </div>
        </section>
      )}
      <h3>Skip to</h3>
      <ul>
        {PLACES.map((place) => (
          <li key={place.title}>
            <button disabled={busy} onClick={() => cheat(() => void skipTo(place))}>
              {place.title}
              {going?.title === place.title && <i>{going.minutes} min</i>}
            </button>
          </li>
        ))}
      </ul>
      {failed && <p role="alert">{failed}</p>}

      <h3>Never runs out</h3>
      <div className="cheats-row">
        {PURSES.map(([purse, name]) => (
          <button
            key={purse}
            aria-pressed={endless.includes(purse)}
            onClick={() =>
              cheat(() =>
                change({
                  endless: endless.includes(purse)
                    ? endless.filter((one) => one !== purse)
                    : [...endless, purse],
                })
              )
            }
          >
            {name}
          </button>
        ))}
      </div>

      <h3>Speed</h3>
      <div className="cheats-row">
        {SPEEDS.map((times) => (
          <button
            key={times}
            aria-pressed={speed === times}
            onClick={() => cheat(() => change({ speed: times }))}
          >
            {times}×
          </button>
        ))}
      </div>

      <h3>Play on for me</h3>
      <div className="cheats-row">
        {MINUTES.map((many) => (
          <button key={many} disabled={busy || over} onClick={() => cheat(() => void skipOn(many))}>
            {many} min
          </button>
        ))}
      </div>

      <h3>Give me</h3>
      <div className="cheats-row">
        <button disabled={over} onClick={() => cheat(() => act(buyEverything))}>
          Every upgrade on sale
        </button>
        <button disabled={over} onClick={() => cheat(() => act(trainEverybody))}>
          Friends at level 10
        </button>
      </div>

      <label>
        <input
          type="checkbox"
          checked={runner.finished}
          disabled={busy || over}
          onChange={({ target }) =>
            cheat(() => {
              setFinished(target.checked)
              arrive(game.state)
            })
          }
        />
        Seen the ending before
      </label>

      <small>` opens and closes this. It’s only on localhost.</small>
    </aside>
  )
}

const AtHome = () => (HOME.includes(location.hostname) ? <Cheats /> : null)
export default AtHome

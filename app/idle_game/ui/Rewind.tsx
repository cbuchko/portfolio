import { useEffect, useRef, useState } from 'react'
import { sound } from '../fx/sound'
import { clock } from '../game/numbers'
import { GOING } from '../game/story'
import { UPGRADE, UPGRADES } from '../game/upgrades'
import { useFrame, useGame, useRunner } from './runner'

/** Seconds, from the last moment of it back to the first. */
const TAKES = 29
const LOOK_EVERY = 0.1

/** Slow to start with, quick through the middle, and slow again for the bits he remembers. */
const partOf = (gone: number) => {
  const half = (one: number) => 1.6 * one ** 2 + 0.2 * one
  return gone < 0.5 ? half(gone) : 1 - half(1 - gone)
}

/**
 * The end of it. Time goes the other way, and nobody has to do anything: the camera goes back in,
 * everything that was ever bought gets un-bought, and it stops where it started. Then it's a new
 * game, and what's on the screen is the start of it.
 */
export const Rewind = () => {
  const { game, draw, startOver } = useRunner()
  const dial = useRef<HTMLSpanElement>(null)
  const time = useRef({ at: 0, look: 0, line: 0, scroll: -1, over: false })
  // Every moment something changed, last first. They all get the same go, however far apart they were.
  const [moments] = useState(() => {
    const { done, first, finishedIn } = game.state
    const all = new Set([...Object.values(done), ...Object.values(first)])
    return [finishedIn, ...[...all].filter((at) => at < finishedIn).sort((a, b) => b - a), 0]
  })
  useEffect(() => sound.rewind(), [])

  useFrame((dt) => {
    const { current: t } = time
    if (t.over) return
    t.at += dt
    t.look -= dt
    const gone = Math.min(1, t.at / TAKES)
    const place = partOf(gone) * (moments.length - 1)
    const step = Math.min(moments.length - 2, Math.floor(place))
    const now = moments[step] + (moments[step + 1] - moments[step]) * (place - step)
    if (dial.current) dial.current.textContent = clock(now)

    const line = GOING[t.line]
    if (line && gone >= line[0]) {
      t.line += 1
      game.cryOut(line[1], line[2])
      t.look = 0
    }
    if (t.look <= 0) {
      t.look = LOOK_EVERY
      game.lookBack(now)
      draw()
    }

    // Once the page is all there is to see, it winds itself back up to the top.
    const site = document.querySelector('.pc .site')
    if (site && !game.zoom()) {
      if (t.scroll < 0) t.scroll = Math.min(2600, (site.scrollHeight - site.clientHeight) * 0.6)
      t.scroll = Math.max(0, t.scroll - dt * (40 + t.scroll * 0.55))
      site.scrollTop = t.scroll
    }
    if (gone < 1) return
    t.over = true
    startOver()
  })

  return (
    <p className="rewind" aria-hidden>
      <svg viewBox="0 0 30 20" width="30" height="20">
        <path d="M14 1v18L1 10zM29 1v18L16 10z" fill="currentColor" />
      </svg>
      <span ref={dial} />
    </p>
  )
}

const SHOWN = 14

/** Everything on the list that's been bought, coming off it again from the top. */
export const Unbought = () => {
  const { game } = useRunner()
  const [bought] = useState(() => {
    const { done, first } = game.state
    return UPGRADES.map(({ id }) => [id, first[id] ?? done[id]] as const)
      .filter(([, at]) => at !== undefined)
      .sort(([, a], [, b]) => b - a)
  })
  const next = useGame(({ visiting }) => bought.findIndex(([, at]) => at <= visiting))
  if (next < 0) return null
  return (
    <ul className="rows unbought">
      {bought.slice(next, next + SHOWN).map(([id, at]) => (
        <li key={id}>
          <b>{UPGRADE[id].title}</b>
          <small>{clock(at)}</small>
        </li>
      ))}
    </ul>
  )
}

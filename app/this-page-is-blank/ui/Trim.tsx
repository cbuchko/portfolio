import { useRef, type CSSProperties } from 'react'
import { full } from '../game/numbers'
import { TENTH } from '../game/engine'
import { useGame, useGameEvent } from './runner'

/** Everything that's been put on the button. None of it's ever in the way of pressing it. */

const RINGS = 5
/** There's only so much edge to go round. */
const BULBS = 32
/** Milliseconds between a press and the echo of it. */
const ECHOES = 110

/** One goes out from the button every time it's pressed, and another one after it if there's an echo. */
const Rings = () => {
  const echo = useGame((game) => game.shows('echo'))
  const rings = useRef<HTMLSpanElement>(null)
  const next = useRef(0)
  useGameEvent((event) => {
    const all = rings.current?.children
    if (event.type !== 'click' || !event.byHand || !all) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const box = rings.current!.getBoundingClientRect()
    if (!box.width) return
    for (let at = 0; at < (echo ? 2 : 1); at++) {
      const goes = event.tenth ? 46 : 26
      all[next.current++ % RINGS].animate(
        [
          { transform: 'none', opacity: at ? 0.4 : 0.8 },
          {
            transform: `scale(${1 + (goes * 2) / box.width}, ${1 + (goes * 2) / box.height})`,
            opacity: 0,
          },
        ],
        { duration: 520, delay: at * ECHOES, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }
      )
    }
  })
  return (
    <span className="rings" ref={rings}>
      {Array.from({ length: RINGS }, (_, at) => (
        <i key={at} />
      ))}
    </span>
  )
}

/** All the way round it, however many there are. Every other one takes a turn. */
const Bulbs = () => {
  const many = useGame((game) => Math.min(BULBS, game.many('bulb')))
  if (!many) return null
  return (
    <span className="bulbs">
      {[0, 1].map((turn) => (
        <span key={turn}>
          {Array.from({ length: Math.ceil((many - turn) / 2) }, (_, at) => (
            <i key={at} style={{ '--at': `${((at * 2 + turn) / many) * 100}%` } as CSSProperties} />
          ))}
        </span>
      ))}
    </span>
  )
}

/** How many presses there've been, and how many more there are till the big one. */
const Card = () => {
  const counted = useGame((game) => game.shows('odometer'))
  const stamped = useGame((game) => game.shows('tenth'))
  const clicks = useGame((game) => Math.floor(game.then(game.state.clicks)))
  if (!counted && !stamped) return null
  const stamps = clicks % TENTH
  return (
    <span className="tally">
      {counted && <b>{full(clicks).padStart(5, '0')}</b>}
      {stamped && (
        <span className="stamps">
          {Array.from({ length: TENTH }, (_, at) => (
            <i key={at} data-in={at < stamps || undefined} />
          ))}
        </span>
      )}
    </span>
  )
}

const Post = () => (
  <>
    <path d="M9 13h6v43H9z" fill="#c9a03c" />
    <path d="M9 13h2v43H9z" fill="#f3d98a" />
    <path d="M3 60c0-4 4-6 9-6s9 2 9 6z" fill="#a37c22" />
    <circle cx="12" cy="9" r="6" fill="#e2bb55" />
    <circle cx="10" cy="7" r="2" fill="#fff3c9" />
  </>
)
/** Two posts and a bit of rope, down one side. */
const Rope = ({ side }: { side: 'left' | 'right' }) => (
  <svg className="rope" data-side={side} viewBox="0 0 84 62">
    <path d="M14 18c8 30 48 30 56 0" fill="none" stroke="#6d0f1f" strokeWidth="8" />
    <path d="M14 16c8 30 48 30 56 0" fill="none" stroke="#b5213a" strokeWidth="6" />
    <Post />
    <g transform="translate(60)">
      <Post />
    </g>
  </svg>
)

export const Trim = ({ main }: { main?: boolean }) => {
  const rings = useGame((game) => game.shows('ripples') || game.shows('echo'))
  const roped = useGame((game) => game.shows('velvet'))
  return (
    <span className="trim" aria-hidden>
      {rings && <Rings />}
      <Bulbs />
      {main && <Card />}
      {main && roped && (
        <>
          <Rope side="left" />
          <Rope side="right" />
        </>
      )}
    </span>
  )
}

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { sound } from '../fx/sound'
import { clock } from '../game/numbers'
import { finish } from '../game/save'
import { GOING } from '../game/story'
import { UPGRADE, UPGRADES } from '../game/upgrades'
import { useFrame, useGame, useRunner } from './runner'
import { LAST_FEW, Sign } from './Site'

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
 * everything that was ever bought gets un-bought, and it stops where it started.
 */
export const Rewind = () => {
  const { game, draw } = useRunner()
  const [over, setOver] = useState(false)
  const dial = useRef<HTMLSpanElement>(null)
  const time = useRef({ at: 0, look: 0, line: 0, scroll: -1, over: false })
  // Every moment something changed, last first. They all get the same go, however far apart they were.
  const [moments] = useState(() => {
    const { done, first, finishedIn } = game.state
    const all = new Set([...Object.values(done), ...Object.values(first)])
    return [finishedIn, ...[...all].filter((at) => at < finishedIn).sort((a, b) => b - a), 0]
  })
  useEffect(() => {
    finish()
    sound.rewind()
  }, [])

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
    setOver(true)
  })
  if (over) return <Finale />

  return (
    <p className="rewind" aria-hidden>
      <svg viewBox="0 0 30 20" width="30" height="20">
        <path d="M14 1v18L1 10zM29 1v18L16 10z" fill="currentColor" />
      </svg>
      <span ref={dial} />
    </p>
  )
}

/** Where one bit of text has to go, and how small, to be sitting exactly on top of another. */
const onto = (one: HTMLElement, other: Element) => {
  const from = one.getBoundingClientRect()
  const to = other.getBoundingClientRect()
  const size = (element: Element) => parseFloat(getComputedStyle(element).fontSize)
  const scale = size(other) / size(one)
  // They might not have the same room between the lines, so it goes by the middles.
  const down = to.top + to.height / 2 - from.top - (from.height * scale) / 2
  return `translate(${to.left - from.left}px, ${down}px) scale(${scale})`
}
const quickly = () => matchMedia('(prefers-reduced-motion: reduce)').matches

type Step = 'count' | 'nobody' | 'sign' | 'clear' | 'again' | 'settle'
/** Seconds: getting to the middle, then between the first two of them, then between the last two. */
const ARRIVES = 2.1
const FIRST = 0.34
const LAST = 1.45
const CLEARS = 4.2
/** When each of the last visitors goes. */
const LEAVE_AT = Array.from({ length: LAST_FEW }).reduce<number[]>(
  (all, _, at) => [
    ...all,
    (all.at(-1) ?? ARRIVES) + (at ? FIRST + (LAST - FIRST) * (at / (LAST_FEW - 1)) ** 2 : 0),
  ],
  []
)
const ZERO = LEAVE_AT[LAST_FEW - 1]
const STEPS: [at: number, step: Step][] = [
  [ZERO, 'nobody'],
  [ZERO + 3.4, 'sign'],
  [ZERO + 6.4, 'clear'],
  [ZERO + 6.4 + CLEARS + 1.8, 'again'],
]

/**
 * The end. The last visitors go one at a time, and then the page says what it said to begin with,
 * only this time there's all of it. Then it goes back to its place, and that's the start of the game.
 */
const Finale = () => {
  const { game, draw, startOver } = useRunner()
  const [step, setStep] = useState<Step>('count')
  const [left, setLeft] = useState(LAST_FEW)
  const count = useRef<HTMLParagraphElement>(null)
  const number = useRef<HTMLElement>(null)
  const sign = useRef<HTMLDivElement>(null)
  const time = useRef({ at: 0, left: LAST_FEW, step: 0 })

  useLayoutEffect(() => {
    const there = document.querySelector('.pc .site .count')
    const { current: line } = count
    if (line && there)
      line.animate([{ transform: onto(line, there) }, { transform: 'none' }], {
        duration: quickly() ? 1 : 1900,
        easing: 'cubic-bezier(.6, 0, .15, 1)',
      })
    game.lookBack(0)
    draw()
  }, [game, draw])

  useFrame((dt) => {
    const { current: t } = time
    t.at += dt
    if (t.left && t.at >= LEAVE_AT[LAST_FEW - t.left]) {
      t.left -= 1
      setLeft(t.left)
      if (t.left) sound.tick(t.left)
      else sound.nobody()
      const big = t.left ? 1.18 + (LAST_FEW - t.left) * 0.025 : 1.9
      if (!quickly())
        number.current?.animate([{ transform: `scale(${big})` }, { transform: 'none' }], {
          duration: t.left ? 420 : 1500,
          easing: 'cubic-bezier(.1, .7, .2, 1)',
        })
    }
    const next = STEPS[t.step]
    if (!next || t.at < next[0]) return
    t.step += 1
    setStep(next[1])
    if (next[1] === 'clear') sound.theEnd(CLEARS)
  })

  const again = () => {
    const there = document.querySelector('.pc .site .sign')
    const line = sign.current?.querySelector('p')
    if (step !== 'again') return
    setStep('settle')
    if (!line || !there) return startOver()
    line
      .animate([{ transform: 'none' }, { transform: onto(line, there) }], {
        duration: quickly() ? 1 : 1700,
        easing: 'cubic-bezier(.65, 0, .15, 1)',
        fill: 'forwards',
      })
      .finished.then(startOver, startOver)
  }

  const signed = step !== 'count' && step !== 'nobody'
  return (
    <div className="finale" data-step={step} role="status">
      <p className="finale-count" ref={count} data-gone={signed || undefined}>
        You are visitor number <b ref={number}>{left}</b>
      </p>
      {signed && (
        <div className="finale-sign" ref={sign}>
          <Sign />
        </div>
      )}
      {(step === 'again' || step === 'settle') && (
        <button autoFocus onClick={again}>
          Play again
        </button>
      )}
    </div>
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

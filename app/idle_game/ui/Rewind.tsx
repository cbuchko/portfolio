import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { sound } from '../fx/sound'
import { clock, full } from '../game/numbers'
import { finish } from '../game/save'
import { GOING } from '../game/story'
import { UPGRADE, UPGRADES } from '../game/upgrades'
import { useFrame, useGame, useRunner } from './runner'
import { LAST_FEW, Sign } from './Site'

/** Seconds, from the last moment of it back to the first. */
const TAKES = 32
const LOOK_EVERY = 0.1
/** How long before it gets there the counter leaves the page, so it's in the middle well before ten. */
const LEAVES = 4.6
/** And how long before that the page is back at the top. */
const TOP_BY = 1.5
/** He's off a moment before it goes, because on a phone he's standing in front of it. */
const HUSH = 0.8
/** Seconds the counter takes to get to the middle. */
const GLIDES = 2.8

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
  const [hushed, setHushed] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const dial = useRef<HTMLSpanElement>(null)
  const time = useRef({ at: 0, look: 0, line: 0, from: -1, far: 0, over: false })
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

    // Once the page is all there is to see, it goes for one last look down it and comes back up.
    const site = document.querySelector('.pc .site')
    if (site && !game.zoom()) {
      if (t.from < 0) t.from = t.at
      const part = Math.min(1, (t.at - t.from) / (TAKES - LEAVES - TOP_BY - t.from))
      const far = Math.min(1700, (site.scrollHeight - site.clientHeight) * 0.6)
      // The page gets shorter as it goes, and that shouldn't be felt.
      t.far += (far - t.far) * Math.min(1, dt * 2)
      site.scrollTop = t.far * Math.sin(Math.PI * part) ** 2
    }
    if (t.at > TAKES - LEAVES - HUSH && !hushed) setHushed(true)
    if (t.at > TAKES - LEAVES && !leaving) setLeaving(true)
    if (gone < 1) return
    t.over = true
    game.lookBack(0)
    draw()
  })

  return (
    <>
      <p className="rewind" data-gone={hushed || undefined} aria-hidden>
        <svg viewBox="0 0 30 20" width="30" height="20">
          <path d="M14 1v18L1 10zM29 1v18L16 10z" fill="currentColor" />
        </svg>
        <span ref={dial} />
      </p>
      {/* It goes over the list as well. By the end there isn't one. */}
      {leaving && createPortal(<Finale />, document.querySelector('.pc')!)}
    </>
  )
}

/** Where one bit of text has to go, and how small, to be sitting exactly on top of another. */
const onto = (one: HTMLElement, other: Element) => {
  const from = one.getBoundingClientRect()
  // It goes by the words, because whatever they're in might be a lot wider.
  const words = document.createRange()
  words.selectNodeContents(other)
  const to = words.getBoundingClientRect()
  const size = (element: Element) => parseFloat(getComputedStyle(element).fontSize)
  const scale = size(other) / size(one)
  // They might not have the same room between the lines, so it goes by the middles.
  const down = to.top + to.height / 2 - from.top - (from.height * scale) / 2
  return `translate(${to.left - from.left}px, ${down}px) scale(${scale})`
}
const quickly = () => matchMedia('(prefers-reduced-motion: reduce)').matches

type Step = 'count' | 'nobody' | 'sign' | 'clear' | 'again' | 'settle'
/** Seconds: getting down to ten, then between the first two of them, then between the last two. */
const ARRIVES = LEAVES + 0.75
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

/** Everybody who's left on the way down to the last few, a bit slower the nearer it gets. */
const passing = (from: number, at: number) => {
  const part = Math.min(1, at / LEAVES)
  return Math.round(LAST_FEW * (from / LAST_FEW) ** ((1 - part) ** 1.5))
}

/**
 * The end. The counter comes off the page while it's still going down, and everything else fades out
 * from behind it. The last visitors go one at a time, and then the page says what it said to begin
 * with, only this time there's all of it. Then it goes back to its place, and that's the start.
 */
const Finale = () => {
  const { game, startOver } = useRunner()
  const [step, setStep] = useState<Step>('count')
  const count = useRef<HTMLParagraphElement>(null)
  const number = useRef<HTMLElement>(null)
  const sign = useRef<HTMLDivElement>(null)
  const time = useRef({
    at: 0,
    left: LAST_FEW,
    step: 0,
    from: LAST_FEW,
    shown: -1,
    was: 0,
    wide: 0,
  })

  useLayoutEffect(() => {
    const there = document.querySelector('.pc .site .count')
    const { current: line } = count
    const { current: t } = time
    t.from = Math.max(LAST_FEW, Math.floor(game.then(game.state.lifetime)))
    if (!line || !number.current) return
    // It starts out saying exactly what the one on the page says, in exactly the same place.
    number.current.textContent = full(t.from)
    t.shown = t.from
    t.was = t.wide = line.offsetWidth
    if (!there) return
    const glide = line.animate([{ transform: onto(line, there) }, { transform: 'none' }], {
      duration: quickly() ? 1 : GLIDES * 1000,
      easing: 'cubic-bezier(.62, 0, .2, 1)',
    })
    // If this gets set up twice, the second one mustn't measure it halfway through the first.
    return () => glide.cancel()
  }, [game])

  useFrame((dt) => {
    const { current: t } = time
    t.at += Math.min(dt, 0.1)
    if (t.left && t.at >= LEAVE_AT[LAST_FEW - t.left]) {
      t.left -= 1
      if (t.left) sound.tick(t.left)
      else sound.nobody()
      const big = t.left ? 1.18 + (LAST_FEW - t.left) * 0.025 : 1.9
      if (!quickly())
        number.current?.animate([{ transform: `scale(${big})` }, { transform: 'none' }], {
          duration: t.left ? 420 : 1500,
          easing: 'cubic-bezier(.1, .7, .2, 1)',
        })
    }
    const { current: line } = count
    const now = t.at < LEAVES ? passing(t.from, t.at) : t.left
    if (line && number.current) {
      if (now !== t.shown) {
        const digits = full(now)
        const shorter = digits.length !== full(t.shown).length
        t.shown = now
        number.current.textContent = digits
        if (shorter) t.wide = line.offsetWidth
      }
      // It's kept in the middle, and losing a digit would knock it sideways, so it leans over instead.
      t.was += (t.wide - t.was) * (1 - Math.exp(-dt * 7))
      line.style.setProperty('--lean', `${((t.wide - t.was) / 2).toFixed(2)}px`)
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
        You are visitor number <b ref={number} />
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

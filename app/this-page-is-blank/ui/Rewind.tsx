import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { sound } from '../fx/sound'
import { makeTimewarp, type Timewarp } from '../fx/timewarp'
import { clock, short } from '../game/numbers'
import { finish } from '../game/save'
import { GOING } from '../game/story'
import { UPGRADE, UPGRADES } from '../game/upgrades'
import { useFrame, useGame, useRunner } from './runner'
import { Sign } from './Site'

/** Seconds, from the last moment of it back to before anything was bought. */
const TAKES = 32
const LOOK_EVERY = 0.1

/** Slow to start with, quick through the middle, and slow again for the bits he remembers. */
const partOf = (gone: number) => {
  const half = (one: number) => 1.6 * one ** 2 + 0.2 * one
  return gone < 0.5 ? half(gone) : 1 - half(1 - gone)
}
/** How quickly that's going, where 1 is as quick as it gets. */
const speedOf = (gone: number) => Math.max(0, 1 - Math.abs(gone - 0.46) * 1.75)

/** The last visitors go one at a time. This is how many, and how long everybody before them takes. */
const LAST_FEW = 10
const THINS_OUT = 1.9
/** Seconds between the first two of them, and between the last two. */
const FIRST = 0.36
const LAST = 1.4
/** When each of them goes, after that. */
const LEAVE_AT = Array.from({ length: LAST_FEW }).reduce<number[]>(
  (all, _, at) => [
    ...all,
    (all.at(-1) ?? THINS_OUT) + 0.1 + (FIRST + (LAST - FIRST) * (at / (LAST_FEW - 1)) ** 2),
  ],
  []
)
const quickly = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Its hands go round the wrong way, and that's all it does. */
const Dial = ({ words, hands }: { words: RefObject<HTMLSpanElement | null>; hands: string }) => (
  <>
    <svg viewBox="0 0 24 24" width="24" height="24" data-hands={hands}>
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 12V7.500" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" />
      <path d="M12 12V4.500" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" />
    </svg>
    <svg viewBox="0 0 30 20" width="26" height="17">
      <path d="M14 1v18L1 10zM29 1v18L16 10z" fill="currentColor" />
    </svg>
    <span ref={words}>{clock(0)}</span>
  </>
)

/** The glass it all happens on. */
const useWarp = () => {
  const glass = useRef<HTMLCanvasElement>(null)
  const warp = useRef<Timewarp>(null)
  useEffect(() => {
    if (!glass.current || quickly()) return
    const made = makeTimewarp(glass.current)
    warp.current = made
    window.addEventListener('resize', made.fit)
    return () => window.removeEventListener('resize', made.fit)
  }, [])
  return { glass, warp }
}

/**
 * The end of it. Time goes the other way, and nobody has to do anything: the camera goes back in,
 * everything that was ever bought gets un-bought, everybody who ever came leaves, and it doesn't
 * stop where it started.
 */
export const Rewind = () => {
  const { game, draw } = useRunner()
  const [last, setLast] = useState(false)
  const [nobody, setNobody] = useState(false)
  const words = useRef<HTMLSpanElement>(null)
  const { glass, warp } = useWarp()
  const time = useRef({ at: 0, look: 0, line: 0, step: 0, place: '', left: LAST_FEW, from: 0 })
  // Every moment something changed, last first. They all get the same go, however far apart they were.
  const [moments] = useState(() => {
    const { done, first, finishedIn } = game.state
    const all = new Set([...Object.values(done), ...Object.values(first)])
    const back = [...all].filter((at) => at < finishedIn).sort((a, b) => b - a)
    // And then just before the first of them, when there was hardly anybody here.
    return [finishedIn, ...back, Math.max(0.5, (back.at(-1) ?? 1) - 0.5)]
  })
  useEffect(() => {
    finish()
    sound.rewind()
  }, [])

  useFrame((dt) => {
    const { current: t } = time
    if (!t.left) return Infinity
    t.at += Math.min(dt, 0.1)
    t.look -= dt
    const gone = Math.min(1, t.at / TAKES)
    if (gone < 1) {
      const place = partOf(gone) * (moments.length - 1)
      const step = Math.min(moments.length - 2, Math.floor(place))
      const now = moments[step] + (moments[step + 1] - moments[step]) * (place - step)
      if (words.current) words.current.textContent = clock(now)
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
        if (step !== t.step) {
          const visits = game.then(game.state.lifetime) * 0.04
          if (visits > 1) warp.current?.undo(`−${short(visits)}`)
          sound.unbuy(gone)
          t.step = step
        }
        // Somewhere else, or some other website. It takes a moment to come through properly.
        const { page, hero } = game.care()
        const where = [Math.round(game.zoom() * 8), page, hero].join()
        if (t.place && where !== t.place) {
          warp.current?.jump()
          if (!quickly())
            document.querySelector('.pc .view')?.animate(
              ['0 0', '-14px 0', '9px 0', '-5px 0', '0 0'].map((translate) => ({
                translate,
                easing: 'steps(1)',
              })),
              230
            )
        }
        t.place = where
      }
      const button = document.querySelector('.pc .site .refresh')?.getBoundingClientRect()
      const box = glass.current?.getBoundingClientRect()
      const at =
        button?.width && box?.width && game.zoom() < 0.02
          ? [
              (button.x + button.width / 2 - box.x) / box.width,
              (button.y + button.height / 2 - box.y) / box.height,
            ]
          : [0.5, 0.45]
      warp.current?.draw(dt, speedOf(gone), at[0], at[1], false)
      return
    }

    // There's nothing on the page now but who's been. They all go too, and it's them that count it down.
    const rest = t.at - TAKES
    if (!last) {
      setLast(true)
      t.from = Math.max(LAST_FEW, Math.floor(game.then(game.state.lifetime)))
    }
    warp.current?.draw(dt, 0, 0.5, 0.5, true)
    if (rest < THINS_OUT) {
      const part = rest / THINS_OUT
      game.goHome(Math.round(LAST_FEW * (t.from / LAST_FEW) ** ((1 - part) ** 1.5)))
    } else {
      game.goHome(t.left)
      if (rest >= LEAVE_AT[LAST_FEW - t.left]) {
        t.left -= 1
        game.goHome(t.left)
        if (t.left) sound.tick(t.left)
        else sound.nobody()
        if (t.left && !quickly())
          document
            .querySelector('.pc .site .count b')
            ?.animate([{ scale: 1.5 + (LAST_FEW - t.left) * 0.09 }, { scale: 1 }], {
              duration: 460,
              easing: 'cubic-bezier(.1, .7, .2, 1)',
            })
      }
    }
    if (words.current) words.current.textContent = clock(Math.min(moments.at(-1)!, game.visitors))
    if (t.left) return
    game.lookBack(0)
    draw()
    setNobody(true)
  })

  return (
    <>
      <canvas className="timewarp" ref={glass} aria-hidden />
      <p className="rewind" data-last={last || undefined} aria-hidden>
        <Dial words={words} hands={last ? 'slow' : 'quick'} />
      </p>
      {/* It goes over the list as well. By the end there isn't one. */}
      {nobody && createPortal(<Before />, document.querySelector('.pc')!)}
    </>
  )
}

// ————————————————————————————————————————————————— before any of it

/** Seconds it takes to come off, the same as in `boss.css`, and how often it goes back and forth. */
const CLEARS = 9
const RUBS_EVERY = 0.34
/** How long ago somebody did it, in seconds. That was a good while before anybody turned up. */
const LONG_AGO = 11.4 * 365 * 86400

type Shot = { at: number; lasts: number; to: 'page' | 'word' | 'all' }
/** Where the camera goes: right into the word, back until there's all of it, and then home. */
const shotsFor = (cleans: boolean): Shot[] => {
  const cleaned = 1 + 2.6 + (cleans ? CLEARS + 1.7 : 0.6)
  return [
    { at: 1, lasts: 2.6, to: 'word' },
    { at: cleaned, lasts: 2.4, to: 'all' },
    { at: cleaned + 2.4 + 2.8, lasts: 2.3, to: 'page' },
  ]
}
const smooth = (part: number) => part * part * part * (part * (part * 6 - 15) + 10)

const LONGER: [seconds: number, name: string][] = [
  [365 * 86400, 'year'],
  [30.4 * 86400, 'month'],
  [86400, 'day'],
]
/** How long before the beginning something was. */
const before = (seconds: number) => {
  for (const [long, name] of LONGER)
    if (seconds >= long) {
      const many = Math.floor(seconds / long)
      return `−${many} ${name}${many > 1 ? 's' : ''}`
    }
  return `−${clock(seconds)}`
}

type Box = { x: number; y: number; wide: number; tall: number }
type Page = { sign: Box; word: Box; button: Box; size: string; near: number; all: number }

/**
 * There's one thing left on the page that somebody did, and they did it before we got here, so it
 * keeps going until that's not been done either. It's the same page the whole time, with a camera on
 * it, and it's drawn as big as it's ever going to be so that it's sharp when it gets there.
 */
const Before = () => {
  const { startOver, finished } = useRunner()
  const [page, setPage] = useState<Page | null>(null)
  const [clearing, setClearing] = useState(false)
  const [calm, setCalm] = useState(finished)
  const root = useRef<HTMLDivElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const words = useRef<HTMLSpanElement>(null)
  const { glass, warp } = useWarp()
  const [shots] = useState(() => shotsFor(!finished))
  const time = useRef({ at: 0, rubs: 0, over: false })

  /** Where everything is on the real one, once it's settled down. */
  const measure = () => {
    const over = root.current?.getBoundingClientRect()
    const sign = document.querySelector('.pc .site .sign')
    const button = document.querySelector('.pc .site .refresh')
    if (!over || !sign || !button) return startOver()
    const boxOf = ({ left, top, width, height }: DOMRect): Box => ({
      x: left - over.left,
      y: top - over.top,
      wide: width,
      tall: height,
    })
    const text = document.createRange()
    text.selectNodeContents(sign)
    const whole = boxOf(text.getBoundingClientRect())
    const worn = sign.querySelector('.worn')
    const word = worn ? boxOf(worn.getBoundingClientRect()) : whole
    const fits = (box: Box, part: number) => (over.width * part) / box.wide
    setPage({
      sign: { ...boxOf(sign.getBoundingClientRect()), wide: whole.wide + 4 },
      word,
      button: boxOf(button.getBoundingClientRect()),
      size: getComputedStyle(sign).fontSize,
      near: Math.min(7, Math.max(1.2, fits(word, worn ? 0.74 : 0.86))),
      all: Math.min(4.5, Math.max(1, fits(whole, 0.86))),
    })
  }

  useFrame((dt) => {
    const { current: t } = time
    if (t.over) return Infinity
    if (!page) return measure()
    if (!root.current || !paper.current) return
    t.at += Math.min(dt, 0.05)
    const { sign, word, near, all } = page
    const [wide, tall] = [root.current.offsetWidth, root.current.offsetHeight]
    const middle = { x: word.x + word.wide / 2, y: word.y + word.tall / 2 }
    /** How big it is from there, and where the middle of the word is on the screen. */
    const from = {
      page: { big: 1, ...middle },
      word: { big: near, x: wide / 2, y: tall * 0.46 },
      all: {
        big: all,
        x: wide / 2 - (sign.x + sign.wide / 2 - middle.x) * all,
        y: tall * 0.46,
      },
    }
    let now = from.page
    for (const { at, lasts, to } of shots) {
      if (t.at < at) break
      const part = quickly() ? 1 : smooth(Math.min(1, (t.at - at) / lasts))
      const there = from[to]
      now = {
        big: now.big * (there.big / now.big) ** part,
        x: now.x + (there.x - now.x) * part,
        y: now.y + (there.y - now.y) * part,
      }
    }
    const [x, y] = [now.x - middle.x * now.big, now.y - middle.y * now.big]
    paper.current.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${(now.big / near).toFixed(5)})`

    const starts = shots[0].at + shots[0].lasts - 0.4
    const since = t.at - starts
    if (!finished && since > 0) {
      if (!clearing) {
        setClearing(true)
        sound.theEnd(CLEARS)
      }
      const part = Math.min(1, since / CLEARS)
      if (words.current) words.current.textContent = before(LONG_AGO ** (part ** 0.8))
      if (part < 0.94 && since / RUBS_EVERY >= t.rubs) {
        t.rubs += 1
        sound.rub(t.rubs)
      }
      // It gets quicker the further back it is, and then it's just quiet.
      const speed = Math.sin(Math.min(1, part) * Math.PI) * 0.9
      warp.current?.draw(dt, part < 1 ? speed : 0, now.x / wide, now.y / tall, true)
      if (part === 1 && !calm) setCalm(true)
    }
    const { at, lasts } = shots[2]
    if (t.at < at + lasts + 0.15) return
    t.over = true
    startOver()
  })

  return (
    <div
      className="before"
      ref={root}
      data-here={page ? '' : undefined}
      data-clearing={clearing || undefined}
      role="status"
    >
      <div className="before-page" ref={paper}>
        {page && (
          <>
            <Printed box={page.sign} near={page.near}>
              <div style={{ fontSize: page.size }}>
                <Sign cleans={!finished} />
              </div>
            </Printed>
            <Printed box={page.button} near={page.near}>
              <span className="refresh">Refresh</span>
            </Printed>
          </>
        )}
      </div>
      <canvas className="timewarp" ref={glass} aria-hidden />
      <p className="rewind" data-gone={calm || undefined} aria-hidden>
        <Dial words={words} hands={clearing ? 'quick' : 'slow'} />
      </p>
    </div>
  )
}
/** Something off the page, in its own place, as big as it is from nearest to. */
const Printed = ({ box, near, children }: { box: Box; near: number; children: ReactNode }) => (
  <div className="before-printed" style={{ left: box.x * near, top: box.y * near }}>
    <div style={{ zoom: near, width: box.wide }}>{children}</div>
  </div>
)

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

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { sound } from '../fx/sound'
import { makeTimewarp, type Timewarp } from '../fx/timewarp'
import { TURNS } from '../game/jobs/boss'
import { clock } from '../game/numbers'
import { finish } from '../game/save'
import { HE_SPOKE_AT, MEETS, WONDERS } from '../game/story'
import { UPGRADE } from '../game/upgrades'
import { useFrame, useRunner, write } from './runner'
import { Sign } from './Site'

/** Seconds, from the last moment of it back to before anything was bought. */
const TAKES = 52
const LOOK_EVERY = 0.1

/** Slow to start with, quicker through the middle, and slow again for the beginning. */
const partOf = (gone: number) => {
  const half = (one: number) => 1.3 * one ** 2 + 0.35 * one
  return gone < 0.5 ? half(gone) : 1 - half(1 - gone)
}
/** How much of a rush it's all in. It's never so much that what's going can't be seen. */
const speedOf = (gone: number) => Math.max(0, 0.72 - Math.abs(gone - 0.46) * 1.2)
/** Seconds between flashes, at the least. */
const FLASHES = 0.6

/**
 * Him turning into what he is, the other way round. Everything else waits for it. Each of these is
 * how far into it we are, and how long after he got his crown that was: up close, then coming apart,
 * then a moment to see who it is, and then down out of sight.
 */
const TURNS_BACK = [
  [0, TURNS[1] + 1.2],
  [1.2, TURNS[1]],
  [5.8, TURNS[0]],
  [7.2, 3.1],
  [9, 0],
] as const
const BACK_IN = TURNS_BACK.at(-1)![0]
const APART = TURNS_BACK[2][0] - TURNS_BACK[1][0]
const sinceCrown = (at: number) => {
  const next = Math.max(
    1,
    TURNS_BACK.findIndex(([when]) => when >= at)
  )
  const [[from, was], [to, is]] = [TURNS_BACK[next - 1], TURNS_BACK[next]]
  return was + ((is - was) * (at - from)) / (to - from)
}
/** When it catches, in the same seconds, and how much of him's left each time. */
const CATCHES = [0.62, 0.42, 0.2].map((left) => [TURNS_BACK[1][0] + (1 - left) * APART, left])

/** The last visitors go one at a time. This is how many, and how long everybody before them takes. */
const LAST_FEW = 10
const THINS_OUT = 2.4
/** Seconds between the first two of them, and between the last two. */
const FIRST = 0.5
const LAST = 1.6
/** When each of them goes, after that. */
const LEAVE_AT = Array.from({ length: LAST_FEW }).reduce<number[]>(
  (all, _, at) => [
    ...all,
    (all.at(-1) ?? THINS_OUT) + FIRST + (LAST - FIRST) * (at / (LAST_FEW - 1)) ** 2,
  ],
  []
)
/** Then there's nobody, and that's left there for a moment, and then that's gone too. */
const NOBODY = LEAVE_AT[LAST_FEW - 1]
const LIFTS = NOBODY + 1.6
const GONE = LIFTS + 1.1
const quickly = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const shake = (by: number, lasts: number) => {
  if (quickly()) return
  document.querySelector('.pc .view')?.animate(
    [0, -1, 0.65, -0.35, 0.15, 0].map((part, at) => ({
      translate: `${(part * by).toFixed(1)}px ${(at % 2 ? part * by * 0.5 : 0).toFixed(1)}px`,
    })),
    lasts
  )
}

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

/** How long each thing gets, next to the others. What can be seen going is what's worth watching. */
const worth = (id: string) => {
  const one = UPGRADE[id]
  if (!one) return 0.4
  return one.sets || one.zoom || one.picks || one.opens || one.grows ? 1 : 0.3
}

/**
 * The end of it. Time goes the other way, and nobody has to do anything: the camera goes back in,
 * everything that was ever bought gets un-bought, everybody who ever came leaves, and it doesn't
 * stop where it started.
 */
export const Rewind = () => {
  const { game, draw, finished } = useRunner()
  const [last, setLast] = useState(false)
  const [nobody, setNobody] = useState(false)
  const [cleaning, setCleaning] = useState(false)
  const [calm, setCalm] = useState(false)
  const [turning, setTurning] = useState(false)
  const words = useRef<HTMLSpanElement>(null)
  const glass = useRef<HTMLCanvasElement>(null)
  const warp = useRef<Timewarp>(null)
  const time = useRef({
    at: 0,
    /** How long he's been changing back for. */
    back: 0,
    look: 0,
    step: 0,
    place: '',
    flashed: 0,
    met: false,
    left: LAST_FEW,
    from: 0,
    x: 0.5,
    y: 0.45,
    lifted: false,
    over: false,
  })
  // Every moment something changed, last first, and how far through it each of them is.
  const [{ list: moments, crown, from: turnsAt }] = useState(() => {
    const { done, first, finishedIn } = game.state
    const all = new Map<number, number>()
    for (const [id, at] of [...Object.entries(done), ...Object.entries(first)])
      if (at < finishedIn) all.set(at, Math.max(all.get(at) ?? 0, worth(id)))
    const back = [...all].sort(([a], [b]) => b - a)
    const list = [{ at: finishedIn, by: 0 }]
    let by = 0
    for (const [at, some] of back) list.push({ at, by: (by += some) })
    // And then just before the first of them, when there was hardly anybody here.
    list.push({ at: Math.max(0.5, (back.at(-1)?.[0] ?? 1) - 0.5), by: by + 1 })
    // Everything stops for him when it gets to when he got his crown.
    const crown = list.findIndex(({ at }) => at === done.crown)
    if (crown < 1) return { list, crown, from: 0 }
    const from = Math.min(done.crown + TURNS_BACK[0][1], list[crown - 1].at)
    list.splice(crown, 0, { at: from, by: list[crown].by })
    return { list, crown, from }
  })
  useEffect(() => {
    finish()
    sound.rewind()
  }, [])
  useEffect(() => {
    if (!glass.current || quickly()) return
    const made = makeTimewarp(glass.current)
    warp.current = made
    window.addEventListener('resize', made.fit)
    return () => window.removeEventListener('resize', made.fit)
  }, [])

  /** Where the middle of something is on the glass. It's where everything's going. */
  const aim = (selector: string) => {
    const { current: t } = time
    const one = document.querySelector(selector)?.getBoundingClientRect()
    const box = glass.current?.getBoundingClientRect()
    if (!one?.width || !box?.width) return
    t.x = (one.x + one.width / 2 - box.x) / box.width
    t.y = (one.y + one.height / 2 - box.y) / box.height
  }

  /** He goes back to being who he was before any of it, and it's no nicer than it was the first time. */
  const changeBack = (dt: number) => {
    const { current: t } = time
    const before = t.back
    t.back = Math.min(BACK_IN, t.back + dt)
    const now = Math.min(turnsAt, game.state.done.crown + sinceCrown(t.back))
    game.lookBack(now)
    write(words.current, clock(now))
    const passed = (at: number) => before < at && t.back >= at
    for (const [at, left] of CATCHES)
      if (passed(at - 0.62)) sound.shrinks(left)
      else if (passed(at)) {
        warp.current?.jump()
        shake(6 + left * 16, 380)
      }
    if (passed(TURNS_BACK[1][0])) {
      setTurning(true)
      sound.roar()
    }
    if (passed(TURNS_BACK[2][0])) {
      setTurning(false)
      sound.speaks()
    }
    if (t.look <= 0) {
      t.look = LOOK_EVERY
      draw()
    }
    ;[t.x, t.y] = [0.5, 0.4]
    warp.current?.draw(dt, 0.12, t.x, t.y, false)
  }

  const goBack = (dt: number, gone: number) => {
    const { current: t } = time
    const by = partOf(gone) * moments.at(-1)!.by
    if (crown > 0 && by >= moments[crown].by && t.back < BACK_IN) return changeBack(dt)
    while (t.step < moments.length - 2 && moments[t.step + 1].by <= by) t.step += 1
    const [here, next] = [moments[t.step], moments[t.step + 1]]
    const part = Math.max(0, Math.min(1, (by - here.by) / (next.by - here.by)))
    const now = here.at + (next.at - here.at) * part
    write(words.current, clock(now))
    if (t.look <= 0) {
      t.look = LOOK_EVERY
      game.lookBack(now)
      // He's only got the page to talk on now, the way it was when he'd just seen somebody.
      if (!t.met && !game.shows('box')) {
        t.met = true
        game.cryOut(MEETS)
      }
      if (t.step === moments.length - 2 && game.state.line.text === MEETS) game.cryOut(WONDERS)
      draw()
      // Somewhere else, or some other website. It takes a moment to come through properly.
      const { page, hero } = game.care()
      const where = [Math.round(game.zoom() * 8), page, hero].join()
      if (t.place && where !== t.place && t.at - t.flashed > FLASHES) {
        t.flashed = t.at
        warp.current?.jump()
        shake(12, 260)
      }
      t.place = where
      if (game.zoom() < 0.02) aim('.pc .site .refresh')
    }
    warp.current?.draw(dt, speedOf(gone), t.x, t.y, false)
  }

  /** One fewer. It's worse every time. */
  const leaves = () => {
    const { current: t } = time
    t.left -= 1
    const near = 1 - t.left / LAST_FEW
    game.goHome(t.left)
    // There was only ever the one line on it until he'd seen that there was somebody here.
    if (t.left === HE_SPOKE_AT - 1) {
      game.cryOut('')
      draw()
    }
    aim('.pc .site .count b')
    warp.current?.hit(near ** 1.4)
    shake(near * (t.left ? 7 : 20), t.left ? 260 : 620)
    if (t.left) sound.tick(t.left, LAST_FEW)
    else {
      sound.nobody()
      warp.current?.none()
      game.lookBack(0)
      draw()
    }
    const number = document.querySelector<HTMLElement>('.pc .site .count b')
    if (!number || quickly()) return
    const rests = 1 + near * 1.5
    number.style.scale = String(rests)
    number.animate([{ scale: rests * (t.left ? 1.45 + near * 0.5 : 2.6) }, { scale: rests }], {
      duration: t.left ? 420 : 700,
      easing: 'cubic-bezier(.1, .7, .2, 1)',
    })
  }

  useFrame((dt) => {
    const { current: t } = time
    if (t.over) return Infinity
    const step = Math.min(dt, 0.1)
    const { back } = t
    t.look -= dt
    if (t.at + step < TAKES) {
      goBack(step, (t.at + step) / TAKES)
      // Time only goes on once he's finished.
      if (t.back === back) t.at += step
      return
    }
    t.at += step

    // There's nothing on the page now but who's been. They all go too, and it's them that count it down.
    const rest = t.at - TAKES
    if (!last) {
      setLast(true)
      t.from = Math.max(LAST_FEW, Math.floor(game.then(game.state.lifetime)))
      sound.leaving(THINS_OUT)
    }
    warp.current?.draw(dt, 0, t.x, t.y, true)
    if (rest < THINS_OUT) {
      const part = rest / THINS_OUT
      game.goHome(Math.round(LAST_FEW * (t.from / LAST_FEW) ** ((1 - part) ** 1.5)))
    } else if (!t.left) {
      if (rest > LIFTS && !t.lifted) {
        t.lifted = true
        warp.current?.lift()
      }
      if (rest < GONE) return
      t.over = true
      setNobody(true)
    } else if (rest >= LEAVE_AT[LAST_FEW - t.left]) leaves()
    else game.goHome(t.left)
    write(words.current, clock(Math.min(moments.at(-1)!.at, game.visitors)))
  })

  return (
    <>
      {nobody && (
        <Before
          words={words}
          warp={warp}
          starts={() => setCleaning(true)}
          ends={() => setCalm(true)}
        />
      )}
      {turning && <span className="strike" style={{ animationDuration: `${APART}s` }} data-back />}
      <canvas className="timewarp" ref={glass} aria-hidden />
      <p
        className="rewind"
        data-last={last || undefined}
        data-gone={calm || (nobody && finished) || undefined}
        aria-hidden
      >
        <Dial words={words} hands={!last || cleaning ? 'quick' : 'slow'} />
      </p>
    </>
  )
}

// ————————————————————————————————————————————————— before any of it

/** Seconds it takes to come off, the same as in `boss.css`, and how often it goes back and forth. */
const CLEARS = 9
const RUBS_EVERY = 0.34
/** How long ago somebody did it, in seconds. That was a good while before anybody turned up. */
const LONG_AGO = 11.4 * 365 * 86400

/**
 * Where the camera goes: in until the line's as wide as the page, and then home. Nothing's touched
 * until it's stopped moving.
 */
const GOES_IN = { at: 0.4, lasts: 3.2 }
const THERE = GOES_IN.at + GOES_IN.lasts + 0.4
const homeFor = (cleans: boolean) => ({ at: THERE + (cleans ? CLEARS + 2.4 : 1.8), lasts: 2.8 })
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
type Page = { sign: Box; button: Box; size: string; near: number }

/**
 * There's one thing left on the page that somebody did, and they did it before we got here, so it
 * keeps going until that's not been done either. It's the same page the whole time, with a camera on
 * it. The letters are drawn again for every frame, so they never swim about while it moves.
 */
const Before = ({
  words,
  warp,
  starts,
  ends,
}: {
  words: RefObject<HTMLSpanElement | null>
  warp: RefObject<Timewarp | null>
  starts: () => void
  ends: () => void
}) => {
  const { startOver, finished } = useRunner()
  const [page, setPage] = useState<Page | null>(null)
  const [clearing, setClearing] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const [home] = useState(() => homeFor(!finished))
  const time = useRef({ at: 0, rubs: 0, cleaned: false, over: false })

  /** Where everything is on the real one. */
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
    const fits = Math.min((over.width * 0.88) / whole.wide, (over.height * 0.6) / whole.tall)
    setPage({
      sign: { ...boxOf(sign.getBoundingClientRect()), wide: whole.wide + 4 },
      button: boxOf(button.getBoundingClientRect()),
      size: getComputedStyle(sign).fontSize,
      near: Math.min(4.5, Math.max(1.02, fits)),
    })
  }

  useFrame((dt) => {
    const { current: t } = time
    if (t.over) return Infinity
    if (!page) return measure()
    if (!root.current || !paper.current) return
    t.at += Math.min(dt, 0.05)
    const { sign, near } = page
    const [wide, tall] = [root.current.offsetWidth, root.current.offsetHeight]
    const through = ({ at, lasts }: { at: number; lasts: number }) =>
      quickly() ? +(t.at >= at) : smooth(Math.max(0, Math.min(1, (t.at - at) / lasts)))
    // In a straight line, both ways: how far across it's got only goes by how close it is.
    const big = near ** (through(GOES_IN) - through(home))
    const part = (big - 1) / (near - 1)
    const x = part * (wide / 2 - (sign.x + sign.wide / 2) * near)
    const y = part * (tall * 0.46 - (sign.y + sign.tall / 2) * near)
    paper.current.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${big.toFixed(5)})`

    const since = t.at - THERE
    if (!finished && since > 0) {
      if (!clearing) {
        setClearing(true)
        starts()
        sound.theEnd(CLEARS)
      }
      const cleaned = Math.min(1, since / CLEARS)
      write(words.current, before(LONG_AGO ** (cleaned ** 0.8)))
      if (cleaned < 0.94 && since / RUBS_EVERY >= t.rubs) {
        t.rubs += 1
        sound.rub(t.rubs)
      }
      // It gets quicker the further back it is, and then it's just quiet.
      const speed = Math.sin(cleaned * Math.PI) * 0.9
      warp.current?.draw(dt, cleaned < 1 ? speed : 0, 0.5, 0.46, true)
      if (cleaned === 1 && !t.cleaned) {
        t.cleaned = true
        ends()
      }
    } else warp.current?.draw(dt, 0, 0.5, 0.46, true)
    if (t.at < home.at + home.lasts + 0.15) return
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
            <Printed box={page.sign}>
              <div style={{ fontSize: page.size }}>
                <Sign cleans={!finished} />
              </div>
            </Printed>
            <Printed box={page.button}>
              <span className="refresh">Refresh</span>
            </Printed>
          </>
        )}
      </div>
    </div>
  )
}
/** Something off the page, in its own place. */
const Printed = ({ box, children }: { box: Box; children: ReactNode }) => (
  <div className="before-printed" style={{ left: box.x, top: box.y, width: box.wide }}>
    {children}
  </div>
)

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useSyncExternalStore,
  type RefObject,
} from 'react'
import { Game } from '../game/engine'
import { finished, forget, load, save } from '../game/save'
import type { GameEvent, GameState } from '../game/types'
import { Gaze } from './gaze'

const DRAW_EVERY = 0.1
const SAVE_EVERY = 5
/** Longer than this and it was not a slow frame, they were somewhere else. */
const AWAY_AFTER = 5
/** Milliseconds. Some screens want twice as many frames as anybody can see, and they don't get them. */
const QUICKEST = 10.5
/**
 * How early something can be done, out of how long it was going to wait, so that everything that's
 * nearly due goes in the same frame instead of having one each.
 */
const EARLY = 0.3
const due = (since: number, rest: number) => since >= rest * (1 - EARLY)
/** Seconds it takes a frame to come once it's been asked for, more or less. */
const COMES = 0.01
/** Any longer than this until there's something to do, and it's worth nodding off. */
const NAPS = 0.03

/**
 * Something that moves. It's called on the next frame, unless it gives back how many seconds it can
 * be left alone for. Nothing's drawn for the sake of it.
 */
export type Move = (dt: number, now: number) => number | void
type Mover = { move: Move; since: number; rest: number }

/**
 * Keeps the game's clock. The screen is drawn from here on two beats: ten times a second for the
 * parts React draws, and as often as they ask to be for whatever moves. When nothing's moving there
 * aren't any frames in between.
 */
export class Runner {
  game: Game
  /** What came in while they were gone, until it has been read. */
  welcome = 0
  /** What refreshing the real page was worth, until it's been shown. */
  reloaded = 0
  /** Whether they've been to the end of it before, some other time. */
  readonly finished = finished()
  /**
   * Seconds between each time anything on the website moves. It's every frame, until the website's
   * a long way off, and then it's hardly ever, because the world needs the computer more.
   */
  rest = 0
  /** Where the pointer is, and when it last went anywhere. Everybody shares the one. */
  pointer = { x: 0, y: 0, at: 0 }
  /** Where they're looking, once there's a world to look at. */
  readonly gaze = new Gaze()
  /** Whether the button on the page has been scrolled out of sight. */
  away = false
  /** Whether they've never been here before. */
  readonly fresh: boolean
  /** There's nothing to keep after this. */
  private over = false
  private frame = 0
  private nap = 0
  private pointed = false
  private pointers = new Set<() => void>()
  private then = 0
  private sinceDraw = 0
  private sinceSave = 0
  private drawers = new Set<() => void>()
  private movers = new Set<Mover>()

  /** `again` puts another game where this one is: whichever it's given, or whatever's been saved. */
  constructor(
    private again: (state?: GameState) => void,
    given?: GameState
  ) {
    const saved = given ?? load()
    this.fresh = !saved
    this.game = new Game(saved ?? undefined)
    if (!saved || given) return
    this.comeBack((Date.now() - saved.savedAt) / 1000)
    this.noticeReload()
  }

  /** Refreshing the browser counts. It's a visitor, isn't it? */
  private noticeReload() {
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    // To begin with there's nobody here yet to notice.
    if (entry?.type !== 'reload' || !this.game.asked) return
    this.reloaded = this.game.reloaded()
  }

  private comeBack(seconds: number) {
    if (seconds < 60) return
    this.welcome = this.game.away(seconds)
  }

  private fit = () => {
    this.game.small = innerWidth < 860
  }

  start() {
    this.then = performance.now()
    this.fit()
    window.addEventListener('resize', this.fit)
    window.addEventListener('pointermove', this.point, { passive: true })
    this.ask()
    const hidden = () => {
      if (document.hidden) this.keep()
    }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', hidden)
    return () => {
      this.stop()
      window.removeEventListener('pointermove', this.point)
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', hidden)
      window.removeEventListener('resize', this.fit)
      this.keep()
    }
  }

  private stop() {
    cancelAnimationFrame(this.frame)
    clearTimeout(this.nap)
    this.frame = this.nap = 0
  }

  /** Asks for a frame, if there isn't one coming already. */
  private ask = () => {
    if (this.frame || this.over) return
    clearTimeout(this.nap)
    this.nap = 0
    this.frame = requestAnimationFrame(this.step)
  }

  private point = ({ clientX, clientY }: PointerEvent) => {
    this.pointer = { x: clientX, y: clientY, at: performance.now() }
    this.pointed = true
    if (this.pointers.size) this.ask()
  }

  private step = (now: number) => {
    this.frame = 0
    if (now - this.then < QUICKEST) return this.ask()
    const dt = Math.max(0, (now - this.then) / 1000)
    this.then = now
    if (dt > AWAY_AFTER) {
      this.comeBack(dt)
      this.draw()
    } else {
      // A dropped frame is made up for in small steps, so nothing jumps past its moment.
      for (let left = dt; left > 0; left -= 0.1) this.game.tick(Math.min(left, 0.1))
      this.sinceDraw += dt
      this.sinceSave += dt
    }
    if (due(this.sinceDraw, DRAW_EVERY)) this.draw()
    if (this.sinceSave >= SAVE_EVERY) {
      this.sinceSave = 0
      this.keep()
    }
    if (this.pointed) {
      this.pointed = false
      for (const pointer of this.pointers) pointer()
    }
    let next = DRAW_EVERY - this.sinceDraw
    for (const one of this.movers) {
      one.since += dt
      if (due(one.since, one.rest)) {
        const passed = Math.min(one.since, Math.max(0.1, one.rest))
        one.since = 0
        // It might be asked to wake up again by whatever it does.
        one.rest = Infinity
        one.rest = Math.min(one.rest, one.move(passed === Infinity ? 0.1 : passed, now) ?? 0)
      }
      next = Math.min(next, one.rest - one.since)
    }
    if (this.over) return
    if (next < NAPS) this.ask()
    else if (!this.frame) this.nap = window.setTimeout(this.ask, (next - COMES) * 1000)
  }

  private keep() {
    if (!this.over) save(this.game.state)
  }

  draw = () => {
    this.sinceDraw = 0
    for (const drawer of this.drawers) drawer()
  }

  /** Something the player did. It shows straight away. */
  act = (what: (game: Game) => void) => {
    what(this.game)
    this.draw()
    this.wakeAll()
  }

  /** How often the website gets to move. */
  settle(rest: number) {
    if (rest === this.rest) return
    this.rest = rest
    this.wakeAll()
  }

  private wakeAll() {
    for (const one of this.movers) one.rest = 0
    this.ask()
  }

  wake(one: Mover) {
    one.rest = 0
    this.ask()
  }

  onDraw = (drawer: () => void) => {
    this.drawers.add(drawer)
    return () => void this.drawers.delete(drawer)
  }

  onFrame = (move: Move) => {
    const mover = { move, since: 0, rest: 0 }
    this.movers.add(mover)
    this.ask()
    return mover
  }
  offFrame = (mover: Mover) => void this.movers.delete(mover)

  /** Hears where the pointer's got to, once a frame at the most. */
  onPoint = (pointer: () => void) => {
    this.pointers.add(pointer)
    return () => void this.pointers.delete(pointer)
  }

  /** It isn't a new page, it's this one with a new game on it. */
  startOver = () => {
    forget()
    this.replace()
  }
  replace(state?: GameState) {
    this.stop()
    this.over = true
    this.again(state)
  }
}

export const RunnerContext = createContext<Runner | null>(null)

export const useRunner = () => {
  const runner = useContext(RunnerContext)
  if (!runner) throw new Error('There is no game running here')
  return runner
}

/** Reads something off the game. It has to be a plain value, or a list the game replaces. */
export const useGame = <T>(read: (game: Game) => T): T => {
  const runner = useRunner()
  const get = () => read(runner.game)
  return useSyncExternalStore(runner.onDraw, get, get)
}

/**
 * For things that move too often to go through React. It's called on the next frame, or after as many
 * seconds as it gave back last time. What this gives back wakes it up before then.
 */
export const useFrame = (move: Move) => {
  const runner = useRunner()
  const moved = useEffectEvent(move)
  const mover = useRef<Mover>(null)
  useEffect(() => {
    const made = runner.onFrame((dt, now) => moved(dt, now))
    mover.current = made
    return () => runner.offFrame(made)
  }, [runner])
  return useCallback(() => {
    if (mover.current) runner.wake(mover.current)
  }, [runner])
}

/** The same, only it stops whenever `on` can't be seen. */
export const useSeenFrame = (move: Move, on: RefObject<Element | null>) => {
  const seen = useRef(false)
  const wake = useFrame((dt, now) => (seen.current ? move(dt, now) : Infinity))
  useEffect(() => {
    if (!on.current) return
    const watch = new IntersectionObserver((all) => {
      seen.current = all.at(-1)!.isIntersecting
      if (seen.current) wake()
    })
    watch.observe(on.current)
    return () => watch.disconnect()
  }, [on, wake])
  return wake
}

/** And for things on the website, which slow down as it gets further away. */
export const usePageFrame = (move: Move, on: RefObject<Element | null>) => {
  const runner = useRunner()
  return useSeenFrame((dt, now) => {
    if (runner.rest === Infinity) return Infinity
    return Math.max(move(dt, now) ?? 0, runner.rest)
  }, on)
}

/** Where the pointer's got to, once a frame at the most, and only when it's gone somewhere. */
export const usePointer = (move: (x: number, y: number) => void, on = true) => {
  const runner = useRunner()
  const moved = useEffectEvent(move)
  useEffect(() => {
    if (on) return runner.onPoint(() => moved(runner.pointer.x, runner.pointer.y))
  }, [runner, on])
}

/**
 * Changes what something says without putting anything new on the page. A new bit of text has the
 * browser look at the whole page again, and some of these change every frame.
 */
export const write = (element: Element | null, text: string) => {
  if (!element) return
  const { firstChild } = element
  if (firstChild instanceof Text) {
    if (firstChild.data !== text) firstChild.data = text
  } else element.textContent = text || '\u200b'
}

/**
 * Gets whatever's moving in here to the end of it. A browser doesn't work out anything that can't be
 * seen, so it never finds out that these have finished, and it goes over the whole page sixty times a
 * second to see if they have. Things that go on for ever aren't waiting for anything, so they're fine.
 */
export const settle = (element: Element) => {
  for (const one of element.getAnimations({ subtree: true })) {
    const { iterations, fill } = one.effect?.getTiming() ?? {}
    if (iterations === Infinity || one.playState === 'paused') continue
    if (fill === 'both' || fill === 'forwards') one.finish()
    else one.cancel()
  }
}

export const useGameEvent = (listener: (event: GameEvent) => void) => {
  const runner = useRunner()
  const heard = useEffectEvent(listener)
  useEffect(() => runner.game.on((event) => heard(event)), [runner])
}

const PHONE = '(max-width: 860px)'
const turned = (listen: () => void) => {
  const phone = matchMedia(PHONE)
  phone.addEventListener('change', listen)
  return () => phone.removeEventListener('change', listen)
}
/** Whether the list's underneath the page, and there's a thumb to think about. */
export const usePhone = () =>
  useSyncExternalStore(
    turned,
    () => matchMedia(PHONE).matches,
    () => false
  )

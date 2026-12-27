import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useSyncExternalStore,
  type RefObject,
} from 'react'
import { Game } from '../game/engine'
import { finished, forget, load, save } from '../game/save'
import type { GameEvent } from '../game/types'

const DRAW_EVERY = 0.1
const SAVE_EVERY = 5
/** Longer than this and it was not a slow frame, they were somewhere else. */
const AWAY_AFTER = 5

/**
 * Keeps the game's clock. The screen is drawn from here on two beats: every frame for whatever moves,
 * and ten times a second for the parts React draws.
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
  /** There's nothing to keep after this. */
  private over = false
  private frame = 0
  private then = 0
  private sinceDraw = 0
  private sinceSave = 0
  private drawers = new Set<() => void>()
  private movers = new Set<(dt: number, now: number) => void>()

  /** `again` puts a new game where this one is. */
  constructor(private again: () => void) {
    const saved = load()
    this.game = new Game(saved ?? undefined)
    if (!saved) return
    this.comeBack((Date.now() - saved.savedAt) / 1000)
    this.noticeReload()
  }

  /** Refreshing the browser counts. It's a visitor, isn't it? */
  private noticeReload() {
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    // To begin with there's nobody here yet to notice.
    if (entry?.type !== 'reload' || this.game.state.clicks < 13) return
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
    this.frame = requestAnimationFrame(this.step)
    const hidden = () => {
      if (document.hidden) this.keep()
    }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', hidden)
    return () => {
      cancelAnimationFrame(this.frame)
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', hidden)
      window.removeEventListener('resize', this.fit)
      this.keep()
    }
  }

  private step = (now: number) => {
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
    if (this.sinceDraw >= DRAW_EVERY) this.draw()
    if (this.sinceSave >= SAVE_EVERY) {
      this.sinceSave = 0
      this.keep()
    }
    const small = Math.min(dt, 0.1)
    for (const move of this.movers) move(small, now)
    if (!this.over) this.frame = requestAnimationFrame(this.step)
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
  }

  onDraw = (drawer: () => void) => {
    this.drawers.add(drawer)
    return () => void this.drawers.delete(drawer)
  }

  onFrame = (mover: (dt: number, now: number) => void) => {
    this.movers.add(mover)
    return () => void this.movers.delete(mover)
  }

  /** It isn't a new page, it's this one with a new game on it. */
  startOver = () => {
    cancelAnimationFrame(this.frame)
    this.over = true
    forget()
    this.again()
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

/** Every frame, for things that move too often to go through React. */
export const useFrame = (move: (dt: number, now: number) => void) => {
  const runner = useRunner()
  const moved = useEffectEvent(move)
  useEffect(() => runner.onFrame((dt, now) => moved(dt, now)), [runner])
}

/**
 * The same, for things on the website. They stop when they're scrolled out of sight, and they slow
 * down as the website gets further away.
 */
export const usePageFrame = (
  move: (dt: number, now: number) => void,
  on: RefObject<Element | null>
) => {
  const runner = useRunner()
  const moved = useEffectEvent(move)
  const seen = useRef(false)
  useEffect(() => {
    if (!on.current) return
    const watch = new IntersectionObserver((all) => (seen.current = all.at(-1)!.isIntersecting))
    watch.observe(on.current)
    return () => watch.disconnect()
  }, [on])
  useEffect(() => {
    // Not all of them on the same frame.
    let since = -Math.random() * 0.2
    return runner.onFrame((dt, now) => {
      since += dt
      if (!seen.current || since < runner.rest) return
      moved(runner.rest ? Math.min(0.2, since) : dt, now)
      since = 0
    })
  }, [runner])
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

export const useGameEvent = (listener: (event: GameEvent) => void) => {
  const runner = useRunner()
  const heard = useEffectEvent(listener)
  useEffect(() => runner.game.on((event) => heard(event)), [runner])
}

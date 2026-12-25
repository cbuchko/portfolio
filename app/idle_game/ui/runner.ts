import { createContext, useContext, useEffect, useEffectEvent, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { Game } from '../game/engine'
import { forget, load, save } from '../game/save'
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
  private frame = 0
  private then = 0
  private sinceDraw = 0
  private sinceSave = 0
  private drawers = new Set<() => void>()
  private movers = new Set<(dt: number, now: number) => void>()

  constructor() {
    const saved = load()
    this.game = new Game(saved ?? undefined)
    if (saved) this.comeBack((Date.now() - saved.savedAt) / 1000)
  }

  private comeBack(seconds: number) {
    if (seconds < 60) return
    this.welcome = this.game.away(seconds)
  }

  start() {
    this.then = performance.now()
    this.frame = requestAnimationFrame(this.step)
    const hidden = () => {
      if (document.hidden) save(this.game.state)
    }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', hidden)
    return () => {
      cancelAnimationFrame(this.frame)
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', hidden)
      save(this.game.state)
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
      save(this.game.state)
    }
    const small = Math.min(dt, 0.1)
    for (const move of this.movers) move(small, now)
    this.frame = requestAnimationFrame(this.step)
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

  /** The same, with the whole page changing over from the old one to the new one. */
  change = (kind: string, what: (game: Game) => void) => {
    const root = document.documentElement
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || still) {
      this.act(what)
      return
    }
    root.dataset.pcReveal = kind
    const transition = document.startViewTransition(() => flushSync(() => this.act(what)))
    // One that is skipped still made its change.
    transition.ready.catch(() => {})
    transition.finished.catch(() => {}).finally(() => delete root.dataset.pcReveal)
  }

  onDraw = (drawer: () => void) => {
    this.drawers.add(drawer)
    return () => void this.drawers.delete(drawer)
  }

  onFrame = (mover: (dt: number, now: number) => void) => {
    this.movers.add(mover)
    return () => void this.movers.delete(mover)
  }

  startOver = () => {
    // Or the new game gets one last frame of what the old one was earning.
    cancelAnimationFrame(this.frame)
    forget()
    this.game.state = new Game().state
    location.reload()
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

export const useGameEvent = (listener: (event: GameEvent) => void) => {
  const runner = useRunner()
  const heard = useEffectEvent(listener)
  useEffect(() => runner.game.on((event) => heard(event)), [runner])
}

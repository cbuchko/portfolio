import { AHEAD, START, type Gaze as Where } from '../fx/scene/camera'
import { at as place } from '../fx/scene/land'
import type { Spot } from '../game/streets'

/**
 * Where somebody's looking in the world, and everything they do to look somewhere else. They can have
 * it wherever they like, and if they leave it alone for a bit it goes back to how it was.
 */

/** How keen it is to get there: with a finger on it, being taken somewhere, and going back by itself. */
const KEEN = { hand: 19, taken: 3.1, home: 1.7 }
/** Seconds of nobody touching it before it goes back. */
const RESTS = 13
/** How much each dot of a drag, and each notch of a wheel, comes to. */
const DRAGS = { turn: 0.0062, tilt: 0.0042 }
const WHEELS = 0.0016
/** How far off the ground the nearest is, and how much further back than usual they can go. */
const NEAREST = 15
const FURTHEST = 1.22
/** Any less of a drag than this and it was a press with a wobble in it. */
export const WOBBLE = 7

const PARTS = ['turn', 'tilt', 'near', 'x', 'z'] as const
type Part = (typeof PARTS)[number]
/** `near` is how close it is, only it goes up evenly however far away it is. */
type Going = Record<Part, number>
const still = (): Going => ({ turn: 0, tilt: 0, near: 0, x: 0, z: 0 })

/** Something on the page that stays with something out there. `edge` is whether it can go off the side. */
export type Mark = { box: HTMLElement; x: number; y: number; z: number; edge?: boolean }

export class Gaze {
  /** Where it is right now, for the camera. */
  readonly now: Where = { ...AHEAD }
  private is = still()
  private to = still()
  private speed = still()
  private keen = KEEN.home
  private idle = 0
  /** How far back it'd be if nobody had touched it. */
  private usual = START
  /** Whether there's something open that they're in the middle of. */
  held = false
  /** Which neighbourhood's sign they've pressed. */
  area = -1
  moving = false
  readonly marks = new Set<Mark>()
  /** Has the world drawn again. The world fills this in. */
  wake = () => {}
  /** Has somebody out there say something. */
  say: (text: string, x: number, y: number, z: number) => void = () => {}

  /** They're in the middle of something, or they've just finished and want to see what happened. */
  hold(on: boolean) {
    this.held = on
    this.idle = on ? 0 : RESTS - 5
  }
  /** Goes to a neighbourhood and has its sign up. */
  visit(area: number, angle: number) {
    this.goTo({ angle, far: 18 }, 34)
    this.area = area
  }
  tells(say: Gaze['say']) {
    this.say = say
  }
  wakes(wake: () => void) {
    this.wake = wake
  }

  /** Whether they've gone anywhere that needs coming back from. */
  get away() {
    const { turn, near, tilt } = this.to
    return Math.abs(turn) > 0.12 || Math.abs(near) > 0.08 || Math.abs(tilt) > 0.12
  }

  private touch(keen: number) {
    this.keen = keen
    this.idle = 0
    this.wake()
  }
  private least() {
    return Math.log(Math.min(0.58, NEAREST / this.usual))
  }

  drag(dx: number, dy: number) {
    this.now.sees = null
    this.to.turn -= dx * DRAGS.turn
    this.to.tilt = Math.max(-0.6, Math.min(0.75, this.to.tilt + dy * DRAGS.tilt))
    this.touch(KEEN.hand)
  }
  /** Let go of while it was still going, so it carries on a bit. */
  fling(vx: number, vy: number) {
    this.to.turn -= Math.max(-900, Math.min(900, vx)) * DRAGS.turn * 0.2
    this.to.tilt = Math.max(-0.6, Math.min(0.75, this.to.tilt + vy * DRAGS.tilt * 0.12))
    this.touch(6)
  }
  /** `by` is how many times closer. Going in, it goes towards whatever they're pointing at. */
  closer(by: number, towards?: { x: number; z: number }) {
    this.now.sees = null
    const { to } = this
    const near = Math.max(this.least(), Math.min(Math.log(FURTHEST), to.near - Math.log(by)))
    if (towards && near < to.near) {
      const part = 1 - Math.exp(near - to.near)
      // The first bit of it's where they mean to go. After that it's only a nudge.
      const keen = to.near > -0.1 ? 0.85 : part
      to.x += (towards.x - to.x) * keen
      to.z += (towards.z - to.z) * keen
      const far = Math.hypot(to.x, to.z)
      if (far > 62) {
        to.x *= 62 / far
        to.z *= 62 / far
      }
    }
    to.near = near
    this.touch(11)
  }
  wheel(by: number, towards?: { x: number; z: number }) {
    this.closer(Math.exp(-Math.max(-160, Math.min(160, by)) * WHEELS), towards)
  }

  /**
   * Takes them somewhere, and has them look at it from outside, with the screen behind it. `up` is how
   * far up the view it goes, to leave room for whatever's at the bottom.
   */
  goTo({ angle, far }: Spot, away = 27, up = 0.13) {
    const [px, pz] = place(angle, far)
    const turn = ((angle * Math.PI) / 180) * 0.8
    const near = Math.min(away, this.usual * 0.6)
    const x = px + Math.sin(turn) * near * up
    const z = pz + Math.cos(turn) * near * up
    this.now.sees = { x: px, z: pz }
    const round = Math.PI * 2
    // The short way round.
    const { to, is } = this
    to.turn = turn + Math.round((is.turn - turn) / round) * round
    to.tilt = 0.12
    to.near = Math.max(this.least(), Math.log(near / this.usual))
    // From the usual place there's nowhere to come from, so it goes straight in.
    if (is.near > -0.05) Object.assign(is, { x, z })
    Object.assign(to, { x, z })
    this.touch(KEEN.taken)
  }
  home() {
    this.area = -1
    this.now.sees = null
    this.held = false
    const { to, is } = this
    const round = Math.round(is.turn / (Math.PI * 2)) * Math.PI * 2
    is.turn -= round

    Object.assign(to, { turn: 0, tilt: 0, near: 0 })
    this.touch(KEEN.home)
  }

  /** `free` is whether they're allowed to look round at all, and `calm` is whether it should just get there. */
  step(dt: number, usual: number, free: boolean, calm: boolean) {
    const { to, is, speed, now } = this
    this.usual = usual
    if (!free && this.away) this.home()
    this.idle += dt
    if (this.away && !this.held && this.area < 0 && this.idle > RESTS) this.home()
    const keen = calm ? 40 : this.keen
    let most = 0
    // A slow frame's done in small steps, or it'd go straight past.
    for (let left = Math.min(dt, 0.1); left > 0; left -= 0.017) {
      const step = Math.min(left, 0.017)
      for (const part of PARTS) {
        speed[part] += ((to[part] - is[part]) * keen * keen - 2 * keen * speed[part]) * step
        is[part] += speed[part] * step
      }
    }
    for (const part of PARTS) {
      const size = part === 'x' || part === 'z' ? 0.02 : 1
      most = Math.max(most, Math.abs(to[part] - is[part]) * size, Math.abs(speed[part]) * size)
    }
    this.moving = most > 6e-4
    if (!this.moving)
      for (const part of PARTS) {
        is[part] = to[part]
        speed[part] = 0
      }
    now.turn = is.turn
    now.tilt = is.tilt
    now.close = Math.exp(is.near)
    now.x = is.x
    now.z = is.z
    return this.moving
  }
}

import type { Giant } from './giant'
import { EDGE, ROUND, smooth } from './land'

/** Where everything's looked at from, and where on the screen that puts it. */

const FOV = (36 * Math.PI) / 180
export const HALF = Math.tan(FOV / 2)
/** The big screen's 10 tall, and this is how high up the middle of it is. */
export const TALL = 10
export const MIDDLE = 7.6
export const START = TALL / 2 / HALF

export type Vec = [number, number, number]
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const unit = (a: Vec): Vec => {
  const long = Math.hypot(...a) || 1
  return [a[0] / long, a[1] / long, a[2] / long]
}
export const times = (a: Float32Array, b: Float32Array) => {
  const out = new Float32Array(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
  return out
}
export const looking = (eye: Vec, right: Vec, up: Vec, back: Vec) =>
  new Float32Array([
    right[0], up[0], back[0], 0,
    right[1], up[1], back[1], 0,
    right[2], up[2], back[2], 0,
    -dot(right, eye), -dot(up, eye), -dot(back, eye), 1,
  ]) // prettier-ignore

export type Camera = {
  view: Float32Array
  eye: Vec
  right: Vec
  up: Vec
  /** One over how round it is, how far things are spread out, and how far into space it is. */
  curl: number
  spread: number
  space: number
  far: number
}

/** The whole view, moved over and turned. How far across, how far up, and how far round. */
export type Nudge = readonly [x: number, y: number, turn: number]
export const STILL: Nudge = [0, 0, 0]

/**
 * Where somebody's looking, when they've had a look round for themselves. `turn` is how far round they
 * have gone, `tilt` is how far up, and `close` is how much nearer they've got: 1 is where it'd be
 * anyway. The closer they are the more it's about `x` and `z`, and the less it's about the page.
 */
export type Gaze = {
  turn: number
  tilt: number
  close: number
  x: number
  z: number
  /** What they've been brought to see, if they were brought. Nothing gets to stand in front of it. */
  sees?: { x: number; z: number } | null
}
export const AHEAD: Readonly<Gaze> = { turn: 0, tilt: 0, close: 1, x: 0, z: 0 }
/** How much of it's about the spot they've picked, from 0 to 1. */
export const pickedOut = ({ close }: Gaze) => smooth(0.97, 0.62, close)
/** As flat and as steep as it gets. Any flatter and they'd be in somebody's kitchen. */
const TILTS = [0.16, 1.3]
/** From close up it's better from a bit above, so that nothing's in the way. */
const ABOVE = 0.66

/** Where the camera is. `zoom` goes from 0, at the page, to 1, with the whole world in view. */
export const cameraAt = (
  zoom: number,
  scale: number,
  aspect: number,
  lean: number,
  low = 0,
  nudge: Nudge = STILL,
  gaze: Readonly<Gaze> = AHEAD
): Camera => {
  const curl = (1 / ROUND) * Math.max(0.012, zoom ** 3.2)
  const around = Math.PI / curl
  const spread = Math.min(around, 1700) - EDGE
  const usual = START / scale
  const far = usual * gaze.close
  const picked = pickedOut(gaze)
  const level = 0.6 * zoom ** 1.25
  const leant = level + (Math.max(level, ABOVE) - level) * picked + gaze.tilt
  const tilt = gaze.tilt || picked ? Math.max(TILTS[0], Math.min(TILTS[1], leant)) : level
  const turn = lean * 0.07 * Math.min(1, zoom * 3) + gaze.turn
  // It starts off looking straight at the page, and ends up looking at the middle of the world.
  const aim: Vec = [0, MIDDLE - usual * (0.178 * zoom ** 1.7 + low * zoom), 0]
  if (picked) {
    // The world's bent by now, so wherever they picked isn't quite where it was.
    const out = Math.hypot(gaze.x, gaze.z)
    const bent = out ? Math.sin(out * curl) / curl / out : 1
    const drop = (2 / curl) * Math.sin((out * curl) / 2) ** 2
    // Right up close to the screen, it's the screen they're looking at.
    const high = MIDDLE + (1.6 - MIDDLE) * smooth(3, 11, out)
    aim[0] += (gaze.x * bent - aim[0]) * picked
    aim[1] += (high - drop - aim[1]) * picked
    aim[2] += (gaze.z * bent - aim[2]) * picked
  }
  const back: Vec = [
    Math.sin(turn) * Math.cos(tilt),
    Math.sin(tilt),
    Math.cos(turn) * Math.cos(tilt),
  ]
  const eye: Vec = [aim[0] + back[0] * far, aim[1] + back[1] * far, aim[2] + back[2] * far]
  const right = unit(cross([0, 1, 0], back))
  const up = cross(back, right)
  const [near, end] = [Math.max(0.5, far * 0.04), 2600 + far * 3]
  const lens = new Float32Array([
    1 / (HALF * aspect), 0, 0, 0,
    0, 1 / HALF, 0, 0,
    0, 0, (end + near) / (near - end), -1,
    0, 0, (2 * end * near) / (near - end), 0,
  ]) // prettier-ignore
  const [x, y, turned] = nudge
  const [c, s] = [Math.cos(turned), Math.sin(turned)]
  const moved = new Float32Array([
    c, s * aspect, 0, 0,
    -s / aspect, c, 0, 0,
    0, 0, 1, 0,
    x, y, 0, 1,
  ]) // prettier-ignore
  const view = times(lens, looking(eye, right, up, back))
  return {
    view: x || y || turned ? times(moved, view) : view,
    eye,
    right,
    up,
    curl,
    spread,
    space: smooth(0.62, 0.97, zoom),
    far,
  }
}

/** How big the page would be from there, the way `scale` goes, and how much of its front there is to see. */
export const pageFrom = ({ eye }: Camera) => {
  const away = Math.hypot(eye[0], eye[1] - MIDDLE, eye[2])
  return { scale: START / away, front: eye[2] / away }
}

/** The bit of ground that's under a spot on the screen, going from -1 to 1. It's near enough flat. */
export const groundAt = ({ eye, right, up }: Camera, aspect: number, x: number, y: number) => {
  const back = cross(right, up)
  const way = [0, 1, 2].map((at) => right[at] * x * HALF * aspect + up[at] * y * HALF - back[at])
  // Anybody pointing at the sky means the edge of the world.
  const long = way[1] < -0.02 ? Math.min(400, (0.5 - eye[1]) / way[1]) : 400
  return { x: eye[0] + way[0] * long, z: eye[2] + way[2] * long }
}

/** How far it is on the screen from the middle of the planet to the edge of it. */
export const edgeOf = ({ eye, curl }: Camera) => {
  const far = Math.hypot(eye[0], eye[1] + 1 / curl, eye[2])
  return Math.tan(Math.asin(Math.min(0.999, 1 / curl / far))) / HALF
}
/** And where the middle of it is. */
export const middleOf = ({ view, curl }: Camera, aspect: number) => {
  const [x, y, w] = [0, 1, 3].map((row) => view[4 + row] * (-1 / curl) + view[12 + row])
  return { x: (x / w) * aspect, y: y / w }
}

/** The page has to go exactly where the big screen is, so this is that, for the browser to use. */
export const pageAt = ({ view }: Camera, width: number, height: number) => {
  const wide = (TALL * width) / height
  const point = (x: number, y: number, z: number, w: number) =>
    [0, 1, 3].map(
      (row) => view[row] * x + view[4 + row] * y + view[8 + row] * z + view[12 + row] * w
    )
  const across = point(wide / width, 0, 0, 0)
  const down = point(0, -TALL / height, 0, 0)
  const start = point(-wide / 2, MIDDLE + TALL / 2, 0, 1)
  const dots = ([x, y, w]: number[]) => [((x + w) * width) / 2, ((w - y) * height) / 2, 0, w]
  return `matrix3d(${[...dots(across), ...dots(down), 0, 0, 1, 0, ...dots(start)]
    .map((one) => +one.toFixed(8))
    .join()})`
}

export type Sight = {
  zoom: number
  scale: number
  lean: number
  /** Seconds to add for whatever's on its way somewhere. It goes below nothing when time does. */
  drift: number
  low?: number
  nudge?: Nudge
  gaze?: Readonly<Gaze>
  /** Him, once he's king. */
  giant?: Giant | null
  /** From 0 to 1: how bad the air is, how much of the town's paved, and so on. */
  smog: number
  bare: number
  oil: number
  /** Which flag they picked. */
  flag: number
  /** Once the page itself is too small to bother with, a picture of it goes up instead. */
  page: number
}

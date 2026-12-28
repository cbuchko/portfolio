/** Putting solid things together out of boxes, tubes and balls, ready to be sent to the graphics card. */

/** How a surface takes the light. */
export const MATTE = 0
export const LAMP = 1
/** A wall with rooms behind it, some with the light on. */
export const WINDOWS = 2
export const GLASS = 3
export const METAL = 4
/** Something printed, out of the sheet of pictures, and the same thing lit from behind. */
export const PRINT = 5
export const SCREEN = 6

/** Where it is, which way it faces, its colour, what it's made of, and where on its picture it is. */
export const FLOATS = 12

type Matrix = number[]
type Place = { yaw?: number; tilt?: number; roll?: number; size?: number }
type Point = [number, number, number]

const parsed = new Map<string, Point>()
/** Colours are mixed as light, so they're turned into amounts of it first. */
export const rgb = (hex: string): Point => {
  const before = parsed.get(hex)
  if (before) return before
  const value = parseInt(hex.slice(1), 16)
  const made = [value >> 16, (value >> 8) & 255, value & 255].map(
    (one) => (one / 255) ** 2.2
  ) as Point
  parsed.set(hex, made)
  return made
}

const START: Matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]

export class Shape {
  data: number[] = []
  private m = START

  /** `detail` is how round the round things are. A long way off, nobody can count the sides. */
  constructor(private detail = 1) {}

  /** How many sides something gets, instead of as many as it asked for. `dot` is for when it's tiny. */
  private few(many: number, least: number, dot: number) {
    if (this.detail === 1) return many
    const fewest = Math.min(many, this.detail < 0.2 ? dot : least)
    return Math.max(fewest, Math.round(many * this.detail))
  }

  /** Everything `draw` adds is moved here, and turned. */
  put(x: number, y: number, z: number, how: Place, draw: () => void) {
    const before = this.m
    const { yaw = 0, tilt = 0, roll = 0, size = 1 } = how
    const [cy, sy, cx, sx, cz, sz] = [
      Math.cos(yaw),
      Math.sin(yaw),
      Math.cos(tilt),
      Math.sin(tilt),
      Math.cos(roll),
      Math.sin(roll),
    ]
    // Rolled, then tilted, then turned.
    const turn = [
      cy * cz + sy * sx * sz,
      cx * sz,
      -sy * cz + cy * sx * sz,
      -cy * sz + sy * sx * cz,
      cx * cz,
      sy * sz + cy * sx * cz,
      sy * cx,
      -sx,
      cy * cx,
    ].map((one) => one * size)
    const by = (a: number, b: number, c: number) =>
      [0, 1, 2].map((row) => before[row] * a + before[3 + row] * b + before[6 + row] * c)
    const [o0, o1, o2] = by(x, y, z)
    this.m = [
      ...by(turn[0], turn[1], turn[2]),
      ...by(turn[3], turn[4], turn[5]),
      ...by(turn[6], turn[7], turn[8]),
      before[9] + o0,
      before[10] + o1,
      before[11] + o2,
    ]
    draw()
    this.m = before
    return this
  }

  private point(p: Point, n: Point, [r, g, b]: Point, made: number, u: number, v: number) {
    const m = this.m
    const nx = m[0] * n[0] + m[3] * n[1] + m[6] * n[2]
    const ny = m[1] * n[0] + m[4] * n[1] + m[7] * n[2]
    const nz = m[2] * n[0] + m[5] * n[1] + m[8] * n[2]
    const long = Math.hypot(nx, ny, nz) || 1
    this.data.push(
      m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9],
      m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10],
      m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11],
      nx / long,
      ny / long,
      nz / long,
      r,
      g,
      b,
      made,
      u,
      v
    )
  }

  /** A flat four-sided piece, with its corners going round anticlockwise from the bottom left. */
  face(corners: Point[], colour: string, made = MATTE, normals?: Point[]) {
    const [a, b, c, d] = corners
    const ux = b[0] - a[0]
    const uy = b[1] - a[1]
    const uz = b[2] - a[2]
    const end = d ?? c
    const vx = end[0] - a[0]
    const vy = end[1] - a[1]
    const vz = end[2] - a[2]
    const flat: Point = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const tone = rgb(colour)
    const uv = [
      [0, 1],
      [1, 1],
      [1, 0],
      [0, 0],
    ]
    for (const at of d ? [0, 1, 2, 0, 2, 3] : [0, 1, 2])
      this.point(corners[at], normals?.[at] ?? flat, tone, made, uv[at][0], uv[at][1])
    return this
  }

  /** `x` and `z` are its middle and `y` is its bottom. `top` is how much narrower it is up there. */
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    colour: string,
    made = MATTE,
    top = 1,
    lid = colour
  ) {
    const [a, b] = [w / 2, d / 2]
    const [c, e] = [a * top, b * top]
    const at = (sx: number, sz: number, up: boolean): Point => [
      x + sx * (up ? c : a),
      y + (up ? h : 0),
      z + sz * (up ? e : b),
    ]
    this.face([at(-1, 1, false), at(1, 1, false), at(1, 1, true), at(-1, 1, true)], colour, made)
    this.face(
      [at(1, -1, false), at(-1, -1, false), at(-1, -1, true), at(1, -1, true)],
      colour,
      made
    )
    this.face([at(1, 1, false), at(1, -1, false), at(1, -1, true), at(1, 1, true)], colour, made)
    this.face(
      [at(-1, -1, false), at(-1, 1, false), at(-1, 1, true), at(-1, -1, true)],
      colour,
      made
    )
    const roof = made === WINDOWS || made === GLASS ? MATTE : made
    this.face([at(-1, 1, true), at(1, 1, true), at(1, -1, true), at(-1, -1, true)], lid, roof)
    return this
  }

  /** A pitched roof, with its ridge going the way `w` does. */
  roof(x: number, y: number, z: number, w: number, h: number, d: number, colour: string) {
    const [a, b] = [w / 2, d / 2]
    this.face(
      [
        [x - a, y, z + b],
        [x + a, y, z + b],
        [x + a, y + h, z],
        [x - a, y + h, z],
      ],
      colour
    )
    this.face(
      [
        [x + a, y, z - b],
        [x - a, y, z - b],
        [x - a, y + h, z],
        [x + a, y + h, z],
      ],
      colour
    )
    this.face(
      [
        [x + a, y, z + b],
        [x + a, y, z - b],
        [x + a, y + h, z],
      ],
      colour
    )
    return this.face(
      [
        [x - a, y, z - b],
        [x - a, y, z + b],
        [x - a, y + h, z],
      ],
      colour
    )
  }

  /** Round, from `bottom` wide to `top` wide. Nothing at the top makes it a cone. */
  tube(
    x: number,
    y: number,
    z: number,
    bottom: number,
    top: number,
    h: number,
    colour: string,
    made = MATTE,
    sides = 14
  ) {
    sides = this.few(sides, 5, 3)
    const slope = (bottom - top) / h
    for (let at = 0; at < sides; at++) {
      const [p, q] = [at, at + 1].map((one) => (one / sides) * Math.PI * 2)
      const [cp, sp, cq, sq] = [Math.sin(p), Math.cos(p), Math.sin(q), Math.cos(q)]
      const first: Point = [cp, slope, sp]
      const next: Point = [cq, slope, sq]
      const low = (c: number, s: number): Point => [x + c * bottom, y, z + s * bottom]
      const high = (c: number, s: number): Point => [x + c * top, y + h, z + s * top]
      this.face([low(cp, sp), low(cq, sq), high(cq, sq), high(cp, sp)], colour, made, [
        first,
        next,
        next,
        first,
      ])
      const roof = made === WINDOWS || made === GLASS ? MATTE : made
      if (top > 0) this.face([high(cp, sp), high(cq, sq), [x, y + h, z]], colour, roof)
    }
    return this
  }

  /** `from` and `to` are how much of it there is, from 0 at the bottom to 1 at the top. */
  ball(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    colour: string,
    made = MATTE,
    round = 14,
    from = 0,
    to = 1
  ) {
    const down = this.few(Math.max(5, Math.round(round * 0.7)), 4, 3)
    round = this.few(round, 6, 4)
    const spot = (at: number, row: number): [Point, Point] => {
      const long = (at / round) * Math.PI * 2
      const up = (from + ((to - from) * row) / down) * Math.PI
      const n: Point = [Math.sin(long) * Math.sin(up), -Math.cos(up), Math.cos(long) * Math.sin(up)]
      return [
        [x + n[0] * rx, y + n[1] * ry, z + n[2] * rz],
        [n[0] / rx, n[1] / ry, n[2] / rz],
      ]
    }
    for (let row = 0; row < down; row++)
      for (let at = 0; at < round; at++) {
        const all = [spot(at, row), spot(at + 1, row), spot(at + 1, row + 1), spot(at, row + 1)]
        this.face(
          all.map(([p]) => p),
          colour,
          made,
          all.map(([, n]) => n)
        )
      }
    return this
  }

  /** The front of a ball, with a picture stretched over it. */
  mask(x: number, y: number, z: number, rx: number, ry: number, rz: number, made: number) {
    const steps = this.few(14, 7, 4)
    const spot = (u: number, v: number) => {
      const px = u * 2 - 1
      const py = v * 2 - 1
      const pz = Math.sqrt(Math.max(0, 1 - Math.min(1, px * px + py * py)))
      return [px, py, pz] as Point
    }
    const white = rgb('#ffffff')
    for (let row = 0; row < steps; row++)
      for (let at = 0; at < steps; at++) {
        const all = [
          [at, row],
          [at + 1, row],
          [at + 1, row + 1],
          [at, row + 1],
        ].map(([i, j]) => [i / steps, j / steps])
        const inside = all.every(([u, v]) => Math.hypot(u * 2 - 1, v * 2 - 1) < 1.04)
        if (!inside) continue
        for (const which of [0, 1, 2, 0, 2, 3]) {
          const [u, v] = all[which]
          const n = spot(u, v)
          this.point(
            [x + n[0] * rx, y + n[1] * ry, z + n[2] * rz],
            [n[0] / rx, n[1] / ry, n[2] / rz],
            white,
            made,
            u,
            1 - v
          )
        }
      }
    return this
  }

  /** From one point to another, however they're lying. */
  pole(from: Point, to: Point, wide: number, colour: string, made = MATTE, sides = 5, end = wide) {
    const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
    const long = Math.hypot(dx, dy, dz)
    const yaw = Math.atan2(dx, dz)
    const tilt = Math.acos(Math.max(-1, Math.min(1, dy / long)))
    return this.put(...from, { yaw, tilt }, () =>
      this.tube(0, 0, 0, wide, end, long, colour, made, sides)
    )
  }

  ring(
    x: number,
    y: number,
    z: number,
    big: number,
    small: number,
    colour: string,
    made = MATTE,
    around = 28,
    sides = 6
  ) {
    around = this.few(around, 12, 6)
    sides = this.few(sides, 3, 3)
    const spot = (at: number, side: number): [Point, Point] => {
      const p = (at / around) * Math.PI * 2
      const q = (side / sides) * Math.PI * 2
      const n: Point = [Math.cos(p) * Math.cos(q), Math.sin(p) * Math.cos(q), Math.sin(q)]
      return [
        [
          x + Math.cos(p) * big + n[0] * small,
          y + Math.sin(p) * big + n[1] * small,
          z + n[2] * small,
        ],
        n,
      ]
    }
    for (let at = 0; at < around; at++)
      for (let side = 0; side < sides; side++) {
        const all = [spot(at, side), spot(at + 1, side), spot(at + 1, side + 1), spot(at, side + 1)]
        this.face(
          all.map(([p]) => p),
          colour,
          made,
          all.map(([, n]) => n)
        )
      }
    return this
  }

  /** Something printed, standing up and facing forwards, with a back to it. */
  sign(x: number, y: number, z: number, w: number, h: number, made = PRINT, back = '#4b423c') {
    const a = w / 2
    this.face(
      [
        [x - a, y, z],
        [x + a, y, z],
        [x + a, y + h, z],
        [x - a, y + h, z],
      ],
      '#ffffff',
      made
    )
    return this.face(
      [
        [x + a, y, z - 0.01],
        [x - a, y, z - 0.01],
        [x - a, y + h, z - 0.01],
        [x + a, y + h, z - 0.01],
      ],
      back
    )
  }
}

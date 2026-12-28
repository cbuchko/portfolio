import { HALF, type Camera, type Gaze, type Vec } from './camera'
import { EDGE } from './land'
import { cornersOf, DETAILS, meshOf, type Reach } from './meshes'
import { MODELS, type Model } from './models'
import type { Move, Thing } from './town'

/**
 * Everything that's out there, and which of it's worth drawing. Whatever stays where it's put is only
 * looked through again when the camera's gone somewhere, and what can't be seen isn't drawn: it's off
 * the side, or it's behind the page, or it's round the other side of the world.
 */

/** 12 to each thing: where, which way, how big, what's on it, and when it came and went. */
const EACH = 12
/** How big on the screen, in dots from the middle of it, something has to be to be worth the detail. */
const WORTH = [110, 36, 11]
/** Any smaller than this and it isn't there. */
const SPECK = 0.35
/** How much more than the screen is kept ready, so that not every little move means looking again. */
const SPARE = 1.1

const NEVER = -100

/** A lot of numbers, with room for more. */
type Pile = { data: Float32Array; many: number }
const pile = (): Pile => ({ data: new Float32Array(EACH * 8), many: 0 })
const grow = (one: Pile, room: number) => {
  if (one.data.length >= room * EACH) return
  const { data } = one
  one.data = new Float32Array(Math.ceil(room * 1.5) * EACH)
  one.data.set(data)
}

/** The bit of a buffer that's all one shape, and what the graphics card has been told about it. */
type Drawn = { array: WebGLVertexArrayObject; from: number }
type Shaped = { points: WebGLBuffer; faces: WebGLBuffer; count: number; sort: number }
type Kind = {
  model: Model
  shapes: (Shaped | undefined)[]
  reach: Reach
  /** Whatever stays where it's put. */
  still: Pile
  /** Whatever doesn't, with the ones that can be seen at the front and the rest at the back. */
  loose: Pile
  seen: number
  detail: number
  /** Which of the loose ones have been prodded, and when. */
  pokes?: Map<number, number>
  /** Where in the buffer the loose ones start, and how much room they've got. */
  from: number
  room: number
}
/** Some of one shape, one after another in a buffer. */
type Run = { kind: Kind; detail: number; from: number; many: number }
type List = { buffer: WebGLBuffer; runs: Run[]; arrays: Map<string, Drawn>; data: Float32Array }

/** Whether something can be seen, and how big it is if it can, in dots. Nothing if it can't. */
type Seen = (x: number, y: number, z: number, wide: number) => number

/** Where the page is on the screen. Nothing behind it can be seen. */
export type Hole = { left: number; right: number; low: number; high: number } | null

/** Something somebody's put their finger on. `y` is the top of it. */
export type Picked = {
  model: Model
  x: number
  y: number
  z: number
  away: number
  still: boolean
  nth: number
}
/** Too far up to reach, or part of something else. */
const NOBODY = new Set<Model>(['cloud', 'beam', 'satellite', 'spacead', 'legs', 'crown', 'pennant'])
const CALLS = new Set<Model>(['envelope', 'tipper', 'bin', 'glint', 'name', 'marcher'])

export const makeThings = (gl: WebGL2RenderingContext) => {
  const kinds = new Map<Model, Kind>()
  const listed = (): List => ({
    buffer: gl.createBuffer()!,
    runs: [],
    arrays: new Map(),
    data: new Float32Array(0),
  })
  const inView = listed()
  const inLight = listed()
  const loose = listed()
  let relaid = true

  const shapeOf = (kind: Kind, detail: number) => {
    const before = kind.shapes[detail]
    if (before) return before
    const { points, faces, reach } = meshOf(kind.model, DETAILS[detail])
    if (!detail) kind.reach = reach
    const made: Shaped = {
      points: gl.createBuffer()!,
      faces: gl.createBuffer()!,
      count: faces.length,
      sort: faces instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT,
    }
    gl.bindVertexArray(null)
    gl.bindBuffer(gl.ARRAY_BUFFER, made.points)
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, made.faces)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW)
    kind.shapes[detail] = made
    return made
  }
  const kindOf = (model: Model) => {
    const before = kinds.get(model)
    if (before) return before
    const made: Kind = {
      model,
      shapes: [],
      reach: { wide: 0, low: 0, high: 0 },
      still: pile(),
      loose: pile(),
      seen: 0,
      detail: 0,
      from: 0,
      room: 0,
    }
    kinds.set(model, made)
    shapeOf(made, 0)
    return made
  }

  const draw = (list: List, kind: Kind, detail: number, from: number, many: number) => {
    if (!many) return
    const shape = shapeOf(kind, detail)
    const name = `${kind.model}${detail}`
    let drawn = list.arrays.get(name)
    if (!drawn) {
      list.arrays.set(name, (drawn = { array: gl.createVertexArray()!, from: -1 }))
      gl.bindVertexArray(drawn.array)
      gl.bindBuffer(gl.ARRAY_BUFFER, shape.points)
      cornersOf(gl)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shape.faces)
      for (const at of [4, 5, 6]) {
        gl.enableVertexAttribArray(at)
        gl.vertexAttribDivisor(at, 1)
      }
    } else gl.bindVertexArray(drawn.array)
    if (drawn.from !== from) {
      drawn.from = from
      gl.bindBuffer(gl.ARRAY_BUFFER, list.buffer)
      for (const at of [0, 1, 2])
        gl.vertexAttribPointer(4 + at, 4, gl.FLOAT, false, EACH * 4, from * EACH * 4 + at * 16)
    }
    gl.drawElementsInstanced(gl.TRIANGLES, shape.count, shape.sort, 0, many)
  }

  // ————————————————————————————— what can be seen
  const spot = { x: 0, y: 0, z: 0 }
  /** The same bending the graphics card does, for the middle of something. */
  const bend = ({ curl, spread }: Camera, x: number, y: number, z: number) => {
    const d = Math.hypot(x, z) || 1e-6
    const part = Math.max(0, Math.min(1, (d - 55) / (EDGE - 55)))
    const far = part * part * (3 - 2 * part)
    const turn = (d + spread * far * Math.sqrt(far)) * curl
    const s = Math.sin(turn)
    const half = Math.sin(turn / 2)
    const out = (s * (1 / curl + y)) / d
    spot.x = x * out
    spot.y = y * Math.cos(turn) - (2 / curl) * half * half
    spot.z = z * out
  }

  const looker = (camera: Camera, aspect: number, tall: number, spare: number, hole: Hole) => {
    const { view: v, eye, curl } = camera
    // The world's a bit smaller than it is, to be sure, because some of it's under the sea.
    const round = 1 / curl
    const inner = round - 3
    const [ex, ey, ez] = [eye[0], eye[1] + round, eye[2]]
    const away = Math.hypot(ex, ey, ez)
    const over = Math.acos(Math.min(1, inner / away))
    const reachX = 1 / (HALF * aspect) + 1
    const reachY = 1 / HALF + 1
    const dots = tall / 2 / HALF
    const seen: Seen = (x, y, z, wide) => {
      const w = v[3] * x + v[7] * y + v[11] * z + v[15]
      if (w < -wide) return 0
      const near = Math.max(w, 0.01)
      const size = (wide * dots) / near
      if (size < SPECK) return 0
      const px = v[0] * x + v[4] * y + v[8] * z + v[12]
      if (Math.abs(px) > near * spare + wide * reachX) return 0
      const py = v[1] * x + v[5] * y + v[9] * z + v[13]
      if (Math.abs(py) > near * spare + wide * reachY) return 0
      if (hole) {
        const [a, b] = [wide * reachX, wide * reachY]
        if (
          px - a > hole.left * near &&
          px + a < hole.right * near &&
          py - b > hole.low * near &&
          py + b < hole.high * near
        )
          return 0
      }
      const high = Math.hypot(x, y + round, z)
      const lean = (x * ex + (y + round) * ey + z * ez) / (high * away)
      if (lean < inner / away) {
        const past = Math.acos(Math.max(-1, lean))
        if (past > over + Math.acos(Math.min(1, inner / (high + wide))) + 0.02) return 0
      }
      return size
    }
    return seen
  }

  const detailFor = (size: number) => {
    let detail = 0
    while (detail < WORTH.length && size < WORTH[detail]) detail++
    return detail
  }

  /**
   * Whether something's in the way of what they've come to see. `sees` is where that is, once it's
   * been bent like everything else.
   */
  const blocks = (eye: Vec, sees: Vec, x: number, z: number, top: number, wide: number) => {
    const [dx, dz] = [sees[0] - eye[0], sees[2] - eye[2]]
    const long = Math.hypot(dx, dz)
    const along = ((x - eye[0]) * dx + (z - eye[2]) * dz) / long
    const off = Math.abs((x - eye[0]) * dz - (z - eye[2]) * dx) / long
    if (along < 0 || along > long - 2.6 || off > wide + 3.4) return false
    return top > eye[1] + ((sees[1] + 0.8 - eye[1]) * along) / long
  }
  /** Puts everything that stays put into a list, sorted by what shape it is, and sends it over. */
  const sort = (
    list: List,
    camera: Camera,
    seen: Seen,
    clear = 0,
    sees: { x: number; z: number } | null = null
  ) => {
    const { eye } = camera
    let toSee: Vec | null = null
    if (sees) {
      bend(camera, sees.x, 0, sees.z)
      toSee = [spot.x, spot.y, spot.z]
    }
    list.runs = []
    let many = 0
    for (const kind of kinds.values()) many += kind.still.many
    if (list.data.length < many * EACH) list.data = new Float32Array(many * EACH)
    let next = 0
    const groups: number[][] = DETAILS.map(() => [])
    for (const kind of kinds.values()) {
      const { still, reach } = kind
      if (!still.many) continue
      for (const group of groups) group.length = 0
      for (let one = 0; one < still.many; one++) {
        const at = one * EACH
        const size = still.data[at + 4]
        const tall = still.data[at + 5]
        bend(
          camera,
          still.data[at],
          still.data[at + 1] + ((reach.low + reach.high) / 2) * tall,
          still.data[at + 2]
        )
        // Things spring up a bit further than they're going to stay.
        const wide = Math.hypot(reach.wide * size, ((reach.high - reach.low) / 2) * tall) * 1.15
        if (toSee && reach.high * tall > 2.2) {
          const top = spot.y + ((reach.high - reach.low) / 2) * tall
          if (blocks(eye, toSee, spot.x, spot.z, top, reach.wide * size * 0.7)) continue
        }
        // Nobody wants to look at the inside of somebody's wall.
        if (clear && Math.hypot(spot.x - eye[0], spot.z - eye[2]) < clear + reach.wide * size) {
          const top = spot.y + ((reach.high - reach.low) / 2) * tall
          if (top > eye[1] - clear) continue
        }
        const dots = seen(spot.x, spot.y, spot.z, wide)
        if (dots) groups[detailFor(dots)].push(at)
      }
      groups.forEach((group, detail) => {
        if (!group.length) return
        list.runs.push({ kind, detail, from: next, many: group.length })
        for (const at of group) list.data.set(still.data.subarray(at, at + EACH), next++ * EACH)
      })
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, list.buffer)
    gl.bufferData(gl.ARRAY_BUFFER, list.data, gl.DYNAMIC_DRAW, 0, next * EACH)
  }

  const write = (
    data: Float32Array,
    at: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    size: number,
    tall: number,
    cell: number,
    roll: number,
    born: number,
    died: number,
    poked: number,
    paint = 0
  ) => {
    data[at] = x
    data[at + 1] = y
    data[at + 2] = z
    data[at + 3] = yaw
    data[at + 4] = size
    data[at + 5] = tall
    data[at + 6] = cell
    data[at + 7] = (Math.abs(x * 7 + z * 13) % 10) / 10 + paint * 1.01
    data[at + 8] = roll
    data[at + 9] = born
    data[at + 10] = died
    data[at + 11] = poked
  }

  return {
    /** Makes one more thing that's going to be wanted, and says whether that was the last. */
    ready: () => {
      for (const model of Object.keys(MODELS) as Model[]) {
        if (!kinds.has(model)) return void kindOf(model)
        const kind = kinds.get(model)!
        const next = DETAILS.findIndex((_, detail) => !kind.shapes[detail])
        if (next >= 0) return void shapeOf(kind, next)
      }
      return true
    },
    /** Everything that stays put, all over again. Only when something's come or gone. */
    clear: () => {
      for (const kind of kinds.values()) kind.still.many = 0
    },
    stand: (thing: Thing, born: number, died: number) => {
      const { still } = kindOf(thing.model)
      grow(still, still.many + 1)
      const { x, y, z, yaw = 0, size = 1, tall = size, roll = 0, cell = 0, paint } = thing
      const at = still.many++ * EACH
      write(still.data, at, x, y, z, yaw, size, tall, cell, roll, born, died, NEVER, paint)
    },
    /** Goes through everything that stays put, for what the camera can see. */
    look: (
      camera: Camera,
      aspect: number,
      tall: number,
      hole: Hole,
      clear = 0,
      sees: Gaze['sees'] = null
    ) => sort(inView, camera, looker(camera, aspect, tall, SPARE, hole), clear, sees),
    /** And for what's in the light, which is a square `reach` each way with `dots` across it. */
    light: (camera: Camera, shade: Float32Array, reach: number, dots: number) =>
      sort(inLight, camera, (x, y, z, wide) => {
        const across = shade[0] * x + shade[4] * y + shade[8] * z + shade[12]
        const up = shade[1] * x + shade[5] * y + shade[9] * z + shade[13]
        const edge = 1.06 + wide / reach
        return Math.abs(across) < edge && Math.abs(up) < edge ? (wide / reach) * (dots / 2) : 0
      }),
    /** Starts everything that moves off again, and gives back what to add them with. */
    begin: (): Move => {
      for (const kind of kinds.values()) kind.loose.many = 0
      return (model, x, y, z, yaw = 0, size = 1, tall = size, roll = 0, cell = 0) => {
        const { loose, pokes } = kindOf(model)
        grow(loose, loose.many + 1)
        const nth = loose.many++
        const poked = pokes?.get(nth) ?? NEVER
        write(loose.data, nth * EACH, x, y, z, yaw, size, tall, cell, roll, NEVER, 0, poked)
      }
    },
    /** Sends everything that moves, all in one go. */
    send: (camera: Camera, aspect: number, tall: number, hole: Hole) => {
      let room = 0
      for (const kind of kinds.values()) {
        if (kind.loose.many > kind.room) {
          kind.room = Math.ceil(kind.loose.many * 1.5)
          relaid = true
        }
        kind.from = room
        room += kind.room
      }
      if (loose.data.length < room * EACH) loose.data = new Float32Array(room * EACH)
      const seen = looker(camera, aspect, tall, 1, hole)
      loose.runs.length = 0
      for (const kind of kinds.values()) {
        const { loose: moved, reach, from } = kind
        if (!moved.many) continue
        let front = from
        let back = from + moved.many - 1
        let most = 0
        for (let one = 0; one < moved.many; one++) {
          const at = one * EACH
          const [size, tall] = [moved.data[at + 4], moved.data[at + 5]]
          bend(
            camera,
            moved.data[at],
            moved.data[at + 1] + ((reach.low + reach.high) / 2) * tall,
            moved.data[at + 2]
          )
          // They roll about, so there's no telling which way up any of it is.
          const long = Math.max(Math.abs(reach.low), Math.abs(reach.high)) * tall
          const dots = seen(spot.x, spot.y, spot.z, Math.hypot(reach.wide * size, long))
          most = Math.max(most, dots)
          const to = (dots ? front++ : back--) * EACH
          for (let part = 0; part < EACH; part++) loose.data[to + part] = moved.data[at + part]
        }
        kind.seen = front - from
        kind.detail = detailFor(most)
        loose.runs.push({ kind, detail: kind.detail, from, many: moved.many })
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, loose.buffer)
      if (relaid) gl.bufferData(gl.ARRAY_BUFFER, loose.data, gl.DYNAMIC_DRAW)
      else gl.bufferSubData(gl.ARRAY_BUFFER, 0, loose.data, 0, room * EACH)
      relaid = false
    },
    /** Where something is on the screen, from -1 to 1, and how big. Nothing if it's round the back. */
    where: (
      camera: Camera,
      aspect: number,
      tall: number,
      at: [number, number, number],
      wide: number
    ) => {
      bend(camera, ...at)
      const { x, y, z } = spot
      const { view: v } = camera
      if (!looker(camera, aspect, tall, 0.96, null)(x, y, z, wide)) return null
      const w = Math.max(0.01, v[3] * x + v[7] * y + v[11] * z + v[15])
      return {
        x: (v[0] * x + v[4] * y + v[8] * z + v[12]) / w,
        y: (v[1] * x + v[5] * y + v[9] * z + v[13]) / w,
        size: wide / HALF / w,
      }
    },
    /** Where a spot in the world ends up, once it's been bent. */
    stands: (camera: Camera, x: number, y: number, z: number): [number, number, number] => {
      bend(camera, x, y, z)
      return [spot.x, spot.y, spot.z]
    },
    /**
     * What's under somebody's finger, from everything that's really been drawn. It's only ever asked
     * when something's pressed. Nearer things win, and small things are easier to hit than they look.
     */
    pick: (camera: Camera, aspect: number, tall: number, x: number, y: number) => {
      const { view: v } = camera
      const dots = 2 / tall
      let best: Picked | null = null
      const look = (kind: Kind, data: Float32Array, at: number, nth: number, still: boolean) => {
        if (NOBODY.has(kind.model) || data[at + 10]) return
        const { reach } = kind
        const [size, high] = [data[at + 4], data[at + 5]]
        const middle = data[at + 1] + ((reach.low + reach.high) / 2) * high
        bend(camera, data[at], middle, data[at + 2])
        const { x: sx, y: sy, z: sz } = spot
        const w = v[3] * sx + v[7] * sy + v[11] * sz + v[15]
        // Anything that's there to be pressed wins, whatever's in front of it.
        const away = CALLS.has(kind.model) ? w - 1000 : w
        if (w < 0.5 || (best && away > best.away)) return
        const px = ((v[0] * sx + v[4] * sy + v[8] * sz + v[12]) / w - x) * aspect
        const py = (v[1] * sx + v[5] * sy + v[9] * sz + v[13]) / w - y
        const [least, most] = CALLS.has(kind.model) ? [26, 30] : [11, 13]
        const wide = Math.max(least * dots, (reach.wide * 0.72 * size) / HALF / w)
        const up = Math.max(most * dots, (((reach.high - reach.low) / 2) * high) / HALF / w)
        if (Math.abs(px) > wide || Math.abs(py) > up) return
        best = {
          model: kind.model,
          x: data[at],
          y: data[at + 1] + reach.high * high,
          z: data[at + 2],
          away,
          still,
          nth,
        }
      }
      for (const { kind, from, many } of inView.runs)
        for (let one = from; one < from + many; one++)
          look(kind, inView.data, one * EACH, one, true)
      for (const kind of kinds.values())
        for (let one = 0; one < kind.loose.many; one++)
          look(kind, kind.loose.data, one * EACH, one, false)
      return best as Picked | null
    },
    /** Gives something a wobble. It's one number, so nothing else has to be sent again. */
    poke: ({ model, x, z, still, nth }: Picked, now: number) => {
      const kind = kindOf(model)
      if (!still) return void (kind.pokes ??= new Map()).set(nth, now)
      const { data, many } = kind.still
      for (let at = 0; at < many * EACH; at += EACH)
        if (data[at] === Math.fround(x) && data[at + 2] === Math.fround(z)) data[at + 11] = now
      inView.data[nth * EACH + 11] = now
      gl.bindVertexArray(null)
      gl.bindBuffer(gl.ARRAY_BUFFER, inView.buffer)
      gl.bufferSubData(gl.ARRAY_BUFFER, (nth * EACH + 11) * 4, new Float32Array([now]))
    },
    /** Some of everybody who's standing about jumps up and down. */
    cheer: (models: readonly Model[], now: number, part: number) => {
      for (const model of models) {
        const { data, many } = kindOf(model).still
        for (let one = 0; one < many; one++)
          if ((one * 0.618) % 1 < part) data[one * EACH + 11] = now + ((one * 0.37) % 1) * 0.6
      }
    },
    drawStill: (which: 'view' | 'light') => {
      const list = which === 'view' ? inView : inLight
      for (const { kind, detail, from, many } of list.runs) draw(list, kind, detail, from, many)
    },
    /** For the shade it's all of them, because something out of sight can still have a shadow. */
    drawLoose: (which: 'view' | 'light') => {
      for (const { kind, detail, from, many } of loose.runs)
        if (which === 'view') draw(loose, kind, detail, from, kind.seen)
        else draw(loose, kind, Math.max(1, detail), from, many)
    },
    count: () => {
      const corners = ({ kind, detail, many }: Run) => (kind.shapes[detail]?.count ?? 0) * many
      return [...inView.runs, ...loose.runs].reduce((sum, run) => sum + corners(run), 0) / 3
    },
  }
}
export type Things = ReturnType<typeof makeThings>

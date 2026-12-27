import { at, EDGE, groundMesh, land, POND, rand, ROUND, smooth } from './land'
import { moving, smoking, standing, type Look, type Puff, type Thing } from './town'
import { build, MODELS, type Model } from './models'
import { CELL, drawPrints } from './prints'
import { picture, place, type Giant } from './giant'
import { CARD, GROUND, NOTHING, PUFFS, SKY, THINGS } from './shaders'
import { FLOATS } from './shapes'

/**
 * The world outside the website, in the round. There's one camera and one world, from the page filling
 * the screen to the whole planet, so there's never anything to cut between.
 *
 * It's meant to run on anything. It starts at a guess of what the computer can manage, and whenever
 * it can't keep up it does without something else.
 */

/** 12 to each thing: where, which way, how big, what's on it, and when it came and went. */
const EACH = 12
const FOV = (36 * Math.PI) / 180
const HALF = Math.tan(FOV / 2)
/** The big screen's 10 tall, and this is how high up the middle of it is. */
export const TALL = 10
const MIDDLE = 7.6
const START = TALL / 2 / HALF

/** From the best it gets to the least it'll do. `dots` is the most there can be across the screen. */
const GRADES = [
  { dots: 2, most: 2.6e6, shade: 2048, soft: true, every: 2, people: 1 },
  { dots: 1.5, most: 1.6e6, shade: 1536, soft: true, every: 3, people: 0.75 },
  { dots: 1, most: 1e6, shade: 1024, soft: false, every: 4, people: 0.5 },
  { dots: 0.75, most: 5.5e5, shade: 0, soft: false, every: 1, people: 0.25 },
  { dots: 0.55, most: 3e5, shade: 0, soft: false, every: 1, people: 0.1 },
]

type Vec = [number, number, number]
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const unit = (a: Vec): Vec => {
  const long = Math.hypot(...a) || 1
  return [a[0] / long, a[1] / long, a[2] / long]
}
const times = (a: Float32Array, b: Float32Array) => {
  const out = new Float32Array(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
  return out
}
const looking = (eye: Vec, right: Vec, up: Vec, back: Vec) =>
  new Float32Array([
    right[0], up[0], back[0], 0,
    right[1], up[1], back[1], 0,
    right[2], up[2], back[2], 0,
    -dot(right, eye), -dot(up, eye), -dot(back, eye), 1,
  ]) // prettier-ignore

const SUN = unit([-0.62, 0.62, 0.55])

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
const STILL: Nudge = [0, 0, 0]

/** Where the camera is. `zoom` goes from 0, at the page, to 1, with the whole world in view. */
export const cameraAt = (
  zoom: number,
  scale: number,
  aspect: number,
  lean: number,
  low = 0,
  nudge: Nudge = STILL
): Camera => {
  const curl = (1 / ROUND) * Math.max(0.012, zoom ** 3.2)
  const around = Math.PI / curl
  const spread = Math.min(around, 1700) - EDGE
  const far = START / scale
  const tilt = 0.6 * zoom ** 1.25
  const turn = lean * 0.07 * Math.min(1, zoom * 3)
  // It starts off looking straight at the page, and ends up looking at the middle of the world.
  const aim: Vec = [0, MIDDLE - far * (0.178 * zoom ** 1.7 + low * zoom), 0]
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

const compile = (gl: WebGL2RenderingContext, vertex: string, fragment: string) => {
  const program = gl.createProgram()!
  for (const [sort, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(sort)!
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    if (process.env.NODE_ENV === 'development' && !gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      console.error(gl.getShaderInfoLog(shader))
  }
  gl.linkProgram(program)
  const places = new Map<string, WebGLUniformLocation | null>()
  const uniform = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name))
    return places.get(name)!
  }
  return { program, uniform }
}
type Program = ReturnType<typeof compile>

export type Sight = {
  zoom: number
  scale: number
  lean: number
  /** Seconds to add for whatever's on its way somewhere. It goes below nothing when time does. */
  drift: number
  low?: number
  nudge?: Nudge
  /** Him, once he's king. */
  giant?: Giant | null
  /** From 0 to 1: how bad the air is, how much of the town's paved, and so on. */
  smog: number
  bare: number
  oil: number
  /** Once the page itself is too small to bother with, a picture of it goes up instead. */
  page: number
}

export const makeScene = (canvas: HTMLCanvasElement) => {
  const small = Math.min(screen.width, screen.height) < 700
  let grade = small || (navigator.hardwareConcurrency || 4) <= 4 ? 2 : 1
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: grade < 2 || (devicePixelRatio || 1) < 2,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  })
  if (!gl) return null

  const programs = new Map<boolean, { things: Program; ground: Program }>()
  const lit = (soft: boolean) => {
    const before = programs.get(soft)
    if (before) return before
    const made = {
      things: compile(gl, THINGS.vertex, THINGS.fragment(soft)),
      ground: compile(gl, GROUND.vertex, GROUND.fragment(soft)),
    }
    programs.set(soft, made)
    return made
  }
  const shading = compile(gl, THINGS.shade, NOTHING)
  const sky = compile(gl, SKY.vertex, SKY.fragment)
  const puffing = compile(gl, PUFFS.vertex, PUFFS.fragment)
  const empty = gl.createVertexArray()
  const card = compile(gl, CARD.vertex, CARD.fragment)
  const cards = new Map<string, WebGLTexture>()
  /** One of his pictures, on the graphics card. */
  const cardOf = (name: string) => {
    const before = cards.get(name)
    if (before) return before
    const made = texture(gl.CLAMP_TO_EDGE, true)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture(name, small))
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    if (cards.size > 9) {
      const old = [...cards.keys()].find((key) => key.startsWith('him'))!
      gl.deleteTexture(cards.get(old)!)
      cards.delete(old)
    }
    cards.set(name, made)
    return made
  }

  // ————————————————————————————— the ground
  const ground = (() => {
    const { points, faces } = groundMesh(...((small ? [110, 150] : [160, 220]) as [number, number]))
    const array = gl.createVertexArray()
    gl.bindVertexArray(array)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW)
    return { array, count: faces.length }
  })()

  // ————————————————————————————— things, each made the first time there is one
  type Kind = {
    array: WebGLVertexArrayObject
    buffer: WebGLBuffer
    count: number
    fixed: number[]
    loose: number[]
    was: number
    many: number
    fresh: boolean
  }
  const kinds = new Map<Model, Kind>()
  const kindOf = (model: Model) => {
    const before = kinds.get(model)
    if (before) return before
    const points = build(model)
    const array = gl.createVertexArray()!
    gl.bindVertexArray(array)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
    for (let one = 0; one < 4; one++) {
      gl.enableVertexAttribArray(one)
      gl.vertexAttribPointer(one, 3, gl.FLOAT, false, FLOATS * 4, one * 12)
    }
    const buffer = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    for (let one = 0; one < 3; one++) {
      gl.enableVertexAttribArray(4 + one)
      gl.vertexAttribPointer(4 + one, 4, gl.FLOAT, false, EACH * 4, one * 16)
      gl.vertexAttribDivisor(4 + one, 1)
    }
    const made: Kind = {
      array,
      buffer,
      count: points.length / FLOATS,
      fixed: [],
      loose: [],
      was: 0,
      many: 0,
      fresh: true,
    }
    kinds.set(model, made)
    return made
  }
  const pack = (into: number[], thing: Thing, born: number, died: number) => {
    const { x, y, z, yaw = 0, size = 1, tall = size, roll = 0, cell = 0 } = thing
    into.push(
      x,
      y,
      z,
      yaw,
      size,
      tall,
      cell,
      (Math.abs(x * 7 + z * 13) % 10) / 10,
      roll,
      born,
      died,
      0
    )
  }

  // ————————————————————————————— pictures
  const texture = (wrap: number, mips: boolean) => {
    const made = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, made)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR
    )
    return made
  }
  const prints = texture(gl.CLAMP_TO_EDGE, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawPrints())
  gl.generateMipmap(gl.TEXTURE_2D)
  // Any past this and the squares would start running into each other.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4)
  const rough = texture(gl.REPEAT, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, speckle(256))
  gl.generateMipmap(gl.TEXTURE_2D)

  let shadeSize = 0
  const shadows = texture(gl.CLAMP_TO_EDGE, false)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
  const frame = gl.createFramebuffer()
  const sizeShade = (size: number) => {
    if (size === shadeSize) return
    shadeSize = size
    gl.bindTexture(gl.TEXTURE_2D, shadows)
    const dots = Math.max(1, size)
    gl.texImage2D(
      gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, dots, dots, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null
    ) // prettier-ignore
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadows, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  // ————————————————————————————— puffs
  const puffs = { array: gl.createVertexArray(), buffer: gl.createBuffer(), many: 0 }
  gl.bindVertexArray(puffs.array)
  gl.bindBuffer(gl.ARRAY_BUFFER, puffs.buffer)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0)
  gl.vertexAttribDivisor(0, 1)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16)
  gl.vertexAttribDivisor(1, 1)
  gl.bindVertexArray(null)

  // ————————————————————————————— what's there
  const there = new Map<string, { thing: Thing; born: number; died: number }>()
  let known = ''
  let look: Look | null = null
  let waiting = Infinity

  /** Only when something's been bought, or taken away. */
  const settle = (next: Look, now: number) => {
    const key = JSON.stringify(next) + (grade > 2)
    if (key === known && now < waiting) return
    const first = !known
    known = key
    look = next
    waiting = Infinity
    const seen = new Set<string>()
    let late = 0
    standing(next, (name, thing) => {
      // It's got enough to do without the small things.
      if (grade > 2 && SMALL.has(thing.model)) return
      seen.add(name)
      const before = there.get(name)
      if (before && !before.died) before.thing = thing
      else {
        // They don't all come up at once.
        const born = first ? -100 : now + Math.min(1.6, late++ * 0.035)
        there.set(name, { thing, born, died: 0 })
      }
    })
    for (const [name, one] of there) {
      if (seen.has(name)) continue
      one.died ||= now
      if (now - one.died > 0.7) there.delete(name)
      else waiting = Math.min(waiting, now + 0.75)
    }
    for (const kind of kinds.values()) kind.fixed = []
    for (const { thing, born, died } of there.values())
      pack(kindOf(thing.model).fixed, thing, born, died)
    for (const kind of kinds.values()) kind.fresh = true

    const list: number[] = []
    let seed = 0
    smoking(next, ({ x, y, z, sort, size }: Puff) => list.push(x, y, z, 0, sort, size, seed++))
    puffs.many = list.length / 7
    gl.bindBuffer(gl.ARRAY_BUFFER, puffs.buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW)
  }

  const send = () => {
    for (const kind of kinds.values()) {
      if (!kind.fresh && !kind.loose.length && !kind.was) continue
      kind.was = kind.loose.length
      kind.fresh = false
      const all = new Float32Array(kind.fixed.length + kind.loose.length)
      all.set(kind.fixed)
      all.set(kind.loose, kind.fixed.length)
      kind.many = all.length / EACH
      gl.bindBuffer(gl.ARRAY_BUFFER, kind.buffer)
      gl.bufferData(gl.ARRAY_BUFFER, all, gl.DYNAMIC_DRAW)
    }
  }
  const drawKinds = () => {
    for (const kind of kinds.values()) {
      if (!kind.many) continue
      gl.bindVertexArray(kind.array)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, kind.count, kind.many)
    }
  }

  // ————————————————————————————— keeping up
  let usual = 1 / 60
  let slow = 0
  let quick = 0
  let before = 0
  let fixed = false
  /** Not worth trying again until then, or until the camera's gone somewhere else. */
  let until = 0
  let tried = 0
  let turns = 0
  let settled = 0
  let shade: Float32Array = new Float32Array(16)
  /**
   * Goes by how long frames really take. Some browsers only ever do thirty a second, to save the
   * battery, and doing with less doesn't help that. So if it didn't help, it's put back, and it has
   * another go later on, because by then there'll be a lot more out there.
   */
  const keepUp = (dt: number, zoom: number) => {
    settled += dt
    until -= dt
    // The first second's all getting things ready, and a tab that's been away proves nothing.
    if (settled < 1.2 || dt > 0.4 || fixed) return
    usual += (dt - usual) * 0.04
    if (before) {
      if (settled < 2.6) return
      if (usual > before * 0.88) {
        grade -= 1
        until = 25
        tried = zoom
      }
      before = 0
      settled = slow = 0
      return
    }
    if (until > 0 && Math.abs(zoom - tried) < 0.12) return
    slow = dt > 1 / 42 ? slow + dt : Math.max(0, slow - dt * 0.6)
    quick = dt < 1 / 55 ? quick + dt : 0
    if (slow > 1.5 && !before && grade < GRADES.length - 1) {
      before = usual
      grade += 1
      slow = 0
      settled = 0
      quick = -60
    } else if (quick > 12 && grade > 0 && !small) {
      grade -= 1
      quick = -60
      settled = 0
    }
  }

  const draw = (now: number, dt: number, sight: Sight) => {
    if (!look || gl.isContextLost()) return null
    const wide = canvas.clientWidth
    const tall = canvas.clientHeight
    if (!wide || !tall) return null
    keepUp(dt, sight.zoom)
    const { dots, most, shade: across, soft, every, people } = GRADES[grade]
    const scale = Math.min(dots, devicePixelRatio || 1, Math.sqrt(most / (wide * tall)))
    const [w, h] = [Math.round(wide * scale), Math.round(tall * scale)]
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const camera = cameraAt(
      sight.zoom,
      sight.scale,
      wide / tall,
      sight.lean,
      sight.low,
      sight.nudge
    )
    const { eye, curl, spread, space } = camera
    const middle: Vec = [0, -1 / curl, 0]
    turns += 1

    // ————— everything that's moved
    for (const kind of kinds.values()) kind.loose = []
    let nth = 0
    moving(look, now + sight.drift, (thing) => {
      // On something slow, there's less traffic.
      if (people < 1 && MOVERS.has(thing.model) && rand(nth++) > people) return
      pack(kindOf(thing.model).loose, thing, -100, 0)
    })
    const width = (TALL * wide) / tall
    const base = land(0, 0)
    const stand: Thing = { model: 'legs', x: 0, y: base, z: 0, size: width / 11, tall: 1 }
    pack(kindOf('legs').loose, stand, -100, 0)
    pack(
      kindOf('frame').loose,
      { model: 'frame', x: 0, y: MIDDLE, z: 0, size: width / 10, tall: 1 },
      -100,
      0
    )
    if (sight.page > 0) {
      const page: Thing = { model: 'page', x: 0, y: MIDDLE, z: 0.02, size: width / 10, tall: 1 }
      pack(kindOf('page').loose, { ...page, cell: CELL.site }, -100, 0)
    }
    if (look.owned.crown) {
      const top: Thing = { model: 'crown', x: 0, y: MIDDLE + TALL / 2, z: -0.2, size: width / 10 }
      pack(kindOf('crown').loose, top, -100, 0)
    }
    send()

    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.CULL_FACE)
    gl.disable(gl.BLEND)

    // ————— what's in the shade, which doesn't have to be worked out every time
    const reach = 34 + 42 * smooth(0.3, 0.95, sight.zoom)
    if (across && (turns % every === 0 || shadeSize !== across)) {
      sizeShade(across)
      const target: Vec = [0, -reach * 0.55 * smooth(0.4, 1, sight.zoom), reach * 0.12]
      const right = unit(cross([0, 1, 0], SUN))
      const up = cross(SUN, right)
      const from: Vec = [
        target[0] + SUN[0] * 160,
        target[1] + SUN[1] * 160,
        target[2] + SUN[2] * 160,
      ]
      const lens = new Float32Array(16)
      lens[0] = lens[5] = 1 / reach
      lens[10] = -2 / 320
      lens[14] = -1
      lens[15] = 1
      shade = times(lens, looking(from, right, up, SUN))
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.viewport(0, 0, across, across)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.useProgram(shading.program)
      gl.uniformMatrix4fv(shading.uniform('view'), false, shade)
      gl.uniform1f(shading.uniform('curl'), curl)
      gl.uniform1f(shading.uniform('spread'), spread)
      gl.uniform1f(shading.uniform('now'), now)
      drawKinds()
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }

    gl.viewport(0, 0, w, h)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, shadows)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, prints)
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, rough)
    gl.activeTexture(gl.TEXTURE0)

    const { things, ground: earth } = lit(soft)
    const share = ({ program, uniform }: Program) => {
      gl.useProgram(program)
      gl.uniformMatrix4fv(uniform('view'), false, camera.view)
      gl.uniformMatrix4fv(uniform('shade'), false, shade)
      gl.uniform3fv(uniform('eye'), eye)
      gl.uniform3fv(uniform('sun'), SUN)
      gl.uniform3fv(uniform('middle'), middle)
      gl.uniform1f(uniform('curl'), curl)
      gl.uniform1f(uniform('spread'), spread)
      gl.uniform1f(uniform('space'), space)
      gl.uniform1f(uniform('smog'), sight.smog)
      gl.uniform1f(uniform('now'), now)
      gl.uniform1f(uniform('haze'), (1 - space) / (190 + camera.far * 2.6))
      gl.uniform1f(uniform('shaded'), across ? reach : 0)
      gl.uniform1i(uniform('shadows'), 0)
      gl.uniform1i(uniform('prints'), 1)
      gl.uniform1i(uniform('rough'), 2)
    }
    share(things)
    gl.uniform1f(things.uniform('dusk'), 0.34)
    drawKinds()

    share(earth)
    gl.uniform1f(earth.uniform('town'), 10 + look.growth * 46)
    gl.uniform1f(earth.uniform('taken'), look.takeover)
    gl.uniform1f(earth.uniform('bare'), sight.bare)
    gl.uniform1f(earth.uniform('oil'), sight.oil)
    const [x, z] = at(POND.angle, POND.far)
    gl.uniform3f(earth.uniform('pond'), x, z, POND.wide - 0.4)
    gl.disable(gl.CULL_FACE)
    gl.bindVertexArray(ground.array)
    gl.drawElements(gl.TRIANGLES, ground.count, gl.UNSIGNED_INT, 0)

    // The sky goes on last, where there isn't anything else, so nothing's coloured in twice.
    gl.useProgram(sky.program)
    gl.depthFunc(gl.LEQUAL)
    gl.depthMask(false)
    const aspect = wide / tall
    const ahead = cross(camera.right, camera.up).map((one) => -one)
    const [aside, above, turned] = sight.nudge ?? STILL
    const [c, s] = [Math.cos(turned), Math.sin(turned)]
    const across_ = camera.right.map(
      (one, at) => HALF * (one * aspect * c - camera.up[at] * aspect * s)
    )
    const upwards = camera.up.map((one, at) => HALF * (one * c + camera.right[at] * s))
    gl.uniformMatrix3fv(sky.uniform('lens'), false, [
      ...across_,
      ...upwards,
      ...ahead.map((one, at) => one - across_[at] * aside - upwards[at] * above),
    ])
    gl.uniform3fv(sky.uniform('eye'), eye)
    gl.uniform3fv(sky.uniform('middle'), middle)
    gl.uniform1f(sky.uniform('size'), 1 / curl)
    gl.uniform1f(sky.uniform('smog'), sight.smog)
    gl.uniform1f(sky.uniform('space'), space)
    gl.uniform1f(sky.uniform('now'), now)
    gl.bindVertexArray(empty)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    // Him, in between the sky and the world. Anything that's round the front goes on at the very end.
    const puts = sight.giant ? place(sight.giant, { x: 0, y: 0 }, edgeOf(camera), aspect, now) : []
    const standUp = (front: boolean) => {
      const some = puts.filter((one) => one.front === front)
      if (!some.length) return
      gl.useProgram(card.program)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      if (front) gl.disable(gl.DEPTH_TEST)
      gl.bindVertexArray(empty)
      const at = middleOf(camera, aspect)
      for (const { what, x, y, wide: w, tall: h, turn, flip, dim } of some) {
        gl.bindTexture(gl.TEXTURE_2D, cardOf(what))
        gl.uniform4f(card.uniform('box'), at.x + x * c - y * s, at.y + x * s + y * c, w, h)
        gl.uniform4f(
          card.uniform('lean'),
          Math.cos(turn + turned),
          Math.sin(turn + turned),
          aspect,
          flip ? 1 : 0
        )
        gl.uniform1f(card.uniform('depth'), 0.99999)
        gl.uniform1f(card.uniform('dim'), dim)
        gl.uniform1f(card.uniform('behind'), front ? 0 : 1)
        gl.uniform1i(card.uniform('card'), 0)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
    }
    standUp(false)

    if (puffs.many) {
      gl.useProgram(puffing.program)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.uniformMatrix4fv(puffing.uniform('view'), false, camera.view)
      gl.uniform1f(puffing.uniform('curl'), curl)
      gl.uniform1f(puffing.uniform('spread'), spread)
      gl.uniform1f(puffing.uniform('now'), now)
      gl.uniform3fv(puffing.uniform('across'), camera.right)
      gl.uniform3fv(puffing.uniform('above'), camera.up)
      gl.bindVertexArray(puffs.array)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, puffs.many)
      gl.disable(gl.BLEND)
    }
    standUp(true)
    gl.depthMask(true)
    gl.bindVertexArray(null)
    return camera
  }

  /** Makes a few more things ready each time it's asked, so nothing has to be made in the middle of moving. */
  const ready = () => {
    const next = (Object.keys(MODELS) as Model[]).find((model) => !kinds.has(model))
    if (next) kindOf(next)
    else {
      lit(true)
      lit(false)
    }
    return !next
  }

  return {
    settle,
    draw,
    ready,
    /** Gets one of his pictures ready before it's wanted. */
    pose: (name: string) => void cardOf(name),
    /** How it's getting on, for anybody who wants to know. */
    grade: () => grade,
    regrade: (to: number) => {
      grade = to
      fixed = true
    },
    count: () => [...kinds.values()].reduce((sum, { count, many }) => sum + (count / 3) * many, 0),
    stop: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}
export type { Camera as SceneCamera }
export type Scene = NonNullable<ReturnType<typeof makeScene>>

const SMALL = new Set<Model>(['stump', 'green_coat', 'red_coat', 'blue_coat', 'cross', 'sheep'])
const MOVERS = new Set<Model>(['red', 'blue', 'cream', 'black', 'red_coat', 'cross'])

/** Soft noise that joins up at the edges, for the ground. */
const speckle = (size: number) => {
  const sum = new Float32Array(size * size)
  for (const [cells, loud] of [
    [8, 0.5],
    [16, 0.27],
    [32, 0.15],
    [64, 0.08],
  ]) {
    const step = size / cells
    const value = (x: number, y: number) =>
      rand(((x + cells) % cells) + ((y + cells) % cells) * cells * 1.37 + cells * 91)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const [i, j] = [Math.floor(x / step), Math.floor(y / step)]
        const [u, v] = [smooth(0, 1, x / step - i), smooth(0, 1, y / step - j)]
        const top = value(i, j) * (1 - u) + value(i + 1, j) * u
        const low = value(i, j + 1) * (1 - u) + value(i + 1, j + 1) * u
        sum[y * size + x] += (top * (1 - v) + low * v) * loud
      }
  }
  return Uint8Array.from(sum, (one) => Math.max(0, Math.min(255, one * 255)))
}

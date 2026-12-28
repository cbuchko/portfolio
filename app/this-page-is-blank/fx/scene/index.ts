import {
  cross,
  edgeOf,
  HALF,
  looking,
  MIDDLE,
  middleOf,
  STILL,
  TALL,
  times,
  unit,
  cameraAt,
  AHEAD,
  pickedOut,
  type Camera,
  type Gaze,
  type Sight,
  type Vec,
} from './camera'
import { at, groundMesh, land, POND, rand, ringAt, smooth, EDGE } from './land'
import {
  bodies,
  clearOf,
  moving,
  smoking,
  standing,
  type Body,
  type Look,
  type Puff,
  type Thing,
} from './town'
import type { Model } from './models'
import { CELL, drawPrints } from './prints'
import { picture, place } from './giant'
import { drawHim, friendSoon, whenever } from '../photos'
import { BODY, CARD, GROUND, HOLE, NOTHING, PUFFS, SKY, THINGS } from './shaders'
import { makeThings, type Hole, type Picked } from './things'

/**
 * The world outside the website, in the round. There's one camera and one world, from the page filling
 * the screen to the whole planet, so there's never anything to cut between.
 *
 * It's meant to run on anything. Nothing's drawn that can't be seen, and nothing's worked out again
 * unless it's changed. It starts at a guess of what the computer can manage, and whenever it can't
 * keep up it does without something else.
 */

/** From the best it gets to the least it'll do. `dots` is the most there can be across the screen. */
const GRADES = [
  { dots: 2, most: 2.6e6, shade: 2048, soft: true, every: 2, people: 1 },
  { dots: 1.5, most: 1.6e6, shade: 1536, soft: true, every: 3, people: 0.75 },
  { dots: 1, most: 1e6, shade: 1024, soft: false, every: 4, people: 0.5 },
  { dots: 0.75, most: 5.5e5, shade: 0, soft: false, every: 1, people: 0.25 },
  { dots: 0.55, most: 3e5, shade: 0, soft: false, every: 1, people: 0.1 },
]

const SUN = unit([-0.62, 0.62, 0.55])

/** What it's told to do, and somewhere to put each number it needs. */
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
    // The things that never change only have to be said the once.
    for (const { program, uniform } of Object.values(made)) {
      gl.useProgram(program)
      gl.uniform3fv(uniform('sun'), SUN)
      gl.uniform1i(uniform('shadows'), 0)
      gl.uniform1i(uniform('prints'), 1)
      gl.uniform1i(uniform('rough'), 2)
      gl.uniform1f(uniform('dusk'), 0.34)
      gl.uniform3f(uniform('pond'), ...at(POND.angle, POND.far), POND.wide - 0.4)
    }
    return made
  }
  const shading = compile(gl, THINGS.shade, NOTHING)
  const sky = compile(gl, SKY.vertex, SKY.fragment)
  const puffing = compile(gl, PUFFS.vertex, PUFFS.fragment)
  const empty = gl.createVertexArray()
  const holing = compile(gl, HOLE, NOTHING)
  const card = compile(gl, CARD.vertex, CARD.fragment)
  const person = compile(gl, BODY.vertex, BODY.fragment)
  const cards = new Map<string, WebGLTexture>()
  /** One of his pictures, on the graphics card. */
  const face = { x: 0, y: 0, size: 0 }
  const cardOf = (name: string) => {
    const before = cards.get(name)
    if (before) return before
    const made = texture(gl.CLAMP_TO_EDGE, true)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture(name, small))
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    if (cards.size > 24) {
      const old = [...cards.keys()].find((key) => key.startsWith('head'))!
      gl.deleteTexture(cards.get(old)!)
      cards.delete(old)
    }
    cards.set(name, made)
    return made
  }

  // ————————————————————————————— whoever's there in person
  const people = new Map<string, WebGLTexture | null>()
  const onto = (name: string, drawn: HTMLCanvasElement) => {
    if (gl.isContextLost()) return
    const made = texture(gl.CLAMP_TO_EDGE, true)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawn)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    people.set(name, made)
  }
  /** A drawing of somebody. They aren't there until there's been time to do it. */
  const personOf = (who: Body['who'], up: boolean, sly: number) => {
    const name = `${who}${up ? '/up' : ''}/${sly}`
    const before = people.get(name)
    if (before !== undefined) return before
    people.set(name, null)
    const how = { level: 5, sly }
    if (who !== 'rummage') friendSoon(who, PERSON, how, (drawn) => onto(name, drawn))
    else
      whenever(() => {
        const drawn = document.createElement('canvas')
        drawn.width = PERSON * 1.2
        drawn.height = PERSON * 1.5
        const pen = drawn.getContext('2d')!
        pen.scale(drawn.width / 100, drawn.width / 100)
        drawHim(pen, { wears: 'tie', mood: 'smile', arms: up ? 'up' : 'down' }, how)
        onto(name, drawn)
      })
    return null
  }
  /** Something for them to stand on, so that they don't look stuck on. */
  const shadeOf = () => {
    const before = people.get('shade')
    if (before) return before
    const drawn = document.createElement('canvas')
    drawn.width = drawn.height = 64
    const pen = drawn.getContext('2d')!
    const soft = pen.createRadialGradient(32, 32, 0, 32, 32, 31)
    soft.addColorStop(0, 'rgb(20 10 14 / 0.62)')
    soft.addColorStop(0.55, 'rgb(20 10 14 / 0.34)')
    soft.addColorStop(1, 'rgb(20 10 14 / 0)')
    pen.fillStyle = soft
    pen.fillRect(0, 0, 64, 64)
    onto('shade', drawn)
    return people.get('shade')!
  }
  /** Where each of them was last time, for anybody who wants to press one. */
  let here: Body[] = []

  // ————————————————————————————— the ground
  const RINGS = small ? 110 : 160
  const AROUND = small ? 150 : 220
  let mesh: ReturnType<typeof groundMesh> | null = groundMesh(RINGS, AROUND)
  const ground = gl.createVertexArray()
  /** Makes a bit more of the ground, and says whether it's all there. */
  const layGround = (ms?: number) => {
    if (!mesh) return true
    if (!mesh.more(ms)) return false
    gl.bindVertexArray(ground)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, mesh.points, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.faces, gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    mesh = null
    return true
  }
  /** How many rings of it there are before the rest's round the other side. */
  const ringsFor = ({ eye, curl, spread }: Camera) => {
    const round = 1 / curl
    const away = Math.hypot(eye[0], eye[1] + round, eye[2])
    const turned = Math.acos(Math.min(1, (eye[1] + round) / away))
    // The mountains stick up over the edge a bit.
    const most =
      turned + Math.acos(Math.min(1, (round - 6) / away)) + Math.acos(round / (round + 18))
    let ring = 1
    for (; ring < RINGS; ring++) {
      const d = ringAt(ring, RINGS)
      const far = smooth(55, EDGE, d)
      if ((d + spread * far * Math.sqrt(far)) * curl > most) break
    }
    return Math.min(RINGS, ring + 1)
  }

  const things = makeThings(gl)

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
  let flying = -1
  /** Prints everything there is to print, again if they've picked another flag. */
  const print = (flag: number) => {
    if (flag === flying) return
    flying = flag
    gl.bindTexture(gl.TEXTURE_2D, prints)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawPrints(flag))
    gl.generateMipmap(gl.TEXTURE_2D)
  }
  print(0)
  // Any past this and the squares would start running into each other.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4)
  const rough = texture(gl.REPEAT, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, speckle(256))
  gl.generateMipmap(gl.TEXTURE_2D)

  let shadeSize = 0
  const shadows = texture(gl.CLAMP_TO_EDGE, false)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
  const shaded = gl.createFramebuffer()
  /** The shade of everything that stays put, which is kept, and what moves goes on a copy of it. */
  const keptShade = gl.createRenderbuffer()
  const kept = gl.createFramebuffer()
  /** Whether what's in there is still right. */
  let keeps = false
  const sizeShade = (size: number) => {
    if (size === shadeSize) return
    shadeSize = size
    keeps = false
    gl.bindTexture(gl.TEXTURE_2D, shadows)
    gl.texImage2D(
      gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null
    ) // prettier-ignore
    gl.bindFramebuffer(gl.FRAMEBUFFER, shaded)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadows, 0)
    gl.bindRenderbuffer(gl.RENDERBUFFER, keptShade)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, size, size)
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, keptShade)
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
  /** Until then something's still springing up, or on its way back down. */
  let busy = 0
  /** The same for anything that's only wobbling, which doesn't change what's in the shade. */
  let lively = 0
  /** Anybody who's gone indoors for a bit, and when they'll be back. */
  const indoors = new Map<string, number>()
  /** Whether it's worth looking through everything that stays put again. */
  let changed = true

  /** Only when something's been bought, or taken away. */
  const settle = (next: Look, now: number) => {
    for (const [name, back] of indoors) if (now > back) indoors.delete(name)
    const key = JSON.stringify(next) + (grade > 2) + [...indoors.keys()].join()
    if (key === known && now < waiting) return []
    const first = !known
    known = key
    look = next
    waiting = Infinity
    const seen = new Set<string>()
    let late = 0
    const arrived: Thing[] = []
    standing(next, (name, thing) => {
      // It's got enough to do without the small things.
      if (grade > 2 && SMALL.has(thing.model)) return
      if (indoors.has(name)) return
      seen.add(name)
      const before = there.get(name)
      if (before && !before.died) before.thing = thing
      else {
        // They don't all come up at once.
        const born = first ? -100 : now + Math.min(1.6, late++ * 0.035)
        there.set(name, { thing, born, died: 0 })
        if (!first) arrived.push(thing)
      }
    })
    for (const [name, one] of there) {
      if (seen.has(name)) continue
      one.died ||= now
      if (now - one.died > 0.7) there.delete(name)
      else waiting = Math.min(waiting, now + 0.75)
    }
    things.clear()
    for (const { thing, born, died } of there.values()) {
      things.stand(thing, born, died)
      busy = Math.max(busy, born + 1.7, died && died + 0.7)
    }
    changed = true

    const list: number[] = []
    let seed = 0
    smoking(next, ({ x, y, z, sort, size }: Puff) => list.push(x, y, z, 0, sort, size, seed++))
    puffs.many = list.length / 7
    gl.bindBuffer(gl.ARRAY_BUFFER, puffs.buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW)
    return arrived
  }
  /** Something that never stays where it is, and where it's got to. */
  const chased = { model: '', x: 0, y: 0, z: 0, found: false }
  const chasing =
    (put: ReturnType<typeof things.begin>): typeof put =>
    (model, x, y, z, ...rest) => {
      if (model === chased.model && !chased.found) Object.assign(chased, { x, y, z, found: true })
      put(model, x, y, z, ...rest)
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
  /** Where the camera was the last time everything was looked through, and what it was looking for. */
  const last = {
    zoom: -1,
    lean: 0,
    low: 0,
    x: 0,
    y: 0,
    turn: 0,
    across: 0,
    wide: 0,
    tall: 0,
    rings: 1,
    gaze: { ...AHEAD },
  }
  let shadedAt = -1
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

  const thinned = (put: ReturnType<typeof things.begin>, people: number) => {
    if (people >= 1) return put
    // On something slow, there's less traffic.
    let nth = 0
    const some: typeof put = (model, ...rest) => {
      if (MOVERS.has(model) && rand(nth++) > people) return
      put(model, ...rest)
    }
    return some
  }

  const base = land(0, 0)
  const draw = (now: number, dt: number, sight: Sight, wide: number, tall: number) => {
    if (!look || gl.isContextLost() || !wide || !tall) return null
    layGround()
    print(sight.flag)
    keepUp(dt, sight.zoom)
    const { dots, most, shade: across, soft, every, people } = GRADES[grade]
    const scale = Math.min(dots, devicePixelRatio || 1, Math.sqrt(most / (wide * tall)))
    const [w, h] = [Math.round(wide * scale), Math.round(tall * scale)]
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const { zoom, lean, low = 0, nudge = STILL, gaze = AHEAD } = sight
    const aspect = wide / tall
    const camera = cameraAt(zoom, sight.scale, aspect, lean, low, nudge, gaze)
    const { eye, curl, spread, space } = camera
    const middle: Vec = [0, -1 / curl, 0]
    turns += 1

    // ————— the page goes over the top of all this, so there's no sense in drawing what's behind it
    const width = TALL * aspect
    const corners = sight.page > 0 ? null : cornersOf(camera, width)
    const hole = corners && holeOf(corners)

    // ————— everything that's moved
    const put = things.begin()
    chased.found = false
    moving(
      look,
      now + sight.drift,
      thinned(
        clearOf(chased.model ? chasing(put) : put, eye, camera.far * (1 + pickedOut(gaze) * 0.9)),
        people
      )
    )
    put('legs', 0, base, 0, 0, width / 11, 1)
    put('frame', 0, MIDDLE, 0, 0, width / 10, 1)
    // Nobody needs it drawn unless they're round the back.
    if (eye[2] < 1) {
      const across = Math.min(0.8, width / 12)
      put('badge', 0, MIDDLE + 1.5, 0, 0, across)
    }
    if (sight.page > 0) put('page', 0, MIDDLE, 0.02, 0, width / 10, 1, 0, CELL.site)
    if (look.owned.crown) put('crown', 0, MIDDLE + TALL / 2, -0.2, 0, width / 10)
    things.send(camera, aspect, h, hole)

    // ————— and everything that hasn't, if there's any chance of seeing something else
    const reach = 34 + 42 * smooth(0.3, 0.95, zoom)
    if (
      changed ||
      Math.abs(zoom - last.zoom) > 0.006 ||
      Math.abs(lean - last.lean) > 0.12 ||
      Math.abs(low - last.low) > 0.01 ||
      Math.abs(nudge[0] - last.x) + Math.abs(nudge[1] - last.y) > 0.02 ||
      Math.abs(nudge[2] - last.turn) > 0.02 ||
      last.across !== across ||
      last.wide !== w ||
      last.tall !== h ||
      strayed(gaze, last.gaze, camera.far)
    ) {
      // Where they're looking from makes no difference to what's in the shade.
      const lit = changed || Math.abs(zoom - last.zoom) > 0.006 || last.across !== across
      changed = false
      const [x, y, turn] = nudge
      Object.assign(last, { zoom, lean, low, x, y, turn, across, wide: w, tall: h })
      Object.assign(last.gaze, gaze)
      last.rings = ringsFor(camera)
      // By the time it's looked through again the page might have got a bit smaller.
      things.look(camera, aspect, h, hole && shrunk(hole), pickedOut(gaze) * 5, gaze.sees)
      if (lit) {
        if (across) things.light(camera, shadeFor(zoom, reach), reach, across)
        keeps = false
      }
    }

    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.CULL_FACE)
    gl.disable(gl.BLEND)

    // ————— what's in the shade, which doesn't have to be worked out every time
    if (across && (turns % every === 0 || shadeSize !== across)) {
      sizeShade(across)
      shade = shadeFor(zoom, reach)
      gl.viewport(0, 0, across, across)
      gl.useProgram(shading.program)
      gl.uniformMatrix4fv(shading.uniform('view'), false, shade)
      gl.uniform1f(shading.uniform('curl'), curl)
      gl.uniform1f(shading.uniform('spread'), spread)
      gl.uniform1f(shading.uniform('now'), now)
      // While the world's bending, or something's going up, there isn't anything worth keeping.
      const steady = zoom === shadedAt && now > busy
      shadedAt = zoom
      if (steady && !keeps) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, kept)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        things.drawStill('light')
        keeps = true
      }
      if (!steady) keeps = false
      if (keeps) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, kept)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, shaded)
        gl.blitFramebuffer(
          0, 0, across, across, 0, 0, across, across, gl.DEPTH_BUFFER_BIT, gl.NEAREST
        ) // prettier-ignore
        gl.bindFramebuffer(gl.FRAMEBUFFER, shaded)
      } else {
        gl.bindFramebuffer(gl.FRAMEBUFFER, shaded)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        things.drawStill('light')
      }
      things.drawLoose('light')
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

    if (corners) {
      // Right at the front, so that nothing behind it gets coloured in.
      gl.useProgram(holing.program)
      gl.uniform4fv(holing.uniform('corners'), corners)
      gl.colorMask(false, false, false, false)
      gl.disable(gl.CULL_FACE)
      gl.bindVertexArray(empty)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.enable(gl.CULL_FACE)
      gl.colorMask(true, true, true, true)
    }

    const { things: solid, ground: earth } = lit(soft)
    const share = ({ program, uniform }: Program) => {
      gl.useProgram(program)
      gl.uniformMatrix4fv(uniform('view'), false, camera.view)
      gl.uniformMatrix4fv(uniform('shade'), false, shade)
      gl.uniform3fv(uniform('eye'), eye)
      gl.uniform3fv(uniform('middle'), middle)
      gl.uniform1f(uniform('curl'), curl)
      gl.uniform1f(uniform('spread'), spread)
      gl.uniform1f(uniform('space'), space)
      gl.uniform1f(uniform('smog'), sight.smog)
      gl.uniform1f(uniform('now'), now)
      gl.uniform1f(uniform('haze'), (1 - space) / (190 + camera.far * 2.6))
      gl.uniform1f(uniform('shaded'), across ? reach : 0)
    }
    share(solid)
    gl.uniform3fv(solid.uniform('coat'), COATS[sight.flag] ?? COATS[0])
    things.drawStill('view')
    things.drawLoose('view')

    share(earth)
    gl.uniform1f(earth.uniform('town'), 10 + look.growth * 46)
    gl.uniform1f(earth.uniform('taken'), look.takeover)
    gl.uniform1f(earth.uniform('bare'), sight.bare)
    gl.uniform1f(earth.uniform('oil'), sight.oil)
    gl.disable(gl.CULL_FACE)
    gl.bindVertexArray(ground)
    gl.drawElements(gl.TRIANGLES, last.rings * AROUND * 6, gl.UNSIGNED_INT, 0)

    // The sky goes on last, where there isn't anything else, so nothing's coloured in twice.
    gl.useProgram(sky.program)
    gl.depthFunc(gl.LEQUAL)
    gl.depthMask(false)
    const ahead = cross(camera.right, camera.up).map((one) => -one)
    const [aside, above, turned] = nudge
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
    const head = puts.find(({ what }) => what.startsWith('head'))
    if (head) {
      const from = middleOf(camera, aspect)
      Object.assign(face, { x: (from.x + head.x) / aspect, y: from.y + head.y, size: head.tall })
    }
    const standUp = (front: boolean) => {
      const some = puts.filter((one) => one.front === front)
      if (!some.length) return
      gl.useProgram(card.program)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      if (front) gl.disable(gl.DEPTH_TEST)
      gl.bindVertexArray(empty)
      const at = middleOf(camera, aspect)
      for (const { what, x, y, wide: w, tall: h, turn, flip, dim, glows } of some) {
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
        gl.uniform1f(card.uniform('behind'), front || glows ? 0 : 1)
        gl.uniform1i(card.uniform('card'), 0)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
    }
    standUp(false)

    here = bodies(look, now, gaze.turn)
    if (here.length) {
      gl.useProgram(person.program)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.bindVertexArray(empty)
      gl.uniformMatrix4fv(person.uniform('view'), false, camera.view)
      gl.uniform1i(person.uniform('card'), 0)
      // It's evening, and the worse the air is the browner everybody looks.
      const { smog } = sight
      gl.disable(gl.CULL_FACE)
      for (const { who, x, y, z, tall: high, flip } of here) {
        // He waves his arms about when he's telling people things.
        const up = who === 'rummage' && now % 2.4 < 1.1
        const drawn = personOf(who, up, look.sly)
        if (!drawn) continue
        const floor = who === 'rummage' ? y : land(x, z) + 0.08
        const stand = (
          what: WebGLTexture,
          from: number,
          wide: number,
          tall: number,
          above: Vec,
          tint: number[]
        ) => {
          gl.bindTexture(gl.TEXTURE_2D, what)
          gl.uniform3fv(person.uniform('foot'), things.stands(camera, x, from, z))
          gl.uniform3fv(
            person.uniform('across'),
            camera.right.map((one) => one * wide)
          )
          gl.uniform3fv(
            person.uniform('above'),
            above.map((one) => one * tall)
          )
          gl.uniform1f(person.uniform('flip'), flip ? 1 : 0)
          gl.uniform4fv(person.uniform('tint'), tint)
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        }
        const away: Vec = [-Math.sin(gaze.turn), 0, -Math.cos(gaze.turn)]
        if (who !== 'rummage') stand(shadeOf(), floor, high * 0.7, high * 0.36, away, [1, 1, 1, 1])
        // There's a bit of nothing under their feet on the paper they're drawn on.
        const tint = [1, 0.95 - smog * 0.12, 0.9 - smog * 0.26, 1]
        stand(drawn, y - high * 0.05, high * 0.8, high, camera.up, tint)
      }
      gl.enable(gl.CULL_FACE)
      gl.disable(gl.BLEND)
    }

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

  /**
   * Makes a bit more of it ready each time it's asked, so nothing has to be made in the middle of
   * moving. Says whether that's everything.
   */
  let lights = 0
  const ready = () => {
    if (!layGround(6)) return false
    const till = performance.now() + 5
    while (!things.ready()) if (performance.now() > till) return false
    if (lights < 2) lit(lights++ === (grade < 2 ? 1 : 0))
    return lights > 1
  }

  return {
    settle,
    draw,
    ready,
    where: (camera: Camera, wide: number, tall: number, { x, y, z, size = 1 }: Thing) =>
      things.where(camera, wide / tall, tall, [x, y + 1.4 * size, z], 2.1 * size),
    /** Keeps an eye on one of the ones that move, until it's told to look for something else. */
    chase: (model: string): Thing | null => {
      chased.model = model
      const { x, y, z, found } = chased
      return found ? { model: model as Model, x, y, z, size: 1.2 } : null
    },
    /** Whether anything's still springing up, or on its way back down. */
    busy: (now: number) => now < busy || now < lively,
    /** Where a spot is on the screen, wherever that is, and how far away. It's behind us if that's below 0. */
    at: (camera: Camera, x: number, y: number, z: number) => {
      const [a, b, c] = things.stands(camera, x, y, z)
      const { view: v } = camera
      const w = v[3] * a + v[7] * b + v[11] * c + v[15]
      const by = Math.max(0.01, Math.abs(w))
      return {
        x: (v[0] * a + v[4] * b + v[8] * c + v[12]) / by,
        y: (v[1] * a + v[5] * b + v[9] * c + v[13]) / by,
        w,
      }
    },
    /** What somebody's just pressed, going from -1 to 1 each way. It gives a wobble if it's anything. */
    prod: (
      camera: Camera,
      wide: number,
      tall: number,
      x: number,
      y: number,
      now: number
    ): Prodded | null => {
      for (const { who, x: a, y: b, z: c, tall: high } of here) {
        const [fx, fy, fz] = things.stands(camera, a, b + high * 0.5, c)
        const { view: v } = camera
        const w = v[3] * fx + v[7] * fy + v[11] * fz + v[15]
        if (w < 0.5) continue
        const across = ((v[0] * fx + v[4] * fy + v[8] * fz + v[12]) / w - x) * (wide / tall)
        const up = (v[1] * fx + v[5] * fy + v[9] * fz + v[13]) / w - y
        const size = high / 2 / HALF / w
        if (Math.abs(across) < size * 0.8 && Math.abs(up) < size)
          return { who, x: a, y: b + high, z: c }
      }
      const found = things.pick(camera, wide / tall, tall, x, y)
      if (!found) return null
      things.poke(found, now)
      lively = Math.max(lively, now + 0.9)
      return found
    },
    /** How much of the crowd liked what they heard. */
    cheer: (part: number, now: number) => {
      things.cheer(COATED, now, part)
      changed = true
      lively = now + 1.9
    },
    /** Sends somebody indoors for a while. They'll be back when they think it's safe. */
    hide: ({ x, z }: { x: number; z: number }, now: number) => {
      for (const [name, { thing }] of there)
        if (thing.x === x && thing.z === z && SHY.has(thing.model)) indoors.set(name, now + 14)
      waiting = now
    },
    /** Where his head is, across and up from the middle, and how much of the height it is. */
    face: () => face,
    /** Gets one of his pictures ready before it's wanted, and says whether it hadn't been. */
    pose: (name: string) => {
      const fresh = !cards.has(name)
      cardOf(name)
      return fresh
    },
    /** How it's getting on, for anybody who wants to know. */
    grade: () => grade,
    regrade: (to: number) => {
      grade = to
      fixed = true
    },
    count: things.count,
    stop: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}
export type Scene = NonNullable<ReturnType<typeof makeScene>>

/** What was pressed: something in the world, or somebody who's there in person. */
export type Prodded = Picked | (Pick<Picked, 'x' | 'y' | 'z'> & { who: Body['who'] })

/** How many dots across they're drawn. */
const PERSON = 200
/** What the houses get painted, to go with the flag. */
const COATS = [
  [0.42, 0.045, 0.035],
  [0.06, 0.05, 0.07],
  [0.02, 0.2, 0.1],
]
/** Whether they've moved far enough since the last time that there might be something else to see. */
const strayed = (now: Readonly<Gaze>, was: Gaze, far: number) =>
  now.sees !== was.sees ||
  Math.abs(now.turn - was.turn) > 0.03 ||
  Math.abs(now.tilt - was.tilt) > 0.03 ||
  Math.abs(now.close - was.close) > 0.02 * now.close ||
  Math.abs(now.x - was.x) + Math.abs(now.z - was.z) > far * 0.02

/** Which way the sun sees it all from. */
const shadeFor = (zoom: number, reach: number) => {
  const target: Vec = [0, -reach * 0.55 * smooth(0.4, 1, zoom), reach * 0.12]
  const right = unit(cross([0, 1, 0], SUN))
  const up = cross(SUN, right)
  const from: Vec = [target[0] + SUN[0] * 160, target[1] + SUN[1] * 160, target[2] + SUN[2] * 160]
  const lens = new Float32Array(16)
  lens[0] = lens[5] = 1 / reach
  lens[10] = -2 / 320
  lens[14] = -1
  lens[15] = 1
  return times(lens, looking(from, right, up, SUN))
}

/** The corners of the page, right at the front, and in a bit so that nothing shows round the edge. */
const cornersOf = ({ view }: Camera, width: number) => {
  const corners = new Float32Array(16)
  for (let one = 0; one < 4; one++) {
    const x = (one & 1 ? 0.496 : -0.496) * width
    const y = MIDDLE + (one & 2 ? 0.496 : -0.496) * TALL
    const w = view[3] * x + view[7] * y + view[15]
    // Any nearer than this and it'd be behind the camera.
    if (w < 0.01) return null
    corners[one * 4] = view[0] * x + view[4] * y + view[12]
    corners[one * 4 + 1] = view[1] * x + view[5] * y + view[13]
    corners[one * 4 + 2] = -w
    corners[one * 4 + 3] = w
  }
  return corners
}
/** The biggest straight box that fits in there. */
const holeOf = (corners: Float32Array): Hole => {
  const [x, y] = [0, 1].map((part) =>
    [0, 1, 2, 3].map((one) => corners[one * 4 + part] / corners[one * 4 + 3])
  )
  return {
    left: Math.max(x[0], x[2]),
    right: Math.min(x[1], x[3]),
    low: Math.max(y[0], y[1]),
    high: Math.min(y[2], y[3]),
  }
}
const shrunk = ({ left, right, low, high }: NonNullable<Hole>): Hole => ({
  left: left + 0.08,
  right: right - 0.08,
  low: low + 0.08,
  high: high - 0.08,
})

/** The ones who'd rather not be asked. */
const COATED = ['green_coat', 'red_coat', 'blue_coat', 'cross'] as const
const SHY = new Set<Model>(COATED)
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

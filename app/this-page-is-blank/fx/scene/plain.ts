import { picture, place as places, type Put } from './giant'
import { cameraAt, edgeOf, middleOf, type Camera, type Sight } from './camera'
import type { Prodded } from './index'
import { EDGE, land, SEA, smooth } from './land'
import { standing, type Look, type Thing } from './town'

/**
 * The same world for anything that can't do the other one. It's the same camera and the same things in
 * the same places, only they're flat, and there's no light or shade.
 */

const TONES: Record<string, [colour: string, wide: number, tall: number]> = {
  pine: ['#2f5a37', 0.9, 2.3],
  oak: ['#4f7a3c', 1.2, 1.9],
  stump: ['#8a5f3a', 0.4, 0.3],
  cottage: ['#e8dcc2', 1.8, 2],
  terrace: ['#d8c3a5', 2.4, 2],
  cabin: ['#c9d2cf', 1.8, 2],
  flat: ['#c4a98e', 2.4, 3.2],
  lowrise: ['#b8ab9a', 2, 8],
  office: ['#7f8a96', 2, 8],
  glassy: ['#5f8fae', 2, 9],
  statue: ['#e2a93b', 2.6, 6],
  palace: ['#ece4d4', 13, 6],
  factory: ['#a08878', 7, 6],
  letter: ['#fdf6e4', 3, 5],
}

/** The ground, from the edge in, a ring at a time: the corners of each bit of it, and how high it is. */
const groundBits = () => {
  const bits = []
  for (let far = 34; far >= 0; far--)
    for (let one = 0; one < 72; one++) {
      const corners = [
        [far, one],
        [far, one + 1.04],
        [far + 1.04, one + 1.04],
        [far + 1.04, one],
      ].map(([a, b]) => {
        const d = EDGE * (a / 35) ** 1.7
        const turn = (b / 72) * Math.PI * 2
        return { x: Math.sin(turn) * d, z: Math.cos(turn) * d }
      })
      const { x, z } = corners[0]
      bits.push({ corners, high: land(x, z), near: Math.hypot(x, z) < 45 })
    }
  return bits
}

export const makePlain = (canvas: HTMLCanvasElement) => {
  const pen = canvas.getContext('2d')!
  let things: Thing[] = []
  const bits = groundBits()
  let known = ''
  let drawn = ''
  const settle = (look: Look): Thing[] => {
    const key = JSON.stringify(look)
    if (key === known) return []
    known = key
    drawn = ''
    things = []
    standing(look, (_, thing) => things.push(thing))
    return []
  }
  const draw = (now: number, _dt: number, sight: Sight, wide: number, tall: number) => {
    if (!wide || !tall) return null
    const camera = cameraAt(
      sight.zoom,
      sight.scale,
      wide / tall,
      sight.lean,
      sight.low,
      sight.nudge,
      sight.gaze
    )
    // It's only worth doing again when something's different.
    const puts = sight.giant
      ? places(sight.giant, { x: 0, y: 0 }, edgeOf(camera), wide / tall, now)
      : []
    const key = [
      camera.eye.map((one) => one.toFixed(2)),
      wide,
      tall,
      sight.smog.toFixed(2),
      sight.giant ? now : '',
    ].join()
    if (key === drawn) return camera
    drawn = key
    if (canvas.width !== wide || canvas.height !== tall) {
      canvas.width = wide
      canvas.height = tall
    }
    const { view, curl, spread, eye, space } = camera
    const place = (x: number, high: number, z: number) => {
      const d = Math.hypot(x, z) || 1e-6
      const far = smooth(55, EDGE, d)
      const turn = (d + spread * far * Math.sqrt(far)) * curl
      const r = 1 / curl
      const [s, c] = [Math.sin(turn), Math.cos(turn)]
      const p = [(x / d) * s * (r + high), (r + high) * c - r, (z / d) * s * (r + high)]
      const up = [(x / d) * s, c, (z / d) * s]
      const seen = up.reduce((sum, one, at) => sum + one * (eye[at] - p[at]), 0) > 0
      const [px, py, w] = [0, 1, 3].map(
        (row) => view[row] * p[0] + view[4 + row] * p[1] + view[8 + row] * p[2] + view[12 + row]
      )
      return { x: ((px / w + 1) * wide) / 2, y: ((1 - py / w) * tall) / 2, w, seen }
    }
    const sky = pen.createLinearGradient(0, 0, 0, tall)
    const dirty = sight.smog > 0.5
    sky.addColorStop(0, space > 0.5 ? '#04050c' : dirty ? '#1c1416' : '#26345f')
    sky.addColorStop(1, space > 0.5 ? '#0a0d1c' : dirty ? '#8a4a26' : '#f2a878')
    pen.fillStyle = sky
    pen.fillRect(0, 0, wide, tall)
    const at = middleOf(camera, wide / tall)
    const half = tall / 2
    const stand = ({ what, x, y, wide: w, tall: h, turn, flip, dim }: Put) => {
      const turned = sight.nudge?.[2] ?? 0
      const [c, s] = [Math.cos(turned), Math.sin(turned)]
      pen.save()
      pen.translate(wide / 2 + (at.x + x * c - y * s) * half, half - (at.y + x * s + y * c) * half)
      pen.rotate(-turn - turned)
      pen.scale(flip ? -half : half, half)
      pen.globalAlpha = dim
      pen.drawImage(picture(what, true), -w / 2, -h / 2, w, h)
      pen.restore()
    }
    for (const put of puts) if (!put.front) stand(put)
    for (const { corners, high, near } of bits) {
      const spots = corners.map((spot) => place(spot.x, Math.max(SEA, high), spot.z))
      if (!spots[0].seen || spots.some(({ w }) => w < 1)) continue
      const paved = near && sight.smog > 0.2
      pen.fillStyle =
        high < SEA
          ? '#24516f'
          : paved
            ? '#77706b'
            : high > 5
              ? '#8d8a92'
              : dirty
                ? '#6d6a3e'
                : '#6f9a4f'
      pen.beginPath()
      for (const spot of spots) pen.lineTo(spot.x, spot.y)
      pen.fill()
    }
    const seen = things
      .map((thing) => ({ thing, at: place(thing.x, thing.y, thing.z) }))
      .filter(({ at }) => at.seen && at.w > 2)
      .sort((a, b) => b.at.w - a.at.w)
    for (const { thing, at } of seen) {
      const [colour, w, h] = TONES[thing.model] ?? ['#b9a48c', 3, 3]
      const size = ((thing.size ?? 1) * tall * 1.54) / at.w
      pen.fillStyle = colour
      if (thing.model === 'pine') {
        pen.beginPath()
        pen.moveTo(at.x - (w * size) / 2, at.y)
        pen.lineTo(at.x, at.y - h * size)
        pen.lineTo(at.x + (w * size) / 2, at.y)
        pen.fill()
      } else pen.fillRect(at.x - (w * size) / 2, at.y - h * size, w * size, h * size)
    }
    for (const put of puts) if (put.front) stand(put)
    return camera
  }
  return {
    settle,
    draw,
    ready: () => true,
    busy: () => false,
    // There's not enough to it for anything to be pointed at.
    where: (): { x: number; y: number; size: number } | null => null,
    chase: (): Thing | null => null,
    at: (camera: Camera, x: number, y: number, z: number) => {
      const { view: v, curl } = camera
      const out = Math.hypot(x, z) || 1e-6
      const [s, c] = [Math.sin(out * curl), Math.cos(out * curl)]
      const r = 1 / curl + y
      const [a, b, d] = [(x / out) * s * r, r * c - 1 / curl, (z / out) * s * r]
      const w = v[3] * a + v[7] * b + v[11] * d + v[15]
      const by = Math.max(0.01, Math.abs(w))
      return {
        x: (v[0] * a + v[4] * b + v[8] * d + v[12]) / by,
        y: (v[1] * a + v[5] * b + v[9] * d + v[13]) / by,
        w,
      }
    },
    prod: (): Prodded | null => null,
    hide: () => {},
    cheer: () => {},
    face: () => ({ x: 0, y: 0.3, size: 0.9 }),
    pose: (name: string) => {
      picture(name, true)
      return false
    },
    stop: () => {},
  }
}

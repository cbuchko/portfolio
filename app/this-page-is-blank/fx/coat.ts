import { art, type Pen } from './brush'

/**
 * What everybody with a coat's made out of, whoever they are. Each part's filled in flat, then
 * furred, and then the same lamp's shone over all of them.
 */

export const INK = '#241b26'
/** What a shadow's made of. */
export const SHADE = '32 20 44'

export type Spot = readonly [x: number, y: number]
/** Which way the hair lies, from anywhere on him. */
export type Flow = (x: number, y: number) => Spot

// ————————————————————————————————————————————————— how they're made

const PATHS = new Map<string, Path2D>()
export const pathOf = (text: string) => {
  let path = PATHS.get(text)
  if (!path) PATHS.set(text, (path = new Path2D(text)))
  return path
}

/** The right half of something, from the top of it to the bottom, and then the same back up again. */
export const both = (x: number, y: number, ...curves: number[][]) => {
  let back = ''
  let [px, py] = [x, y]
  for (const [ax, ay, bx, by, cx, cy] of curves) {
    back = `C${100 - bx} ${by} ${100 - ax} ${ay} ${100 - px} ${py} ${back}`
    ;[px, py] = [cx, cy]
  }
  return `M${x} ${y} ${curves.map((one) => `C${one.join(' ')}`).join(' ')} ${px === 50 ? '' : `L${100 - px} ${py}`} ${back}Z`
}

/** Somewhere along a curve, and which way it's going there. */
export const along = ([a, b, c, d]: readonly Spot[], t: number) => {
  const u = 1 - t
  const at = (i: 0 | 1) =>
    u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i]
  const goes = (i: 0 | 1) =>
    3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i])
  const [gx, gy] = [goes(0), goes(1)]
  const long = Math.hypot(gx, gy) || 1
  return { x: at(0), y: at(1), gx: gx / long, gy: gy / long }
}
/** Something long and round, as wide as it says it is at every part of it, and round at both ends. */
export const tube = (spine: readonly Spot[], wide: (t: number) => number, from = 0, to = 1) => {
  const STEPS = 40
  const sides: string[][] = [[], []]
  for (let step = 0; step <= STEPS; step++) {
    const t = from + ((to - from) * step) / STEPS
    const { x, y, gx, gy } = along(spine, t)
    for (const side of [0, 1]) {
      const out = (wide(t) / 2) * (side ? 1 : -1)
      sides[side].push(`${(x - gy * out).toFixed(2)} ${(y + gx * out).toFixed(2)}`)
    }
  }
  const [left, right] = sides
  const round = (t: number) => (wide(t) / 2).toFixed(2)
  const [first, last] = [round(from), round(to)]
  return `M${left.join('L')}A${last} ${last} 0 0 1 ${right.at(-1)}L${right.reverse().join('L')}A${first} ${first} 0 0 1 ${left[0]}Z`
}
/** A ring round something like that. It bends the way it would if the thing's round. */
export const ring = (
  spine: readonly Spot[],
  wide: (t: number) => number,
  from: number,
  to: number,
  spare = 0,
  tip = false
) => {
  const across = (t: number, back: boolean) => {
    const bend = back && tip ? 24 : 1.6
    const { x, y, gx, gy } = along(spine, t)
    const out = (wide(t) / 2 + spare) * (back ? -1 : 1)
    const at = (side: number, on: number) =>
      `${(x + gy * out * side + gx * on).toFixed(2)} ${(y - gx * out * side + gy * on).toFixed(2)}`
    return `${at(1, 0)}Q${at(0, bend * 2)} ${at(-1, 0)}`
  }
  return `M${across(from, false)}L${across(to, true)}Z`
}

// ————————————————————————————————————————————————— their coats

type Coat = { edge: Path2D; dark: Path2D; light: Path2D }
const COATS = new Map<string, Coat>()
/** How many dots there are to one of whatever we're measuring in, and how far past the edge it goes. */
const FINE = 4
const SPARE = 6
let tester: Pen | null = null
/**
 * Whether somewhere's inside something. It's filled in once and then looked up, because there are
 * thousands of hairs, and asking about them one at a time takes longer than drawing them does.
 */
const insideOf = (path: Path2D, [x, y, w, h]: number[]) => {
  tester ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  const wide = Math.ceil((w + SPARE * 2) * FINE)
  const tall = Math.ceil((h + SPARE * 2) * FINE)
  // It only ever gets bigger, since making it any other size is the slow part.
  const { canvas } = tester
  if (canvas.width < wide) canvas.width = wide
  if (canvas.height < tall) canvas.height = tall
  tester.setTransform(1, 0, 0, 1, 0, 0)
  tester.clearRect(0, 0, wide, tall)
  tester.setTransform(FINE, 0, 0, FINE, (SPARE - x) * FINE, (SPARE - y) * FINE)
  tester.fill(path)
  const { data } = tester.getImageData(0, 0, wide, tall)
  return (px: number, py: number) => {
    const across = Math.floor((px - x + SPARE) * FINE)
    const over = Math.floor((py - y + SPARE) * FINE)
    if (across < 0 || over < 0 || across >= wide || over >= tall) return false
    return data[(over * wide + across) * 4 + 3] > 127
  }
}
/**
 * The hair on a part of somebody. Each one's thick where it grows and nothing at the end of it. The ones
 * round the edge are kept apart, because they go on behind and they're what makes it look soft.
 */
export const coatOf = (
  text: string,
  [x, y, w, h]: number[],
  flow: Flow,
  long: number,
  feathers = false
) => {
  const before = COATS.get(text)
  if (before) return before
  const holds = insideOf(pathOf(text), [x, y, w, h])
  const coat: Coat = { edge: new Path2D(), dark: new Path2D(), light: new Path2D() }
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const hair = (to: Path2D, px: number, py: number, dx: number, dy: number, thick: number) => {
    const size = Math.hypot(dx, dy) || 1
    const [nx, ny] = [(-dy / size) * thick, (dx / size) * thick]
    // They all bend a bit, and always downhill.
    const [mx, my] = [px + dx * 0.55, py + dy * 0.5 - size * 0.06]
    if (feathers) {
      // Widest in the middle, and round at the end.
      to.moveTo(px, py)
      to.bezierCurveTo(
        px + dx * 0.3 - nx,
        py + dy * 0.3 - ny,
        px + dx - nx,
        py + dy - ny,
        px + dx,
        py + dy
      )
      to.bezierCurveTo(px + dx + nx, py + dy + ny, px + dx * 0.3 + nx, py + dy * 0.3 + ny, px, py)
      return
    }
    to.moveTo(px - nx, py - ny)
    to.quadraticCurveTo(mx - nx * 0.7, my - ny * 0.7, px + dx, py + dy)
    to.quadraticCurveTo(mx + nx * 0.7, my + ny * 0.7, px + nx, py + ny)
  }
  // A feather's a lot wider than a hair, so there are a lot fewer of them.
  const wide = feathers ? 2.4 : 1
  for (let left = Math.min(5200, w * h * 1.7) / wide; left > 0; left -= 1) {
    const px = x + random() * w
    const py = y + random() * h
    if (!holds(px, py)) continue
    const [fx, fy] = flow(px, py)
    const size = Math.hypot(fx, fy) || 1
    const reach = (long * (0.65 + random() * 0.7)) / size
    const stray = (random() - 0.5) * 0.5
    const dx = (fx - fy * stray) * reach
    const dy = (fy + fx * stray) * reach
    if (!holds(px + dx, py + dy))
      hair(
        coat.edge,
        px,
        py,
        dx * (feathers ? 0.8 : 1.05),
        dy * (feathers ? 0.8 : 1.05),
        feathers ? 1.05 : 0.62
      )
    else if (random() < 0.42)
      hair(random() < 0.55 ? coat.dark : coat.light, px, py, dx, dy, feathers ? 0.62 : 0.2)
  }
  COATS.set(text, coat)
  return coat
}

export type Lamp = CanvasGradient | null
/** Up on the left, the way a photographer would have it. By the end, it's from underneath. */
export const lampOver = (pen: Pen, x: number, y: number, reach: number): Lamp => {
  if (art.level < 4) return null
  const under = Math.min(1, Math.max(0, (art.sly - 0.5) * 2))
  const lamp = pen.createRadialGradient(
    x - reach * (0.34 - 0.2 * under),
    y - reach * (0.46 - 0.86 * under),
    0,
    x - reach * 0.08,
    y - reach * (0.12 - 0.3 * under),
    reach * 1.16
  )
  lamp.addColorStop(0, `rgb(255 250 240 / ${0.3 - 0.06 * under})`)
  lamp.addColorStop(0.45, 'rgb(255 250 240 / 0)')
  lamp.addColorStop(0.5, `rgb(${SHADE} / 0)`)
  lamp.addColorStop(0.78, `rgb(${SHADE} / ${0.15 + 0.1 * under})`)
  lamp.addColorStop(1, `rgb(${SHADE} / ${0.42 + 0.18 * under})`)
  return lamp
}

export type Furry = { box: number[]; flow: Flow; long?: number; feathers?: boolean }
/** One part of somebody: what colour it is, the hair on it, and the light on all of that. */
export const part = (pen: Pen, text: string, colour: string, lamp: Lamp, furry?: Furry) => {
  const path = pathOf(text)
  const coat =
    furry && art.level > 4
      ? coatOf(text, furry.box, furry.flow, furry.long ?? 3.4, furry.feathers)
      : null
  if (coat) {
    pen.fillStyle = colour
    pen.fill(coat.edge)
    if (lamp) {
      pen.fillStyle = lamp
      pen.fill(coat.edge)
    }
  }
  pen.fillStyle = colour
  pen.fill(path)
  if (coat) {
    // Feathers lie flatter than hair does.
    const much = furry?.feathers ? 0.6 : 1
    pen.fillStyle = `rgb(${SHADE} / ${0.2 * much})`
    pen.fill(coat.dark)
    pen.fillStyle = `rgb(255 250 240 / ${0.26 * much})`
    pen.fill(coat.light)
  }
  if (!lamp) return
  pen.fillStyle = lamp
  pen.fill(path)
}
export const fill = (pen: Pen, text: string, colour: string | CanvasGradient) => {
  pen.fillStyle = colour
  pen.fill(pathOf(text))
}
export const stroke = (pen: Pen, text: string, colour: string, width: number) => {
  pen.strokeStyle = colour
  pen.lineWidth = width
  pen.lineCap = pen.lineJoin = 'round'
  pen.stroke(pathOf(text))
}
/** Draws something that never comes out over the edge of something else. */
export const inside = (pen: Pen, text: string, draw: () => void) => {
  pen.save()
  pen.clip(pathOf(text))
  draw()
  pen.restore()
}
/** A soft shadow, squashed to whatever size it needs to be. */
export const shadow = (pen: Pen, x: number, y: number, rx: number, ry: number, much: number) => {
  pen.save()
  pen.translate(x, y)
  pen.scale(rx, ry)
  if (art.level < 4) {
    pen.fillStyle = `rgb(${SHADE} / ${much * 0.42})`
    pen.beginPath()
    pen.arc(0, 0, 0.8, 0, Math.PI * 2)
  } else {
    const soft = pen.createRadialGradient(0, 0, 0, 0, 0, 1)
    soft.addColorStop(0, `rgb(${SHADE} / ${much})`)
    soft.addColorStop(0.55, `rgb(${SHADE} / ${much * 0.55})`)
    soft.addColorStop(1, `rgb(${SHADE} / 0)`)
    pen.fillStyle = soft
    pen.beginPath()
    pen.arc(0, 0, 1, 0, Math.PI * 2)
  }
  pen.fill()
  pen.restore()
}
export const ellipse = (pen: Pen, x: number, y: number, rx: number, ry: number, colour: string) => {
  pen.fillStyle = colour
  pen.beginPath()
  pen.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2)
  pen.fill()
}

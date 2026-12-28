import type { Mood } from '../game/types'
import { art, mix, type Pen } from './brush'
import { drawCrown, furOver } from './crown'

/**
 * Rummage. He's one animal under one light, however many parts he's drawn in: every part's filled in
 * flat, then furred, and then the same lamp's shone over all of them. Nothing on him has a shine of
 * its own but his eyes, his nose and his crown.
 *
 * He's 100 wide and 125 tall, and he looks straight out of it.
 */

const INK = '#241b26'
export const FUR = '#a39a9c'
export const DARK = '#4a414b'
const PALE = '#f6eee3'
const EAR = '#d9a7a0'
/** What a shadow's made of. */
const SHADE = '32 20 44'

export type Spot = readonly [x: number, y: number]
/** Which way the hair lies, from anywhere on him. */
type Flow = (x: number, y: number) => Spot

/** How it's got up. All of it creeps in, over the whole of the game. */
export type Pose = {
  mood?: Mood
  /** How far down it has been patted, from 0 to 1. */
  press?: number
  blink?: boolean
  wears?: 'scarf' | 'tie' | 'crown'
  scarf?: string
  arms?: 'down' | 'up' | 'left'
  /** Where his wrists are, if his hands are round something. Whoever's drawing that draws them. */
  wrists?: readonly Spot[]
  /** Which side his tail comes round, so it isn't behind what he's holding. */
  tail?: 'left' | 'right'
  /** Half of him, for when his head has to be able to go off and do things. */
  only?: 'head' | 'body'
}

// ————————————————————————————————————————————————— how he's made

const PATHS = new Map<string, Path2D>()
const pathOf = (text: string) => {
  let path = PATHS.get(text)
  if (!path) PATHS.set(text, (path = new Path2D(text)))
  return path
}

/** The right half of something, from the top of it to the bottom, and then the same back up again. */
const both = (x: number, y: number, ...curves: number[][]) => {
  let back = ''
  let [px, py] = [x, y]
  for (const [ax, ay, bx, by, cx, cy] of curves) {
    back = `C${100 - bx} ${by} ${100 - ax} ${ay} ${100 - px} ${py} ${back}`
    ;[px, py] = [cx, cy]
  }
  return `M${x} ${y} ${curves.map((one) => `C${one.join(' ')}`).join(' ')} ${px === 50 ? '' : `L${100 - px} ${py}`} ${back}Z`
}

/** Somewhere along a curve, and which way it's going there. */
const along = ([a, b, c, d]: readonly Spot[], t: number) => {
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
const tube = (spine: readonly Spot[], wide: (t: number) => number, from = 0, to = 1) => {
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
const ring = (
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

// ————————————————————————————————————————————————— his coat

type Coat = { edge: Path2D; dark: Path2D; light: Path2D }
const COATS = new Map<string, Coat>()
let tester: Pen | null = null
/**
 * The hair on a part of him. Each one's thick where it grows and nothing at the end of it. The ones
 * round the edge are kept apart, because they go on behind and they're what makes it look soft.
 */
const coatOf = (text: string, [x, y, w, h]: number[], flow: Flow, long: number) => {
  const before = COATS.get(text)
  if (before) return before
  tester ??= document.createElement('canvas').getContext('2d')!
  const path = pathOf(text)
  const coat: Coat = { edge: new Path2D(), dark: new Path2D(), light: new Path2D() }
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const hair = (to: Path2D, px: number, py: number, dx: number, dy: number, thick: number) => {
    const size = Math.hypot(dx, dy) || 1
    const [nx, ny] = [(-dy / size) * thick, (dx / size) * thick]
    // They all bend a bit, and always downhill.
    const [mx, my] = [px + dx * 0.55, py + dy * 0.5 - size * 0.06]
    to.moveTo(px - nx, py - ny)
    to.quadraticCurveTo(mx - nx * 0.7, my - ny * 0.7, px + dx, py + dy)
    to.quadraticCurveTo(mx + nx * 0.7, my + ny * 0.7, px + nx, py + ny)
  }
  for (let left = Math.min(5200, w * h * 1.7); left > 0; left -= 1) {
    const px = x + random() * w
    const py = y + random() * h
    if (!tester.isPointInPath(path, px, py)) continue
    const [fx, fy] = flow(px, py)
    const size = Math.hypot(fx, fy) || 1
    const reach = (long * (0.65 + random() * 0.7)) / size
    const stray = (random() - 0.5) * 0.5
    const dx = (fx - fy * stray) * reach
    const dy = (fy + fx * stray) * reach
    if (!tester.isPointInPath(path, px + dx, py + dy))
      hair(coat.edge, px, py, dx * 1.05, dy * 1.05, 0.62)
    else if (random() < 0.42) hair(random() < 0.55 ? coat.dark : coat.light, px, py, dx, dy, 0.2)
  }
  COATS.set(text, coat)
  return coat
}

type Lamp = CanvasGradient | null
/** Up on the left, the way a photographer would have it. By the end, it's from underneath. */
const lampOver = (pen: Pen, x: number, y: number, reach: number): Lamp => {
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

type Furry = { box: number[]; flow: Flow; long?: number }
/** One part of him: what colour it is, the hair on it, and the light on all of that. */
const part = (pen: Pen, text: string, colour: string, lamp: Lamp, furry?: Furry) => {
  const path = pathOf(text)
  const coat =
    furry && art.level > 4 ? coatOf(text, furry.box, furry.flow, furry.long ?? 3.4) : null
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
    pen.fillStyle = `rgb(${SHADE} / 0.2)`
    pen.fill(coat.dark)
    pen.fillStyle = 'rgb(255 250 240 / 0.26)'
    pen.fill(coat.light)
  }
  if (!lamp) return
  pen.fillStyle = lamp
  pen.fill(path)
}
const fill = (pen: Pen, text: string, colour: string | CanvasGradient) => {
  pen.fillStyle = colour
  pen.fill(pathOf(text))
}
const stroke = (pen: Pen, text: string, colour: string, width: number) => {
  pen.strokeStyle = colour
  pen.lineWidth = width
  pen.lineCap = pen.lineJoin = 'round'
  pen.stroke(pathOf(text))
}
/** Draws something that never comes out over the edge of something else. */
const inside = (pen: Pen, text: string, draw: () => void) => {
  pen.save()
  pen.clip(pathOf(text))
  draw()
  pen.restore()
}
/** A soft shadow, squashed to whatever size it needs to be. */
const shadow = (pen: Pen, x: number, y: number, rx: number, ry: number, much: number) => {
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
const ellipse = (pen: Pen, x: number, y: number, rx: number, ry: number, colour: string) => {
  pen.fillStyle = colour
  pen.beginPath()
  pen.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2)
  pen.fill()
}

// ————————————————————————————————————————————————— his head

const HEAD = both(
  50,
  17,
  [66, 16.6, 79, 26, 83, 40],
  [85.4, 46, 90, 50.6, 96, 54.4],
  [93, 57.4, 89.6, 58.7, 86.4, 58.8],
  [88.2, 62.4, 90.4, 65, 93, 67],
  [88.4, 69.4, 83.6, 69.7, 79.4, 68.8],
  [79.4, 70.8, 79.8, 72.4, 80.6, 74],
  [76, 74.2, 72.6, 73.4, 70, 72.4],
  [64.6, 77.6, 57.6, 80.2, 50, 80.2]
)
const FACE = both(
  50,
  49,
  [53.4, 41.4, 61.4, 36.6, 69.4, 36.7],
  [76.6, 36.9, 81.6, 40.6, 84.2, 45],
  [86.4, 48.9, 89.6, 52.2, 93, 54.7],
  [90.2, 56.7, 86.8, 57.3, 83.8, 57.2],
  [85.6, 61.4, 87.6, 64, 89.8, 66.1],
  [85.6, 67.8, 81.2, 67.6, 77, 66.5],
  [77, 68.4, 77.4, 70.4, 78, 72],
  [74.2, 72, 71.2, 71.2, 68.8, 70],
  [63.4, 75.8, 57, 78.6, 50, 78.6]
)
/** Down from the top of his head to his nose, and it's gone by the time it gets there. */
const STRIPE = both(
  50,
  17,
  [52, 17, 54.4, 17.2, 55.6, 17.6],
  [53.6, 24, 52.9, 32, 52.7, 39],
  [52.5, 46, 51.6, 52, 50, 57]
)
const MASKS = [
  'M52.4 54.4 C55 45 64.4 41.4 72.6 44 C80.6 46.6 86.4 53 88.4 59.2 C83.4 65.8 75.4 68.4 67.8 66.8 C60.2 65.2 54.2 61.4 52.4 54.4 Z',
  'M47.6 54.4 C45 45 35.6 41.4 27.4 44 C19.4 46.6 13.6 53 11.6 59.2 C16.6 65.8 24.6 68.4 32.200 66.8 C39.8 65.2 45.8 61.4 47.6 54.4 Z',
]
const MUZZLE = both(50, 55.6, [56.4, 55.6, 62.4, 59.4, 62.6, 65.2], [62.8, 71.6, 56.6, 75, 50, 75])
const NOSE = both(
  50,
  56.4,
  [52.8, 56.3, 55.5, 57.2, 55.5, 59.3],
  [55.5, 61.8, 52.6, 64.1, 50, 64.1]
)
const EAR_OUT = 'M-11.6 12 C-14.8 0 -10 -19.4 0 -19.4 C10 -19.4 14.8 0 11.6 12 Z'
const EAR_IN = 'M-7 11 C-9.4 1 -6.2 -12.8 0 -12.8 C6.2 -12.8 9.4 1 7 11 Z'
/** Away from his nose, and flatter the further out it gets. */
const awayFromNose: Flow = (x, y) => [x - 50, (y - 60) * 0.9 + (y > 60 ? 5 : -1)]
const upTheEar: Flow = (x) => [x * 0.5, -9]

const LIP = { x: 21, y: 61, dip: 8 }
/** How far down the edge of his top lip is, when he's showing all of them. */
const lipAt = (x: number) => LIP.y + LIP.dip * 0.75 * (1 - ((x - 50) / LIP.x) ** 2)
const GRIN = `M29 61 C38 69 62 69 71 61 C70.6 74 61.600 81.6 50 81.6 C38.4 81.6 29.4 74 29 61 Z`
const SHOUT =
  'M38.4 66.6 C43.6 63.8 56.4 63.8 61.600 66.6 C63.4 77.4 57.4 84 50 84 C42.6 84 36.6 77.400 38.4 66.6 Z'

const mouth = (pen: Pen, mood: Mood) => {
  const { sly } = art
  if (mood === 'glad') {
    const open = 'M43 66 C47 68 53 68 57 66 C56.6 75.600 43.4 75.600 43 66 Z'
    fill(pen, open, INK)
    inside(pen, open, () => ellipse(pen, 50, 73, 4.2, 2.9, '#e8827c'))
    stroke(pen, 'M42 65.4 C46.6 68.2 53.4 68.2 58 65.4', INK, 1.5)
  } else if (mood === 'cross') {
    // All of it, right up to the back.
    fill(pen, SHOUT, INK)
    inside(pen, SHOUT, () => {
      ellipse(pen, 50, 82.4, 8, 6, '#c9575a')
      ellipse(pen, 50, 80.6, 5, 3.4, '#dd7470')
      for (const side of [-1, 1]) {
        const at = (x: number) => 50 + side * x
        fill(
          pen,
          `M${at(10.8)} 63 C${at(10.4)} 68 ${at(9.2)} 70.4 ${at(8)} 72 C${at(6.8)} 70 ${at(6.4)} 67 ${at(6.4)} 63 Z`,
          '#fffaf0'
        )
        fill(
          pen,
          `M${at(5.8)} 85 C${at(5.6)} 82 ${at(5)} 80.4 ${at(4.2)} 79.2 C${at(3.2)} 80.6 ${at(2.8)} 82.4 ${at(2.8)} 85 Z`,
          '#efe5d0'
        )
        for (const x of [1.6, 4.4])
          fill(pen, `M${at(x - 1.4)} 63 V66.2 Q${at(x)} 67.6 ${at(x + 1.4)} 66.2 V63 Z`, '#f4ead7')
      }
    })
  } else if (mood === 'grin') {
    // Every one of them, and there are more than there should be.
    fill(pen, GRIN, INK)
    inside(pen, GRIN, () => {
      for (let tooth = -5; tooth < 5; tooth++) {
        const x = 50 + (tooth + 0.5) * 3.9
        const fang = Math.abs(tooth + 0.5) === 2.5
        const long = fang ? 8 : 4.9
        const top = lipAt(x)
        fill(
          pen,
          `M${x - 2} ${top - 4} V${top} C${x - 1.8} ${top + long * 0.6} ${x - 0.6} ${top + long * 0.9} ${x} ${top + long} C${x + 0.6} ${top + long * 0.9} ${x + 1.8} ${top + long * 0.6} ${x + 2} ${top} V${top - 4} Z`,
          '#fffaf0'
        )
      }
      for (let tooth = -4; tooth <= 4; tooth++) {
        const x = 50 + tooth * 3.7
        const low = 82.4 - tooth ** 2 * 0.62
        fill(
          pen,
          `M${x - 1.8} ${low + 3} L${x - 1.7} ${low - 0.6} C${x - 1} ${low - 3} ${x - 0.4} ${low - 4} ${x} ${low - 4.6} C${x + 0.4} ${low - 4} ${x + 1} ${low - 3} ${x + 1.7} ${low - 0.6} L${x + 1.8} ${low + 3} Z`,
          '#e4d8bf'
        )
      }
    })
    stroke(pen, 'M28 60 C37.6 69 62.4 69 72 60', INK, 1.5)
  } else if (mood === 'rest') stroke(pen, 'M46 71.4 Q50 68.2 54 71.4', INK, 1.7)
  else if (mood === 'asleep') stroke(pen, 'M46.6 69.200 Q50 71.4 53.4 69.2', INK, 1.7)
  else {
    const wide = 5.8 + sly * 7
    const up = 67 - sly * 3.4
    // It comes down from his nose, and then it's off both ways.
    stroke(
      pen,
      `M50 63.6 V67.4 M${50 - wide} ${up} C${50 - wide * 0.8} ${up + 4} ${50 - wide * 0.2} 71.6 50 67.4 C${50 + wide * 0.2} 71.6 ${50 + wide * 0.8} ${up + 4} ${50 + wide} ${up}`,
      INK,
      1.7
    )
    for (const [from, side] of [
      [0.45, -1],
      [0.7, 1],
    ])
      if (sly > from) {
        const at = (x: number) => 50 + side * x
        fill(
          pen,
          `M${at(7.4)} 69.300 C${at(7)} 71.6 ${at(6.4)} 73 ${at(5.7)} 74.2 C${at(4.9)} 72.8 ${at(4.4)} 71.4 ${at(4.3)} 70 Z`,
          '#ffffff'
        )
      }
  }
}

const eye = (pen: Pen, side: number, mood: Mood, look: () => void) => {
  const { sly, level } = art
  const x = 50 + side * 17
  pen.save()
  pen.translate(x, 54.5)
  // Everything about it's the same both sides, so it's only ever drawn the once.
  pen.scale(side, 1)
  const white =
    'M0 -7.700 C4.300 -7.700 7.1 -4.300 7.1 0 C7.1 4.300 4.300 7.700 0 7.700 C-4.300 7.700 -7.1 4.300 -7.1 0 C-7.1 -4.300 -4.300 -7.700 0 -7.700 Z'
  // In the dark, they shine.
  const shine = Math.min(1, Math.max(0, (sly - 0.55) * 2.6))
  fill(pen, white, mix('#ffffff', '#ffd95c', shine))
  inside(pen, white, () => {
    if (level > 3) shadow(pen, 0, -7.6, 11, 6.6, 0.42)
    pen.save()
    pen.scale(side, 1)
    look()
    const [px, py] = [-side * 0.8, 0.5]
    ellipse(pen, px, py, 5.2 - sly * 2.2, 6.2 - sly * 1.7, INK)
    ellipse(pen, px + 1.7, py - 2.6 + sly * 1.5, 1.9 - sly * 0.9, 2.1 - sly, '#ffffff')
    if (level > 2) ellipse(pen, px - 1.6, py + 2.7, 0.9, 1, `rgb(255 255 255 / ${0.5 - sly * 0.4})`)
    pen.restore()
    if (level > 2) stroke(pen, white, `rgb(${SHADE} / 0.42)`, 1.3)
    // His eyelid's round, because what's under it is.
    const down = -8.6 + sly * 7
    if (sly > 0.04) {
      const lid = `M-10 -12 H10 V${(down + 2.6 - sly * 2).toFixed(2)} Q0 ${(down + 1.6).toFixed(2)} -10 ${(down - 1 - sly * 1.5).toFixed(2)} Z`
      pen.scale(-1, 1)
      if (level > 3) {
        pen.save()
        pen.translate(0, 1.3)
        fill(pen, lid, `rgb(${SHADE} / 0.3)`)
        pen.restore()
      }
      fill(pen, lid, DARK)
    }
  })
  pen.restore()
}

/** Thick in the middle of his face, and nothing by the end of it. */
const brow = (pen: Pen, side: number, cross: boolean) => {
  const at = (x: number) => 50 + side * x
  if (cross)
    fill(
      pen,
      `M${at(9.4)} 48.6 C${at(9)} 46.8 ${at(9.8)} 45 ${at(11.4)} 44.6 C${at(16.6)} 43.4 ${at(21.6)} 41 ${at(26.4)} 37.6 C${at(24.4)} 42.4 ${at(17)} 47.6 ${at(11.4)} 49 C${at(10.4)} 49.3 ${at(9.7)} 49.2 ${at(9.4)} 48.6 Z`,
      INK
    )
  else
    fill(
      pen,
      `M${at(10.6)} 41.6 C${at(10.4)} 40.2 ${at(11.2)} 39.4 ${at(12.6)} 39.6 C${at(17)} 40.2 ${at(20.4)} 41.8 ${at(23.6)} 44.6 C${at(19.6)} 43.8 ${at(15.6)} 43.2 ${at(12.4)} 43 C${at(11.4)} 42.9 ${at(10.8)} 42.5 ${at(10.6)} 41.6 Z`,
      DARK
    )
}

const WHISKERS = [-1, 1]
  .flatMap((side) =>
    [0, 1, 2].map((row) => {
      const [x, y] = [50 + side * (14.4 + row * 0.5), 65.4 + row * 1.9]
      const [ex, ey] = [50 + side * (35 - row * 3), 62.6 + row * 5.4]
      const [mx, my] = [50 + side * 24, y - 1.6 + row * 0.9]
      return `M${x} ${y - 0.34} Q${mx} ${my - 0.3} ${ex} ${ey} Q${mx} ${my + 0.3} ${x} ${y + 0.34} Z`
    })
  )
  .join(' ')

/** The head on its own, which is what goes on the mugs. It's in the middle, from 8 down to 80. */
export const drawFace = (pen: Pen, { mood = 'smile', blink, wears }: Pose = {}) => {
  const { sly, level } = art
  const low = mood === 'rest' || mood === 'asleep'
  const lamp = lampOver(pen, 50, 48, 46)
  /** Things that stick out go further when the head turns. That's all there is to it. */
  const out = (far: number, draw: () => void) => {
    pen.save()
    pen.translate(art.turn * far, art.tilt * far * 0.7)
    draw()
    pen.restore()
  }
  const crowned = wears === 'crown'
  if (crowned) crownOn(pen, 'back')
  out(-1.8, () => {
    for (const side of [-1, 1]) {
      pen.save()
      pen.translate(50 + side * 26, 26)
      pen.scale(side, 1)
      // They go back, a bit at a time.
      pen.rotate(low ? 0.85 : 0.32 + sly * 0.3)
      const lit = lampOver(pen, side > 0 ? 3 : -3, 2, 24)
      part(pen, EAR_OUT, DARK, lit, { box: [-15, -20, 30, 32], flow: upTheEar, long: 3 })
      fill(pen, EAR_IN, mix(EAR, INK, level > 3 ? 0.08 : 0))
      inside(pen, EAR_IN, () => {
        shadow(pen, 0, 10, 12, 15, 0.62)
      })
      pen.restore()
    }
  })
  const furry = (box: number[], long?: number) => ({ box, flow: awayFromNose, long })
  part(pen, HEAD, FUR, lamp, furry([4, 16, 92, 65], 3.8))
  out(1.2, () => {
    part(pen, FACE, PALE, lamp, furry([7, 36, 86, 43], 3.4))
    // It goes on down between his eyes, over the top of the white.
    part(pen, STRIPE, DARK, lamp, furry([42, 16, 16, 42], 2.6))
  })
  out(2, () => {
    for (const mask of MASKS)
      part(pen, mask, DARK, lamp, furry([mask === MASKS[0] ? 52 : 11, 43, 37, 25], 2.6))
  })
  out(3.4, () => {
    if (level > 3) shadow(pen, 50, 70, 17, 9.5, 0.2)
    part(pen, MUZZLE, PALE, lamp, furry([37, 55, 26, 20], 2.1))
    if (level > 3) inside(pen, MUZZLE, () => shadow(pen, 50, 77, 15, 7, 0.26))
  })
  const shut = mood === 'glad' || mood === 'asleep' || blink
  for (const side of [-1, 1]) {
    const x = 50 + side * 17
    out(2.4, () => {
      if (mood === 'glad') stroke(pen, `M${x - 5.4} 56.8 Q${x} 47.8 ${x + 5.4} 56.8`, PALE, 2.6)
      else if (mood === 'asleep') stroke(pen, `M${x - 5.4} 54 Q${x} 59.6 ${x + 5.4} 54`, PALE, 2.3)
      else if (blink) stroke(pen, `M${x - 5.4} 54.8 Q${x} 57 ${x + 5.4} 54.8`, PALE, 2.3)
      else eye(pen, side, mood, () => pen.translate(art.turn * 1.5, art.tilt * 1.05))
      if (mood === 'rest') brow(pen, side, false)
      if ((mood === 'cross' || mood === 'grin') && !(shut && mood === 'cross' && !blink))
        brow(pen, side, true)
    })
  }
  out(3.8, () => mouth(pen, mood))
  if (level > 2) out(3.6, () => fill(pen, WHISKERS, '#fffaf2'))
  out(4.6, () => {
    if (level > 3) shadow(pen, 50, 63.6, 7.4, 3.4, 0.3)
    fill(pen, NOSE, INK)
    inside(pen, NOSE, () => {
      ellipse(pen, 48.8, 57.9, 3, 1.3, 'rgb(255 250 255 / 0.4)')
      ellipse(pen, 48.2, 57.6, 1.2, 0.6, 'rgb(255 255 255 / 0.7)')
    })
  })
  if (crowned) crownOn(pen, 'front')
}

// ————————————————————————————————————————————————— his crown

/** It turns when he does. */
const crownOn = (pen: Pen, half: 'back' | 'front') => {
  const front = half === 'front'
  const { level, turn, tilt } = art
  const crown = { x: 50, y: 23, round: 17.5, dip: 4.2, turn: turn * 0.42, lit: level > 3 }
  pen.save()
  pen.translate(turn * (front ? 0.2 : -1.2), tilt * (front ? 0.5 : -0.9))
  // What it's resting on is darker, because it's resting on it.
  if (front)
    inside(pen, HEAD, () =>
      shadow(pen, crown.x, crown.y + 4.8, crown.round * 1.16, 5, level > 3 ? 0.62 : 0.4)
    )
  drawCrown(pen, half, crown)
  if (front && level > 4) {
    const stripe = (across: number) => Math.abs(across) < 4.4
    const fur = (across: number) => !stripe(across)
    furOver(pen, crown, mix(FUR, INK, 0.36), 5, fur)
    furOver(pen, crown, mix(FUR, INK, 0.18), 91, fur)
    furOver(pen, crown, mix(DARK, INK, 0.2), 23, stripe)
  }
  pen.restore()
}

// ————————————————————————————————————————————————— the rest of him

const TAIL: Spot[] = [
  [56, 107],
  [79, 116],
  [95, 104],
  [86.5, 78],
]
/** Thin where it joins on, and thickest most of the way along. */
const tailWide = (t: number) => 9 + 7.5 * Math.sin(Math.min(1, t / 0.75) * Math.PI * 0.5)
const TAIL_ALL = tube(TAIL, tailWide)
/** The dark ones, and then what's left between them. */
const RINGS = [
  [0.2, 0.31],
  [0.42, 0.53],
  [0.64, 0.75],
  [0.88, 1],
].map(([from, to]) => ({
  all: ring(TAIL, tailWide, from, to, 7, to === 1),
  snug: ring(TAIL, tailWide, from, to),
}))
const GAPS = [
  [0.06, 0.2],
  [0.31, 0.42],
  [0.53, 0.64],
  [0.75, 0.88],
].map(([from, to]) => ring(TAIL, tailWide, from, to))
/** Along it, towards the end, and out a bit. */
const downTheTail: Flow = (x, y) => {
  let best = { far: Infinity, gx: 0, gy: 0, x: 0, y: 0 }
  for (let t = 0; t <= 1; t += 0.05) {
    const spot = along(TAIL, t)
    const far = Math.hypot(spot.x - x, spot.y - y)
    if (far < best.far) best = { far, ...spot }
  }
  return [best.gx * 8 + (x - best.x) * 0.9, best.gy * 8 + (y - best.y) * 0.9]
}

/** It comes round from the back, and the rings go round it. */
export const drawTail = (pen: Pen) => {
  const lamp = lampOver(pen, 79, 95, 27)
  const furry = { box: [50, 66, 50, 52], flow: downTheTail, long: 3.4 }
  /** The hair off the end of one ring goes over the start of the next one. */
  const ends = (text: string, colour: string) => {
    if (art.level < 5) return
    const { edge } = coatOf(text, furry.box, furry.flow, 2.6)
    for (const paint of [colour, lamp!]) {
      pen.fillStyle = paint
      pen.fill(edge)
    }
  }
  part(pen, TAIL_ALL, FUR, lamp, furry)
  for (const { all, snug } of RINGS) {
    inside(pen, all, () => part(pen, TAIL_ALL, DARK, lamp, furry))
    if (snug !== RINGS.at(-1)!.snug) ends(snug, DARK)
  }
  for (const gap of GAPS) ends(gap, FUR)
  // The side of it that's nearest the ground, and where it goes behind him.
  inside(pen, TAIL_ALL, () => {
    if (art.level < 4) return
    shadow(pen, 60, 108, 17, 15, 0.6)
    shadow(pen, 97, 108, 16, 17, 0.3)
  })
}

const BODY = both(
  50,
  70,
  [59, 70, 65.4, 74.6, 68.4, 82],
  [72.4, 91.6, 74.4, 102.4, 70, 109],
  [66.4, 114.4, 58, 115.4, 50, 115.4]
)
const BELLY = both(50, 82, [57.6, 82, 63.6, 89, 64, 98], [64.2, 107, 58.4, 113.4, 50, 113.4])
const down: Flow = (x) => [(x - 50) * 0.35, 12]
const FOOT =
  'M-10.6 2.2 C-11 -3 -6 -6 0 -6 C6 -6 11 -3 10.6 2.2 C10.2 4.9 6 5.2 0 5.2 C-6 5.2 -10.2 4.9 -10.6 2.2 Z'

const armOf = (shoulder: Spot, elbow: Spot, wrist: Spot) =>
  tube(
    [
      shoulder,
      [shoulder[0] + (elbow[0] - shoulder[0]) * 0.9, shoulder[1] + (elbow[1] - shoulder[1]) * 0.9],
      [elbow[0] + (wrist[0] - elbow[0]) * 0.3, elbow[1] + (wrist[1] - elbow[1]) * 0.3],
      wrist,
    ],
    (t) => 11.4 - t * 3.4
  )
/** An arm, with a hand on the end of it. The hand's only not there if it's round something. */
export const drawArm = (
  pen: Pen,
  shoulder: Spot,
  elbow: Spot,
  wrist: Spot,
  hand: number | null = 0
) => {
  const arm = armOf(shoulder, elbow, wrist)
  const xs = [shoulder[0], elbow[0], wrist[0]]
  const ys = [shoulder[1], elbow[1], wrist[1]]
  const [x, y] = [Math.min(...xs) - 7, Math.min(...ys) - 7]
  const box = [x, y, Math.max(...xs) + 7 - x, Math.max(...ys) + 7 - y]
  const flow: Flow = (px, py) => {
    const low = Math.hypot(px - wrist[0], py - wrist[1]) < Math.hypot(px - elbow[0], py - elbow[1])
    const [a, b] = low ? [elbow, wrist] : [shoulder, elbow]
    return [b[0] - a[0], b[1] - a[1]]
  }
  // It's only got an edge further down. Up at the top it's just more of him.
  const edge = pen.createLinearGradient(...shoulder, ...elbow)
  edge.addColorStop(0.1, `rgb(${SHADE} / 0)`)
  edge.addColorStop(1, `rgb(${SHADE} / ${art.level > 3 ? 0.07 : 0.3})`)
  inside(pen, BODY, () => {
    pen.strokeStyle = edge
    for (const width of art.level > 3 ? [1.5, 3, 4.5, 6, 7.5, 9] : [2]) {
      pen.lineWidth = width
      pen.stroke(pathOf(arm))
    }
  })
  part(pen, arm, FUR, lampOver(pen, 50, 92, 32), { box, flow, long: 3 })
  if (hand !== null) drawHand(pen, wrist[0], wrist[1], hand)
}

const PALM =
  'M-4.900 -1.6 C-4.900 -4.4 -2.600 -5 0 -5 C2.6 -5 4.900 -4.4 4.900 -1.6 C5.4 0.6 5.300 3 4.200 4.300 C3.4 5.200 2.200 5 1.700 4.200 C1.300 5.4 -1.300 5.4 -1.700 4.200 C-2.200 5 -3.4 5.200 -4.200 4.300 C-5.300 3 -5.4 0.6 -4.900 -1.6 Z'
/** It's always had these. `turn` is which way round it is, and they point down if it's nothing. */
export const drawHand = (pen: Pen, x: number, y: number, turn = 0) => {
  const { sly, level } = art
  pen.save()
  pen.translate(x, y)
  pen.rotate(turn)
  if (sly > 0.35)
    for (const claw of [-3.1, 0, 3.1]) {
      const long = 1.4 + sly * 3.3
      fill(
        pen,
        `M${claw - 0.9} 3.4 C${claw - 0.8} ${(4.4 + long * 0.5).toFixed(2)} ${claw - 0.3} ${(4.4 + long * 0.85).toFixed(2)} ${claw} ${(4.4 + long).toFixed(2)} C${claw + 0.3} ${(4.4 + long * 0.85).toFixed(2)} ${claw + 0.8} ${(4.4 + long * 0.5).toFixed(2)} ${claw + 0.9} 3.4 Z`,
        '#efe6d8'
      )
    }
  fill(pen, PALM, DARK)
  if (level > 3)
    inside(pen, PALM, () => {
      ellipse(pen, -0.6, -3.4, 4, 2.2, 'rgb(255 250 240 / 0.1)')
      shadow(pen, 0, 6, 7, 5, 0.4)
    })
  if (level > 2) stroke(pen, 'M-1.700 4.1 V1.5 M1.700 4.1 V1.5', `rgb(${SHADE} / 0.6)`, 0.7)
  pen.restore()
}

const SCARF =
  'M30.4 76 C38 82.4 62 82.4 69.6 76 C72.6 78.4 73 83.2 70.2 86.2 C61.6 91.8 38.4 91.8 29.8 86.2 C27 83.2 27.4 78.4 30.4 76 Z'
const SCARF_END =
  'M58.6 85.6 C61.6 83.8 66 84 68.2 86 C68.6 90.6 70 95.6 71.6 99.6 L68.9 99.4 L67.4 101.200 L65.4 99.8 L63.6 101.8 L61.8 100.2 L59.8 101.800 C59.4 96.6 58.8 91 58.6 85.6 Z'
const COLLAR = [
  'M50 82.4 C44 81.6 37.4 79.4 32.6 75.4 C32 79 33 83.6 35.6 87.4 C41 87.2 46.4 85.2 50 82.4 Z',
  'M50 82.4 C56 81.6 62.6 79.4 67.4 75.4 C68 79 67 83.6 64.4 87.4 C59 87.2 53.6 85.2 50 82.4 Z',
]
const KNOT = 'M46.2 80.8 C48.4 82 51.6 82 53.8 80.8 L52.8 86.4 C51 87.2 49 87.2 47.200 86.4 Z'
const TIE =
  'M47.300 86.2 C49 87 51 87 52.7 86.2 C54 91.6 55.2 96.6 55.8 100.600 L50 106.4 L44.2 100.600 C44.8 96.6 46 91.6 47.3 86.2 Z'

/** The end of his scarf, which hangs down over whatever he's doing with his arms. */
const hanging = (pen: Pen, cloth: string) => {
  if (art.level > 2) shadow(pen, 65.4, 94, 8, 10, 0.3)
  part(pen, SCARF_END, cloth, lampOver(pen, 50, 90, 30))
  if (art.level > 2)
    inside(pen, SCARF_END, () => {
      const fold = mix(cloth, '#2a0f34', 0.32)
      stroke(pen, 'M61.6 88 C61.8 92 62.6 97 63.2 103 M65.6 88 C66 92 67 96 68.4 101', fold, 0.7)
      shadow(pen, 63, 87, 8, 4, 0.55)
    })
}

/** His tie, which goes down behind his hands. The knot of it's part of the collar. */
const tied = (pen: Pen, cloth: string) => {
  const { level } = art
  if (level > 3) shadow(pen, 50, 95, 9, 12, 0.24)
  part(pen, TIE, cloth, lampOver(pen, 50, 90, 30))
  if (level < 3) return
  inside(pen, TIE, () => {
    shadow(pen, 50, 85.6, 8, 5, 0.6)
    stroke(pen, 'M50 88 C50.4 94 50.4 100 50 106', mix(cloth, '#2a0f34', 0.32), 0.6)
    if (level > 3)
      stroke(pen, 'M47.6 89 C46.8 94 46.2 97 45.8 100.4', mix(cloth, '#ffffff', 0.2), 0.8)
  })
}

const dressed = (pen: Pen, wears: Pose['wears'], cloth: string) => {
  const { level } = art
  const fold = mix(cloth, '#2a0f34', 0.32)
  const bright = mix(cloth, '#ffffff', 0.2)
  const lamp = lampOver(pen, 50, 90, 30)
  if (wears === 'scarf') {
    part(pen, SCARF, cloth, lamp)
    if (level > 2)
      inside(pen, SCARF, () => {
        stroke(
          pen,
          'M29 82 C38 88 53 88.4 61 85.6 M36 88.6 C46 91 56 90.2 66 86.8 M66 79.2 C64.6 82 63.6 84 62.6 86.8',
          fold,
          0.8
        )
        stroke(pen, 'M31 80.4 C40 86 52 86.4 60 84', bright, 0.6)
      })
    return
  }
  for (const wing of COLLAR) part(pen, wing, '#fbf9f6', lamp)
  if (level > 2)
    stroke(
      pen,
      'M35.6 87.4 C41 87.2 46.4 85.2 50 82.4 C53.6 85.2 59 87.2 64.4 87.4',
      `rgb(${SHADE} / 0.3)`,
      0.6
    )
  part(pen, KNOT, mix(cloth, '#2a0f34', 0.08), lamp)
  if (level > 2) stroke(pen, 'M48 82.4 C48.4 84 48.6 85 48.7 86.4', bright, 0.6)
}

export const drawRaccoon = (pen: Pen, pose: Pose = {}) => {
  const { mood, press = 0, wears = 'scarf', scarf = '#e4574a', arms = 'down', only } = pose
  const { wrists, tail } = pose
  const { level } = art
  if (!only) {
    pen.save()
    if (tail === 'left') pen.transform(-1, 0, 0, 1, 100, 0)
    drawTail(pen)
    pen.restore()
  }
  pen.save()
  pen.translate(50, 114)
  pen.scale(1 + press * 0.05, 1 - press * 0.09)
  pen.translate(-50, -114)
  if (only !== 'head') {
    const lamp = lampOver(pen, 50, 92, 32)
    part(pen, BODY, FUR, lamp, { box: [27, 70, 46, 46], flow: down, long: 4.2 })
    part(pen, BELLY, PALE, lamp, { box: [35, 81, 30, 33], flow: down, long: 4 })
    // His feet stick out in front, because he's sitting on the rest of him.
    for (const side of [-1, 1]) {
      const x = 50 + side * 12.4
      if (level > 3) inside(pen, BODY, () => shadow(pen, x, 108.4, 13.4, 7.4, 0.42))
      pen.save()
      pen.translate(x, 112.6)
      part(pen, FOOT, DARK, lampOver(pen, 0, 1, 13), {
        box: [-11, -6, 22, 11],
        flow: (fx) => [fx * 0.3, 5],
        long: 1.9,
      })
      if (level > 2) stroke(pen, 'M-3.4 4.6 V1.4 M3.4 4.6 V1.4', `rgb(${SHADE} / 0.55)`, 0.8)
      pen.restore()
    }
    const up = arms === 'up'
    if (wears !== 'scarf') tied(pen, scarf)
    if (up) {
      drawArm(pen, [34, 89], [23, 91], [13, 81.4], 2.4)
      drawArm(pen, [66, 89], [77, 91], [87, 81.4], -2.4)
    } else if (wrists)
      wrists.forEach(([x, y], one) => {
        const side = one ? 1 : -1
        drawArm(pen, [50 + side * 17.2, 87.6], [50 + side * 19, 97], [x, y], null)
      })
    else {
      for (const side of arms === 'down' ? [-1, 1] : [-1]) {
        const at = (x: number) => 50 + side * x
        if (level > 3) inside(pen, BODY, () => shadow(pen, at(12), 101.4, 12, 6.6, 0.38))
        drawArm(pen, [at(17.2), 87.6], [at(18.4), 95.6], [at(6.4), 99.6], side * 0.32)
      }
    }
    if (wears === 'scarf' && !up) hanging(pen, scarf)
    // His head's in the way of the light, and whatever's under it goes darker.
    const chin = (text: string, much: number) =>
      inside(pen, text, () => shadow(pen, 50, 75.4, 27, 11, much))
    if (level > 3) chin(BODY, 0.62)
    dressed(pen, wears, scarf)
    if (wears === 'scarf') chin(SCARF, 0.62)
    else for (const cloth of [...COLLAR, KNOT]) chin(cloth, 0.46)
  }
  if (only !== 'body') {
    pen.translate(0, press * 3)
    drawFace(pen, { ...pose, mood, wears })
  }
  pen.restore()
}

const STOOD = new Map<string, HTMLCanvasElement>()
const ROOM = { left: 6, top: 60, wide: 116, tall: 68 }
/**
 * The same, for when it's him and not a photograph of him. Nothing below his chin changes when he
 * looks round, so that's only drawn again if there's something different about it.
 */
export const drawLive = (pen: Pen, pose: Pose = {}) => {
  const { press = 0, wears, scarf, arms } = pose
  const scale = pen.getTransform().a
  const key = [scale.toFixed(3), art.level, art.sly, wears, scarf, arms].join()
  let body = STOOD.get(key)
  if (!body) {
    if (STOOD.size > 5) STOOD.delete(STOOD.keys().next().value!)
    body = document.createElement('canvas')
    body.width = Math.ceil(ROOM.wide * scale)
    body.height = Math.ceil(ROOM.tall * scale)
    const own = body.getContext('2d')!
    own.scale(scale, scale)
    own.translate(ROOM.left, -ROOM.top)
    drawTail(own)
    drawRaccoon(own, { ...pose, press: 0, only: 'body' })
    STOOD.set(key, body)
  }
  pen.save()
  pen.translate(50, 114)
  pen.scale(1 + press * 0.05, 1 - press * 0.09)
  pen.translate(-50, -114)
  pen.drawImage(body, -ROOM.left, ROOM.top, body.width / scale, body.height / scale)
  pen.restore()
  drawRaccoon(pen, { ...pose, only: 'head' })
}

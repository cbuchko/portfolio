import type { Mood } from '../game/types'
import { drawCrown, furOver } from './crown'

/**
 * Him, once he's stopped being nice. It's the raccoon somebody finds at two in the morning when they
 * go to see what the noise was: mostly dark, and thin, and not at all sorry, with whatever light
 * there is coming back out of its eyes.
 *
 * He's in the same 100 across that the photographs are, so he can stand in the same places.
 */

type Pen = CanvasRenderingContext2D
type Spot = readonly [x: number, y: number]
type Edge = { x: number; y: number; nx: number; ny: number }

const TAU = Math.PI * 2
const SKIN = '#07060a'
/** Moonlight, and what little comes up off the planet. */
const MOON = '164 178 204'
const BELOW = '150 92 74'

const chances = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

/** A line through all of the spots and back to the first, and which way is out all the way along. */
const round = (spots: Spot[], every = 14): Edge[] => {
  const all: Spot[] = []
  const many = spots.length
  for (let at = 0; at < many; at++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((off) => spots[(at + off + many) % many])
    for (let step = 0; step < every; step++) {
      const t = step / every
      const mid = (axis: 0 | 1) =>
        0.5 *
        (2 * b[axis] +
          (c[axis] - a[axis]) * t +
          (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t +
          (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t * t * t)
      all.push([mid(0), mid(1)])
    }
  }
  // Whichever way round they were given, out is out.
  const way = Math.sign(
    all.reduce((sum, [x, y], at) => {
      const [nx, ny] = all[(at + 1) % all.length]
      return sum + x * ny - nx * y
    }, 0)
  )
  return all.map(([x, y], at) => {
    const [bx, by] = all[(at + all.length - 1) % all.length]
    const [ax, ay] = all[(at + 1) % all.length]
    const long = Math.hypot(ax - bx, ay - by) || 1
    return { x, y, nx: (way * (ay - by)) / long, ny: (way * (bx - ax)) / long }
  })
}
/** The other half of something that's the same on both sides. */
const both = (half: Spot[]): Spot[] => [
  ...half,
  ...[...half]
    .reverse()
    .filter(([x]) => Math.abs(x - 50) > 0.01)
    .map(([x, y]) => [100 - x, y] as const),
]
const inside = (edge: Edge[], x: number, y: number) => {
  let is = false
  for (let at = 0, last = edge.length - 1; at < edge.length; last = at++) {
    const [a, b] = [edge[at], edge[last]]
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) is = !is
  }
  return is
}
const trace = (edge: Edge[]) => {
  const path = new Path2D()
  for (const { x, y } of edge) path.lineTo(x, y)
  path.closePath()
  return path
}

type Coat = {
  seed: number
  /** How far it sticks out, and which way it lies. */
  long: number
  lies: (x: number, y: number) => Spot
  /** How pale it is there, from 0 to 1. Most of it isn't. */
  pale: (x: number, y: number) => number
  hairs: number
  /** How much of the moon gets to it. */
  moon?: number
}
const SHADES = 7
/**
 * Fur that nobody's looked after. It's black to start with, and it sticks out in clumps, and then the
 * light only gets as far as the ends of it.
 */
const coat = (pen: Pen, edge: Edge[], how: Coat) => {
  const { seed, long, lies, pale, hairs, moon = 1 } = how
  const random = chances(seed)
  pen.fillStyle = SKIN
  pen.fill(trace(edge))
  pen.lineCap = 'round'

  const clumps = new Path2D()
  const lit = Array.from({ length: SHADES }, () => new Path2D())
  const warm = Array.from({ length: SHADES }, () => new Path2D())
  // Each clump runs into the next one, or it looks as though somebody's stuck them on.
  let clump = 1
  let next = 1
  for (let at = 0; at < edge.length; at++) {
    const { x, y, nx, ny } = edge[at]
    if (at % 5 === 0) next = 0.4 + random() ** 1.6 * 1.05
    clump += (next - clump) * 0.4
    const [lx, ly] = lies(x, y)
    const [dx, dy] = [nx * 0.75 + lx * 0.7, ny * 0.75 + ly * 0.7]
    const reach = long * clump * (0.6 + random() * 0.6)
    const wide = 0.55 + random() * 0.6
    clumps.moveTo(x - ny * wide - nx, y + nx * wide - ny)
    clumps.lineTo(x + dx * reach, y + dy * reach)
    clumps.lineTo(x + ny * wide - nx, y - nx * wide - ny)
    clumps.closePath()
    // From up on the left and behind him, so it's a thin line, and it isn't the same all along.
    const top = Math.max(0, nx * -0.42 + ny * -0.9)
    const under = Math.max(0, ny * 0.9 + 0.1)
    for (let hair = 0; hair < 5; hair++) {
      const [px, py] = [x - nx * random() * 1.5, y - ny * random() * 1.5]
      const far = reach * (0.35 + random() * 0.65)
      const put = (lot: Path2D[], much: number) => {
        const shade = Math.min(SHADES - 1, Math.floor(much * (0.45 + random() * 0.6) * SHADES))
        if (shade < 1) return
        lot[shade].moveTo(px, py)
        lot[shade].lineTo(
          px + (dx + random() * 0.5 - 0.25) * far,
          py + (dy + random() * 0.5 - 0.25) * far
        )
      }
      if (top > 0.15) put(lit, top * moon)
      else if (under > 0.5) put(warm, under * 0.55)
    }
  }
  pen.fill(clumps)

  const xs = edge.map(({ x }) => x)
  const ys = edge.map(({ y }) => y)
  const [left, high] = [Math.min(...xs), Math.min(...ys)]
  const [wide, tall] = [Math.max(...xs) - left, Math.max(...ys) - high]
  const lots = Array.from({ length: SHADES }, () => new Path2D())
  for (let hair = 0; hair < hairs; hair++) {
    const [x, y] = [left + random() * wide, high + random() * tall]
    const much = pale(x, y) * (0.55 + random() * 0.6)
    const shade = Math.min(SHADES - 1, Math.floor(much * SHADES))
    if (shade < 1 || !inside(edge, x, y)) continue
    const [lx, ly] = lies(x, y)
    const far = long * (0.5 + random() * 0.7)
    const bend = (random() - 0.5) * 0.5
    lots[shade].moveTo(x, y)
    lots[shade].quadraticCurveTo(
      x + (lx + bend) * far * 0.5,
      y + ly * far * 0.5,
      x + lx * far,
      y + (ly + bend) * far
    )
  }
  for (let shade = 1; shade < SHADES; shade++) {
    const much = shade / SHADES
    pen.lineWidth = 0.4
    pen.strokeStyle = `rgb(142 145 162 / ${(much * 0.8).toFixed(2)})`
    pen.stroke(lots[shade])
    pen.lineWidth = 0.34
    pen.strokeStyle = `rgb(${BELOW} / ${(much * 0.7).toFixed(2)})`
    pen.stroke(warm[shade])
    pen.strokeStyle = `rgb(${MOON} / ${(much * 0.95).toFixed(2)})`
    pen.stroke(lit[shade])
  }
}

const near = (x: number, y: number, wide: number, tall: number) =>
  Math.max(0, 1 - Math.hypot(x / wide, y / tall))

// ————————————————————————————————————————————————— all the bits of him

/** His back's higher than his head is. Nothing that means well stands like that. */
const BACK = round(
  both([
    [50, 15],
    [38, 12],
    [27, 15],
    [16, 27],
    [7, 46],
    [1, 70],
    [-3, 98],
    [-4, 124],
    [-1, 148],
    [6, 168],
    [9, 186],
    [4, 199],
    [8, 206],
    [22, 207],
    [31, 200],
    [33, 184],
    [40, 174],
    [50, 172],
  ])
)
/** There's a lot of him that's usually behind something, and it's all there for when it isn't. */
export const NIGHT_BODY = { x: 14, y: 6, wide: 128, tall: 224 }
export const drawNightBody = (pen: Pen, tie: boolean) => {
  coat(pen, BACK, {
    seed: 11,
    long: 6.4,
    lies: (x, y) => [((x - 50) / 50) * 0.8, y < 34 ? -0.5 : 0.85],
    // His shoulder blades, and a few ribs.
    pale: (x, y) =>
      0.2 * near(Math.abs(x - 50) - 27, y - 32, 11, 22) +
      // And his haunches, which are what's doing the climbing.
      0.13 * near(Math.abs(x - 50) - 36, y - 146, 15, 30) +
      (y > 56 && y < 122 ? 0.09 * Math.max(0, Math.sin(y * 0.75 + Math.abs(x - 50) * 0.16)) : 0) +
      0.05,
    hairs: 8200,
  })
  if (tie) drawNightTie(pen)
}

/** Some cloth, with the moon on the left of it and hardly anything on the right. */
const cloth = (pen: Pen, shape: Path2D, from: Spot, to: Spot, lit: string, dark: string) => {
  const light = pen.createLinearGradient(...from, ...to)
  light.addColorStop(0, lit)
  light.addColorStop(1, dark)
  pen.fillStyle = light
  pen.fill(shape)
}
/** What he had on when he was nice. It's not been taken off for a long time. */
const drawNightTie = (pen: Pen) => {
  pen.save()
  pen.lineCap = 'round'
  pen.lineJoin = 'round'
  // It's pulled over to one side, and the end of it's gone to threads.
  const tail = new Path2D(
    'M48.4 89.4 C47.6 94 45.6 99.4 44.8 104.4 L46 107.6 L46.7 106.4 L47.6 110.2 L48.7 108.2 ' +
      'L49.8 112.4 L51 109.4 L52 111.6 L53 107.8 L54.2 108.6 L55.4 103.6 C54.6 98.6 52.8 94 51.9 89.4 Z'
  )
  const left = new Path2D(
    'M31.6 78.6 C36.4 82 42.6 83.8 48.6 84.2 C47.2 88 44.6 92 41 95.4 L39.6 92.8 L38 93.4 C35.2 89 32.8 84 31.6 78.6 Z'
  )
  const right = new Path2D(
    'M68.6 78 C63.8 81.8 57.6 83.8 51.6 84.2 C53.4 87.8 56.4 91 60.4 93.6 L61.4 91.2 L63 91.4 C65.6 87.4 67.8 82.8 68.6 78 Z'
  )
  const knot = new Path2D(
    'M46.6 83.6 C48.8 82.7 51.6 82.7 53.6 83.6 C53.9 86 53 88.4 51.9 90.2 C50.7 90.7 49.4 90.7 48.3 90.2 C47 88.4 46.2 86 46.6 83.6 Z'
  )
  // The shadow they put on him, which is what stops them floating.
  pen.fillStyle = 'rgb(0 0 0 / 0.75)'
  for (const one of [left, right, tail]) {
    pen.save()
    pen.translate(0.9, 1.3)
    pen.fill(one)
    pen.restore()
  }
  cloth(pen, left, [32, 79], [47, 92], '#6d6f7b', '#24242c')
  cloth(pen, right, [52, 84], [68, 84], '#3b3b46', '#17171d')
  cloth(pen, tail, [45, 98], [55.4, 100], '#5e1d22', '#24090d')
  cloth(pen, knot, [46.6, 84], [53.6, 89], '#6e2328', '#2a0b0f')

  const lines = (colour: string, wide: number, path: string) => {
    pen.strokeStyle = colour
    pen.lineWidth = wide
    pen.stroke(new Path2D(path))
  }
  // Creases, and the edges the moon catches.
  lines(
    'rgb(8 6 10 / 0.6)',
    0.5,
    'M36 83.6 C38.8 86.4 40.2 89 40.8 91.6 M63.6 83 C61.6 86 60.8 88 60.6 90'
  )
  lines(
    'rgb(12 3 5 / 0.65)',
    0.55,
    'M50.2 91 C50.4 96 50 101 49.6 106 M48.4 84.6 C48.8 86.6 49.4 88.4 49.8 89.6'
  )
  lines(
    'rgb(12 3 5 / 0.45)',
    0.4,
    'M47.4 97 C49 98.6 51.4 99.2 53.2 98.6 M46.6 102 C48.6 103.4 51.6 103.8 54 102.8'
  )
  lines(`rgb(${MOON} / 0.5)`, 0.3, 'M31.6 78.6 C36.4 82 42.6 83.8 47 84.1')
  lines(
    `rgb(${MOON} / 0.28)`,
    0.26,
    'M47.9 91.4 C47.2 95.4 45.5 100 44.8 104.2 M47 83.6 C48.8 82.9 50.6 82.8 52 83.1'
  )

  // And his fur's grown over the top of it, all the way round.
  const random = chances(37)
  for (const [colour, wide, many] of [
    [SKIN, 0.8, 74],
    ['rgb(142 145 162 / 0.3)', 0.3, 26],
  ] as const) {
    const fur = new Path2D()
    for (let hair = 0; hair < many; hair++) {
      const across = (hair + random()) / many
      const x = 30 + across * 40
      const out = Math.abs(across - 0.5) * 2
      const y = 82.6 - out * out * 5.4 - random() * 1.6
      const far = 2 + random() * 3.2
      fur.moveTo(x, y)
      fur.quadraticCurveTo(
        x + (across - 0.5) * 1.5,
        y + far * 0.6,
        x + (across - 0.5) * 4 + random() - 0.5,
        y + far
      )
    }
    pen.strokeStyle = colour
    pen.lineWidth = wide
    pen.stroke(fur)
  }
  // Some of it's come up through the edges as well.
  const tufts = new Path2D()
  for (const [x, y, lean] of [
    [38, 95.4, 1],
    [40.4, 97, 0.4],
    [34.6, 90, 1.4],
    [62.4, 93.4, -0.8],
    [65.6, 88.6, -1.4],
    [45.4, 108.4, 0.7],
    [54.8, 107.4, -0.6],
  ])
    for (let hair = 0; hair < 6; hair++) {
      const at = x + random() * 2.4 - 1.2
      tufts.moveTo(at, y + 1)
      tufts.lineTo(at + lean * 1.4, y - 1.6 - random() * 2)
    }
  pen.strokeStyle = SKIN
  pen.lineWidth = 0.6
  pen.stroke(tufts)
  pen.restore()
}

const TAIL = 'M58 108 C72 116 92 112 92 94 C92 84 86 78 93 66 C95 62 99 60 100 55'
/** There isn't as much on it as there was. */
export const drawNightTail = (pen: Pen) => {
  const along = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  along.setAttribute('d', TAIL)
  const whole = along.getTotalLength()
  const random = chances(23)
  const lots = [new Path2D(), new Path2D(), new Path2D()]
  const skin = new Path2D()
  for (let at = 0; at < whole; at += 0.09) {
    const { x, y } = along.getPointAtLength(at)
    const next = along.getPointAtLength(Math.min(whole, at + 0.5))
    const last = along.getPointAtLength(Math.max(0, at - 0.5))
    const long = Math.hypot(next.x - last.x, next.y - last.y) || 1
    const [tx, ty] = [(next.x - last.x) / long, (next.y - last.y) / long]
    const part = at / whole
    const ring = Math.sin(part * 34) > 0.15
    // It goes in and out, and there's a patch near the end that's gone altogether.
    const bare = near(part - 0.68, 0, 0.07, 1)
    const thick =
      (2.2 + 3.6 * Math.sin(Math.min(1, part * 1.5) * 1.9)) *
      (1 - bare * 0.65) *
      Math.min(1, (1.02 - part) * 6)
    const side = random() < 0.5 ? -1 : 1
    const out = thick * (0.55 + random() * 0.75)
    const lot = side < 0 && random() < 0.55 ? (ring ? 0 : 1) : ring ? 0 : random() < 0.3 ? 2 : 0
    lots[lot].moveTo(x, y)
    lots[lot].lineTo(x - ty * side * out + tx * 2.4, y + tx * side * out + ty * 2.4)
    if (Math.round(at / 0.09) % 6 === 0) {
      skin.moveTo(x + thick * 0.55, y)
      skin.arc(x, y, thick * 0.55, 0, TAU)
    }
  }
  pen.fillStyle = SKIN
  pen.fill(skin)
  pen.lineCap = 'round'
  for (const [lot, colour, wide] of [
    [0, '#0b0a10', 0.9],
    [2, 'rgb(96 98 116 / 0.55)', 0.42],
    [1, `rgb(${MOON} / 0.6)`, 0.42],
  ] as const) {
    pen.lineWidth = wide
    pen.strokeStyle = colour
    pen.stroke(lots[lot])
  }
}

const EARS: Spot[][] = [
  [
    [33, 32],
    [22, 29],
    [15, 19],
    [15, 9],
    [21, 10],
    [23, 15],
    [27, 11],
    [35, 19],
    [38, 27],
  ],
  // Somebody's had a bit out of this one.
  [
    [67, 32],
    [62, 26],
    [66, 18],
    [74, 9],
    [79, 9],
    [78, 16],
    [86, 15],
    [84, 23],
    [77, 30],
  ],
]
/** It all goes down to a point, which is the end he finds things with. */
const headOf = (drop: number) =>
  both([
    [50, 24],
    [39, 24],
    [29, 29],
    [22, 38],
    [15, 47],
    [19, 53],
    [27, 57],
    [34, 62],
    [38, 68],
    [39.5, 74 + drop * 0.5],
    [42, 80 + drop],
    [50, 83 + drop],
  ])

/** A row of them, none of them the same, and none of them clean. */
const teeth = (
  pen: Pen,
  from: Spot,
  dip: Spot,
  to: Spot,
  many: number,
  long: (part: number) => number,
  seed: number
) => {
  const random = chances(seed)
  for (let tooth = 0; tooth < many; tooth++) {
    const part = (tooth + 0.5) / many
    const on = (axis: 0 | 1) =>
      from[axis] * (1 - part) ** 2 + dip[axis] * 2 * part * (1 - part) + to[axis] * part ** 2
    const [x, y] = [on(0), on(1)]
    const reach = long(part) * (0.75 + random() * 0.5)
    const half = Math.min(1.25, 0.6 + Math.abs(reach) * 0.13)
    const lean = (random() - 0.5) * 1.3
    const bone = pen.createLinearGradient(0, y, 0, y + reach)
    bone.addColorStop(0, '#5b4d33')
    bone.addColorStop(0.5, '#a99b70')
    bone.addColorStop(1, '#d8cfa8')
    pen.fillStyle = bone
    pen.beginPath()
    pen.moveTo(x - half, y)
    pen.quadraticCurveTo(x - half * 0.5, y + reach * 0.6, x + lean, y + reach)
    pen.quadraticCurveTo(x + half * 0.7, y + reach * 0.5, x + half, y)
    pen.fill()
  }
}
const drool = (pen: Pen, x: number, from: number, to: number) => {
  pen.strokeStyle = 'rgb(196 208 214 / 0.42)'
  pen.lineWidth = 0.35
  pen.beginPath()
  pen.moveTo(x, from)
  pen.quadraticCurveTo(x + 0.5, (from + to) / 2, x, to)
  pen.stroke()
  pen.fillStyle = 'rgb(214 224 230 / 0.6)'
  pen.beginPath()
  pen.ellipse(x, to, 0.55, 0.95, 0, 0, TAU)
  pen.fill()
}

const mouth = (pen: Pen, mood: Mood) => {
  const hole = (path: string) => {
    const dark = pen.createRadialGradient(50, 74, 1, 50, 74, 17)
    dark.addColorStop(0, '#020102')
    dark.addColorStop(0.7, '#110406')
    dark.addColorStop(1, '#260a0d')
    pen.fillStyle = dark
    pen.fill(new Path2D(path))
  }
  if (mood === 'cross') {
    hole(
      'M30.500 60.500 C38 68.500 62 68.500 69.500 60.500 C65 78 60.500 92 50 92 C39.500 92 35 78 30.500 60.500 Z'
    )
    pen.fillStyle = '#2e0d11'
    pen.fill(new Path2D('M44 90 C44 80 47 77 50 79 C53 77 56 80 56 90 C52 92 48 92 44 90 Z'))
    const fang = (part: number) => (Math.abs(Math.abs(part - 0.5) - 0.2) < 0.045 ? 8.6 : 3.6)
    teeth(pen, [32.5, 62.5], [50, 71], [67.5, 62.5], 15, fang, 5)
    const lower = (part: number) => (Math.abs(Math.abs(part - 0.5) - 0.33) < 0.06 ? -7 : -3)
    teeth(pen, [39, 81], [50, 97], [61, 81], 11, lower, 9)
    drool(pen, 42.8, 73, 86)
    drool(pen, 58.6, 71, 80)
  } else if (mood === 'grin' || mood === 'glad') {
    // His lips have gone back a long way further than they needed to.
    hole(
      'M27 57.500 C36 69 64 69 73 57.500 C69 71 61 79.500 50 79.500 C39 79.500 31 71 27 57.500 Z'
    )
    const fang = (part: number) => (Math.abs(Math.abs(part - 0.5) - 0.2) < 0.04 ? 7.6 : 4.2)
    teeth(pen, [29, 60], [50, 70.5], [71, 60], 19, fang, 5)
    teeth(pen, [35, 71], [50, 85.5], [65, 71], 15, () => -4.6, 9)
    drool(pen, 41.6, 73, 83)
  } else if (mood === 'rest' || mood === 'asleep') {
    hole('M44 73 C47 70.500 53 70.500 56 73 C55 77 45 77 44 73 Z')
    teeth(pen, [45, 72.4], [50, 71], [55, 72.4], 5, () => 1.8, 5)
  } else {
    // It's shut. They don't all fit.
    pen.strokeStyle = '#2f1416'
    pen.lineWidth = 0.9
    pen.stroke(new Path2D('M30 60 C35 69 43 72.500 50 70.500 C57 72.500 65 69 70 60'))
    const fang = (part: number) => (Math.abs(Math.abs(part - 0.5) - 0.2) < 0.045 ? 5.4 : 1.7)
    teeth(pen, [32, 62.5], [50, 77.5], [68, 62.5], 17, fang, 5)
  }
}

export const drawNightHead = (pen: Pen, mood: Mood) => {
  const drop = mood === 'cross' ? 10 : 0
  for (const [at, ear] of EARS.entries()) {
    const edge = round(ear, 8)
    coat(pen, edge, {
      seed: 31 + at,
      long: 2.2,
      lies: (x) => [(x - 50) / 60, -0.7],
      pale: () => 0.14,
      hairs: 500,
      moon: 1.15,
    })
    // There's hardly anything on the inside of them, so a bit of light gets through.
    pen.fillStyle = 'rgb(118 52 50 / 0.3)'
    pen.beginPath()
    pen.ellipse(at ? 74 : 26, 21, 4.6, 7, at ? 0.5 : -0.5, 0, TAU)
    pen.fill()
  }
  const edge = round(headOf(drop))
  coat(pen, edge, {
    seed: 47,
    long: 4.2,
    // Away from his nose, and down off the end of him.
    lies: (x, y) => {
      const [dx, dy] = [x - 50, y - 66]
      const long = Math.hypot(dx, dy) || 1
      return [dx / long, (dy / long) * 0.8 + 0.12]
    },
    pale: (x, y) => {
      const out = Math.abs(x - 50)
      // The mask, and the stripe down the middle, are where there's nothing to see at all.
      const mask = near(out - 15, y - 47 - out * 0.12, 17, 9.5)
      const brow = near(out - 15, y - 33.5 - out * 0.16, 17, 6)
      const cheek = near(out - 25, y - 55, 12, 6)
      const snout = near(out - 6, y - 60, 7, 10)
      const stripe = near(out, y - 34, 4, 22)
      // And the far side of him's hardly there.
      const lit = x < 50 ? 1 : 0.5
      return Math.max(
        0,
        (0.06 + brow * 1.05 + cheek * 0.95 + snout * 0.7 - mask * 0.9 - stripe) * lit
      )
    },
    hairs: 9000,
  })
  // Two holes, with something at the back of them.
  for (const side of [-1, 1]) {
    const hole = pen.createRadialGradient(50 + side * 12, 46, 1, 50 + side * 12, 46, 10)
    hole.addColorStop(0, 'rgb(0 0 0 / 0.95)')
    hole.addColorStop(1, 'rgb(0 0 0 / 0)')
    pen.fillStyle = hole
    pen.fillRect(50 + side * 12 - 11, 35, 22, 22)
    // The bridge of his nose is all bone.
    pen.strokeStyle = `rgb(${MOON} / ${side < 0 ? 0.2 : 0.09})`
    pen.lineWidth = 0.7
    pen.stroke(
      new Path2D(
        `M${50 + side * 4.4} 47 C${50 + side * 3} 53 ${50 + side * 4} 58 ${50 + side * 4.6} 62`
      )
    )
    for (const crease of [0, 2.3, 4.4])
      pen.stroke(
        new Path2D(
          `M${50 + side * 1.2} ${50 + crease} q${side * 2.4} -1.600 ${side * 4.8} ${-0.4 - crease * 0.2}`
        )
      )
  }
  mouth(pen, mood)

  pen.lineCap = 'round'
  const random = chances(71)
  for (const side of [-1, 1])
    for (let hair = 0; hair < 9; hair++) {
      const [x, y] = [50 + side * (7 + random() * 5), 61.5 + random() * 6]
      const far = side * (16 + random() * 21)
      pen.lineWidth = 0.26
      pen.strokeStyle = `rgb(${MOON} / ${(0.25 + random() * 0.4).toFixed(2)})`
      pen.beginPath()
      pen.moveTo(x, y)
      pen.quadraticCurveTo(x + far * 0.5, y - 5 + random() * 5, x + far, y - 4 + random() * 17)
      pen.stroke()
    }
  // It's wet.
  pen.fillStyle = '#030204'
  pen.fill(
    new Path2D(
      'M50 60.400 C54.500 60.200 56.600 62.200 55.800 65 C55 67.600 52 69.200 50 69.400 C48 69.200 45 67.600 44.200 65 C43.400 62.200 45.500 60.200 50 60.400 Z'
    )
  )
  pen.fillStyle = `rgb(${MOON} / 0.75)`
  pen.beginPath()
  pen.ellipse(47.6, 62.2, 1.7, 0.6, -0.25, 0, TAU)
  pen.fill()
  pen.fillStyle = `rgb(${MOON} / 0.2)`
  pen.beginPath()
  pen.ellipse(53, 62.4, 1.5, 0.5, 0.25, 0, TAU)
  pen.fill()
}

/** He's been wearing it, but he hasn't been looking after it. */
const CROWN = { x: 0, y: 0, round: 16.5, dip: 4.4, turn: 0.34, lit: true, old: true }
/** The back of it goes on before his head does. */
export const drawNightCrown = (pen: Pen, half: 'back' | 'front') => {
  pen.save()
  pen.translate(50, 28.5)
  // It never did sit straight.
  pen.rotate(-0.1)
  if (half === 'front') {
    const under = pen.createRadialGradient(0, 0, 0, 0, 0, 1)
    under.addColorStop(0, 'rgb(0 0 0 / 0.8)')
    under.addColorStop(1, 'rgb(0 0 0 / 0)')
    pen.save()
    pen.translate(0, 5)
    pen.scale(19, 6)
    pen.fillStyle = under
    pen.fillRect(-1, -1, 2, 2)
    pen.restore()
  }
  drawCrown(pen, half, CROWN)
  if (half === 'front') {
    furOver(pen, CROWN, SKIN, 5, undefined, 1.5)
    furOver(pen, CROWN, '#12111a', 91, undefined, 1.3)
  }
  pen.restore()
}

/** Where his eyes go, and how much room there has to be round them. */
export const NIGHT_EYES = { x: 50, y: 46, wide: 72, tall: 36, apart: 12 }
/** There's nothing in them. It's only what light there is, coming back. */
export const drawNightEyes = (pen: Pen) => {
  for (const side of [-1, 1]) {
    pen.save()
    pen.translate(side * NIGHT_EYES.apart, 0)
    const glow = pen.createRadialGradient(0, 0, 1.5, 0, 0, 17)
    glow.addColorStop(0, 'rgb(240 230 150 / 0.62)')
    glow.addColorStop(0.3, 'rgb(206 196 96 / 0.17)')
    glow.addColorStop(1, 'rgb(170 160 60 / 0)')
    pen.fillStyle = glow
    pen.fillRect(-18, -18, 36, 36)
    // One's always a bit bigger than the other.
    const size = side < 0 ? 4.5 : 4.1
    const shine = pen.createRadialGradient(0, 0.4, 0.3, 0, 0.2, size)
    shine.addColorStop(0, '#ffffff')
    shine.addColorStop(0.45, '#fffde4')
    shine.addColorStop(0.8, '#f0e694')
    shine.addColorStop(1, '#8f8a3c')
    // The top of each of them's under his brow, and his brow's all the one curve.
    pen.scale(side, 1)
    pen.beginPath()
    pen.moveTo(-size - 1, 0.6)
    pen.quadraticCurveTo(0.4, -2.1, size + 1, -size)
    pen.lineTo(size + 1, size + 1)
    pen.lineTo(-size - 1, size + 1)
    pen.closePath()
    pen.clip()
    pen.scale(side, 1)
    pen.fillStyle = shine
    pen.beginPath()
    pen.ellipse(0, 0, size, size * 0.94, 0, 0, TAU)
    pen.fill()
    pen.restore()
  }
}
// ————————————————————————————————————————————————— his hands

const skinOf = (pen: Pen, from: number, to: number) => {
  const skin = pen.createLinearGradient(0, from, 0, to)
  skin.addColorStop(0, '#34303c')
  skin.addColorStop(0.35, '#16131b')
  skin.addColorStop(1, '#08070b')
  return skin
}
const claw = (pen: Pen, x: number, y: number, long: number, turn: number, wide = 2.6) => {
  pen.save()
  pen.translate(x, y)
  pen.rotate(turn)
  const horn = pen.createLinearGradient(0, 0, 0, long)
  horn.addColorStop(0, '#1d1711')
  horn.addColorStop(0.5, '#7a6b4c')
  horn.addColorStop(1, '#d6caa2')
  pen.fillStyle = horn
  pen.fill(
    new Path2D(
      `M${-wide} 0 C${-wide} ${long * 0.5} ${-wide * 0.2} ${long * 0.8} ${wide * 0.9} ${long} C${wide * 1.1} ${long * 0.6} ${wide} ${long * 0.3} ${wide} 0 Z`
    )
  )
  pen.restore()
}

/** One finger, hanging down from the knuckle. They're longer than anybody expects. */
export const FINGER = { wide: 30, tall: 78 }
export const drawFinger = (pen: Pen) => {
  pen.translate(FINGER.wide / 2, 8)
  claw(pen, 0.4, 41, 27, 0.03, 3.4)
  pen.fillStyle = skinOf(pen, -6, 48)
  pen.fill(
    new Path2D(
      'M-7 -4 C-7.500 6 -4.600 11 -5.400 17 C-6.600 22 -4 30 -4.600 38 C-4.400 46 4.600 46 4.800 38 C4.200 30 6.800 22 5.600 17 C4.800 11 7.500 6 7 -4 Z'
    )
  )
  // All the joints show.
  pen.strokeStyle = `rgb(${MOON} / 0.34)`
  pen.lineWidth = 0.7
  pen.lineCap = 'round'
  pen.stroke(
    new Path2D(
      'M-6.200 -2 C-6.600 6 -4 11 -4.700 17 M-4 17.500 Q0 15.600 4.200 17.500 M-3.600 20.500 Q0 19 3.800 20.500 M-3.400 37 Q0 35 3.400 37'
    )
  )
}

/** The back of a hand. The fingers go underneath, on their own. It's 100 each way. */
export const drawGrip = (pen: Pen) => {
  const edge = round(
    [
      [6, 42],
      [12, 22],
      [30, 8],
      [50, 4],
      [70, 8],
      [88, 22],
      [94, 42],
      [88, 53],
      [76, 48],
      [62, 56],
      [50, 50],
      [38, 56],
      [24, 48],
      [12, 53],
    ],
    10
  )
  coat(pen, edge, {
    seed: 83,
    long: 5,
    lies: (x) => [(x - 50) / 90, 0.9],
    pale: (_, y) => 0.42 - y * 0.007,
    hairs: 1500,
    moon: 1.1,
  })
  // What's under it, pulled tight.
  pen.lineCap = 'round'
  for (const [x, way] of [
    [18, 0.5],
    [39, 0.2],
    [61, -0.2],
    [82, -0.5],
  ]) {
    pen.strokeStyle = `rgb(${MOON} / 0.2)`
    pen.lineWidth = 1.7
    pen.stroke(new Path2D(`M${x + way * 22} 17 Q${x + way * 7} 30 ${x} 45`))
    pen.strokeStyle = 'rgb(0 0 0 / 0.6)'
    pen.stroke(new Path2D(`M${x + way * 22 + 3} 18 Q${x + way * 7 + 3.4} 31 ${x + 3} 45`))
  }
}

/** One arm, reaching up from the bottom. It's 100 across and 200 tall. */
export const drawPaw = (pen: Pen) => {
  const FINGERS = [
    [30, 66, -0.52, 38],
    [40, 54, -0.2, 47],
    [52, 51, 0.04, 50],
    [64, 56, 0.27, 45],
    [72, 74, 0.74, 34],
  ] as const
  for (const [x, y, turn, long] of FINGERS) {
    pen.save()
    pen.translate(x, y)
    pen.rotate(turn)
    claw(pen, 0, -long + 3, -19, 0, 2.5)
    pen.fillStyle = skinOf(pen, -long, 12)
    pen.fill(
      new Path2D(
        `M-6 10 C-6 0 -3.800 ${-long * 0.3} -4.700 ${-long * 0.45} C-5 ${-long * 0.6} -3 ${-long * 0.8} -3.700 ${-long} C-3 ${-long - 5} 3 ${-long - 5} 3.700 ${-long} C3 ${-long * 0.8} 5 ${-long * 0.6} 4.700 ${-long * 0.45} C3.800 ${-long * 0.3} 6 0 6 10 Z`
      )
    )
    pen.strokeStyle = `rgb(${MOON} / 0.42)`
    pen.lineWidth = 0.6
    pen.stroke(
      new Path2D(
        `M-5.500 6 C-5.400 -2 -3.800 ${-long * 0.3} -4.500 ${-long * 0.45} C-4.800 ${-long * 0.6} -2.900 ${-long * 0.8} -3.500 ${-long}`
      )
    )
    // The pads on them, which are the only soft thing about him.
    pen.fillStyle = 'rgb(112 74 78 / 0.34)'
    for (const [at, wide] of [
      [0.24, 3.2],
      [0.66, 2.7],
      [0.96, 2.6],
    ]) {
      pen.beginPath()
      pen.ellipse(0, -long * at, wide, wide * 1.7, 0, 0, TAU)
      pen.fill()
    }
    pen.restore()
  }
  const arm = round([
    [31, 84],
    [27, 66],
    [40, 55],
    [62, 55],
    [74, 68],
    [69, 86],
    [66, 104],
    [71, 140],
    [80, 206],
    [18, 206],
    [30, 140],
    [35, 104],
  ])
  coat(pen, arm, {
    seed: 97,
    long: 5.4,
    lies: (x) => [(x - 50) / 60, 0.9],
    pale: (x, y) => (y > 96 ? 0.1 + 0.3 * near(x - 36, 0, 16, 1) : 0),
    hairs: 5200,
  })
  pen.fillStyle = 'rgb(112 74 78 / 0.3)'
  for (const [x, y, wide, tall] of [
    [42, 65, 6.5, 5.5],
    [58, 66, 7, 5.5],
    [45, 81, 6, 8],
    [59, 82, 5, 7],
  ]) {
    pen.beginPath()
    pen.ellipse(x, y, wide, tall, 0, 0, TAU)
    pen.fill()
  }
}

// ————————————————————————————————————————————————— and the dark he comes in

/** Mist behind him with the moon in it, so there's an edge to him. It's 100 each way. */
export const drawMist = (pen: Pen) => {
  const mist = pen.createRadialGradient(46, 46, 3, 50, 50, 50)
  mist.addColorStop(0, 'rgb(98 114 146 / 0.6)')
  mist.addColorStop(0.35, 'rgb(66 78 112 / 0.36)')
  mist.addColorStop(0.7, 'rgb(36 42 70 / 0.12)')
  mist.addColorStop(1, 'rgb(20 24 44 / 0)')
  pen.fillStyle = mist
  pen.fillRect(0, 0, 100, 100)
}
/** What falls on the planet when he leans over it. */
export const drawShade = (pen: Pen) => {
  const shade = pen.createRadialGradient(50, 50, 4, 50, 50, 50)
  shade.addColorStop(0, 'rgb(3 3 9 / 0.8)')
  shade.addColorStop(0.5, 'rgb(3 3 9 / 0.5)')
  shade.addColorStop(1, 'rgb(3 3 9 / 0)')
  pen.fillStyle = shade
  pen.fillRect(0, 0, 100, 100)
}

export type NightPose = {
  mood: Mood
  wears: 'crown' | 'tie' | 'scarf'
  blink: boolean
  turn: number
  tilt: number
}
const kept = new Map<string, HTMLCanvasElement>()
const ROOM = { x: 8, y: 6 }
/** All that hair's far too much to do every time he looks round, so it's only done the once. */
const piece = (pen: Pen, name: string, draw: (pen: Pen) => void) => {
  const scale = pen.canvas.width / 100
  const key = `${name}/${pen.canvas.width}`
  let canvas = kept.get(key)
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = Math.ceil(116 * scale)
    canvas.height = Math.ceil(130 * scale)
    const own = canvas.getContext('2d')!
    own.scale(scale, scale)
    own.translate(ROOM.x, ROOM.y)
    draw(own)
    kept.set(key, canvas)
  }
  pen.drawImage(canvas, -ROOM.x, -ROOM.y, 116, 130)
}
/** The same photograph as ever, 100 by 125, taken when he wasn't expecting it. */
export const drawNightPortrait = (pen: Pen, { mood, wears, blink, turn, tilt }: NightPose) => {
  pen.fillStyle = '#0a0c14'
  pen.fillRect(0, 0, 100, 125)
  pen.save()
  pen.translate(-20, -28)
  pen.scale(1.4, 1.4)
  drawMist(pen)
  pen.restore()
  pen.save()
  pen.translate(0, 9)
  piece(pen, `body/${wears === 'tie'}`, (own) => drawNightBody(own, wears === 'tie'))
  pen.translate(turn * 2.4, tilt * 1.8)
  pen.translate(50, 60)
  pen.rotate(-0.06 + turn * 0.05)
  pen.scale(1.08, 1.08)
  pen.translate(-50, -60)
  if (wears === 'crown') piece(pen, 'crown/back', (own) => drawNightCrown(own, 'back'))
  piece(pen, `head/${mood}`, (own) => drawNightHead(own, mood))
  if (wears === 'crown') piece(pen, 'crown/front', (own) => drawNightCrown(own, 'front'))
  if (!blink) {
    pen.translate(NIGHT_EYES.x - 50, NIGHT_EYES.y - 60)
    piece(pen, 'eyes', (own) => {
      own.translate(50, 60)
      drawNightEyes(own)
    })
  }
  pen.restore()
}

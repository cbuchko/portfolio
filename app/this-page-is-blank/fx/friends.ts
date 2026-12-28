import type { Who } from '../game/types'
import { art, mix, type Pen } from './brush'
import {
  both,
  ellipse,
  fill,
  INK,
  inside,
  lampOver,
  part,
  pathOf,
  ring,
  SHADE,
  shadow,
  stroke,
  tube,
  type Flow,
  type Lamp,
  type Spot,
} from './coat'

/**
 * Everybody he's talked into working for him. They're all made the same way he is, and the same
 * light's on them. They're 100 wide and 125 tall as well, and they look straight out of it.
 */

// ————————————————————————————————————————————————— what they've all got

/** The same thing on the other side. It's only for paths where everything's a place. */
const flip = (text: string) =>
  text.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${+(100 - x).toFixed(2)} ${y}`)
const pair = (text: string) => [text, flip(text)] as const

const BOXES = new Map<string, number[]>()
/** Near enough how big something is. It's however far its corners go. */
const boxOf = (text: string) => {
  let box = BOXES.get(text)
  if (box) return box
  const spots = [
    ...text.replace(/A[\d.]+ [\d.]+ 0 0 1/g, 'L').matchAll(/(-?[\d.]+) (-?[\d.]+)/g),
  ].map((one) => [Number(one[1]), Number(one[2])])
  const xs = spots.map(([x]) => x)
  const ys = spots.map(([, y]) => y)
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  box = [x, y, Math.max(...xs) - x, Math.max(...ys) - y]
  BOXES.set(text, box)
  return box
}

const down: Flow = (x) => [(x - 50) * 0.35, 12]
/** The same, for anybody who's sitting on it. */
const sat: Flow = (x, y) => [y > 104 ? (x < 50 ? -6 : 6) : (x - 50) * 0.35, y > 104 ? -1 : 12]
/** Away from wherever a face is, and flatter the further out it gets. */
const from =
  (cx: number, cy: number): Flow =>
  (x, y) => [x - cx, (y - cy) * 0.9 + 1.5]
const furred = (pen: Pen, text: string, colour: string, lamp: Lamp, flow: Flow, long = 3) =>
  part(pen, text, colour, lamp, { box: boxOf(text), flow, long })
const plumed = (pen: Pen, text: string, colour: string, lamp: Lamp, flow: Flow, long = 2.6) =>
  part(pen, text, colour, lamp, { box: boxOf(text), flow, long, feathers: true })

/** Only for whoever's got as far as having shadows. */
const shade = (
  pen: Pen,
  text: string,
  x: number,
  y: number,
  rx: number,
  ry: number,
  much: number
) => art.level > 3 && inside(pen, text, () => shadow(pen, x, y, rx, ry, much))
/** An edge that's only just there, where something's in front of more of the same. */
const edge = (pen: Pen, over: string, text: string) =>
  inside(pen, over, () => {
    const soft = art.level > 3
    for (const width of soft ? [1.2, 2.6, 4, 5.4, 6.8, 8.2] : [1.8])
      stroke(pen, text, `rgb(${SHADE} / ${soft ? 0.05 : 0.22})`, width)
  })
const crease = (much = 0.34) => `rgb(${SHADE} / ${much})`
const glint = (much = 0.4) => `rgb(255 250 240 / ${much})`

type Eye = {
  /** How far either side of `x` they are. */
  x?: number
  y: number
  apart: number
  wide: number
  tall: number
  /** What's round the dark bit, if there's anything. */
  white?: string
  pupil?: Spot
  lid: string
  /** How far down his eyelids are to begin with. Some of them are just like that. */
  heavy?: number
}
/**
 * Their eyes. The eyelids are round, and they come down further the longer anybody has worked here,
 * and further on the inside than on the outside.
 */
const eyes = (
  pen: Pen,
  { x = 50, y, apart, wide: w, tall: h, white, pupil, lid, heavy = 0 }: Eye
) => {
  const { sly, level } = art
  const round = `M0 ${-h} C${w * 0.6} ${-h} ${w} ${-h * 0.56} ${w} 0 C${w} ${h * 0.56} ${w * 0.6} ${h} 0 ${h} C${-w * 0.6} ${h} ${-w} ${h * 0.56} ${-w} 0 C${-w} ${-h * 0.56} ${-w * 0.6} ${-h} 0 ${-h} Z`
  const [pw, ph] = pupil ?? [w, h]
  for (const side of [-1, 1]) {
    pen.save()
    pen.translate(x + side * apart, y)
    fill(pen, round, white ?? INK)
    inside(pen, round, () => {
      if (white) {
        if (level > 3) {
          shadow(pen, 0, h * 0.75, w * 1.1, h * 0.7, 0.12)
          shadow(pen, 0, -h, w * 1.5, h * 0.86, 0.42)
        }
        ellipse(pen, -side * w * 0.08, h * 0.05, pw * (1 - sly * 0.4), ph * (1 - sly * 0.24), INK)
      } else if (level > 2)
        // There's a bit of brown in there, if the light gets to it.
        ellipse(pen, 0, h * 0.62, w * 0.66, h * 0.36, mix(INK, '#a8683c', 0.5 - sly * 0.4))
      const big = Math.min(pw, ph) * (white ? 0.36 : 0.34) * (1 - sly * 0.45)
      ellipse(pen, pw * 0.3, -ph * (0.42 - sly * 0.2), big, big * 1.12, '#ffffff')
      if (level > 2)
        ellipse(pen, -pw * 0.34, ph * 0.42, big * 0.46, big * 0.5, glint(0.5 - sly * 0.4))
      if (level > 2 && white) stroke(pen, round, crease(0.42), 1.2)
      const shut = Math.min(0.56, heavy + (sly < 0.04 ? 0 : sly * 0.52))
      if (!shut) return
      const low = -h + h * 2 * shut
      // The inside of it's lower down. That's where it stops looking tired.
      const over = h * (sly * sly * 0.72 - heavy * 0.1)
      const text = `M${-side * (w + 2)} ${-h - 3} L${side * (w + 2)} ${-h - 3} L${side * (w + 2)} ${low - over} Q0 ${low + h * 0.26} ${-side * (w + 2)} ${low + over} Z`
      if (level > 3) {
        pen.save()
        pen.translate(0, 1.2)
        fill(pen, text, crease(0.3))
        pen.restore()
      }
      fill(pen, text, lid)
      if (level > 2) stroke(pen, text, crease(0.42), 0.8)
    })
    pen.restore()
  }
}

/** A nose like his. */
const NOSE = both(50, 0, [53.6, -0.2, 56.6, 1, 56.6, 3.4], [56.4, 6.4, 53, 8.4, 50, 8.6])
const nose = (pen: Pen, y: number, size: number, colour = INK) => {
  pen.save()
  pen.translate(50, y)
  pen.scale(size, size)
  pen.translate(-50, 0)
  fill(pen, NOSE, colour)
  if (art.level > 2)
    inside(pen, NOSE, () => {
      if (art.level > 3) shadow(pen, 50, 9.6, 8, 4.6, 0.36)
      ellipse(pen, 48.8, 1.9, 3, 1.3, glint())
      ellipse(pen, 48.2, 1.6, 1.2, 0.6, glint(0.7))
    })
  pen.restore()
}
/** Down from the nose, and off both ways. */
const smile = (pen: Pen, top: number, low: number, wide: number, width = 1.7) => {
  const { sly } = art
  const [far, up] = [wide * (1 + sly * 0.34), low - 1.6 - sly * 2.4]
  stroke(
    pen,
    `M50 ${top} V${low} M${50 - far} ${up} C${50 - far * 0.8} ${low + 3} ${50 - far * 0.2} ${low + 4} 50 ${low} C${50 + far * 0.2} ${low + 4} ${50 + far * 0.8} ${low + 3} ${50 + far} ${up}`,
    INK,
    width
  )
}
/** Thick where they grow, and nothing at the end. */
const whiskers = (y: number, start: number, end: number, rows = 3) =>
  [-1, 1]
    .flatMap((side) =>
      Array.from({ length: rows }, (_, row) => {
        const at = (x: number) => +(50 + side * x).toFixed(2)
        const [low, far] = [y + row * 2, end - Math.abs(row - (rows - 1) / 2) * 2]
        const mid = (start + end) / 2
        const goes = low + (row - (rows - 1) / 2) * 4 - 1
        return `M${at(start)} ${low - 0.34} Q${at(mid)} ${low - 1.7} ${at(far)} ${goes} Q${at(mid)} ${low - 1} ${at(start)} ${low + 0.34} Z`
      })
    )
    .join(' ')

const FOOT =
  'M-10.6 2.2 C-11 -3 -6 -6 0 -6 C6 -6 11 -3 10.6 2.2 C10.2 4.9 6 5.2 0 5.2 C-6 5.2 -10.2 4.9 -10.6 2.2 Z'
/** One that sticks out in front, with toes. */
const foot = (pen: Pen, x: number, y: number, colour: string, size = 1, wide = 1) => {
  pen.save()
  pen.translate(x, y)
  pen.scale(size * wide, size)
  furred(pen, FOOT, colour, lampOver(pen, 0, 1, 13), (fx) => [fx * 0.3, 5], 1.9)
  if (art.level > 2) stroke(pen, 'M-3.4 4.6 V1.2 M3.4 4.6 V1.2', crease(0.5), 0.8)
  pen.restore()
}
const PAW =
  'M-4.900 -1.6 C-4.900 -4.4 -2.600 -5 0 -5 C2.6 -5 4.900 -4.4 4.900 -1.6 C5.4 1.6 4.400 4.900 0 4.900 C-4.400 4.900 -5.4 1.6 -4.900 -1.6 Z'
const paw = (pen: Pen, x: number, y: number, colour: string, turn = 0, size = 1) => {
  pen.save()
  pen.translate(x, y)
  pen.rotate(turn)
  pen.scale(size, size)
  fill(pen, PAW, colour)
  shade(pen, PAW, 0, 6, 7, 5, 0.34)
  if (art.level > 2) stroke(pen, 'M-1.700 4.3 V1.8 M1.700 4.3 V1.8', crease(0.5), 0.7)
  pen.restore()
}
/** An arm or a leg, which belongs to whatever it's in front of. */
const limb = (
  pen: Pen,
  spine: readonly Spot[],
  wide: (t: number) => number,
  colour: string,
  lamp: Lamp,
  over?: string
) => {
  const text = tube(spine, wide)
  if (over) edge(pen, over, text)
  const [a, , , d] = spine
  furred(pen, text, colour, lamp, () => [d[0] - a[0], d[1] - a[1]], 2.6)
}
const other = (spine: readonly Spot[]) => spine.map(([x, y]): Spot => [100 - x, y])

/** A bird's leg, down to where it's standing. */
const claw = (pen: Pen, x: number, top: number, y: number, colour: string, thick = 2.6) => {
  const dark = mix(colour, '#2a0f34', 0.34)
  // The one at the back, and then the three at the front.
  stroke(pen, `M${x} ${y} L${x + 3} ${y - 1.6}`, dark, thick * 0.8)
  stroke(pen, `M${x} ${top} V${y}`, colour, thick)
  const toes = [-6, 0, 6].map((out) => [x + out, y + (out ? 3.4 : 4.6)])
  stroke(pen, toes.map(([tx, ty]) => `M${x} ${y} L${tx} ${ty}`).join(' '), colour, thick)
  if (art.level < 3) return
  for (const [tx, ty] of toes) {
    const out = (tx - x) * 0.2
    fill(
      pen,
      `M${tx - 1} ${ty - 0.6} L${tx + 1} ${ty - 0.6} L${tx + out} ${ty + 2.4 + art.sly * 1.4} Z`,
      mix(INK, '#6d6472', 0.3)
    )
  }
  stroke(pen, `M${x - 0.5} ${top + 1} V${y - 1}`, glint(0.28), thick * 0.24)
  for (let up = y - 2; up > top + 1.4; up -= 2)
    stroke(pen, `M${x - thick * 0.3} ${up} H${x + thick * 0.3}`, crease(0.24), 0.45)
}

/** Every feather on it, one row over the top of the next. */
const feathers = (
  pen: Pen,
  wing: string,
  rows: string,
  lines: string,
  dark = 0.3,
  light = 0.24
) => {
  if (art.level < 3) return
  inside(pen, wing, () => {
    stroke(pen, `${rows} ${lines}`, crease(dark), 0.9)
    if (art.level < 4) return
    pen.save()
    pen.translate(-0.5, -0.8)
    stroke(pen, rows, glint(light), 0.55)
    pen.restore()
  })
}

// ————————————————————————————————————————————————— Gus

const PIGEON = {
  body: both(
    50,
    56,
    [62, 56, 73, 65, 76.6, 78],
    [80, 92, 74, 104.6, 62, 107.6],
    [58, 108.4, 54, 108.6, 50, 108.6]
  ),
  breast: both(50, 72, [60, 72, 67, 80, 67.4, 89], [67.6, 99, 60, 105.6, 50, 105.6]),
  neck: both(
    50,
    48,
    [60, 48, 67, 55, 70.6, 64.6],
    [68.6, 68, 67.4, 69.4, 65.4, 70.6],
    [64.4, 72.6, 63.4, 73.6, 61.4, 74.2],
    [60, 76, 58.6, 76.8, 56.4, 76.6],
    [54.6, 78.6, 52.6, 79.2, 50, 79.2]
  ),
  head: both(
    50,
    20.4,
    [61, 20.4, 69.8, 28.4, 70.2, 40],
    [70.4, 50, 65, 58.2, 58.4, 61.2],
    [55, 62.6, 52.6, 62.8, 50, 62.8]
  ),
  wings: pair(
    'M70 66.6 C79.6 70 85 81 83.4 92 C81.6 101 75.4 106.6 67.4 109 C64.6 101 65.4 91 65 82.6 C64.800 75.6 66 69.6 70 66.6 Z'
  ),
  rows: pair(
    'M65.6 78.4 C67.2 81.4 69.4 81.4 70.4 78.4 C72 81.6 74.6 81.4 75.6 78.2 C77.2 81 79.8 80.4 81 77.4 M65 72 C67.6 75 70 74.6 71.4 71.6 C73 74.4 75.4 74 77 71.4'
  ),
  lines: pair(
    'M82.6 90 C79 96.4 74.4 101.4 68 105.4 M83.6 84 C79.6 91.4 73.6 97.4 66.6 101.4 M77 83 C74.6 88.4 71 93 66 96.4'
  ),
  // Every pigeon there is has these two.
  bars: pair(
    'M66 85.2 C71.4 87.6 77.6 86.6 83.6 82 L83.8 86.4 C78 90.6 71.4 91.6 65.8 89 Z M66 93.4 C71 95.4 76.4 94.2 82.4 90.2 L81.4 94 C76.4 97.6 71 98.8 66.4 97 Z'
  ),
  tail: 'M64 94 C74 95.6 87 101.6 96.4 109.4 C93.6 112.6 90 114 86 114 C77 113.4 69 110 62 105 Z',
  cere: 'M44 46.8 C43.6 43.6 47.8 42.6 50 44.8 C52.2 42.6 56.4 43.6 56 46.8 C55.8 49.4 52.4 49.8 50 49.2 C47.6 49.8 44.2 49.4 44 46.8 Z',
  beak: 'M45.4 47.8 C48 49.4 52 49.4 54.6 47.8 C55 52.8 52.8 57.8 50 60.8 C47.2 57.8 45 52.8 45.4 47.8 Z',
}
const pigeon = (pen: Pen) => {
  const { level, sly } = art
  const lamp = lampOver(pen, 50, 82, 36)
  const [grey, slate, pale] = ['#8694b0', '#6d7b98', '#b4bfd4']
  for (const x of [41.6, 58.4]) claw(pen, x, 105, 112.6, '#e07d63', 2.8)
  part(pen, PIGEON.tail, slate, lampOver(pen, 78, 102, 24))
  inside(pen, PIGEON.tail, () => {
    fill(pen, 'M86 98 L100 108 L88 118 L80 113.4 C84 109 86 104 86 98 Z', '#454f68')
    if (level > 2)
      stroke(pen, 'M64 98 L91 113 M64 101.6 L84 114 M66 95.6 L95 110', crease(0.3), 0.8)
  })
  plumed(pen, PIGEON.body, grey, lamp, down)
  plumed(pen, PIGEON.breast, pale, lamp, down)
  const neck = PIGEON.neck
  plumed(pen, neck, '#4e9a83', lamp, down, 2.2)
  inside(pen, neck, () => {
    // It's green until he moves, and then it's purple.
    const sheen = pen.createLinearGradient(34, 56, 64, 78)
    sheen.addColorStop(0, 'rgb(138 96 184 / 0.9)')
    sheen.addColorStop(0.38, 'rgb(138 96 184 / 0.28)')
    sheen.addColorStop(0.6, 'rgb(96 190 170 / 0.3)')
    sheen.addColorStop(1, 'rgb(138 96 184 / 0.72)')
    pen.fillStyle = sheen
    pen.fillRect(26, 44, 48, 40)
  })
  shade(pen, neck, 50, 61, 24, 9, 0.6)
  PIGEON.wings.forEach((wing, at) => {
    edge(pen, PIGEON.body, wing)
    part(pen, wing, slate, lamp)
    inside(pen, wing, () => fill(pen, PIGEON.bars[at], '#434d66'))
    feathers(pen, wing, PIGEON.rows[at], PIGEON.lines[at])
  })
  const lit = lampOver(pen, 50, 42, 26)
  plumed(pen, PIGEON.head, grey, lit, from(50, 47), 2.2)
  for (const side of [-1, 1])
    ellipse(pen, 50 + side * 11.4, 40.6, 7.8, 8.4, mix(grey, '#ffffff', 0.34))
  eyes(pen, {
    y: 40.6,
    apart: 11.4,
    wide: 6.4,
    tall: 7,
    white: mix('#ffb04f', '#f0442e', sly),
    pupil: [4, 4.7],
    lid: slate,
  })
  if (level > 3) shadow(pen, 50, 52, 9, 9, 0.24)
  part(pen, PIGEON.beak, '#4a4552', lampOver(pen, 50, 53, 10))
  if (level > 2) stroke(pen, 'M48 51 C47.6 53.6 48 55.6 49 57.4', glint(0.36), 0.9)
  part(pen, PIGEON.cere, '#fdfaf5', lampOver(pen, 50, 46, 9))
  if (level > 2) stroke(pen, 'M50 45.4 V48.8 M46.6 47.4 H47.6 M52.4 47.4 H53.4', crease(0.4), 0.7)
}

// ————————————————————————————————————————————————— Biscuit

const DOG = {
  head: both(
    50,
    21,
    [63, 20.4, 74, 27, 77, 40],
    [79, 50, 76.4, 59.4, 70, 66],
    [64.6, 73, 57.6, 77, 50, 77]
  ),
  ears: pair(
    'M67.6 25.4 C74.6 20.6 84.6 23.6 89.2 33.6 C93.6 44 96 57 93.4 66.4 C91.6 73 85.6 74.6 81 69.8 C76 63.4 75 52 72.6 43 C71 36.6 66.6 31 67.6 25.4 Z'
  ),
  patch:
    'M37 30 C28.600 30.6 23.8 38.6 25.4 47 C27 55 33.4 59 40.6 57.4 C46.6 56 49 49.6 48.4 43 C47.6 35.6 43.4 29.6 37 30 Z',
  muzzle: both(
    50,
    49.6,
    [55, 49.8, 57.6, 53.4, 61, 56],
    [66.6, 59.4, 67.4, 67, 62, 70.6],
    [58.4, 73, 54, 72.4, 50, 72.4]
  ),
  body: both(
    50,
    70,
    [60, 70, 66, 76, 69, 85],
    [72.4, 95, 74, 106, 70, 111.4],
    [66, 115.6, 58, 115.8, 50, 115.8]
  ),
  bib: both(50, 78, [58, 78, 62.6, 84, 62.6, 92], [62.6, 101, 57, 109, 50, 109]),
  thighs: pair(
    'M67 91 C76.4 92.600 81.4 101 79.4 109.6 C77.6 115.4 66 116.6 61 114.6 C58.800 106 61 95.6 67 91 Z'
  ),
  collar:
    'M33.4 74.4 C41 81.6 59 81.6 66.6 74.4 C67.8 76.600 68.2 78.6 68 80.4 C59.6 88 40.4 88 32 80.4 C31.8 78.6 32.200 76.600 33.4 74.4 Z',
  tongue: 'M44.8 69 C48 71.2 52 71.2 55.2 69 C57 75 56.4 81.4 50 81.4 C43.6 81.4 43 75 44.8 69 Z',
}
const DOG_LEG: Spot[] = [
  [42.6, 88],
  [41, 96],
  [40.6, 102],
  [40.4, 110],
]
const DOG_TAIL: Spot[] = [
  [66, 107],
  [84, 110],
  [96, 98],
  [87, 82],
]
const dogTail = (t: number) => 9.6 - t * 3
const dog = (pen: Pen) => {
  const { level, sly } = art
  const [tan, brown, cream] = ['#c9925c', '#7d5230', '#fbeedd']
  const lamp = lampOver(pen, 50, 92, 32)
  const along: Flow = (x, y) => (x < 84 ? [8, 1] : [y < 96 ? -3 : 3, -9])
  const lit = lampOver(pen, 80, 96, 24)
  furred(pen, tube(DOG_TAIL, dogTail), tan, lit, along)
  furred(pen, tube(DOG_TAIL, dogTail, 0.72, 1), cream, lit, along)
  furred(pen, DOG.body, tan, lamp, sat, 3.8)
  for (const thigh of DOG.thighs) {
    edge(pen, DOG.body, thigh)
    furred(pen, thigh, tan, lamp, (x) => [(x - 50) * 0.2, 10], 3)
  }
  furred(pen, DOG.bib, cream, lamp, down, 4)
  for (const side of [-1, 1]) foot(pen, 50 + side * 22, 113.4, cream, 0.78)
  for (const leg of [DOG_LEG, other(DOG_LEG)]) limb(pen, leg, (t) => 11 - t, tan, lamp, DOG.body)
  for (const side of [-1, 1]) foot(pen, 50 + side * 9.8, 113, cream, 0.76)
  shade(pen, DOG.body, 50, 78, 28, 11, 0.6)
  part(pen, DOG.collar, '#2f7fe0', lampOver(pen, 50, 80, 26))
  if (level > 2) {
    inside(pen, DOG.collar, () => {
      stroke(pen, 'M32.4 78 C41 85.6 59 85.6 67.6 78', glint(0.3), 0.7)
      if (level > 3) shadow(pen, 50, 76, 26, 6, 0.5)
    })
    shadow(pen, 50.6, 90.6, 6, 6, 0.3)
  }
  ellipse(pen, 50, 89, 5, 5, '#e5a915')
  ellipse(pen, 50, 88.8, 4.2, 4.2, '#ffcb2f')
  stroke(pen, 'M48.6 84.6 C48.600 82.6 51.4 82.6 51.4 84.6', '#c98f0f', 1.2)
  if (level > 2) {
    // There's a B on it.
    stroke(
      pen,
      'M48.800 86.8 V91 M48.800 86.8 C52.2 86.4 52.2 88.8 48.800 88.8 C52.8 88.800 52.8 91 48.800 91',
      '#a8760c',
      0.8
    )
    stroke(pen, 'M46.6 87.4 C47 86.2 47.8 85.6 48.8 85.2', glint(0.8), 0.7)
  }
  const face = from(50, 57)
  const lamps = lampOver(pen, 50, 48, 38)
  furred(pen, DOG.head, tan, lamps, face, 3.4)
  furred(pen, DOG.patch, cream, lamps, face, 2.6)
  // The last one to go. It takes a lot.
  const loyal = sly
  art.sly = Math.max(0, loyal * 1.6 - 0.7)
  eyes(pen, { y: 45.6, apart: 13, wide: 5.2, tall: 6.2, lid: tan })
  art.sly = loyal
  if (level > 2)
    for (const side of [-1, 1]) {
      const at = (x: number) => 50 + side * x
      fill(
        pen,
        `M${at(9)} 36.4 C${at(10)} 33.8 ${at(14)} 32.6 ${at(17)} 34.6 C${at(15.6)} 36.8 ${at(11.4)} 37.8 ${at(9)} 36.4 Z`,
        side < 0 ? '#dcb98f' : '#a87240'
      )
    }
  if (level > 3) shadow(pen, 50, 67, 19, 10, 0.24)
  const tongue = sly <= 0.6
  if (tongue) {
    part(pen, DOG.tongue, '#ee7f86', lampOver(pen, 50, 76, 9))
    if (level > 2) stroke(pen, 'M50 72 C50.4 74.6 50.4 76.4 50 78.6', '#cf5b67', 1.1)
    shade(pen, DOG.tongue, 50, 70.6, 9, 4, 0.6)
  }
  furred(pen, DOG.muzzle, cream, lamps, face, 2.2)
  shade(pen, DOG.muzzle, 50, 74, 16, 5.6, 0.26)
  if (level > 2)
    for (const [x, y] of [
      [40.6, 62.4],
      [43, 65],
      [38.6, 65.4],
    ])
      for (const at of [x, 100 - x]) ellipse(pen, at, y, 0.6, 0.6, '#b98a5c')
  smile(pen, 60, 66, 10, 1.9)
  if (level > 3) shadow(pen, 50, 61.4, 8, 3.8, 0.3)
  nose(pen, 53, 1.06)
  DOG.ears.forEach((ear, at) => {
    edge(pen, DOG.head, ear)
    furred(pen, ear, brown, lampOver(pen, at ? 16 : 84, 46, 30), (x) => [(x - 50) * 0.1, 10], 3.6)
    // Where they fold over.
    shade(pen, ear, at ? 27 : 73, 30, 8, 14, 0.36)
  })
}

// ————————————————————————————————————————————————— Kevin

const FROG = {
  head: both(
    50,
    42,
    [54.6, 42, 57, 40.6, 58.4, 37.4],
    [59.8, 31.4, 65.6, 27.4, 72.2, 27.6],
    [80.4, 28, 86, 34.6, 85.8, 43],
    [85.8, 47, 87.4, 50, 89, 54],
    [92, 64, 88.4, 74, 78, 80.6],
    [70, 85.2, 60, 87, 50, 87]
  ),
  jaw: both(50, 74.4, [62, 74.4, 76, 72, 86, 62], [90, 74, 78, 90, 50, 90]),
  body: both(
    50,
    70,
    [64, 70, 78, 79, 81, 92],
    [83, 104, 78, 113, 67, 114.6],
    [60, 115.4, 55, 115.4, 50, 115.4]
  ),
  belly: both(50, 78, [62, 78, 71, 86, 71.6, 96], [72, 107, 62, 113.6, 50, 113.6]),
  thighs: pair(
    'M73 89 C84 84.6 95.6 92.6 97 103.4 C97.6 111 90 115 79 114.8 C71 114.4 67.6 108 68.4 100.6 C69 95.6 70 91.4 73 89 Z'
  ),
  feet: pair(
    'M66 107.4 C70 106 75 107.4 78 110.6 C82 111 85.6 113.4 84.600 115.6 C83.6 117.4 80.6 116.6 78.4 115.8 C77.4 118.4 74.2 118.8 72.4 116.4 C70.4 118.800 66.6 118.600 65.4 116 C63.4 117.4 60 117.2 60 115 C60 111.6 62.8 108.6 66 107.4 Z'
  ),
  pot: 'M69.6 77 L91.4 77 L88.8 96.6 C85 98.8 76 98.8 72.2 96.6 Z',
  lid: 'M68.6 76.4 C68.6 73.4 92.4 73.4 92.4 76.4 L92 79.6 C88 82 73 82 69 79.6 Z',
}
const FROG_ARM: Spot[] = [
  [29, 88],
  [25, 96],
  [28, 104],
  [31, 110],
]
const FROG_SPOTS = [
  [50, 50.6, 4.6, 2.6],
  [42.4, 53.6, 2, 1.4],
  [56.6, 54.6, 2.4, 1.6],
  [83.8, 57.6, 2.2, 3],
  [15.6, 58.6, 2, 2.7],
  [27.4, 31.6, 3, 1.5],
  [73.6, 31.2, 2.4, 1.3],
]
const frog = (pen: Pen) => {
  const { level, sly } = art
  const [green, dark, light] = ['#69b352', '#4c8f3f', '#dcedb5']
  const lamp = lampOver(pen, 50, 94, 36)
  for (const thigh of FROG.thighs) {
    part(pen, thigh, dark, lamp)
    if (level > 2)
      inside(pen, thigh, () => {
        const right = thigh === FROG.thighs[0]
        for (const [x, y, r] of [
          [86, 95, 2.6],
          [91, 102, 1.8],
          [83, 101.6, 1.4],
        ])
          ellipse(pen, right ? x : 100 - x, y, r, r * 0.8, '#3d7a33')
      })
  }
  part(pen, FROG.body, green, lamp)
  part(pen, FROG.belly, light, lamp)
  shade(pen, FROG.body, 50, 82, 38, 13, 0.62)
  for (const thigh of FROG.thighs)
    shade(pen, thigh, thigh === FROG.thighs[0] ? 74 : 26, 90, 16, 9, 0.3)
  for (const web of FROG.feet) {
    part(pen, web, green, lampOver(pen, web === FROG.feet[0] ? 72 : 28, 112, 13))
    if (level > 2) {
      const lines = 'M69 109.6 L68.6 116 M73 109.6 L75.6 115.8 M76.6 111.4 L81.4 114.6'
      stroke(pen, web === FROG.feet[0] ? lines : flip(lines), crease(0.24), 0.8)
    }
  }
  for (const arm of [FROG_ARM, other(FROG_ARM)]) {
    const text = tube(arm, (t) => 9 - t * 2.4)
    edge(pen, FROG.body, text)
    part(pen, text, green, lamp)
    const [x, y] = arm[3]
    for (const out of [-3.6, 0, 3.6]) {
      stroke(pen, `M${x} ${y - 1} L${x + out} ${y + 2.6}`, green, 2.8)
      ellipse(pen, x + out, y + 3.2, 2, 1.7, mix(green, '#ffffff', 0.16))
    }
  }
  const lit = lampOver(pen, 50, 56, 44)
  part(pen, FROG.head, green, lit)
  inside(pen, FROG.head, () => {
    fill(pen, FROG.jaw, mix(green, light, 0.36))
    if (level < 3) return
    for (const [x, y, rx, ry] of FROG_SPOTS) ellipse(pen, x, y, rx, ry, mix(green, dark, 0.62))
    if (level < 4) return
    shadow(pen, 50, 90, 42, 13, 0.4)
    // He's always slightly wet.
    for (const [x, y] of [
      [23.6, 31.4],
      [66.6, 31.4],
    ])
      ellipse(pen, x, y, 3, 1.5, glint(0.34))
    ellipse(pen, 32, 56.6, 6, 2, glint(0.16))
  })
  if (level > 2) for (const x of [46.4, 53.6]) ellipse(pen, x, 59.6, 1, 0.7, crease(0.6))
  eyes(pen, {
    y: 42.4,
    apart: 21.8,
    wide: 8.6,
    tall: 9.2,
    white: '#ffffff',
    pupil: [5.2, 6.2],
    lid: mix(green, dark, 0.3),
  })
  const [out, up] = [32 + sly * 4, 64 - sly * 8]
  const curve = `M${50 - out} ${up} C${50 - out * 0.56} 77.6 ${50 + out * 0.56} 77.6 ${50 + out} ${up}`
  if (sly > 0.55)
    for (let x = 28; x < 74; x += 5) {
      const top = 74 - ((x - 50) / 32) ** 2 * 9.6
      fill(pen, `M${x - 1.8} ${top - 0.6} L${x + 1.8} ${top - 0.6} L${x} ${top + 4.6} Z`, '#fffaf0')
    }
  stroke(pen, curve, '#2f5f28', 2.4)
  if (level > 2)
    stroke(
      pen,
      `M${50 - out - 1} ${up - 2.4} C${50 - out - 2.4} ${up - 0.8} ${50 - out - 1} ${up + 1.4} ${50 - out + 1} ${up + 1.6} M${50 + out + 1} ${up - 2.4} C${50 + out + 2.4} ${up - 0.8} ${50 + out + 1} ${up + 1.4} ${50 + out - 1} ${up + 1.6}`,
      '#2f5f28',
      1.4
    )
  // It was in the fridge. It had somebody else's name on it.
  if (level > 3) shadow(pen, 80, 98, 14, 4, 0.34)
  part(pen, FROG.pot, '#fbf9f6', lampOver(pen, 80, 86, 17))
  if (level > 2)
    inside(pen, FROG.pot, () => {
      fill(pen, 'M66 84.6 C74 87 86 87 94 84.6 L94 92.6 C86 95 74 95 66 92.6 Z', '#f3b6c4')
      ellipse(pen, 86.4, 89.6, 2.2, 2.4, '#d63f52')
      if (level > 3) shadow(pen, 80, 80.4, 14, 3.4, 0.4)
    })
  part(pen, FROG.lid, '#e2412f', lampOver(pen, 80, 77, 15))
  if (level > 2) stroke(pen, 'M70.4 77.6 C75 79.6 86 79.6 90.6 77.6', glint(0.36), 0.7)
  const tongue: Spot[] = [
    [57, 74.4],
    [57.6, 99],
    [76, 97],
    [92, 87.4],
  ]
  const text = tube(tongue, (t) => 5.8 + t * 1.2)
  if (level > 3) {
    pen.save()
    pen.translate(0.6, 1.8)
    fill(pen, text, crease(0.2))
    pen.restore()
  }
  part(pen, text, '#ee7f86', lampOver(pen, 74, 86, 22))
  if (level > 2)
    stroke(pen, 'M58.600 78 C59.8 92 74 95.6 88 88.6', level > 3 ? glint(0.4) : '#d4606a', 1)
}

// ————————————————————————————————————————————————— Brenda

const GOOSE = {
  body: 'M35.4 42 C32.800 52 34 60 32 67.6 C24 72 18 80.6 19 91 C20.4 103 34 109.8 52 109.8 C70 109.8 80.4 103 85 93 C88 86.4 92.4 80 97.6 74 C90 73.6 82 75 76 78 C70 72.4 62 70 57 67.6 C54.4 60.6 56 52 54.6 42 Z',
  head: 'M45 16.4 C55.8 16.4 63.4 24 63.4 33.6 C63.4 40 60.8 46 56 49.6 C50 53.4 40 53.4 34 49.6 C29.2 46 26.6 40 26.6 33.6 C26.6 24 34.2 16.4 45 16.4 Z',
  wing: 'M42 85 C47 75.6 62 72.6 74 78 C80 81 86 83 92 81.6 C88.6 92.6 77.6 101.6 62.6 101.6 C49.6 101.6 40 95 42 85 Z',
  rows: 'M45 80.4 C46.8 85 51.4 85.4 53 81 C55 85.6 59.6 85.6 61 81 C63 85.4 67.4 85.4 69 81.4 M43 87.4 C46 91.4 50 91.400 52 87.6 C54 91.6 58.6 91.6 60.4 87.6 C62.6 91.6 67 91.4 68.6 87.6 C70.6 91 74 91 76 87.4',
  lines:
    'M91 83.4 C84 91 74 96.4 62 97.6 M86.6 90 C79 97 70 100.4 58 100.8 M88 82.8 C82 88.6 76 92 68 93.6',
  upper:
    'M34 40.4 C35 36 40.4 33.6 45 33.6 C49.6 33.6 55 36 56 40.4 C57.4 44.6 54.8 47.4 51.2 48.4 C47.4 49.6 42.6 49.6 38.8 48.4 C35.200 47.4 32.6 44.6 34 40.4 Z',
  lower: 'M38 47 C42 49 48 49 52 47 C52.2 52 49 55 45 55 C41 55 37.8 52 38 47 Z',
}
const goose = (pen: Pen) => {
  const { level, sly } = art
  const [white, orange] = ['#fbfbfc', '#f0982f']
  const lamp = lampOver(pen, 54, 86, 42)
  for (const x of [43, 60]) {
    stroke(pen, `M${x} 104 V112`, '#d97f22', 4)
    if (level > 2) stroke(pen, `M${x - 0.9} 105 V111`, glint(0.3), 0.8)
    const web = `M${x} 109.4 C${x + 3} 111 ${x + 7} 114 ${x + 9} 117 C${x + 7.4} 118.4 ${x + 5.4} 117.6 ${x + 4.4} 117 C${x + 3} 119 ${x - 3} 119 ${x - 4.4} 117 C${x - 5.4} 117.6 ${x - 7.4} 118.4 ${x - 9} 117 C${x - 7} 114 ${x - 3} 111 ${x} 109.4 Z`
    part(pen, web, orange, lampOver(pen, x, 113, 11))
    if (level > 2)
      stroke(
        pen,
        `M${x} 111.4 V118 M${x + 1.4} 111.6 L${x + 6.6} 116.6 M${x - 1.4} 111.6 L${x - 6.6} 116.6`,
        '#c26f1b',
        0.8
      )
  }
  const flow: Flow = (x, y) => (y < 70 ? [(x - 45) * 0.2, 10] : [6 + (x - 52) * 0.1, 5])
  plumed(pen, GOOSE.body, white, lamp, flow, 2.6)
  shade(pen, GOOSE.body, 45, 52, 18, 9, 0.44)
  shade(pen, GOOSE.body, 52, 108, 36, 9, 0.2)
  edge(pen, GOOSE.body, GOOSE.wing)
  part(pen, GOOSE.wing, '#eceff4', lampOver(pen, 64, 88, 32))
  feathers(pen, GOOSE.wing, GOOSE.rows, GOOSE.lines, 0.24, 0.6)
  if (level > 2) stroke(pen, 'M82 80.4 C87 79 91 77 94.6 75.4', crease(0.2), 0.8)
  plumed(pen, GOOSE.head, white, lampOver(pen, 45, 36, 24), from(45, 42), 2)
  eyes(pen, { x: 45, y: 31.4, apart: 9.6, wide: 4, tall: 4.8, lid: '#dfe2ea' })
  // Quite sure about it.
  for (const side of [-1, 1]) {
    const at = (x: number) => 45 + side * x
    fill(
      pen,
      `M${at(3.4)} 28.8 C${at(3.4)} 27 ${at(4.4)} 26 ${at(6)} 25.8 C${at(9.6)} 25.2 ${at(13)} 23.6 ${at(16)} 21.2 C${at(15)} 25 ${at(10.6)} 28.2 ${at(6)} 29.4 C${at(4.8)} 29.700 ${at(3.6)} 29.8 ${at(3.4)} 28.8 Z`,
      INK
    )
  }
  if (level > 3) shadow(pen, 45, 49.4, 15, 7, 0.26)
  part(pen, GOOSE.lower, '#d97f22', lampOver(pen, 45, 50, 11))
  // Geese really do have these. Nobody likes to bring it up.
  if (sly > 0.4)
    for (let x = 39.4; x < 52; x += 2.8)
      fill(pen, `M${x - 1.1} 47.6 L${x + 1.1} 47.6 L${x} ${49.4 + sly * 2} Z`, '#fffaf0')
  part(pen, GOOSE.upper, orange, lampOver(pen, 45, 41, 14))
  if (level > 2) {
    inside(pen, GOOSE.upper, () => {
      ellipse(pen, 42.4, 37, 4.4, 1.6, glint(0.42))
      if (level > 3) shadow(pen, 45, 50, 13, 4, 0.34)
    })
    for (const x of [41.6, 48.4]) ellipse(pen, x, 40.4, 1.1, 0.7, '#a85c14')
  }
}

// ————————————————————————————————————————————————— Turnip

const RABBIT = {
  ear: 'M40 40 C32 29 27 14.6 29.6 5.8 C31.4 0.4 37.4 0.4 41 5.4 C45.600 12 48 25 47.6 38 Z',
  inner: 'M41.4 36 C35.6 26.6 32.4 14.4 34 8.4 C35 5.4 37.8 6 39.4 9 C42.6 14.8 44.6 24 44.6 34 Z',
  stalk:
    'M52.6 38 C52.600 25 56 12 63 7 C70 4 77 9 77 16 C73 20 69.6 25 67.4 29 C65.4 32.6 64 37 63.4 41 Z',
  // One of them's always been like that.
  flap: 'M62 7.6 C70 2.6 80.4 7.6 86 17 C90.8 25.4 92.4 35 88.6 37.6 C84 40.4 78.4 35 74.8 28.6 C71.600 22.4 65.6 15.6 62 7.6 Z',
  head: both(
    50,
    30,
    [61, 29.4, 71, 34.6, 75.4, 45],
    [79, 53, 79, 63, 72.6, 69.4],
    [66.6, 75.4, 58, 77.2, 50, 77.2]
  ),
  muzzle: both(
    50,
    55,
    [54, 55, 56, 57.6, 60, 58.6],
    [67, 60, 68.6, 67.4, 64, 71.4],
    [60.4, 74.4, 54, 74.6, 50, 74.6]
  ),
  body: both(
    50,
    70,
    [60, 70, 66.6, 76, 69.4, 86],
    [72.6, 96, 74, 106, 70, 111],
    [66, 115.4, 58, 115.4, 50, 115.4]
  ),
  trousers: both(
    50,
    94.6,
    [58, 94.6, 65, 93.6, 71, 90.6],
    [74.4, 99, 75, 107, 71, 111.6],
    [66.6, 116.2, 58, 116, 50, 116]
  ),
  bib: both(
    50,
    82.6,
    [55, 82.6, 59, 82, 62, 81.2],
    [63.4, 87, 64, 93, 64.4, 98],
    [60, 99, 55, 99, 50, 99]
  ),
  pocket:
    'M42 87.6 C47 88.4 53 88.4 58 87.6 C58.6 91 58.600 94 57.8 97 C53 99.4 47 99.4 42.2 97 C41.4 94 41.4 91 42 87.6 Z',
  straps: pair('M57.6 82.6 C60 79 62.6 75 65.4 72.6 L70 77.4 C67 79.4 64.4 82 62.6 85 Z'),
  turnip:
    'M69.6 80.6 C68.8 74 75 70 81.4 71 C89.2 71.6 93.8 77 92.4 84 C90.8 90.4 85 93 83 97.4 C82 100 81.4 103.6 80.4 107.6 C79 103 78 98.4 76 95.4 C72.4 91 70.2 86.6 69.6 80.6 Z',
  top: 'M66 66 L96 66 L96 82.4 C91 80.4 88 85 82.6 83.4 C78 81.4 74 86 66 83 Z',
  leaves: [
    'M79.8 73 C75.6 69 72.4 62 74 55.4 C78.4 58 81.4 66 81.4 73 Z',
    'M80.6 73 C79 66 80 57 84.6 51.4 C87.4 57.6 85.6 67 82.6 73 Z',
    'M81.8 73.4 C83.6 67 88 60.6 94 58.4 C94.6 64.4 89.6 71 83.6 74 Z',
  ],
}
const rabbit = (pen: Pen) => {
  const { level } = art
  const [tan, cream, denim, pink] = ['#cda683', '#f6e9d6', '#3f6fb0', '#e8a79c']
  const lamp = lampOver(pen, 50, 92, 32)
  const upwards: Flow = (x, y) => [(x - 40) * 0.2, y > 60 ? 9 : -9]
  const ears = lampOver(pen, 40, 22, 24)
  furred(pen, RABBIT.ear, tan, ears, upwards, 2.8)
  fill(pen, RABBIT.inner, pink)
  shade(pen, RABBIT.inner, 42, 36, 9, 16, 0.5)
  furred(pen, RABBIT.stalk, tan, lampOver(pen, 64, 22, 24), upwards, 2.8)
  shade(pen, RABBIT.stalk, 74, 24, 13, 12, 0.6)
  furred(pen, RABBIT.flap, tan, lampOver(pen, 76, 20, 24), () => [6, 8], 2.8)
  if (level > 2)
    inside(pen, RABBIT.flap, () => stroke(pen, 'M66 9.6 C74 13 81 21.4 85 32', glint(0.18), 1.4))
  // His tail, which is the only thing about him that's tidy.
  furred(
    pen,
    'M25 95.4 C31 93.4 36.6 98 36 104 C35.4 109.6 29 112 24.4 109 C19.6 106 19.6 97.6 25 95.4 Z',
    cream,
    lampOver(pen, 28, 102, 10),
    from(29, 102),
    2.6
  )
  furred(pen, RABBIT.body, tan, lamp, sat, 3.6)
  part(pen, RABBIT.trousers, denim, lamp)
  if (level > 2)
    inside(pen, RABBIT.trousers, () =>
      stroke(
        pen,
        'M50 100 C50.4 106 50.4 110 50 116 M36 99 C38 101 40 102 42 102.6',
        crease(0.3),
        0.9
      )
    )
  edge(pen, RABBIT.trousers, RABBIT.bib)
  for (const strap of RABBIT.straps) part(pen, strap, mix(denim, '#2a0f34', 0.1), lamp)
  part(pen, RABBIT.bib, denim, lamp)
  part(pen, RABBIT.pocket, mix(denim, '#2a0f34', 0.16), lamp)
  if (level > 2) {
    pen.save()
    pen.setLineDash([1.3, 1.3])
    pen.strokeStyle = '#9dbce6'
    pen.lineWidth = 0.55
    pen.stroke(
      pathOf(
        'M39.6 84 C46 85.4 54 85.4 60.4 84 M43.2 89.4 C47.4 90 52.6 90 56.8 89.4 M43 95.8 C47.4 98 52.6 98 57 95.8'
      )
    )
    pen.restore()
    for (const x of [40.2, 59.8]) {
      ellipse(pen, x, 84.2, 1.7, 1.7, '#c98f0f')
      ellipse(pen, x - 0.2, 83.9, 1.2, 1.2, '#ffd65c')
    }
  }
  for (const side of [-1, 1]) {
    shade(pen, RABBIT.trousers, 50 + side * 14, 109, 15, 7, 0.4)
    foot(pen, 50 + side * 15, 113, tan, 0.96, 1.24)
  }
  limb(
    pen,
    [
      [33, 86],
      [27, 92],
      [29, 98],
      [36, 101],
    ],
    (t) => 10.6 - t * 2,
    tan,
    lamp,
    RABBIT.body
  )
  paw(pen, 37, 101.4, tan, -0.9, 0.86)
  shade(pen, RABBIT.body, 50, 74, 27, 9, 0.62)
  for (const strap of RABBIT.straps) shade(pen, strap, 50, 74, 27, 8, 0.5)
  // Hers. She hasn't touched it.
  RABBIT.leaves.forEach((leaf, at) => {
    part(pen, leaf, at === 1 ? '#5fae45' : '#4a9437', lampOver(pen, 82, 62, 15))
    if (level > 2)
      stroke(
        pen,
        [
          'M80.6 72 C79 66.6 77 61.4 75.4 58',
          'M81.6 72 C82 66 83 60 84.400 55',
          'M82.6 72.6 C85 68 88.6 63.6 92 61',
        ][at],
        glint(0.4),
        0.7
      )
  })
  if (level > 3) shadow(pen, 72, 88, 8, 13, 0.3)
  const root = lampOver(pen, 81, 84, 17)
  part(pen, RABBIT.turnip, '#f7f0f4', root)
  inside(pen, RABBIT.turnip, () => part(pen, RABBIT.top, '#a8559a', root))
  if (level > 2)
    inside(pen, RABBIT.turnip, () => {
      stroke(
        pen,
        'M84 90 C86 89.6 88 88.6 89.4 87.4 M75.6 94 C77 94.6 78.4 94.6 79.6 94.4 M79 99.4 L82 99',
        crease(0.3),
        0.7
      )
      ellipse(pen, 76, 76, 2.6, 1.7, glint(0.34))
    })
  limb(
    pen,
    [
      [67, 86],
      [73.6, 92],
      [74, 96],
      [77.4, 93.6],
    ],
    (t) => 10.6 - t * 2,
    tan,
    lamp
  )
  paw(pen, 78, 93, tan, -0.7, 0.92)
  const face = from(50, 58)
  const lit = lampOver(pen, 50, 52, 36)
  furred(pen, RABBIT.head, tan, lit, face, 3.2)
  if (level > 2)
    for (const side of [-1, 1])
      ellipse(pen, 50 + side * 14.4, 50.6, 7.4, 8.4, mix(tan, cream, 0.62))
  eyes(pen, { y: 50.6, apart: 14.4, wide: 5.2, tall: 6.3, lid: tan })
  if (level > 3) shadow(pen, 50, 70, 19, 8, 0.2)
  furred(pen, RABBIT.muzzle, cream, lit, face, 2)
  shade(pen, RABBIT.muzzle, 50, 77, 16, 5, 0.26)
  for (const [tooth, x] of [
    ['M46 68.4 L49.7 68.4 L49.7 75 C49.4 76.6 46.6 76.6 46.200 75 Z', 47],
    ['M50.3 68.4 L54 68.4 L53.8 75 C53.4 76.6 50.6 76.6 50.3 75 Z', 51.4],
  ] as const) {
    fill(pen, tooth, '#fffdf8')
    if (level > 2) stroke(pen, tooth, crease(0.34), 0.5)
    shade(pen, tooth, x, 68, 5, 3, 0.5)
  }
  smile(pen, 62, 66.6, 8, 1.7)
  fill(pen, whiskers(63.4, 17, 33), level > 2 ? '#8f6b4c' : '#a07a58')
  nose(pen, 57, 0.72, '#d4695f')
}

// ————————————————————————————————————————————————— Doris

const MOLE = {
  body: both(
    50,
    33,
    [66, 33, 77, 46, 80, 62],
    [83, 80, 82.4, 100, 77, 110],
    [70, 118, 60, 119, 50, 119]
  ),
  belly: both(50, 77, [61, 77, 68.6, 85, 69.4, 97], [70, 108, 62, 116, 50, 116]),
  snout: both(50, 58, [57, 58, 64, 62.6, 64.4, 69.4], [64.4, 76, 58, 79.6, 50, 79.6]),
  tip: both(50, 59.6, [55, 59.6, 58, 62.2, 57.8, 65.4], [57.4, 69.2, 53.4, 70.8, 50, 70.8]),
  dome: both(50, 18, [66, 18, 76, 29, 76.4, 47.6], [68, 51, 58, 51.6, 50, 51.6]),
  ridge: both(
    50,
    16,
    [53.4, 16, 55.4, 16.6, 55.8, 19],
    [57.4, 29, 57.8, 39, 57.6, 50],
    [55, 50.6, 52.4, 50.8, 50, 50.8]
  ),
  brim: 'M18.6 48.4 C22 43.8 35 47 50 47 C65 47 78 43.8 81.4 48.4 C83 51 81 53.4 77.4 54 C60 56.6 40 56.6 22.6 54 C19 53.4 17 51 18.6 48.4 Z',
  hand: 'M-9.8 -1 C-10.6 -8 -5.4 -11.4 0 -11.4 C5.4 -11.4 10.6 -8 9.8 -1 C9.6 5 6.6 8 0 8 C-6.6 8 -9.6 5 -9.8 -1 Z',
  earth:
    'M4 118.6 C6 112.6 14 113.6 19 111 C25 107.8 31 112 37 111.6 C43 109.6 50 112.6 57 111.2 C64 108.8 70 112 76 111.4 C83 109 93 112 96 118.6 C97.4 123.4 78 124 50 124 C22 124 2.6 123.4 4 118.6 Z',
}
const mole = (pen: Pen) => {
  const { level, sly } = art
  const [velvet, soft, pink, yellow] = ['#5f4e57', '#7b6771', '#e8a79c', '#ffcb2f']
  const lamp = lampOver(pen, 50, 78, 46)
  // Very short, and it goes whichever way you like.
  furred(pen, MOLE.body, velvet, lamp, down, 2)
  furred(pen, MOLE.belly, soft, lamp, down, 2.2)
  // It can't see. Later on, it turns out that it can.
  if (sly > 0.4)
    for (const x of [34, 66]) {
      const r = 1.5 + sly * 3
      ellipse(pen, x, 61, r + 0.9, r + 0.9, crease(0.6))
      ellipse(pen, x, 61, r, r, '#fffaf0')
      ellipse(pen, x, 61, 1.3, 1.5, INK)
    }
  else
    for (const side of [-1, 1]) {
      const at = (x: number) => 50 + side * x
      fill(
        pen,
        `M${at(11.4)} 63 C${at(12.8)} 57.6 ${at(19.6)} 57.6 ${at(21.2)} 63 C${at(20.8)} 63.8 ${at(19.8)} 63.6 ${at(19.2)} 62.8 C${at(17.8)} 60.4 ${at(14.8)} 60.4 ${at(13.4)} 62.8 C${at(12.8)} 63.6 ${at(11.6)} 63.8 ${at(11.4)} 63 Z`,
        '#fbf3ea'
      )
    }
  if (level > 3) shadow(pen, 50, 74, 19, 11, 0.4)
  const lit = lampOver(pen, 50, 68, 17)
  part(pen, MOLE.snout, pink, lit)
  if (level > 2) {
    for (const [x, y] of [
      [40.4, 70.6],
      [43, 73.4],
      [39.4, 73.6],
    ])
      for (const at of [x, 100 - x]) ellipse(pen, at, y, 0.55, 0.55, '#b9726a')
    fill(pen, whiskers(71.4, 11, 25, 2), glint(0.6))
  }
  const [out, up] = [6 + sly * 3, 74.2 - sly * 2]
  stroke(
    pen,
    `M50 70 V73.6 M${50 - out} ${up} C${50 - out * 0.6} 78 ${50 + out * 0.6} 78 ${50 + out} ${up}`,
    INK,
    1.7
  )
  part(pen, MOLE.tip, '#d4695f', lampOver(pen, 50, 65, 10))
  if (level > 2) {
    for (const x of [47.2, 52.8]) ellipse(pen, x, 67.4, 1.2, 0.9, '#8f3a38')
    ellipse(pen, 47.4, 62.2, 2.6, 1.2, glint(0.5))
  }
  shade(pen, MOLE.body, 50, 54, 34, 9, 0.66)
  const lamps = lampOver(pen, 50, 38, 34)
  part(pen, MOLE.dome, yellow, lamps)
  if (level > 2)
    inside(pen, MOLE.dome, () => {
      stroke(
        pen,
        'M38 24 C34.6 31 33.4 40 33.4 50 M62 24 C65.4 31 66.600 40 66.600 50',
        '#dda213',
        1.6
      )
      if (level > 3) {
        shadow(pen, 50, 52, 32, 7, 0.36)
        ellipse(pen, 37.6, 29.4, 2.6, 4.4, glint(0.5))
      }
    })
  edge(pen, MOLE.dome, MOLE.ridge)
  part(pen, MOLE.ridge, '#f0b51f', lamps)
  part(pen, MOLE.brim, '#e5a915', lampOver(pen, 50, 50, 34))
  if (level > 2)
    stroke(pen, 'M22 48.8 C28 46.6 38 48.8 50 48.8 C62 48.8 72 46.6 78 48.8', glint(0.4), 0.9)
  for (const side of [-1, 1]) {
    limb(
      pen,
      [
        [50 + side * 25, 80],
        [50 + side * 31, 82],
        [50 + side * 33, 87],
        [50 + side * 32, 93],
      ],
      (t) => 13 - t * 2,
      velvet,
      lamp,
      MOLE.body
    )
    pen.save()
    pen.translate(50 + side * 31.6, 98.6)
    pen.scale(side, 1)
    pen.rotate(-0.1)
    // They're for digging. They always were.
    for (const claw of [-7.4, -3.7, 0, 3.7, 7.4]) {
      const [low, lean] = [5 - Math.abs(claw) * 0.34, claw * 0.16]
      const long = 8.4 + sly * 6 - Math.abs(claw) * 0.3
      fill(
        pen,
        `M${claw - 1.7} ${low} C${claw - 1.6} ${low + long * 0.6} ${claw + lean - 0.6} ${low + long * 0.9} ${claw + lean} ${low + long} C${claw + lean + 0.8} ${low + long * 0.86} ${claw + 1.6} ${low + long * 0.6} ${claw + 1.7} ${low} Z`,
        '#f3e9db'
      )
      if (level > 2)
        stroke(
          pen,
          `M${claw - 0.5} ${low + 3} L${claw + lean * 0.7 - 0.3} ${low + long * 0.7}`,
          crease(0.16),
          0.6
        )
    }
    part(pen, MOLE.hand, pink, lampOver(pen, side > 0 ? 2 : -2, -1, 13))
    if (level > 2) {
      stroke(pen, 'M-5.6 7 V2.6 M-1.8 7.6 V2.4 M1.8 7.6 V2.4 M5.6 7 V2.6', '#c0776e', 1)
      ellipse(pen, 0, -3.6, 4.6, 2.8, glint(0.14))
    }
    pen.restore()
  }
  if (level > 3) shadow(pen, 50, 112, 34, 6, 0.4)
  part(pen, MOLE.earth, '#7a5230', lampOver(pen, 50, 116, 48))
  if (level > 2)
    inside(pen, MOLE.earth, () => {
      for (const [x, y, r, light] of [
        [14, 116.6, 2.4, 0],
        [26, 113.4, 1.6, 1],
        [33, 118.6, 2.2, 0],
        [45, 115, 1.7, 1],
        [58, 118.4, 2.4, 0],
        [66, 113.6, 1.5, 1],
        [75, 117, 2, 0],
        [88, 116, 1.8, 1],
        [20, 120, 1.4, 1],
        [51, 120.6, 1.5, 0],
      ])
        ellipse(pen, x, y, r, r * 0.7, light ? '#97693f' : '#5f3e23')
    })
}

// ————————————————————————————————————————————————— Pim

const CAT = {
  head: both(
    50,
    27,
    [58, 26.6, 66, 28.4, 71, 32.6],
    [77.6, 39, 81, 46, 80.8, 53],
    [82.4, 56, 84.6, 58, 87.6, 59.4],
    [84.4, 61.6, 82, 62.2, 79.6, 62.2],
    [80, 64.4, 81, 66.2, 82.6, 67.6],
    [79, 68.6, 76, 68.4, 73.6, 67.6],
    [68, 73.6, 59, 76.2, 50, 76.2]
  ),
  ears: pair(
    'M55.6 32.6 C60.6 22.6 69 13.6 77.4 10.4 C80.6 19.6 81.6 33 79.8 46 C72 45 59.6 39.6 55.6 32.6 Z'
  ),
  inner: pair(
    'M62.6 31.4 C66.4 25.2 71 20.4 75.2 18 C77 24.6 77.4 32.6 76.4 40 C71.4 39.4 65.4 36 62.6 31.4 Z'
  ),
  stripes: [
    'M47.800 26.4 C49 26.2 51 26.2 52.2 26.4 C52 32 51.2 37 50 40.6 C48.800 37 48 32 47.800 26.4 Z',
    ...pair('M55.800 26.6 L60 27.4 C59.200 31.6 57.6 35.2 55.4 38 C54.6 34 54.8 30 55.800 26.6 Z'),
    ...pair('M82 50.6 C77.4 49.6 73.800 50 71.2 51.800 C74.4 53.4 78 54.2 82 54.4 Z'),
    ...pair('M83 57.6 C78.6 56.6 75.2 56.8 72.600 58.4 C75.6 60.4 79 61.200 82.8 61.2 Z'),
  ].join(' '),
  muzzle: both(
    50,
    54,
    [53, 54, 54, 56.4, 57, 57.4],
    [62.6, 58.6, 65.4, 62.4, 64, 67],
    [62.4, 71.8, 56, 73.6, 50, 73.6]
  ),
  body: both(
    50,
    70,
    [59, 70, 65.4, 76, 68.4, 85],
    [72.4, 95, 74, 106, 70, 111],
    [66, 115.4, 58, 115.6, 50, 115.6]
  ),
  belly: both(50, 80, [57.6, 80, 63, 88, 63.4, 97], [63.6, 107, 58, 113.4, 50, 113.4]),
  sides: pair(
    'M75 91 C70 89.6 66.4 90.4 63.6 92.6 C67 94.6 71 95.4 75 95.4 Z M76 100 C71 98.6 67.6 99.4 65 101.6 C68.4 103.600 72 104.4 76 104.4 Z'
  ),
  phone:
    'M42.4 83 L57.6 83 C59.4 83 60.6 84.2 60.6 86 L60.6 110 C60.6 111.800 59.4 113 57.6 113 L42.4 113 C40.6 113 39.4 111.800 39.4 110 L39.4 86 C39.4 84.2 40.6 83 42.4 83 Z',
  lens: 'M42.6 85 L48.4 85 C49.4 85 50 85.6 50 86.6 L50 92.4 C50 93.4 49.4 94 48.4 94 L42.6 94 C41.6 94 41 93.4 41 92.4 L41 86.6 C41 85.6 41.6 85 42.6 85 Z',
}
const CAT_TAIL: Spot[] = [
  [66, 108],
  [90, 115],
  [98, 96],
  [86.6, 79],
]
const catTail = (t: number) => 9 - t * 1.6
const CAT_RINGS = [
  [0.4, 0.48],
  [0.57, 0.65],
  [0.74, 0.82],
  [0.9, 1],
].map(([start, end]) => ring(CAT_TAIL, catTail, start, end, 6, end === 1))
const CAT_ARM: Spot[] = [
  [33.6, 86],
  [28.4, 94],
  [30, 101],
  [39, 102],
]
const cat = (pen: Pen) => {
  const { level } = art
  const [orange, burnt, cream] = ['#ee9f45', '#cf7422', '#fff1dc']
  const lamp = lampOver(pen, 50, 92, 32)
  const tail = tube(CAT_TAIL, catTail)
  const behind = lampOver(pen, 82, 97, 25)
  const along: Flow = (x, y) => (x < 84 ? [8, 1] : [y < 96 ? -3 : 2, -9])
  furred(pen, tail, orange, behind, along)
  for (const band of CAT_RINGS) inside(pen, band, () => furred(pen, tail, burnt, behind, along))
  furred(pen, CAT.body, orange, lamp, sat, 3.6)
  inside(pen, CAT.body, () => {
    for (const side of CAT.sides) fill(pen, side, burnt)
  })
  furred(pen, CAT.belly, cream, lamp, sat, 3.6)
  for (const side of [-1, 1]) {
    shade(pen, CAT.body, 50 + side * 12.4, 108.6, 13, 7, 0.36)
    foot(pen, 50 + side * 13, 112.8, cream, 0.92)
  }
  if (level > 3) shadow(pen, 50, 101, 15, 17, 0.36)
  part(pen, CAT.phone, '#2b2c36', lampOver(pen, 50, 98, 22))
  if (level > 2) {
    stroke(pen, CAT.phone, '#474957', 0.8)
    fill(pen, CAT.lens, '#1a1b22')
    for (const [x, y] of [
      [43.6, 87.6],
      [47.4, 91.4],
    ]) {
      ellipse(pen, x, y, 1.9, 1.9, '#5b6070')
      ellipse(pen, x, y, 1.2, 1.2, '#10131c')
      ellipse(pen, x - 0.4, y - 0.4, 0.4, 0.4, '#9fc4ff')
    }
    ellipse(pen, 47.6, 87.4, 0.7, 0.7, '#fff3b0')
    inside(pen, CAT.phone, () =>
      fill(pen, 'M54 80 L61 80 L48 115 L41 115 Z', 'rgb(255 255 255 / 0.06)')
    )
    // Rummage gave it to him. He's on it as well.
    if (level > 3) stroke(pen, 'M46.6 103.4 Q50 106.4 53.4 103.4', 'rgb(255 255 255 / 0.2)', 1)
  }
  for (const arm of [CAT_ARM, other(CAT_ARM)]) {
    limb(pen, arm, (t) => 11 - t * 2.4, orange, lamp, CAT.body)
    const right = arm !== CAT_ARM
    paw(pen, right ? 60.4 : 39.6, 102, cream, right ? 1.2 : -1.2, 1.02)
  }
  shade(pen, CAT.body, 50, 75, 27, 10, 0.62)
  CAT.ears.forEach((ear, at) => {
    const x = at ? 30 : 70
    furred(pen, ear, orange, lampOver(pen, x, 28, 24), (hx) => [(hx - 50) * 0.3, -9], 2.8)
    fill(pen, CAT.inner[at], '#f0b0a2')
    shade(pen, CAT.inner[at], x, 40, 13, 13, 0.6)
  })
  const face = from(50, 57)
  const lit = lampOver(pen, 50, 50, 38)
  furred(pen, CAT.head, orange, lit, face, 3.2)
  inside(pen, CAT.head, () => {
    furred(pen, CAT.stripes, burnt, lit, face, 2)
    // It's all he's ever lit by.
    if (level > 3) {
      const glow = pen.createRadialGradient(50, 88, 4, 50, 88, 30)
      glow.addColorStop(0, 'rgb(150 205 255 / 0.5)')
      glow.addColorStop(1, 'rgb(150 205 255 / 0)')
      pen.fillStyle = glow
      pen.fillRect(16, 56, 68, 24)
    }
  })
  // He isn't tired. He's just seen it.
  eyes(pen, {
    y: 48.6,
    apart: 14,
    wide: 7.4,
    tall: 7.4,
    white: '#c9de72',
    pupil: [2.5, 6.4],
    lid: mix(orange, burnt, 0.14),
    heavy: 0.3,
  })
  if (level > 3) shadow(pen, 50, 68, 17, 8, 0.2)
  furred(pen, CAT.muzzle, cream, lit, face, 1.9)
  shade(pen, CAT.muzzle, 50, 76, 15, 5, 0.24)
  smile(pen, 60.6, 65, 6.6, 1.6)
  fill(pen, whiskers(63.4, 15.4, 37), '#fffaf2')
  nose(pen, 56.4, 0.62, '#d4695f')
}

// ————————————————————————————————————————————————— Sal

const PARROT = {
  head: both(
    50,
    19.6,
    [62, 19.6, 71.4, 27.6, 72.4, 39.6],
    [73.2, 49, 70, 57.6, 64, 62.6],
    [60, 65.4, 55, 66, 50, 66]
  ),
  body: both(
    50,
    52,
    [63, 52, 74, 62, 77.4, 76],
    [80, 90, 74, 104, 63, 108.4],
    [58.6, 109.8, 54, 110, 50, 110]
  ),
  belly: both(
    50,
    68,
    [55, 68, 58, 69, 60.4, 71],
    [60.8, 73, 62.6, 74, 64.4, 74.6],
    [64.6, 77, 65.8, 78.6, 67.4, 79.6],
    [68.6, 92, 62, 105.4, 50, 105.4]
  ),
  wings: pair(
    'M69.6 63 C80.6 67 87.4 79 86.4 91 C85.6 100.4 80.6 107.4 73.600 112 C68.4 105.6 66.6 96 66 86.6 C65.4 76.600 65.4 68 69.6 63 Z'
  ),
  tips: pair('M62 90 C70 94 80 91.6 90 84 L90 116 L62 116 Z'),
  band: pair('M62 84 C70 88 80 85.6 90 78 L90 85 C80 92.4 70 94.6 62 91 Z'),
  rows: pair(
    'M66 74.6 C67.6 78 70.4 78 71.6 74.6 C73.2 78 76 77.8 77.2 74.400 C78.8 77.400 81.4 77 82.8 74 M66 81.4 C68 84.6 70.8 84.4 72 81.2 C73.8 84.4 76.8 84 78 80.8 C79.8 83.400 82.6 82.6 84.4 79.8 M66.6 68.6 C68.6 71.4 70.8 71.2 72 68.4 C73.6 71 76 70.8 77.6 68.4'
  ),
  lines: pair(
    'M86 89 C82.6 97.6 78 104 72 109.6 M81.600 89.4 C79 96.6 75.4 102.6 70.4 107 M76.6 91 C74.6 96.6 72 100.6 69 103.600'
  ),
  tail: [
    'M39.6 104 L46 104 C46.6 110 45.6 117 42 123 C38.6 118.6 38 110 39.6 104 Z',
    'M54 104 L60.4 104 C62 110 61.4 118.6 58 123 C54.4 117 53.4 110 54 104 Z',
    'M45 104 L55 104 C56.600 111 55 119.6 50 124.6 C45 119.6 43.4 111 45 104 Z',
  ],
  crest: [
    'M46.6 23.4 C40.6 19 37.4 11.6 39.4 5.6 C45 8.4 49.4 15.4 50.4 23 Z',
    'M53.4 23.4 C59.4 19 63.6 12.6 62.6 6.6 C56.6 8.4 51.6 15.4 49.600 23 Z',
    'M46.8 24 C45.4 16 46.6 7.4 50.6 2.4 C54.6 7.6 55.2 16 53.2 24 Z',
  ],
  cheeks: pair(
    'M53.4 41 C54 33 58 29.6 62.4 29.8 C68.400 30.4 71.4 36 70.8 42.6 C70 50 66 55.6 60.6 55.6 C56 54.6 53 48 53.4 41 Z'
  ),
  beak: 'M40.8 46.4 C41.6 39.600 46 37.600 50 37.600 C54 37.600 58.4 39.600 59.2 46.4 C60 53.4 56 59.6 52 65 C50.8 66.6 49.2 66.6 48 65 C44 59.6 40 53.4 40.8 46.4 Z',
  jaw: 'M43.4 54 C46 60 54 60 56.6 54 C57 61.6 54.4 67.4 50 67.4 C45.6 67.4 43 61.6 43.4 54 Z',
  perch:
    'M8 108.6 C20 106.6 36 109 50 107.8 C66 106.6 80 108.8 92 107.4 C94.4 108.6 94.4 113 92 114.4 C78 115.6 64 113.8 50 115 C34 116 20 113.6 8 115.2 C5.6 113.6 5.6 110 8 108.6 Z',
}
const parrot = (pen: Pen) => {
  const { level, sly } = art
  const [red, green, blue, yellow] = ['#e2493f', '#2f9e6b', '#2f7fe0', '#ffcb2f']
  const lamp = lampOver(pen, 50, 82, 36)
  PARROT.tail.forEach((feather, at) => {
    part(pen, feather, at === 2 ? blue : mix(blue, '#2a0f34', 0.24), lampOver(pen, 50, 114, 15))
    if (level > 2)
      stroke(pen, ['M42.4 106 V119', 'M57.6 106 V119', 'M50 106 V121'][at], crease(0.3), 0.7)
  })
  part(pen, PARROT.perch, '#8a5a2e', lampOver(pen, 50, 111, 46))
  if (level > 2) {
    inside(pen, PARROT.perch, () => {
      stroke(
        pen,
        'M12 110.6 C22 109.4 30 111.4 39 110.6 M64 110 C74 109 82 111 90 110 M16 113.4 C24 112.6 28 113.6 33 113.4 M70 112.8 C76 112.4 80 113.4 86 112.8',
        '#6c4320',
        0.8
      )
      if (level > 3) shadow(pen, 50, 107, 30, 6, 0.6)
    })
    ellipse(pen, 92.4, 110.9, 1.9, 3.5, '#c99a63')
    stroke(pen, 'M92.4 109.4 C93.400 110.400 93.400 111.6 92.4 112.6', '#8a5a2e', 0.6)
  }
  plumed(pen, PARROT.body, red, lamp, down)
  plumed(pen, PARROT.belly, yellow, lamp, down)
  shade(pen, PARROT.body, 50, 66, 26, 9, 0.6)
  PARROT.wings.forEach((wing, at) => {
    edge(pen, PARROT.body, wing)
    fill(pen, wing, green)
    inside(pen, wing, () => {
      fill(pen, PARROT.tips[at], blue)
      fill(pen, PARROT.band[at], '#f2c230')
    })
    if (lamp) {
      pen.fillStyle = lamp
      pen.fill(pathOf(wing))
    }
    feathers(pen, wing, PARROT.rows[at], PARROT.lines[at], 0.34)
  })
  for (const side of [-1, 1])
    for (const toe of [-2.6, 2.6]) {
      const x = 50 + side * 9 + toe
      const text = `M${x - 2.2} 107 C${x - 2.4} 104.6 ${x + 2.4} 104.6 ${x + 2.2} 107 C${x + 2.4} 110 ${x + 1.6} 112.6 ${x} 114.4 C${x - 1.6} 112.6 ${x - 2.4} 110 ${x - 2.2} 107 Z`
      part(pen, text, '#6b6472', lampOver(pen, x, 109, 6))
      fill(pen, `M${x - 1.3} 112.4 L${x + 1.3} 112.4 L${x} ${116.4 + sly * 1.6} Z`, INK)
    }
  PARROT.crest.forEach((feather, at) => {
    part(pen, feather, at === 2 ? yellow : '#f0b51f', lampOver(pen, 50, 14, 13))
    if (level > 2)
      stroke(
        pen,
        [
          'M48.4 21.4 C45 17 42.4 12.6 41 8.6',
          'M52 21.4 C56 17 59 12.6 61 9.4',
          'M50 22 C49.4 16 49.8 10.6 50.6 6',
        ][at],
        '#c98f0f',
        0.7
      )
  })
  const lit = lampOver(pen, 50, 42, 28)
  plumed(pen, PARROT.head, red, lit, from(50, 48), 2.2)
  for (const cheek of PARROT.cheeks) {
    part(pen, cheek, '#fdf3e8', lit)
    if (level < 3) continue
    const lines =
      'M57 50.6 C60 53 63 53 65.6 50.8 M58 53.4 C60 55 62.4 55 64.4 53.6 M66.8 46.6 C67.8 45.600 68.6 44.6 69.2 43.4'
    inside(pen, cheek, () =>
      stroke(pen, cheek === PARROT.cheeks[0] ? lines : flip(lines), '#e2a093', 0.7)
    )
  }
  eyes(pen, {
    y: 40.4,
    apart: 13.2,
    wide: 6,
    tall: 6.8,
    white: mix('#ffe48a', '#f0632e', sly),
    pupil: [3.9, 4.7],
    lid: '#d9b7a4',
  })
  if (level > 3) shadow(pen, 50, 56, 14, 13, 0.34)
  part(pen, PARROT.jaw, '#2f2b36', lampOver(pen, 50, 60, 10))
  part(pen, PARROT.beak, '#4a4552', lampOver(pen, 50, 50, 16))
  if (level > 2) {
    inside(pen, PARROT.beak, () => {
      ellipse(pen, 46.6, 44.6, 2, 5, glint(0.28))
      stroke(pen, 'M50 41 C50.6 48 50.6 56 50 64', crease(0.3), 0.8)
    })
    for (const x of [46, 54]) ellipse(pen, x, 41.8, 1, 0.8, '#1d1a22')
  }
}

// ————————————————————————————————————————————————— Dot

const MAGPIE = {
  body: both(
    49.99,
    54,
    [62, 54, 71.6, 63, 74.6, 76],
    [77.4, 90, 72, 102.6, 61.6, 106],
    [58, 107, 54, 107.2, 50, 107.2]
  ),
  belly: both(
    50,
    77,
    [54, 74, 60, 74.6, 64, 78],
    [68, 84, 68.6, 92, 65, 98],
    [61, 103.6, 56, 104.8, 50, 104.8]
  ),
  head: both(
    50,
    20.6,
    [62, 20.6, 71, 28.6, 71.8, 40],
    [72.2, 50, 67, 58, 60, 61.6],
    [56.6, 63.2, 53, 63.4, 50, 63.4]
  ),
  wings: pair(
    'M70 65 C79.4 69 84.6 80 83.2 91 C81.8 100 76 106 68.4 109.4 C64.6 101.6 65 91.6 64.6 83 C64.4 75.600 66 68.4 70 65 Z'
  ),
  white: pair('M68.4 63 C75.600 65.6 80.4 71.6 82 79 C77 81.6 70 80.6 64 76 L64 66 Z'),
  night: pair('M62 94 C70 95 78 92 86 85 L86 112 L62 112 Z'),
  rows: pair(
    'M64.6 86 C66.6 89.4 69.6 89.2 71 86 C72.8 89 75.800 88.6 77.200 85.4 C78.8 88 81.4 87.2 83 84.4'
  ),
  lines: pair(
    'M82.6 91 C79 98 74.6 102.6 69 106.4 M78.6 92 C76 97.6 72.4 101.4 67.6 104 M73.6 94 C71.6 97.4 69.6 99.6 66.800 101'
  ),
  tail: 'M62 88 C76 93 91 102.6 99 112.6 C97 117 92 119.4 87.4 119 C75.6 114.6 65 108.6 58 101 Z',
  beak: 'M42.4 47.4 C44 43.400 47 42.6 50 42.6 C53 42.6 56 43.400 57.6 47.4 C56.4 54 53.6 60.600 50 66 C46.4 60.600 43.6 54 42.4 47.4 Z',
}
const magpie = (pen: Pen) => {
  const { level } = art
  const [black, white, blue] = ['#2c2d39', '#f4f5f8', '#2d6fa8']
  const lamp = lampOver(pen, 50, 80, 36)
  const dusk = lampOver(pen, 80, 102, 26)
  part(pen, MAGPIE.tail, '#1f5474', dusk)
  if (level > 2)
    inside(pen, MAGPIE.tail, () => {
      // It's black from here, and it isn't from there.
      const sheen = pen.createLinearGradient(64, 92, 92, 118)
      sheen.addColorStop(0, 'rgb(44 45 57 / 0.7)')
      sheen.addColorStop(0.5, 'rgb(64 178 160 / 0.42)')
      sheen.addColorStop(1, 'rgb(120 84 190 / 0.5)')
      pen.fillStyle = sheen
      pen.fillRect(56, 86, 46, 36)
      stroke(
        pen,
        'M62 91.6 C76 97 88 106 96.4 115.4 M60 95.6 C72 101 84 109.4 92 118.4',
        crease(0.5),
        0.9
      )
      stroke(pen, 'M64 90.4 C77 95.4 89.6 104 97.4 112.8', glint(0.24), 0.7)
    })
  for (const x of [42, 58]) claw(pen, x, 104, 112.4, '#4b4854', 2.6)
  plumed(pen, MAGPIE.body, black, lamp, down)
  plumed(pen, MAGPIE.belly, white, lamp, down)
  MAGPIE.wings.forEach((wing, at) => {
    edge(pen, MAGPIE.body, wing)
    fill(pen, wing, blue)
    inside(pen, wing, () => {
      fill(pen, MAGPIE.night[at], '#1d3f63')
      fill(pen, MAGPIE.white[at], white)
    })
    if (lamp) {
      pen.fillStyle = lamp
      pen.fill(pathOf(wing))
    }
    feathers(pen, wing, MAGPIE.rows[at], MAGPIE.lines[at], 0.4, 0.3)
    if (level > 2)
      inside(pen, wing, () =>
        stroke(
          pen,
          at ? flip('M66 72 C69 75 74 76 78.6 75') : 'M66 72 C69 75 74 76 78.6 75',
          crease(0.18),
          0.7
        )
      )
  })
  shade(pen, MAGPIE.body, 50, 64, 24, 9, 0.6)
  plumed(pen, MAGPIE.head, black, lampOver(pen, 50, 42, 27), from(50, 47), 2.2)
  if (level > 3)
    inside(pen, MAGPIE.head, () => {
      const sheen = pen.createRadialGradient(39, 28, 0, 39, 28, 17)
      sheen.addColorStop(0, 'rgb(120 160 230 / 0.34)')
      sheen.addColorStop(1, 'rgb(120 160 230 / 0)')
      pen.fillStyle = sheen
      pen.fillRect(26, 18, 44, 30)
    })
  eyes(pen, {
    y: 40,
    apart: 11.4,
    wide: 7,
    tall: 7.7,
    white: '#ffffff',
    pupil: [4.6, 5.5],
    lid: '#474a5c',
  })
  // She found it. It was on the floor, or near the floor.
  const gold = pen.createLinearGradient(42, 58, 58, 76)
  gold.addColorStop(0, '#ffe48a')
  gold.addColorStop(0.5, '#f2b630')
  gold.addColorStop(1, '#b97a12')
  pen.lineWidth = 3
  pen.strokeStyle = level > 3 ? gold : '#f2b630'
  if (level > 3) shadow(pen, 51, 71, 11, 10, 0.4)
  pen.beginPath()
  pen.ellipse(50, 67, 7, 7.4, 0, 0, Math.PI * 2)
  pen.stroke()
  if (level > 2) {
    pen.strokeStyle = 'rgb(255 250 220 / 0.7)'
    pen.lineWidth = 0.7
    pen.beginPath()
    pen.ellipse(49.7, 66.7, 7.5, 7.9, 0, 2.7, 4.2)
    pen.stroke()
  }
  const gem = 'M45.8 74.6 L48 72 L52 72 L54.2 74.6 L50 80 Z'
  fill(pen, gem, '#8fe3ff')
  if (level > 2) {
    fill(pen, 'M48 72 L52 72 L51.6 74.6 L48.4 74.6 Z', '#dcf7ff')
    fill(pen, 'M51.6 74.6 L54.2 74.6 L50 80 Z', '#4fb3dc')
    fill(pen, 'M45.8 74.6 L48.4 74.6 L50 80 Z', '#6fcdf0')
  }
  if (level > 3) shadow(pen, 50, 54, 11, 10, 0.4)
  part(pen, MAGPIE.beak, '#5d5868', lampOver(pen, 50, 51, 14))
  if (level > 2) {
    inside(pen, MAGPIE.beak, () => {
      stroke(
        pen,
        'M42.6 48.6 C44.6 50.6 46 52 47 54 M57.4 48.6 C55.4 50.6 54 52 53 54',
        crease(0.5),
        0.8
      )
      ellipse(pen, 47.6, 46.4, 2.4, 1.4, glint(0.36))
    })
    for (const x of [47, 53]) ellipse(pen, x, 47.8, 0.8, 0.6, '#2b2833')
  }
}

// ————————————————————————————————————————————————— Olive

const OWL = {
  head: both(
    50,
    22,
    [56, 22, 62, 20.6, 67, 17.6],
    [72.4, 14.6, 77.4, 10.6, 81, 7.6],
    [81.6, 16, 80.6, 24, 80, 30],
    [83.4, 37, 83.6, 46.4, 80.6, 54],
    [76, 65, 64, 70.6, 50, 70.6]
  ),
  discs: pair(
    'M50 42 C52 33.4 58.600 28.4 65.6 29 C74.6 30 79.6 38.4 78.4 47.6 C77 58 68.6 64.6 60.4 63.6 C55 62.8 51 58 50 52 Z'
  ),
  brows: pair(
    'M50.4 43.4 C52.6 34 60 26.6 77.4 14.6 C75.4 24.4 68.4 31.4 60 34.8 C55.600 36.8 52.4 39.4 50.4 43.4 Z'
  ),
  beak: 'M45.6 51 C46 47.6 48 46.4 50 46.4 C52 46.4 54 47.6 54.4 51 C55 56 52.8 61 50 64.2 C47.2 61 45 56 45.6 51 Z',
  body: both(
    50,
    60,
    [63, 60, 73.6, 69, 77.4, 82],
    [81, 95.6, 75.4, 108, 64, 111.6],
    [59, 113, 54, 113.2, 50, 113.2]
  ),
  belly: both(50, 70, [60.6, 70, 68, 80, 68.4, 91], [68.6, 103, 60.6, 110.6, 50, 110.6]),
  wing: 'M29.6 68 C20 72.6 14.6 84 16 95.4 C17.4 104 23.6 109.4 32 111.6 C35.4 103.6 35 93.6 35.2 85 C35.4 77 33.8 70.4 29.6 68 Z',
  rows: 'M34.8 80 C33 83.4 30 83.4 28.6 80 C27 83.400 24 83.200 22.6 79.8 C21 82.4 18.6 82 17.200 79.4 M35.2 88 C33 91.4 30.2 91.2 28.8 88 C27 91 24 90.8 22.4 87.6 C20.6 90.2 18 89.8 16.2 87',
  lines:
    'M16.6 95 C20.6 101.4 26 105.6 32 108.4 M19.6 94.4 C23.6 99.6 28 103 33.4 105 M24.600 94 C27.4 97.4 30.4 99.4 34.4 100.6',
  holds:
    'M71 68 C81.6 72 88.6 83.4 87 95 C85.4 104.6 78.4 109.6 70.6 109.4 C67.6 108.6 66.6 104.6 69 102 C72.4 99 71.6 93 69.6 87 C67.4 80 67.4 71.600 71 68 Z',
  held: 'M70.6 73.8 C72.6 77.4 75.6 77 77 73.8 M69.6 81 C71.800 84.6 75 84.4 76.400 81 C78.2 84 81.4 83.400 83 80.2 M71.6 88.6 C74 91.4 77 91 78.4 87.800 C80.4 90.6 84 89.8 86 87',
  over: 'M86.6 96 C82.6 102 77 105.6 71 106.6 M82 96.4 C79.4 100.4 76 102.8 71.8 103.6',
}
/** They're all the same feather, and there are nine of them. */
const CHEVRONS = [
  [43, 80],
  [57, 80],
  [36.8, 88],
  [50, 88],
  [63.2, 88],
  [43, 96],
  [57, 96],
  [38, 103.4],
  [50, 104],
  [62, 103.4],
]
  .map(
    ([x, y]) =>
      `M${x - 3.4} ${y - 1.6} C${x - 2.4} ${y + 1.6} ${x - 1} ${y + 3.2} ${x} ${y + 4} C${x + 1} ${y + 3.2} ${x + 2.4} ${y + 1.6} ${x + 3.4} ${y - 1.6} C${x + 2} ${y} ${x + 0.8} ${y + 0.8} ${x} ${y + 1.2} C${x - 0.8} ${y + 0.8} ${x - 2} ${y} ${x - 3.4} ${y - 1.6} Z`
  )
  .join(' ')
const owl = (pen: Pen) => {
  const { level, sly } = art
  const [brown, dark, pale, gold] = ['#8f6d4f', '#6f5139', '#ecd9b8', '#d99a3a']
  const lamp = lampOver(pen, 50, 86, 36)
  plumed(pen, OWL.body, brown, lamp, down)
  plumed(pen, OWL.belly, pale, lamp, down)
  fill(pen, CHEVRONS, level > 3 ? 'rgb(140 98 60 / 0.86)' : '#a9825c')
  shade(pen, OWL.body, 50, 71, 27, 10, 0.6)
  for (const x of [40, 60])
    for (const toe of [-4.2, 0, 4.2]) {
      const at = x + toe
      const low = toe ? 0 : 1
      const text = `M${at - 2.2} ${111 + low} C${at - 2.4} 107.6 ${at + 2.4} 107.6 ${at + 2.2} ${111 + low} C${at + 2.2} ${114 + low} ${at + 1.4} ${115.4 + low} ${at} ${115.6 + low} C${at - 1.4} ${115.4 + low} ${at - 2.2} ${114 + low} ${at - 2.2} ${111 + low} Z`
      fill(
        pen,
        `M${at - 1.3} ${114 + low} L${at + 1.3} ${114 + low} L${at} ${118 + low + sly * 1.6} Z`,
        INK
      )
      part(pen, text, gold, lampOver(pen, at, 112, 6))
    }
  edge(pen, OWL.body, OWL.wing)
  part(pen, OWL.wing, dark, lamp)
  feathers(pen, OWL.wing, OWL.rows, OWL.lines, 0.42, 0.2)
  edge(pen, OWL.body, OWL.holds)
  part(pen, OWL.holds, dark, lamp)
  feathers(pen, OWL.holds, OWL.held, OWL.over, 0.42, 0.2)
  // The torch, and what it's pointing at.
  pen.save()
  pen.translate(79, 90)
  pen.rotate(0.1)
  if (level > 3) {
    const beam = pen.createLinearGradient(0, -14, 0, -40)
    beam.addColorStop(0, 'rgb(255 240 170 / 0.62)')
    beam.addColorStop(1, 'rgb(255 240 170 / 0)')
    pen.fillStyle = beam
    pen.fill(pathOf('M-6.4 -13.6 L-10 -40 L10 -40 L6.4 -13.6 Z'))
  }
  part(
    pen,
    'M-4.2 -5 L4.2 -5 L3.8 14 C2 15.4 -2 15.4 -3.8 14 Z',
    '#3d3a45',
    lampOver(pen, 0, 4, 11)
  )
  if (level > 2) stroke(pen, 'M-3.6 7 H3.6 M-3.6 9.400 H3.6 M-3.6 11.8 H3.6', crease(0.5), 0.8)
  part(
    pen,
    'M-7.6 -13.6 L7.6 -13.6 C7.4 -9 5.4 -6.4 4.6 -3.4 C2 -2.4 -2 -2.4 -4.6 -3.4 C-5.4 -6.4 -7.4 -9 -7.6 -13.6 Z',
    '#c4324a',
    lampOver(pen, 0, -8, 10)
  )
  ellipse(pen, 0, -13.6, 7.8, 2.6, '#8e2135')
  ellipse(pen, 0, -13.7, 6.6, 1.9, '#fff3b0')
  if (level > 2) ellipse(pen, -1, -13.9, 3.4, 0.9, '#ffffff')
  pen.restore()
  // She's got hold of it with the end of her wing.
  for (const y of [92.6, 96.4, 100]) {
    const text = `M85 ${y - 1.4} C82 ${y - 3} 76.6 ${y - 2.8} 73.4 ${y - 0.4} C72 ${y + 1} 73 ${y + 2.8} 75 ${y + 2.8} C79.4 ${y + 3.2} 83.6 ${y + 3} 85 ${y + 2} C86 ${y + 1} 86 ${y - 0.4} 85 ${y - 1.4} Z`
    if (level > 2) stroke(pen, text, crease(0.34), 1)
    part(pen, text, dark, lamp)
  }
  const lit = lampOver(pen, 50, 44, 36)
  plumed(
    pen,
    OWL.head,
    brown,
    lit,
    (x, y) => (y < 30 ? [(x - 50) * 0.4, -8] : [x - 50, (y - 48) * 0.8]),
    2.6
  )
  OWL.discs.forEach((disc, at) => {
    const x = at ? 36.6 : 63.4
    if (level > 3) edge(pen, OWL.head, disc)
    plumed(pen, disc, pale, lit, from(x, 45.6), 2.2)
    if (level > 2) inside(pen, disc, () => stroke(pen, disc, 'rgb(122 84 50 / 0.5)', 1.8))
  })
  eyes(pen, {
    y: 45.6,
    apart: 13.4,
    wide: 9.2,
    tall: 9.8,
    white: mix('#ffc23d', '#f0442e', sly),
    pupil: [5.4, 6.2],
    lid: mix(brown, pale, 0.2),
  })
  for (const brow of OWL.brows) {
    if (level > 3) {
      pen.save()
      pen.translate(0, 1.4)
      inside(pen, OWL.head, () => fill(pen, brow, crease(0.24)))
      pen.restore()
    }
    plumed(pen, brow, dark, lit, (x) => [(x - 50) * 0.6, -6], 2)
  }
  if (level > 3) shadow(pen, 50, 58, 9, 8, 0.3)
  part(pen, OWL.beak, gold, lampOver(pen, 50, 54, 11))
  if (level > 2) {
    stroke(pen, 'M48.4 50 C47.6 53 47.8 56 48.8 58.6', glint(0.5), 0.9)
    for (const x of [48.2, 51.8]) ellipse(pen, x, 49.6, 0.6, 0.5, '#8a5a18')
  }
}

export const FRIENDS: Record<Who, (pen: Pen) => void> = {
  pigeon,
  dog,
  frog,
  goose,
  rabbit,
  mole,
  cat,
  parrot,
  magpie,
  owl,
}

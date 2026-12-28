import type { Bed, Who } from '../game/types'
import { drawHead, friendSprite } from './photos'

/**
 * Everything that comes out of the ground, and what's made out of it. Each is drawn in a box that's a
 * hundred across, with the ground at 88, so any of them can stand in for any other.
 */

type Pen = CanvasRenderingContext2D
const GROUND = 88

const mix = (from: string, to: string, part: number) => {
  const at = (colour: string, index: number) =>
    parseInt(colour.slice(1 + index * 2, 3 + index * 2), 16)
  const one = (index: number) =>
    Math.round(at(from, index) + (at(to, index) - at(from, index)) * part)
      .toString(16)
      .padStart(2, '0')
  return `#${one(0)}${one(1)}${one(2)}`
}
/** What colour everything goes when nobody's watered it. */
let gone = 0
const tint = (colour: string) => (gone && colour[0] === '#' ? mix(colour, '#6b5236', gone) : colour)

const oval = (
  pen: Pen,
  x: number,
  y: number,
  wide: number,
  tall: number,
  colour: string,
  turn = 0
) => {
  pen.fillStyle = tint(colour)
  pen.beginPath()
  pen.ellipse(x, y, wide, tall, turn, 0, Math.PI * 2)
  pen.fill()
}
const shape = (pen: Pen, path: string, colour: string) => {
  pen.fillStyle = tint(colour)
  pen.fill(new Path2D(path))
}
const line = (pen: Pen, path: string, colour: string, wide: number) => {
  pen.strokeStyle = tint(colour)
  pen.lineWidth = wide
  pen.lineCap = pen.lineJoin = 'round'
  pen.stroke(new Path2D(path))
}
/** A leaf from one place to another, as fat as it's told. */
const leaf = (
  pen: Pen,
  x: number,
  y: number,
  long: number,
  fat: number,
  turn: number,
  colour: string
) => {
  pen.save()
  pen.translate(x, y)
  pen.rotate(turn)
  shape(
    pen,
    `M0 0 C${fat} ${-long * 0.25} ${fat * 0.9} ${-long * 0.75} 0 ${-long} C${-fat * 0.9} ${-long * 0.75} ${-fat} ${-long * 0.25} 0 0 Z`,
    colour
  )
  line(pen, `M0 -2 V${-long * 0.8}`, mix(colour, '#ffffff', 0.28), Math.max(1, fat * 0.12))
  pen.restore()
}

const LEAF = '#4f9d3a'
const DARK = '#357a2c'
const LIGHT = '#7cc04c'

/** Each of them, grown. `fruit` is whether there's anything on it to pick yet. */
const GROWN: Record<string, (pen: Pen, fruit: boolean) => void> = {
  radish: (pen, fruit) => {
    for (const [turn, long] of [
      [-0.75, 40],
      [0.75, 40],
      [-0.32, 50],
      [0.36, 48],
      [0, 54],
    ])
      leaf(pen, 50, 78, long, 11, turn, turn ? LEAF : LIGHT)
    if (!fruit) return
    oval(pen, 50, 82, 19, 15, '#d92f5b')
    oval(pen, 44, 76, 6, 4, '#f58aa5', -0.5)
  },
  carrot: (pen, fruit) => {
    for (const side of [-1, -0.5, 0, 0.5, 1]) {
      const [x, y] = [50 + side * 27, 30 + Math.abs(side) * 14]
      line(pen, `M50 78 Q${50 + side * 8} 54 ${x} ${y}`, DARK, 3)
      for (let at = 0; at < 5; at++) {
        const part = 0.45 + at * 0.13
        const [px, py] = [50 + side * 27 * part ** 1.5, 78 + (y - 78) * part]
        line(pen, `M${px} ${py} l-7 -6 M${px} ${py} l7 -6`, at % 2 ? LEAF : LIGHT, 3.2)
      }
    }
    if (!fruit) return
    shape(pen, 'M35 76 Q50 66 65 76 L60 92 H40 Z', '#f0822a')
    line(pen, 'M41 82 h8 M52 87 h7', '#cf6416', 2)
    oval(pen, 44, 76, 5, 2.4, '#ffb56b')
  },
  wheat: (pen, fruit) => {
    const [stalk, ear] = fruit ? ['#c99a34', '#edc253'] : ['#6aa544', '#93c25a']
    for (const [x, top, lean] of [
      [28, 30, -9],
      [40, 18, -4],
      [51, 12, 1],
      [62, 20, 5],
      [73, 32, 10],
    ]) {
      line(
        pen,
        `M${50 + (x - 50) * 0.55} 88 Q${x - lean * 0.4} 60 ${x + lean} ${top + 22}`,
        stalk,
        2.8
      )
      for (let at = 0; at < 4; at++)
        for (const side of [-1, 1])
          oval(
            pen,
            x + lean + side * 3.6,
            top + 20 - at * 6,
            3,
            4.6,
            at % 2 ? ear : mix(ear, '#ffffff', 0.2),
            side * 0.5
          )
      line(
        pen,
        `M${x + lean} ${top} v-9 M${x + lean - 3} ${top + 2} l-4 -8 M${x + lean + 3} ${top + 2} l4 -8`,
        ear,
        1.3
      )
    }
  },
  berry: (pen, fruit) => {
    for (const [x, y, size] of [
      [30, 66, 17],
      [70, 66, 17],
      [50, 56, 20],
      [40, 76, 15],
      [61, 77, 15],
    ]) {
      for (const turn of [-1.1, 0, 1.1])
        leaf(pen, x, y + size * 0.6, size * 1.25, size * 0.62, turn, turn ? LEAF : LIGHT)
    }
    if (!fruit) {
      for (const [x, y] of [
        [36, 60],
        [62, 55],
      ]) {
        for (let at = 0; at < 5; at++)
          oval(pen, x + Math.cos(at * 1.257) * 4, y + Math.sin(at * 1.257) * 4, 3.2, 3.2, '#ffffff')
        oval(pen, x, y, 2.6, 2.6, '#f4c430')
      }
      return
    }
    for (const [x, y] of [
      [26, 76],
      [50, 70],
      [73, 77],
      [38, 86],
      [62, 87],
    ])
      strawberry(pen, x, y, 0.4)
  },
  tomato: (pen, fruit) => {
    line(pen, 'M50 90 V10', '#a9805a', 4)
    line(pen, 'M50 88 C36 72 64 58 50 42 C42 32 54 24 50 16', DARK, 4)
    for (const [x, y, turn] of [
      [47, 76, -1.2],
      [54, 66, 1.2],
      [47, 52, -1.1],
      [53, 42, 1.1],
      [49, 30, -0.9],
      [51, 24, 0.8],
    ])
      leaf(pen, x, y, 30, 10, turn, turn > 0 ? LEAF : LIGHT)
    if (!fruit) return
    for (const [x, y, size] of [
      [33, 73, 11],
      [68, 64, 11.5],
      [36, 46, 10],
      [64, 37, 9],
    ])
      tomato(pen, x, y, size)
  },
  corn: (pen, fruit) => {
    line(pen, 'M50 90 V16', '#5f9c3b', 6)
    for (const [y, turn, long] of [
      [82, -0.95, 44],
      [76, 0.95, 46],
      [60, -0.8, 42],
      [54, 0.85, 40],
      [38, -0.6, 32],
      [34, 0.62, 32],
    ])
      leaf(pen, 50, y, long, 7, turn, turn > 0 ? LEAF : LIGHT)
    for (const turn of [-0.5, -0.2, 0.15, 0.48])
      line(pen, `M50 18 l${Math.sin(turn) * 17} ${-Math.cos(turn) * 15}`, '#d9b45a', 2.4)
    if (!fruit) return
    for (const [x, y, turn] of [
      [40, 60, -0.34],
      [61, 50, 0.34],
    ])
      cob(pen, x, y, 0.44, turn)
  },
  sunflower: (pen, fruit) => {
    line(pen, `M50 90 Q46 60 50 ${fruit ? 36 : 44}`, '#5f9c3b', 5)
    leaf(pen, 49, 78, 32, 12, -1.15, LEAF)
    leaf(pen, 49, 68, 32, 12, 1.1, LIGHT)
    if (fruit) return flower(pen, 50, 31, 1)
    oval(pen, 50, 38, 11, 11, LEAF)
    oval(pen, 50, 34, 6, 5, '#e8b92f')
  },
  pumpkin: (pen, fruit) => {
    line(pen, 'M14 86 C24 64 36 82 48 70 C60 58 70 80 88 74', DARK, 4)
    for (const [x, y, size] of [
      [20, 74, 17],
      [82, 68, 17],
      [50, 58, 16],
      [36, 72, 13],
    ]) {
      oval(pen, x, y, size, size * 0.72, LEAF)
      oval(pen, x - size * 0.2, y - size * 0.18, size * 0.6, size * 0.36, LIGHT)
    }
    if (fruit) pumpkin(pen, 54, 70, 1)
    else {
      for (const turn of [0, 1.26, 2.5, 3.77, 5])
        oval(pen, 64 + Math.cos(turn) * 6, 56 + Math.sin(turn) * 6, 5, 4, '#f3a92f', turn)
      oval(pen, 64, 56, 3, 3, '#d9731c')
    }
  },
}

// ————————————————————————————————————————————————— one of each

const strawberry = (pen: Pen, x: number, y: number, size: number) => {
  pen.save()
  pen.translate(x, y)
  pen.scale(size, size)
  shape(pen, 'M0 34 C-20 22 -30 2 -24 -12 C-16 -24 16 -24 24 -12 C30 2 20 22 0 34 Z', '#e0293c')
  for (const [px, py] of [
    [-14, -6],
    [0, -4],
    [14, -6],
    [-8, 7],
    [8, 7],
    [0, 18],
  ])
    oval(pen, px, py, 1.8, 3, '#ffd98a')
  oval(pen, -14, -13, 6, 3.4, '#ff8a92', -0.4)
  for (const turn of [-1.5, -0.8, 0, 0.8, 1.5]) leaf(pen, 0, -14, 17, 5.5, turn, LEAF)
  pen.restore()
}
const tomato = (pen: Pen, x: number, y: number, size: number) => {
  oval(pen, x, y, size, size * 0.9, '#dc3427')
  oval(pen, x - size * 0.36, y - size * 0.36, size * 0.3, size * 0.18, '#ff8f7d', -0.6)
  for (const turn of [-1.4, -0.5, 0.5, 1.4])
    leaf(pen, x, y - size * 0.66, size * 0.6, size * 0.2, turn, DARK)
}
const cob = (pen: Pen, x: number, y: number, size: number, turn: number) => {
  pen.save()
  pen.translate(x, y)
  pen.rotate(turn)
  pen.scale(size, size)
  shape(pen, 'M-14 30 C-20 -8 -12 -38 0 -42 C12 -38 20 -8 14 30 Z', '#f6c83a')
  for (let row = 0; row < 8; row++)
    for (let at = -2; at <= 2; at++)
      oval(pen, at * 5.2 + (row % 2) * 2, 22 - row * 7.4, 2.5, 3, '#ffdf72')
  shape(pen, 'M0 38 C-26 30 -27 4 -20 -12 C-16 8 -8 20 0 38 Z', LIGHT)
  shape(pen, 'M0 38 C26 30 27 4 20 -12 C16 8 8 20 0 38 Z', LEAF)
  pen.restore()
}
const flower = (pen: Pen, x: number, y: number, size: number) => {
  for (let ring = 0; ring < 2; ring++)
    for (let at = 0; at < 14; at++) {
      const turn = ((at + ring * 0.5) / 14) * Math.PI * 2
      pen.save()
      pen.translate(x, y)
      pen.rotate(turn)
      oval(pen, 0, -20 * size, 5 * size, 10 * size, ring ? '#ffce2e' : '#f0a51d')
      pen.restore()
    }
  oval(pen, x, y, 15 * size, 15 * size, '#6a3f1d')
  oval(pen, x, y, 10 * size, 10 * size, '#82522a')
  for (let at = 0; at < 18; at++) {
    const [turn, far] = [at * 2.4, Math.sqrt(at / 18) * 12.5 * size]
    oval(pen, x + Math.cos(turn) * far, y + Math.sin(turn) * far, 1.2 * size, 1.2 * size, '#3f2411')
  }
}
const pumpkin = (pen: Pen, x: number, y: number, size: number) => {
  pen.save()
  pen.translate(x, y)
  pen.scale(size, size)
  oval(pen, 0, 2, 34, 22, '#c95d12')
  for (const [px, wide] of [
    [-19, 14],
    [19, 14],
    [-9, 14],
    [9, 14],
    [0, 12],
  ])
    oval(pen, px, 1, wide, 22, px ? '#e67a1e' : '#f59331')
  oval(pen, -14, -9, 4, 8, '#ffbe75', 0.3)
  shape(pen, 'M-5 -18 C-4 -26 -9 -30 -13 -32 L-6 -36 C2 -32 5 -26 5 -18 Z', '#5c7a2b')
  pen.restore()
}

/** What it looks like in the barn, on its own. */
const LOOSE: Record<string, (pen: Pen) => void> = {
  radish: (pen) => {
    for (const turn of [-0.5, 0.5, 0]) leaf(pen, 50, 42, 34, 10, turn, turn ? LEAF : LIGHT)
    shape(
      pen,
      'M50 94 C44 82 24 76 24 56 C24 40 38 34 50 34 C62 34 76 40 76 56 C76 76 56 82 50 94 Z',
      '#d92f5b'
    )
    shape(pen, 'M50 94 C46 86 39 82 34 77 Q50 84 66 77 C61 82 54 86 50 94 Z', '#fff1f4')
    oval(pen, 38, 48, 7, 4.6, '#f58aa5', -0.6)
  },
  carrot: (pen) => {
    for (const turn of [-0.55, -0.2, 0.2, 0.55])
      leaf(pen, 50, 34, 30, 6, turn, turn < 0 ? LIGHT : LEAF)
    shape(pen, 'M31 38 Q50 24 69 38 C66 64 56 86 50 96 C44 86 34 64 31 38 Z', '#f0822a')
    line(pen, 'M36 50 h12 M52 60 h11 M41 72 h9', '#cf6416', 2.6)
    oval(pen, 40, 41, 5, 3, '#ffb56b')
  },
  wheat: (pen) => {
    GROWN.wheat(pen, true)
    line(pen, 'M38 74 H62', '#a8492c', 5)
  },
  berry: (pen) => strawberry(pen, 50, 48, 1.32),
  tomato: (pen) => tomato(pen, 50, 54, 33),
  corn: (pen) => cob(pen, 50, 52, 1.04, 0.3),
  sunflower: (pen) => flower(pen, 50, 50, 1.36),
  pumpkin: (pen) => pumpkin(pen, 50, 58, 1.18),
  flour: (pen) => {
    shape(pen, 'M26 30 C20 50 20 74 24 90 H76 C80 74 80 50 74 30 Z', '#f1e8d6')
    shape(pen, 'M26 30 C36 24 32 14 28 10 H72 C68 14 64 24 74 30 Q50 37 26 30 Z', '#fffaf0')
    line(pen, 'M30 28 Q50 34 70 28', '#b5703a', 4)
    oval(pen, 50, 62, 17, 17, '#d9a441')
    line(pen, 'M50 73 V52 M50 60 l-7 -6 M50 60 l7 -6 M50 67 l-7 -6 M50 67 l7 -6', '#fffaf0', 3)
  },
  jam: (pen) => {
    shape(pen, 'M24 38 H76 V84 Q76 92 68 92 H32 Q24 92 24 84 Z', '#b3142f')
    shape(pen, 'M29 42 H37 V84 H33 Q29 84 29 80 Z', '#e2566b')
    shape(pen, 'M20 18 H80 L76 38 H24 Z', '#f4f1e8')
    for (let at = 0; at < 4; at++) shape(pen, `M${24 + at * 15} 18 h7 l-1 20 h-6 Z`, '#d9404f')
    shape(pen, 'M36 52 H72 V78 H36 Z', '#fffaf0')
    strawberry(pen, 54, 64, 0.34)
  },
  cake: (pen) => {
    oval(pen, 50, 88, 42, 7, '#e3e6ea')
    shape(pen, 'M16 46 H84 V80 Q84 88 74 88 H26 Q16 88 16 80 Z', '#e9b871')
    shape(pen, 'M16 60 H84 V68 H16 Z', '#c42b45')
    shape(
      pen,
      'M14 44 Q14 34 26 34 H74 Q86 34 86 44 V52 Q81 60 76 52 Q70 62 64 52 Q58 64 51 52 Q44 60 38 52 Q31 63 25 52 Q19 60 14 52 Z',
      '#fff6ea'
    )
    for (const x of [28, 50, 72]) strawberry(pen, x, 28, 0.42)
  },
  soup: (pen) => {
    line(
      pen,
      'M36 28 C30 20 42 16 36 8 M52 26 C46 18 58 14 52 5 M67 28 C61 20 73 16 67 8',
      '#d7dce4',
      3.6
    )
    shape(pen, 'M10 46 H90 C90 74 74 88 62 90 H38 C26 88 10 74 10 46 Z', '#4a78b8')
    shape(pen, 'M10 46 H20 C20 66 30 82 42 90 H38 C26 88 10 74 10 46 Z', '#7ba4dc')
    oval(pen, 50, 46, 40, 11, '#365f9a')
    oval(pen, 50, 47, 35, 8.5, '#ee8a26')
    for (const [x, y] of [
      [36, 46],
      [55, 49],
      [66, 44],
    ])
      oval(pen, x, y, 5, 2.4, '#ffb964')
  },
}

/** How far on it is: only just in, up, nearly there, and ready. */
export type Stage = 0 | 1 | 2 | 3
export const stageOf = ({ grown }: Bed): Stage =>
  grown >= 1 ? 3 : grown > 0.45 ? 2 : grown > 0.1 ? 1 : 0

export const drawCrop = (pen: Pen, id: string, stage: Stage, dead = false) => {
  gone = dead ? 0.78 : 0
  if (!stage) {
    oval(pen, 50, GROUND, 17, 7, '#4a3020')
    for (const x of [41, 50, 59]) oval(pen, x, GROUND - 3, 2.4, 1.8, '#e8d3a4')
  } else if (stage === 1) {
    line(pen, `M50 ${GROUND} Q48 76 50 68`, LEAF, 4)
    leaf(pen, 50, 72, 24, 9, -0.95, LIGHT)
    leaf(pen, 50, 72, 24, 9, 0.95, LEAF)
  } else {
    pen.save()
    const size = stage === 2 ? 0.74 : 1
    pen.translate(50, GROUND)
    // It hangs its head.
    if (dead) pen.transform(1, 0, 0.42, 0.7, 0, 0)
    pen.scale(size, size)
    pen.translate(-50, -GROUND)
    GROWN[id](pen, stage === 3)
    pen.restore()
  }
  gone = 0
}

const kept = new Map<string, HTMLCanvasElement>()
const picture = (key: string, size: number, draw: (pen: Pen) => void) => {
  // The ones that are nearly the same size can share, or there'd be hundreds of them.
  const dots = Math.ceil(size / 12) * 12
  const name = `${key}/${dots}`
  const before = kept.get(name)
  if (before) return before
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = dots
  const pen = canvas.getContext('2d')!
  pen.scale(dots / 100, dots / 100)
  draw(pen)
  if (kept.size > 400) kept.clear()
  kept.set(name, canvas)
  return canvas
}
export const cropPicture = (id: string, stage: Stage, dead: boolean, dots: number) =>
  picture(`${id}/${stage}/${dead}`, dots, (pen) => drawCrop(pen, id, stage, dead))
export const goodPicture = (id: string, dots: number) => picture(id, dots, LOOSE[id])

// ————————————————————————————————————————————————— all of it at once

const rough = (seed: number) => {
  const value = Math.sin(seed * 91.7 + 47.3) * 24634.6345
  return value - Math.floor(value)
}
const SORTS = ['radish', 'carrot', 'berry', 'wheat', 'tomato', 'corn', 'sunflower', 'pumpkin']

export type Farm = {
  now: number
  tall: number
  /** How many dots there are to one of its units. */
  dots: number
  plots: number
  /** The ones that somebody's looking after, once there are any. */
  beds: (Bed | null)[] | null
  trays: boolean
  glass: boolean
  bees: boolean
  maze: Who[] | null
  scarecrow: boolean
  pointer: { x: number; y: number } | null
  /** When each of them was last poked. */
  poked: Map<number, number>
}

/** Where the ones being looked after are, four to a row. */
export const BED = { wide: 27, tall: 14, top: 73, left: 46 }
export const bedAt = (x: number, y: number) => {
  const [across, down] = [
    Math.floor((x - BED.left) / BED.wide),
    Math.floor((y - BED.top) / BED.tall),
  ]
  return across < 0 || across > 3 || down < 0 || down > 2 ? -1 : down * 4 + across
}

/** Everywhere there's a plot, from the back to the front, however many there are. */
const plotsOf = (many: number, beds: boolean) => {
  const [top, bottom] = [48, beds ? 68 : 112]
  const shown = Math.min(many, 132)
  const across = Math.max(7, Math.min(22, Math.ceil(Math.sqrt(shown * (beds ? 7 : 2.4)))))
  const rows = Math.ceil(shown / across)
  return Array.from({ length: shown }, (_, index) => {
    // The front's filled up first.
    const row = Math.floor(index / across)
    const down = rows > 1 ? 1 - row / (rows - 1) : 0.6
    const wide = 200 / across
    const size = wide * (beds ? 1.5 : 1.12) * (0.74 + 0.26 * down)
    return {
      index,
      x: ((index % across) + 0.5 + (row % 2 ? 0.25 : -0.25) + (rough(index) - 0.5) * 0.2) * wide,
      y: top + (bottom - top) * down,
      size,
      sort: SORTS[Math.floor(rough(index * 3 + 1) * Math.min(SORTS.length, 2 + index / 4))],
    }
  })
}
export const plotAt = (many: number, beds: boolean, x: number, y: number) =>
  plotsOf(many, beds).find(
    (one) => Math.abs(one.x - x) < one.size * 0.36 && y < one.y + 2 && y > one.y - one.size * 0.8
  )?.index ?? -1

export const drawFarm = (pen: Pen, farm: Farm) => {
  const { now, tall, dots, plots, beds, trays, glass, bees, maze, scarecrow, pointer, poked } = farm
  const t = now / 1000
  const sky = pen.createLinearGradient(0, 0, 0, 44)
  sky.addColorStop(0, '#8fd0ee')
  sky.addColorStop(1, '#e6f5e4')
  pen.fillStyle = sky
  pen.fillRect(0, 0, 200, 60)
  oval(pen, 168, 14, 7, 7, '#fff0a8')
  for (const [x, y, size] of [
    [30, 11, 1],
    [104, 8, 0.8],
    [150, 20, 0.6],
  ]) {
    const at = ((x + t * 1.2 * size) % 230) - 15
    for (const [px, py, wide] of [
      [0, 0, 9],
      [8, -2, 8],
      [15, 1, 7],
    ])
      oval(pen, at + px * size, y + py * size, wide * size, 4 * size, '#ffffff')
  }
  shape(pen, 'M0 40 C30 22 62 26 92 36 C126 20 164 22 200 34 V60 H0 Z', '#a8cf7c')
  shape(pen, `M0 46 C50 36 130 38 200 44 V${tall} H0 Z`, '#7fb653')
  for (let x = 3; x < 200; x += 13) {
    line(pen, `M${x} 47 V39.500`, '#f3ead8', 2)
    line(pen, `M${x} 41.500 h13 M${x} 45 h13`, '#f3ead8', 1.2)
  }

  if (glass) {
    shape(pen, 'M5 50 V28 L24 17 L43 28 V50 Z', '#d6f1ee')
    pen.save()
    pen.globalAlpha = 0.9
    for (let at = 0; at < 5; at++)
      pen.drawImage(
        cropPicture(SORTS[(at * 3) % 8], 3, false, Math.round(14 * dots)),
        4 + at * 6.6,
        35.5,
        14,
        14
      )
    pen.restore()
    pen.fillStyle = 'rgb(214 244 246 / .36)'
    pen.fill(new Path2D('M5 50 V28 L24 17 L43 28 V50 Z'))
    line(
      pen,
      'M5 50 V28 L24 17 L43 28 V50 Z M5 28 H43 M14.500 50 V22.500 M24 50 V17 M33.500 50 V22.500',
      '#ffffff',
      1.3
    )
  }
  if (maze) {
    // They can be heard, and now and then they can be seen.
    maze.slice(0, 5).forEach((who, at) => {
      const up = Math.max(0, Math.sin(t * 0.7 + at * 2.1)) * 7
      pen.drawImage(friendSprite(who, 60), 141 + at * 10.5, 33 - up, 11, 13.8)
    })
    for (let at = 0; at < 13; at++) {
      const lean = Math.sin(t * 1.3 + at) * 0.5
      pen.drawImage(
        cropPicture('corn', 3, false, Math.round(20 * dots)),
        132 + at * 4.9 + lean,
        33 + (at % 2),
        20,
        20
      )
    }
    shape(pen, 'M136 47 h13 v5 h-13 Z', '#fffaf0')
    pen.fillStyle = '#5b3a22'
    pen.font = '700 3.600px Archivo, sans-serif'
    pen.textAlign = 'center'
    pen.fillText('WAY IN', 142.5, 50.8)
  }

  const lean = (x: number, y: number, index: number) => {
    const near = pointer ? Math.max(0, 1 - Math.hypot(pointer.x - x, pointer.y - y) / 26) : 0
    return (
      Math.sin(t * 1.4 + x * 0.09 + index) * 0.045 +
      (pointer ? Math.sign(x - pointer.x) * near * 0.3 : 0)
    )
  }
  const stand = (
    id: string,
    stage: Stage,
    dead: boolean,
    x: number,
    y: number,
    size: number,
    turn: number,
    lift = 0
  ) => {
    pen.save()
    pen.translate(x, y - lift)
    pen.rotate(turn)
    pen.drawImage(
      cropPicture(id, stage, dead, Math.max(8, Math.round(size * dots))),
      -size / 2,
      -size * (GROUND / 100),
      size,
      size
    )
    pen.restore()
  }

  for (const { index, x, y, size, sort } of plotsOf(plots, !!beds).reverse()) {
    oval(pen, x, y, size * 0.4, size * 0.13, '#6d4629')
    oval(pen, x, y - size * 0.02, size * 0.33, size * 0.09, '#855a36')
    const since = (now - (poked.get(index) ?? -9999)) / 1000
    const hop = since < 0.7 ? Math.sin((since / 0.7) * Math.PI) * size * 0.4 : 0
    if (trays) stand(sort, 1, false, x + size * 0.27, y + 0.4, size * 0.4, 0)
    stand(
      sort,
      3,
      false,
      x,
      y,
      size * 0.92,
      lean(x, y, index) + (hop ? Math.sin(since * 26) * 0.24 : 0),
      hop
    )
  }

  if (scarecrow) {
    line(pen, 'M26 100 V68 M12 76 H40', '#8a5f3a', 2.6)
    shape(pen, 'M14 72 H38 L36 92 H16 Z', '#c4574a')
    line(
      pen,
      'M12 75 l-3 4 M13 77 l-1 5 M40 75 l3 4 M39 77 l1 5 M18 92 l-1 5 M24 92 v6 M33 92 l1 5',
      '#e2bd5c',
      1.4
    )
    pen.save()
    pen.translate(26, 62)
    pen.rotate(Math.sin(t * 0.8) * 0.05)
    pen.scale(0.26, 0.26)
    pen.translate(-50, -50)
    drawHead(pen, { mood: 'smile' }, { level: 3, sly: 0 })
    shape(pen, 'M8 26 Q50 12 92 26 L74 22 L68 -6 H32 L26 22 Z', '#dcb04e')
    pen.restore()
  }

  if (beds) {
    shape(
      pen,
      `M${BED.left - 4} ${BED.top - 2} H${BED.left + BED.wide * 4 + 4} L${BED.left + BED.wide * 4 + 9} ${BED.top + BED.tall * 3 + 3} H${BED.left - 9} Z`,
      '#93683f'
    )
    const over = pointer ? bedAt(pointer.x, pointer.y) : -1
    for (let at = 0; at < 12; at++) {
      const [x, y] = [
        BED.left + ((at % 4) + 0.5) * BED.wide,
        BED.top + (Math.floor(at / 4) + 0.72) * BED.tall,
      ]
      if (at >= beds.length) {
        oval(pen, x, y, 9, 2.6, '#85592f')
        continue
      }
      const bed = beds[at]
      const wet = bed ? bed.wet : 0
      oval(pen, x, y, 12, 4.4, at === over ? '#fff3c4' : '#7a4f2c')
      oval(pen, x, y - 0.5, 10.8, 3.4, mix('#8b5d38', '#3f2917', wet))
      if (!bed) continue
      const stage = stageOf(bed)
      const eager = stage === 3 && !bed.dead ? Math.abs(Math.sin(t * 3 + at)) * 1.6 : 0
      stand(bed.crop, stage, bed.dead, x, y + 1, 21, lean(x, y, at), eager)
      if (!bed.dead && stage < 3 && bed.wet <= 0) {
        const up = y - 19 + Math.sin(t * 4 + at) * 1
        oval(pen, x + 7, up, 4.6, 4.6, '#ffffff')
        shape(
          pen,
          `M${x + 7} ${up - 3.2} C${x + 10.6} ${up + 1} ${x + 9.4} ${up + 3} ${x + 7} ${up + 3} C${x + 4.6} ${up + 3} ${x + 3.4} ${up + 1} ${x + 7} ${up - 3.2} Z`,
          '#2f8fe0'
        )
      }
    }
  }

  if (bees)
    for (let at = 0; at < 9; at++) {
      const home = pointer ?? {
        x: 100 + Math.sin(t * 0.23 + at) * 78,
        y: 56 + Math.cos(t * 0.31 + at * 2) * 20,
      }
      const x = home.x + Math.sin(t * (1.7 + at * 0.13) + at * 2.3) * (9 + at * 1.3)
      const y = home.y + Math.cos(t * (2.1 + at * 0.11) + at * 1.1) * (6 + at)
      oval(pen, x - 0.7, y - 1.4, 1.1, 1.7, 'rgb(255 255 255 / .8)', Math.sin(t * 60 + at) * 0.5)
      pen.fillStyle = '#f5c02c'
      pen.beginPath()
      pen.ellipse(x, y, 1.9, 1.3, 0, 0, 7)
      pen.fill()
      pen.fillStyle = '#2b2119'
      pen.fillRect(x - 0.4, y - 1.2, 0.7, 2.4)
      pen.fillRect(x + 0.9, y - 0.9, 0.5, 1.8)
    }
}

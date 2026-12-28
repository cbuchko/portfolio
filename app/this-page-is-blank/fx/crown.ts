import type { Pen } from './brush'

/**
 * His crown. It's round, and it goes all the way round, and he's inside it: half of it's behind his
 * head and the rest's in front. It's the same one all along, whatever state it gets into.
 */

type Spot = readonly [x: number, y: number]
export type Crown = {
  /** Where the middle of it is, how wide it is there, and how much of the top of it can be seen. */
  x: number
  y: number
  round: number
  dip: number
  /** How far round it's been turned. */
  turn: number
  /** Whether there's any light on it. */
  lit: boolean
  /** Whether he's stopped looking after it. */
  old?: boolean
}

const POINTS = 8
const FLARE = 1.16
const BAND = 5
const TALL = 15

type Metal = {
  across: readonly (readonly [stop: number, colour: string])[]
  inside: readonly [top: string, bottom: string]
  bright: string
  gold: string
  deep: string
  dark: string
  gems: readonly string[]
}
const NEW: Metal = {
  across: [
    [0, '#6b3d0c'],
    [0.09, '#b3700f'],
    [0.26, '#f2b52c'],
    [0.36, '#ffe48a'],
    [0.47, '#f2b52c'],
    [0.74, '#d9931c'],
    [0.92, '#b3700f'],
    [1, '#6b3d0c'],
  ],
  inside: ['#c98a1c', '#6b3d0c'],
  bright: '#ffe48a',
  gold: '#f2b52c',
  deep: '#b3700f',
  dark: '#6b3d0c',
  gems: ['#d8413c', '#3f8fd8'],
}
/** Only the moon gets to it now, and only from the one side. */
const OLD: Metal = {
  across: [
    [0, '#8d7a4a'],
    [0.08, '#d9b864'],
    [0.2, '#8a6426'],
    [0.42, '#4a3115'],
    [0.7, '#24170c'],
    [0.93, '#120b07'],
    [1, '#3a2b18'],
  ],
  inside: ['#3a2610', '#0c0705'],
  bright: '#c9a65a',
  gold: '#7a5a26',
  deep: '#2b1b0c',
  dark: '#0c0705',
  gems: ['#8a1f24', '#2a3f5c'],
}
/** What's happened to each of the points since: how tall it is, and how far it's gone over. */
const BENT: readonly (readonly [high: number, lean: number])[] = [
  [1.04, 0.5],
  [0.52, -1.6],
  [1, 1.4],
  [0.9, 0],
  [1.05, -1],
  [0.8, 1],
  [1, -0.6],
  [0.94, 2.6],
]
/** There's nothing on the end of these any more, or on the band under them. */
const LOST = [1, 5]
const EMPTY = 7

const circle = (pen: Pen, x: number, y: number, rx: number, ry: number, colour: string) => {
  pen.fillStyle = colour
  pen.beginPath()
  pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  pen.fill()
}

/** Somewhere on it: how far round from the front, and how far up. */
export const onCrown = ({ x, y, round, dip }: Crown, angle: number, up: number): Spot => {
  const wide = round * (1 + ((FLARE - 1) * up) / TALL)
  return [x + Math.sin(angle) * wide, y + Math.cos(angle) * dip * (1 + up * 0.012) - up]
}

export const drawCrown = (pen: Pen, half: 'back' | 'front', crown: Crown) => {
  const { x, y, round, dip, turn, lit, old } = crown
  const metal = old ? OLD : NEW
  const front = half === 'front'
  const state = (point: number) => (old ? BENT[point] : ([1, 0] as const))
  const from = front ? -Math.PI / 2 : Math.PI / 2
  /** Straight up to every point, with a curve at the bottom between them. */
  const top = (angle: number): Spot => {
    const place = ((angle + turn) / (Math.PI * 2)) * POINTS + POINTS * 2
    const [high, lean] = state(Math.round(place) % POINTS)
    const near = (1 - Math.abs(place - Math.round(place)) * 2) ** 1.7
    const [tx, ty] = onCrown(crown, angle, BAND + 1.2 + (TALL - BAND - 1.2) * high * near)
    return [tx + lean * near, ty]
  }
  const STEPS = 128
  const line = (spot: (angle: number) => Spot, back = false) =>
    Array.from({ length: STEPS + 1 }, (_, step) => {
      const [sx, sy] = spot(from + (Math.PI * (back ? STEPS - step : step)) / STEPS)
      return `${sx.toFixed(2)} ${sy.toFixed(2)}`
    }).join('L')
  const wall = new Path2D(`M${line((angle) => onCrown(crown, angle, 0))}L${line(top, true)}Z`)
  const reach = round * FLARE

  if (!front) {
    const within = pen.createLinearGradient(0, y - TALL, 0, y)
    within.addColorStop(0, lit ? metal.inside[0] : metal.deep)
    within.addColorStop(1, lit ? metal.inside[1] : metal.deep)
    pen.fillStyle = within
    pen.fill(wall)
  } else {
    const across = pen.createLinearGradient(x - reach, 0, x + reach, 0)
    for (const [stop, colour] of metal.across) across.addColorStop(stop, lit ? colour : metal.gold)
    pen.fillStyle = across
    pen.fill(wall)
    pen.save()
    pen.clip(wall)
    if (lit) {
      const down = pen.createLinearGradient(0, y - TALL, 0, y + dip)
      down.addColorStop(0, `rgb(255 246 205 / ${old ? 0.12 : 0.34})`)
      down.addColorStop(0.5, 'rgb(255 246 205 / 0)')
      down.addColorStop(1, 'rgb(60 24 8 / 0.42)')
      pen.fillStyle = down
      pen.fillRect(x - reach, y - TALL - 5, reach * 2, TALL + dip + 6)
    }
    // A band round the bottom of it, that stands out a bit.
    pen.globalAlpha = old ? 0.5 : 1
    for (const [up, colour, width] of [
      [BAND, metal.deep, 0.9],
      [BAND - 0.6, metal.bright, 0.6],
      [0.7, metal.bright, 0.7],
    ] as const) {
      pen.strokeStyle = colour
      pen.lineWidth = width
      pen.stroke(new Path2D(`M${line((angle) => onCrown(crown, angle, up))}`))
    }
    pen.restore()
    if (old) {
      // The moon only catches the edges of it.
      const edge = pen.createLinearGradient(x - reach, 0, x + reach, 0)
      edge.addColorStop(0, 'rgb(255 232 170 / 0.9)')
      edge.addColorStop(0.5, 'rgb(255 224 150 / 0.4)')
      edge.addColorStop(1, 'rgb(190 180 170 / 0.12)')
      pen.strokeStyle = edge
      pen.lineWidth = 0.4
      pen.lineJoin = 'round'
      pen.stroke(new Path2D(`M${line(top)}`))
    }
  }

  // One on the end of every point, and one on the band under it.
  for (let point = 0; point < POINTS; point++) {
    const angle = (point / POINTS) * Math.PI * 2 - turn
    const facing = Math.cos(angle)
    if (front ? facing < 0.02 : facing >= 0.02) continue
    if (!old || !LOST.includes(point)) {
      const [bx, by] = top(angle)
      circle(pen, bx, by - 0.3, 1.5, 1.5, front ? metal.gold : metal.deep)
      if (lit && front) {
        circle(pen, bx + 0.25, by + 0.05, 1.25, 1.15, 'rgb(110 54 10 / 0.25)')
        circle(pen, bx - 0.45, by - 0.8, 0.55, 0.5, old ? metal.bright : '#fff6cf')
      }
    }
    if (!front || facing < 0.2) continue
    const [gx, gy] = onCrown(crown, angle, BAND / 2)
    const wide = 1.9 * facing ** 0.8
    circle(pen, gx, gy, wide + 0.55 * facing, 2.05, lit ? metal.dark : metal.deep)
    // One of them's come out.
    if (old && point === EMPTY) continue
    circle(pen, gx, gy, wide, 1.55, metal.gems[point % 2])
    if (!lit) continue
    circle(pen, gx, gy + 0.7, wide * 0.7, 0.65, `rgb(255 255 255 / ${old ? 0.08 : 0.22})`)
    circle(
      pen,
      gx - wide * 0.3,
      gy - 0.6,
      wide * 0.3,
      0.4,
      `rgb(255 255 255 / ${old ? 0.55 : 0.9})`
    )
  }
}

/** Fur that comes up over the bottom of it, so it's in there and not on there. */
export const furOver = (
  pen: Pen,
  crown: Crown,
  colour: string,
  seed: number,
  where: (across: number) => boolean = () => true,
  long = 1
) => {
  let next = seed
  const random = () => (next = (next * 16807) % 2147483647) / 2147483647
  const hair = new Path2D()
  for (let angle = -1.42; angle < 1.42; angle += 0.032) {
    const reach = (1.5 + random() * 2.1) * long
    const lean = Math.sin(angle) * 1.4 + (random() - 0.5) * 1.3
    const low = 1.1 + random() * 1.3
    if (!where(Math.sin(angle) * crown.round)) continue
    const [x, y] = onCrown(crown, angle, -low)
    hair.moveTo(x - 0.5, y)
    hair.quadraticCurveTo(x + lean * 0.3 - 0.3, y - reach * 0.6, x + lean, y - reach)
    hair.quadraticCurveTo(x + lean * 0.3 + 0.4, y - reach * 0.5, x + 0.5, y)
  }
  pen.fillStyle = colour
  pen.fill(hair)
}

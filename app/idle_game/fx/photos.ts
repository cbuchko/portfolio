import { shot, type Place, type Thing } from '../game/shots'
import type { Mood, Who } from '../game/types'

/**
 * Every photograph on the site, all drawn here from the same few parts. They are nearly all of the
 * same raccoon, holding something it found. The rest are whoever it has talked into working for it.
 *
 * A photo is 100 wide and 125 tall, whatever size it ends up.
 */

const TALL = 1.25

type Pen = CanvasRenderingContext2D

/**
 * How it's all drawn. The drawings stay the same underneath. What goes on top of them doesn't:
 * up to level 3 they're flat, at 4 somebody has lit them, and at 5 there's fur.
 * `sly` is how far gone everybody in them is, from 0 to 1. `turn` and `tilt` are where they look.
 */
export type Art = { level: number; sly: number; turn?: number; tilt?: number }
const FLAT: Art = { level: 3, sly: 0 }
let art: Required<Art> = { ...FLAT, turn: 0, tilt: 0 }

export const drawnAs = (how: Art, draw: () => void) => {
  const before = art
  art = { turn: 0, tilt: 0, ...how }
  draw()
  art = before
}

type Bounds = [x: number, y: number, w: number, h: number]

/** Whatever has fur, or feathers, near enough. */
const FURRY = new Set<string>()
const mix = (from: string, to: string, part: number) => {
  const at = (hex: string, place: number) => parseInt(hex.slice(place, place + 2), 16)
  return `#${[1, 3, 5]
    .map((place) => Math.round(at(from, place) + (at(to, place) - at(from, place)) * part))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`
}

const HAIRS = new Map<string, Path2D[]>()
let tester: Pen | null = null
/** Three lots of hair for a shape: its own colour, which frays the edge, then dark, then light. */
const hairs = (key: string, path: Path2D, [x, y, w, h]: Bounds) => {
  const before = HAIRS.get(key)
  if (before) return before
  tester ??= document.createElement('canvas').getContext('2d')!
  const lots = [new Path2D(), new Path2D(), new Path2D()]
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  // Drawn round nothing in particular, so it's an ear.
  const ear = Math.abs(x + w / 2) < 2
  for (let left = Math.min(2200, w * h * 0.55); left > 0; left -= 1) {
    const px = x + random() * w
    const py = y + random() * h
    if (!tester.isPointInPath(path, px, py)) continue
    // Away from the nose on a face, and down everywhere else.
    let dx = ear ? px * 0.3 : px - 50
    let dy = ear ? -8 : py < 78 ? py - 61 : 16
    const long = Math.hypot(dx, dy) || 1
    const reach = (1.5 + random() * 1.7) / long
    dx = dx * reach + (random() - 0.5) * 0.9
    dy = dy * reach + (random() - 0.5) * 0.9
    const lot = lots[Math.floor(random() * 3)]
    lot.moveTo(px, py)
    lot.quadraticCurveTo(px + dx * 0.6, py + dy * 0.5, px + dx, py + dy + 0.4)
  }
  HAIRS.set(key, lots)
  return lots
}

/** Fills it in, and then does whatever else there's the skill for. */
const paint = (pen: Pen, key: string, path: Path2D, bounds: Bounds | null, colour: string) => {
  pen.fillStyle = colour
  pen.fill(path)
  if (art.level < 4 || !bounds || colour.startsWith('rgb')) return
  const [x, y, w, h] = bounds
  if (w * h < 24) return
  if (art.level > 4 && FURRY.has(colour) && w * h > 120) {
    const [own, dark, light] = hairs(key, path, bounds)
    pen.lineCap = 'round'
    pen.lineWidth = 0.55
    pen.strokeStyle = colour
    pen.stroke(own)
    pen.lineWidth = 0.42
    pen.strokeStyle = 'rgb(30 16 40 / 0.3)'
    pen.stroke(dark)
    pen.strokeStyle = 'rgb(255 250 240 / 0.38)'
    pen.stroke(light)
  }
  // Lit from up on the left, the way a photographer would. By the end, it's from underneath.
  const under = Math.min(1, Math.max(0, (art.sly - 0.5) * 2))
  const light = pen.createRadialGradient(
    x + w * (0.34 + 0.16 * under),
    y + h * (0.2 + 0.7 * under),
    0,
    x + w * 0.45,
    y + h * (0.32 + 0.4 * under),
    Math.max(w, h) * 0.78
  )
  light.addColorStop(0, 'rgb(255 255 255 / 0.44)')
  light.addColorStop(0.42, 'rgb(255 255 255 / 0)')
  light.addColorStop(0.55, 'rgb(34 16 52 / 0)')
  light.addColorStop(1, `rgb(34 16 52 / ${0.42 + 0.2 * under})`)
  pen.fillStyle = light
  pen.fill(path)
}

const oval = (pen: Pen, x: number, y: number, rx: number, ry: number, colour: string, turn = 0) => {
  const path = new Path2D()
  path.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2)
  const bounds: Bounds = [x - rx, y - ry, rx * 2, ry * 2]
  paint(pen, bounds.join(), path, bounds, colour)
}
const box = (
  pen: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: string,
  round: number | number[] = 0
) => {
  const path = new Path2D()
  path.roundRect(x, y, w, h, round)
  paint(pen, `${x},${y},${w},${h}`, path, [x, y, w, h], colour)
}

const PATHS = new Map<string, { path: Path2D; bounds: Bounds | null }>()
/** A path and how big it is, near enough: that's however far its corners go. */
const measure = (text: string) => {
  const before = PATHS.get(text)
  if (before) return before
  const xs: number[] = []
  const ys: number[] = []
  // One drawn in steps from wherever it had got to isn't worth working out.
  const known = !/[a-z]/.test(text)
  for (const [, letter, rest] of text.matchAll(/([A-Z])([^A-Z]*)/g)) {
    const numbers = (rest.match(/-?[\d.]+/g) ?? []).map(Number)
    if (letter === 'H') xs.push(...numbers)
    else if (letter === 'V') ys.push(...numbers)
    else if (letter !== 'A') numbers.forEach((value, at) => (at % 2 ? ys : xs).push(value))
  }
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  const bounds: Bounds | null = known ? [x, y, Math.max(...xs) - x, Math.max(...ys) - y] : null
  const measured = { path: new Path2D(text), bounds }
  PATHS.set(text, measured)
  return measured
}
const shape = (pen: Pen, text: string, colour: string) => {
  const { path, bounds } = measure(text)
  paint(pen, text, path, bounds, colour)
}
const line = (pen: Pen, text: string, colour: string, width: number) => {
  const { path } = measure(text)
  pen.strokeStyle = colour
  pen.lineWidth = width
  pen.lineCap = 'round'
  pen.lineJoin = 'round'
  pen.stroke(path)
  if (art.level < 4 || width < 5) return
  // Round, so there's a dark side and a light one.
  pen.save()
  pen.strokeStyle = 'rgb(34 16 52 / 0.16)'
  pen.stroke(path)
  pen.translate(-width * 0.12, -width * 0.14)
  pen.lineWidth = width * 0.5
  pen.strokeStyle = colour
  pen.stroke(path)
  pen.lineWidth = width * 0.2
  pen.strokeStyle = 'rgb(255 255 255 / 0.25)'
  pen.stroke(path)
  pen.restore()
}

// ————————————————————————————————————————————————— behind them

const PLACES: Record<Place, (pen: Pen) => void> = {
  studio: (pen) => {
    const back = pen.createRadialGradient(50, 48, 8, 50, 55, 85)
    back.addColorStop(0, '#d3e4ea')
    back.addColorStop(1, '#86aab9')
    pen.fillStyle = back
    pen.fillRect(0, 0, 100, 125)
  },
  beach: (pen) => {
    box(pen, 0, 0, 100, 60, '#8fd3ee')
    oval(pen, 17, 19, 9, 9, '#fff3b0')
    box(pen, 0, 57, 100, 22, '#2f8fbf')
    box(pen, 0, 64, 100, 1.4, '#bfe7f5')
    box(pen, 0, 72, 100, 1.4, '#bfe7f5')
    box(pen, 0, 79, 100, 46, '#f0d59a')
  },
  office: (pen) => {
    box(pen, 0, 0, 100, 125, '#e4e2dc')
    box(pen, 6, 8, 36, 52, '#a9cbe0')
    for (const [x, h] of [
      [9, 24],
      [19, 34],
      [30, 20],
    ])
      box(pen, x, 60 - h, 9, h, '#7f9fb5')
    box(pen, 23, 8, 2, 52, '#f7f6f2')
    box(pen, 60, 14, 34, 22, '#ffffff')
    line(pen, 'M64 31 L72 26 L79 28 L90 18', '#d64545', 2)
  },
  park: (pen) => {
    box(pen, 0, 0, 100, 125, '#bfe3f2')
    oval(pen, 20, 98, 62, 42, '#7dbb5a')
    oval(pen, 86, 104, 56, 42, '#5fa24a')
    box(pen, 13, 44, 4, 26, '#7a5230')
    oval(pen, 15, 36, 13, 15, '#4c8f3f')
  },
  snow: (pen) => {
    box(pen, 0, 0, 100, 125, '#a9c4dc')
    shape(pen, 'M-10 84 L24 26 L54 84 Z', '#7f9dba')
    shape(pen, 'M13 45 L24 26 L34 45 L27 41 L22 47 Z', '#ffffff')
    shape(pen, 'M50 84 L82 38 L114 84 Z', '#8fabc6')
    box(pen, 0, 80, 100, 45, '#f4f8fc')
    for (const [x, y] of [
      [8, 14],
      [30, 10],
      [66, 18],
      [90, 26],
      [78, 8],
      [10, 58],
      [92, 62],
    ])
      oval(pen, x, y, 1.7, 1.7, '#ffffff')
  },
  night: (pen) => {
    box(pen, 0, 0, 100, 125, '#1c2450')
    for (const [x, w, h] of [
      [0, 18, 62],
      [20, 13, 44],
      [35, 16, 70],
      [66, 15, 58],
      [83, 17, 76],
    ]) {
      box(pen, x, 125 - h - 20, w, h + 20, '#11163a')
      for (let up = 0; up < h - 6; up += 9)
        for (let over = 3; over < w - 3; over += 6)
          if ((x + up * 3 + over * 7) % 5 < 3) box(pen, x + over, 110 - h + up, 2.6, 4, '#ffd76a')
    }
    oval(pen, 82, 17, 7, 7, '#f6efc9')
  },
  kitchen: (pen) => {
    box(pen, 0, 0, 100, 125, '#f3e3c7')
    for (let y = 0; y < 70; y += 14)
      for (let x = y % 28 ? -7 : 0; x < 100; x += 14)
        box(pen, x + 0.6, y + 0.6, 12.8, 12.8, '#fbf3e3')
    box(pen, 0, 70, 100, 5, '#b98a56')
    box(pen, 0, 75, 100, 50, '#6d9c8a')
  },
  stage: (pen) => {
    box(pen, 0, 0, 100, 125, '#3a2a63')
    for (let x = 0; x < 100; x += 12) box(pen, x, 0, 5, 125, '#483677')
    const light = pen.createRadialGradient(50, 50, 6, 50, 52, 62)
    light.addColorStop(0, 'rgb(255 240 190 / 0.75)')
    light.addColorStop(1, 'rgb(255 240 190 / 0)')
    pen.fillStyle = light
    pen.fillRect(0, 0, 100, 125)
  },
}

// ————————————————————————————————————————————————— what they are holding

/** Around a hand, which is at 0, 0. */
const BACKS = new Map<Place, HTMLCanvasElement>()
/** Whatever's behind them. With a proper camera, that's out of focus. */
const goTo = (pen: Pen, place: Place) => {
  if (art.level < 4) return PLACES[place](pen)
  let back = BACKS.get(place)
  if (!back) {
    const [small, dots] = paper(26, 33)
    dots.scale(0.26, 0.264)
    drawnAs(FLAT, () => PLACES[place](dots))
    back = small
    BACKS.set(place, back)
  }
  pen.imageSmoothingEnabled = true
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(back, 0, 0, 100, 125)
  const edge = pen.createRadialGradient(50, 56, 30, 50, 60, 92)
  edge.addColorStop(0, 'rgb(20 10 40 / 0)')
  edge.addColorStop(1, `rgb(20 10 40 / ${0.3 + art.sly * 0.45})`)
  pen.fillStyle = edge
  pen.fillRect(0, 0, 100, 125)
}

const THINGS: Record<Exclude<Thing, 'umbrella' | 'laptop' | 'balloon'>, (pen: Pen) => void> = {
  mug: (pen) => {
    pen.strokeStyle = '#ffffff'
    pen.lineWidth = 4
    pen.beginPath()
    pen.arc(13, -9, 6.5, -1.5, 1.5)
    pen.stroke()
    box(pen, -11, -20, 24, 24, '#ffffff', [1, 1, 5, 5])
    box(pen, -11, -20, 24, 4, '#6b3f22', 1)
    line(pen, 'M-4 -25 C-7 -30 0 -32 -3 -38 M5 -25 C2 -30 9 -32 6 -38', '#ffffff', 2)
  },
  phone: (pen) => {
    box(pen, -9, -29, 18, 33, '#17181d', 3)
    box(pen, -7, -26, 14, 25, '#6fb7ff', 1)
    box(pen, -4, -21, 8, 3, '#ffffff', 1)
    box(pen, -4, -15, 8, 3, '#ffffff', 1)
  },
  salad: (pen) => {
    for (const [x, y, turn] of [
      [-13, -10, -0.7],
      [-6, -15, -0.3],
      [3, -16, 0.2],
      [11, -12, 0.7],
    ])
      oval(pen, x, y, 6, 10, x % 2 ? '#5bab3f' : '#7cc655', turn)
    oval(pen, -2, -11, 4.4, 4.4, '#e2412f')
    oval(pen, 9, -8, 4, 4, '#e2412f')
    shape(pen, 'M-20 -6 L20 -6 C19 6 12 10 0 10 C-12 10 -19 6 -20 -6 Z', '#ffffff')
  },
  cat: (pen) => {
    line(pen, 'M13 6 C24 6 24 -8 19 -12', '#e08c33', 5)
    oval(pen, 2, 1, 14, 13, '#e9973d')
    oval(pen, -2, -16, 11, 9.5, '#f0a44c')
    shape(pen, 'M-12 -19 L-12 -31 L-3 -24 Z M1 -24 L9 -31 L8 -18 Z', '#f0a44c')
    oval(pen, -6, -17, 1.6, 2.2, '#22201f')
    oval(pen, 2, -17, 1.6, 2.2, '#22201f')
    oval(pen, -2, -12, 1.8, 1.2, '#c4483f')
    line(pen, 'M5 -6 L12 -4 M6 0 L14 1', '#c26e1f', 2)
  },
  guitar: (pen) => {
    pen.save()
    pen.rotate(-0.95)
    box(pen, -3, -50, 6, 46, '#4a2b18')
    box(pen, -5, -60, 10, 12, '#2f1a0e', 2)
    oval(pen, 0, -4, 13, 12, '#c9792f')
    oval(pen, 0, 13, 17, 16, '#c9792f')
    oval(pen, 0, 4, 5.4, 5.4, '#2f1a0e')
    pen.restore()
  },
  fish: (pen) => {
    shape(pen, 'M17 -12 L33 -23 L33 1 Z', '#5a8fb0')
    oval(pen, -3, -11, 25, 11, '#7fb2cf')
    oval(pen, -3, -7, 21, 6, '#d6e8f0')
    oval(pen, -19, -13, 2.2, 2.2, '#17181d')
    line(pen, 'M-11 -19 C-7 -14 -7 -8 -11 -3', '#5a8fb0', 1.8)
  },
  cake: (pen) => {
    box(pen, -20, 1, 40, 4, '#ffffff', 2)
    box(pen, -16, -17, 32, 19, '#f7b6cb', 2)
    shape(
      pen,
      'M-16 -17 H16 V-9 C12 -5 10 -11 6 -8 C2 -4 0 -11 -4 -8 C-8 -5 -11 -11 -16 -9 Z',
      '#ffffff'
    )
    for (const x of [-9, 0, 9]) {
      box(pen, x - 1.2, -27, 2.4, 10, '#3f8fd2')
      oval(pen, x, -30, 2, 3.4, '#ffb52e')
    }
  },
  plant: (pen) => {
    for (const [x, y, turn] of [
      [-10, -22, -0.7],
      [-3, -30, -0.15],
      [6, -28, 0.4],
      [13, -19, 0.9],
    ])
      oval(pen, x, y, 5, 13, x < 0 ? '#3f8f4d' : '#57ab5d', turn)
    shape(pen, 'M-13 -13 H13 L9 9 H-9 Z', '#c9653a')
    box(pen, -15, -15, 30, 6, '#de7a4b', 1)
  },
  trophy: (pen) => {
    line(pen, 'M-13 -29 C-24 -28 -21 -12 -9 -13 M13 -29 C24 -28 21 -12 9 -13', '#e0a21b', 3.4)
    shape(pen, 'M-14 -33 H14 C14 -16 8 -9 0 -9 C-8 -9 -14 -16 -14 -33 Z', '#ffc93c')
    box(pen, -2.6, -10, 5.2, 9, '#e0a21b')
    box(pen, -10, -2, 20, 7, '#5a3a22', 1)
  },
  ball: (pen) => {
    const around = Math.PI * 2
    for (let part = 0; part < 6; part += 1) {
      pen.fillStyle = ['#f04438', '#ffffff', '#ffce3a', '#ffffff', '#2f7fe0', '#ffffff'][part]
      pen.beginPath()
      pen.moveTo(0, -11)
      pen.arc(0, -11, 18, (part / 6) * around + 0.3, ((part + 1) / 6) * around + 0.3)
      pen.fill()
    }
    oval(pen, 0, -11, 3, 3, '#ffffff')
  },
  book: (pen) => {
    shape(pen, 'M0 -20 L-23 -25 V3 L0 8 L23 3 V-25 Z', '#2b5f9e')
    shape(pen, 'M0 -20 C-6 -25 -14 -25 -20 -23 V0 C-14 -2 -6 -1 0 4 Z', '#ffffff')
    shape(pen, 'M0 -20 C6 -25 14 -25 20 -23 V0 C14 -2 6 -1 0 4 Z', '#eef0f3')
    line(pen, 'M-16 -17 L-5 -15 M-16 -11 L-5 -9 M5 -15 L16 -17 M5 -9 L16 -11', '#a5abb8', 1.5)
  },
}

/** Where its hand is, once it has moved over to make room. The big things go in front, in both. */
const handOf = (thing: Thing) => (thing === 'guitar' || thing === 'fish' ? [50, 112] : [80, 101])

const holding = (pen: Pen, thing: Thing) => {
  if (thing === 'laptop') {
    shape(pen, 'M17 92 H83 L87 125 H13 Z', '#c9ccd4')
    oval(pen, 50, 108, 5, 5, '#ffffff')
    return
  }
  const [x, y] = handOf(thing)
  pen.save()
  pen.translate(x, y)
  if (thing === 'umbrella') line(pen, 'M0 4 V-78', '#4b4e59', 2.6)
  else if (thing === 'balloon') line(pen, 'M0 0 C6 -24 3 -40 6 -52', '#ffffff', 1.4)
  else THINGS[thing](pen)
  pen.restore()
  oval(pen, x + 1, y + 4, 5.4, 5, DARK)
  if (x < 60) oval(pen, x - 20, y - 4, 5.4, 5, DARK)
}

/** Some of them are bigger than it is, and go round the back. */
const behind = (pen: Pen, thing: Thing) => {
  if (thing === 'umbrella') {
    pen.save()
    pen.translate(20, 0)
    shape(pen, 'M12 34 C12 4 36 -4 58 -4 C82 -4 104 6 106 34 Z', '#f2c230')
    shape(pen, 'M44 34 C44 8 50 -4 58 -4 C66 -4 73 8 74 34 Z', '#fff4cf')
    pen.restore()
  }
  if (thing === 'balloon') {
    oval(pen, 84, 30, 15, 18, '#2f7fe0')
    oval(pen, 79, 23, 3.4, 5, '#8dbcf5', 0.4)
  }
}

// ————————————————————————————————————————————————— them

const INK = '#241b26'
const FUR = '#a39a9c'
const DARK = '#4a414b'
const PALE = '#f6eee3'
const LID = 'rgb(66 57 68)'
for (const colour of [FUR, DARK, PALE]) FURRY.add(colour)

/** How it's got up. All of it creeps in, over the whole of the game. */
export type Pose = {
  mood?: Mood
  /** How far down it has been patted, from 0 to 1. */
  press?: number
  blink?: boolean
  wears?: 'scarf' | 'tie' | 'crown'
  scarf?: string
  arms?: 'down' | 'up' | 'left'
  /** Half of him, for when his head has to be able to go off and do things. */
  only?: 'head' | 'body'
}

/** The head on its own, which is what goes on the mugs. It's in the middle, from 8 down to 80. */
export const drawFace = (pen: Pen, { mood = 'smile', blink }: Pose = {}) => {
  const { sly, level } = art
  const low = mood === 'rest' || mood === 'asleep'
  /** Things that stick out go further when the head turns. That's all there is to it. */
  const out = (far: number, draw: () => void) => {
    pen.save()
    pen.translate(art.turn * far, art.tilt * far * 0.7)
    draw()
    pen.restore()
  }
  out(-1.8, () => {
    for (const side of [-1, 1]) {
      pen.save()
      pen.translate(50 + side * 25, 27)
      // They go back, a bit at a time.
      pen.rotate(side * (low ? 0.85 : 0.3 + sly * 0.32))
      oval(pen, 0, -4, 12, 15, DARK)
      oval(pen, 0, -2, 7.4, 10.5, '#d9a7a0')
      pen.restore()
    }
  })
  // The fluff at the sides, then the rest of it.
  shape(
    pen,
    'M50 18 C68 18 80 28 83 43 L95 56 L86 58 L89 67 L77 67 C70 76 61 80 50 80 C39 80 30 76 23 67 L11 67 L14 58 L5 56 L17 43 C20 28 32 18 50 18 Z',
    FUR
  )
  out(1.2, () => {
    shape(
      pen,
      'M50 47 C60 36 73 36 82 43 L92 56 L84 58 L86 65 L76 66 C69 75 61 79 50 79 C39 79 31 75 24 66 L14 65 L16 58 L8 56 L18 43 C27 36 40 36 50 47 Z',
      PALE
    )
    shape(pen, 'M45 18 C47 26 47 34 46 46 H54 C53 34 53 26 55 18 Z', DARK)
  })
  out(2, () => {
    shape(pen, 'M47 54 C44 44 34 42 26 46 C19 50 14 57 15 63 C24 69 42 67 47 54 Z', DARK)
    shape(pen, 'M53 54 C56 44 66 42 74 46 C81 50 86 57 85 63 C76 69 58 67 53 54 Z', DARK)
  })
  out(3.4, () => oval(pen, 50, 65, 11.5, 9.5, PALE))
  for (const side of [-1, 1]) {
    const x = 50 + side * 17
    out(2.4, () => {
      if (mood === 'glad') line(pen, `M${x - 5} 56.5 Q${x} 48 ${x + 5} 56.5`, PALE, 3)
      else if (mood === 'asleep') line(pen, `M${x - 5} 54 Q${x} 59.5 ${x + 5} 54`, PALE, 2.6)
      else if (blink) line(pen, `M${x - 5} 55 H${x + 5}`, PALE, 2.6)
      else {
        // In the dark, they shine.
        const shine = Math.min(1, Math.max(0, (sly - 0.55) * 2.6))
        oval(pen, x, 54.5, 7, 7.6, mix('#ffffff', '#ffdf6e', shine))
        out(1.5, () => {
          oval(pen, x - side * 0.8, 55, 5.2 - sly * 2.2, 6.2 - sly * 1.7, INK)
          oval(pen, x + 1, 52.4, 2 - sly, 2.2 - sly * 1.1, '#ffffff')
        })
        if (sly > 0.04) {
          pen.save()
          pen.translate(x, 54.5)
          pen.beginPath()
          pen.ellipse(0, 0, 8, 8.6, 0, 0, Math.PI * 2)
          pen.clip()
          pen.rotate(side * (0.08 + sly * 0.18))
          // The same as the mask it comes out of, so nothing catches the light.
          box(pen, -11, -13, 22, 5.1 + sly * 5, LID)
          pen.restore()
        }
      }
      if (mood === 'rest') line(pen, `M${x - side * 6} 41 L${x + side * 5} 44.5`, DARK, 2.4)
      if (mood === 'cross' || mood === 'grin')
        line(pen, `M${x - side * 7} 47 L${x + side * 6} 41`, INK, 3.4)
    })
  }
  if (level > 2)
    out(3.6, () => {
      for (const side of [-1, 1])
        for (const drop of [0, 3.6, 7])
          line(
            pen,
            `M${50 + side * 10} ${64 + drop * 0.5} Q${50 + side * 22} ${62 + drop} ${50 + side * 32} ${64.5 + drop * 1.4}`,
            '#fffaf2',
            0.55
          )
    })
  out(4.6, () => {
    oval(pen, 50, 60, 5, 3.7, INK)
    oval(pen, 48.6, 58.9, 1.5, 0.9, '#8b7f8d')
  })
  out(3.8, () => {
    if (mood === 'glad') {
      shape(pen, 'M43.5 65.5 C47 67.5 53 67.5 56.5 65.5 C56 75 44 75 43.5 65.5 Z', INK)
      oval(pen, 50, 71, 3.2, 1.7, '#ee8d86')
    } else if (mood === 'cross') {
      // All of it, right up to the back.
      shape(pen, 'M38 66 C44 63.5 56 63.5 62 66 C63 78 57 84 50 84 C43 84 37 78 38 66 Z', INK)
      oval(pen, 50, 79.5, 6.4, 3.6, '#d9655f')
      shape(pen, 'M40 66 L43.6 65 L42.6 70.4 Z M60 66 L56.4 65 L57.4 70.4 Z', '#fffaf0')
      shape(pen, 'M45.5 82.6 L47 79.4 L48.5 83.4 Z M54.5 82.6 L53 79.4 L51.5 83.4 Z', '#fffaf0')
    } else if (mood === 'grin') {
      // Every one of them, and there are more than there should be.
      shape(pen, 'M29 61 C37 69 63 69 71 61 C70 74 61 81 50 81 C39 81 30 74 29 61 Z', INK)
      for (let tooth = 0; tooth < 9; tooth++) {
        const across = tooth - 4
        const at = 50 + across * 4.3
        const top = 66.8 - across ** 2 * 0.2
        const long = Math.abs(across) === 2 ? 7.4 : 4.6
        shape(
          pen,
          `M${at - 2.1} ${top} L${at + 2.1} ${top} L${at + across * 0.1} ${top + long} Z`,
          '#fffaf0'
        )
        const low = 80.4 - across ** 2 * 0.62
        if (Math.abs(across) < 4)
          shape(
            pen,
            `M${at + 0.2} ${low} L${at + 4} ${low - across * 0.8 - 0.4} L${at + 2} ${low - 4.2} Z`,
            '#e9dfc9'
          )
      }
    } else if (mood === 'rest') line(pen, 'M46 71 Q50 67.6 54 71', INK, 2)
    else if (mood === 'asleep') line(pen, 'M47 69 Q50 71 53 69', INK, 2)
    else {
      const wide = 5.5 + sly * 7
      const up = 67 - sly * 3.4
      line(
        pen,
        `M${50 - wide} ${up} Q${50 - wide / 2} 72 50 67.6 Q${50 + wide / 2} 72 ${50 + wide} ${up}`,
        INK,
        2
      )
      if (sly > 0.45) shape(pen, 'M42.6 69.4 L45.6 69.9 L44.4 73.6 Z', '#ffffff')
      if (sly > 0.7) shape(pen, 'M57.4 69.4 L54.4 69.9 L55.6 73.6 Z', '#ffffff')
    }
  })
}

/** It comes round from the back, and the rings are gaps in it. */
export const drawTail = (pen: Pen) => {
  const tail = 'M58 106 C78 113 94 105 91 88 C90 80 92 76 95 72'
  line(pen, tail, FUR, 15)
  pen.save()
  pen.strokeStyle = DARK
  pen.lineWidth = 15
  pen.lineCap = 'butt'
  pen.setLineDash([6.5, 7.5])
  pen.lineDashOffset = -20
  pen.stroke(new Path2D(tail))
  pen.restore()
  oval(pen, 95, 72, 7.4, 7.4, DARK)
}

export const drawRaccoon = (pen: Pen, pose: Pose = {}) => {
  const { mood, press = 0, wears = 'scarf', scarf = '#e4574a', arms = 'down', only } = pose
  if (!only) drawTail(pen)
  if (only !== 'head') {
    oval(pen, 39, 113, 9.5, 5, DARK)
    oval(pen, 61, 113, 9.5, 5, DARK)
  }
  pen.save()
  pen.translate(50, 114)
  pen.scale(1 + press * 0.05, 1 - press * 0.09)
  pen.translate(-50, -114)
  if (only !== 'head') {
    oval(pen, 50, 94, 22, 20, FUR)
    oval(pen, 50, 98, 14, 14.5, PALE)
    if (arms === 'up') {
      line(pen, 'M34 88 L18 76 M66 88 L82 76', FUR, 9)
      oval(pen, 16.5, 75, 5.6, 5.6, DARK)
      oval(pen, 83.5, 75, 5.6, 5.6, DARK)
    } else {
      // With nothing to hold, it holds its own hands.
      line(pen, arms === 'down' ? 'M32 88 L41 98 M68 88 L59 98' : 'M32 88 L41 98', FUR, 9)
      oval(pen, 43.5, 99, 5.4, 4.8, DARK)
      if (arms === 'down') oval(pen, 56.5, 99, 5.4, 4.8, DARK)
      // It has always had these.
      if (art.sly > 0.35)
        for (const x of arms === 'down' ? [40.5, 43.5, 46.5, 53.5, 56.5, 59.5] : [40.5, 43.5, 46.5])
          line(pen, `M${x} 102 v${(1 + art.sly * 3.4).toFixed(1)}`, '#efe6d8', 1.3)
    }
    if (wears === 'scarf') {
      shape(pen, 'M29 76 H71 C70 84 62 87 50 87 C38 87 30 84 29 76 Z', scarf)
      if (arms !== 'up') shape(pen, 'M56 84 L69 82 L66 96 L57 93 Z', scarf)
    } else {
      shape(pen, 'M32 76 H68 L62 85 L50 80 L38 85 Z', '#ffffff')
      shape(pen, 'M46 80 H54 L56 95 L50 101 L44 95 Z', scarf)
    }
    if (art.level > 3) oval(pen, 50, 80, 25, 6, 'rgb(34 16 52 / 0.24)')
  }
  if (only !== 'body') {
    pen.translate(0, press * 3)
    drawFace(pen, { ...pose, mood })
    if (wears === 'crown') {
      shape(pen, 'M31 22 L27 3 L39 12 L50 -1 L61 12 L73 3 L69 22 C58 17 42 17 31 22 Z', '#f5bd30')
      for (const [x, y, colour] of [
        [38, 15.5, '#e4574a'],
        [50, 12.5, '#4d9de0'],
        [62, 15.5, '#e4574a'],
      ] as const)
        oval(pen, x, y, 2.3, 2.3, colour)
    }
  }
  pen.restore()
}

/**
 * Everybody else's eyes. They haven't got a mask to be seen against. `lid` is the colour of the
 * eyelids, and they come down further the longer anybody has worked here.
 */
const eyes = (pen: Pen, x: number, y: number, wide: number, size = 1, lid = '', room = 1) => {
  const { sly } = art
  for (const side of [-1, 1]) {
    const at = x + side * wide
    oval(pen, at, y, (4.4 - sly * 1.9) * size, (5.4 - sly * 1.9) * size, INK)
    oval(pen, at + 1.3 * size, y - 2 * size, (1.7 - sly) * size, (1.9 - sly) * size, '#ffffff')
    if (!lid || sly < 0.08) continue
    pen.save()
    pen.translate(at, y)
    pen.rotate(side * (0.05 + sly * 0.28))
    const reach = 7.4 * size * room
    // Only over the eye itself.
    pen.beginPath()
    pen.arc(0, 0, reach, 0, Math.PI * 2)
    pen.clip()
    box(pen, -reach, -reach * 1.5, reach * 2, reach * (0.55 + sly * 0.72), lid)
    pen.restore()
  }
}
/** Whether they've got to the point where something else shows. */
const gone = (from: number) => art.sly > from

for (const colour of [
  '#8694b0',
  '#b4bfd4',
  '#5a4a52',
  '#77646d',
  '#fdfdfd',
  '#e3e6ea',
  '#e2493f',
  '#2f9e6b',
  '#ee9f45',
  '#fff1dc',
  '#c9925c',
  '#fbeedd',
  '#7d5230',
  '#23242c',
  '#f4f5f8',
  '#8f6d4f',
  '#ecd9b8',
  '#cda683',
  '#f6e9d6',
])
  FURRY.add(colour)

const FRIENDS: Record<Who, { place: Place; draw: (pen: Pen) => void }> = {
  pigeon: {
    place: 'office',
    draw: (pen) => {
      line(pen, 'M42 100 V112 M58 100 V112 M36 113 H46 M54 113 H64', '#e58a6a', 3.6)
      shape(pen, 'M70 82 L94 98 L74 102 Z', '#5d6b86')
      oval(pen, 50, 82, 29, 25, '#8694b0')
      oval(pen, 50, 90, 19, 16, '#b4bfd4')
      shape(pen, 'M26 66 C30 78 70 78 74 66 L70 52 H30 Z', '#4e9a83')
      shape(pen, 'M30 58 C36 66 64 66 70 58 L68 50 H32 Z', '#8a6bb0')
      oval(pen, 50, 42, 21, 21, '#8694b0')
      const iris = mix('#ffb35c', '#f0442e', art.sly)
      oval(pen, 39, 41, 6.6, 7.4, iris)
      oval(pen, 61, 41, 6.6, 7.4, iris)
      eyes(pen, 50, 41, 11, 0.9, '#8694b0', 1.15)
      shape(pen, 'M44 47 H56 L50 58 Z', '#3d3a45')
      oval(pen, 50, 47.5, 6, 3, '#ffffff')
      line(pen, 'M24 74 C20 86 26 96 36 98 M76 74 C80 86 74 96 64 98', '#5d6b86', 6)
    },
  },
  mole: {
    place: 'park',
    draw: (pen) => {
      oval(pen, 50, 114, 44, 9, '#7a5230')
      oval(pen, 50, 80, 31, 37, '#5a4a52')
      oval(pen, 50, 92, 20, 22, '#77646d')
      shape(pen, 'M24 48 C24 20 76 20 76 48 Z', '#ffcb2f')
      box(pen, 18, 45, 64, 6, '#e5a915', 3)
      box(pen, 45, 23, 10, 22, '#e5a915', 3)
      // It can't see. Later on, it turns out that it can.
      if (gone(0.4))
        for (const x of [38, 62]) {
          oval(pen, x, 60, 1.5 + art.sly * 3.4, 1.5 + art.sly * 3.4, '#ffffff')
          oval(pen, x, 60, 1.4, 1.6, INK)
        }
      else line(pen, 'M34 61 Q38 57.5 42 61 M58 61 Q62 57.5 66 61', '#ffffff', 2.6)
      oval(pen, 50, 72, 13, 9, '#e8a79c')
      oval(pen, 50, 68, 7, 5, '#d4695f')
      line(pen, 'M44 77 Q50 81 56 77', INK, 2)
      for (const side of [-1, 1]) {
        oval(pen, 50 + side * 30, 95, 10, 11, '#e8a79c')
        for (const claw of [-6, 0, 6])
          line(pen, `M${50 + side * 30 + claw} 102 v${7 + art.sly * 6}`, '#f6eee3', 3 - art.sly)
      }
    },
  },
  frog: {
    place: 'studio',
    draw: (pen) => {
      oval(pen, 22, 103, 17, 10, '#4c8f3f')
      oval(pen, 78, 103, 17, 10, '#4c8f3f')
      oval(pen, 50, 90, 33, 24, '#69b352')
      oval(pen, 50, 96, 23, 17, '#dcedb5')
      oval(pen, 30, 43, 13, 13, '#69b352')
      oval(pen, 70, 43, 13, 13, '#69b352')
      oval(pen, 50, 63, 38, 24, '#69b352')
      oval(pen, 30, 42, 8.6, 9, '#ffffff')
      oval(pen, 70, 42, 8.6, 9, '#ffffff')
      eyes(pen, 50, 42, 20, 1.05, '#69b352', 1.3)
      const up = 65 - art.sly * 9
      line(pen, `M${20 - art.sly * 5} ${up} C34 78 66 78 ${80 + art.sly * 5} ${up}`, '#33692a', 3)
      if (gone(0.55))
        for (let x = 28; x < 74; x += 6)
          shape(pen, `M${x} ${73 - Math.abs(50 - x) * 0.12} l4 0 l-2 4 Z`, '#ffffff')
      line(pen, 'M57 73 C58 84 66 88 74 86', '#ee7f86', 7)
      box(pen, 71, 78, 17, 14, '#ffffff', 2)
      box(pen, 71, 78, 17, 4, '#e2412f', 1)
      oval(pen, 36, 110, 9, 4.6, '#4c8f3f')
      oval(pen, 64, 110, 9, 4.6, '#4c8f3f')
    },
  },
  goose: {
    place: 'park',
    draw: (pen) => {
      line(pen, 'M42 102 V113 M58 102 V113', '#e98a2b', 4)
      shape(pen, 'M32 116 L42 108 L50 116 Z M50 116 L58 108 L68 116 Z', '#e98a2b')
      shape(pen, 'M74 78 L95 72 L82 96 Z', '#ffffff')
      oval(pen, 52, 88, 32, 21, '#fdfdfd')
      oval(pen, 60, 88, 20, 13, '#e3e6ea')
      box(pen, 33, 28, 24, 62, '#fdfdfd', 12)
      oval(pen, 45, 34, 18, 17, '#fdfdfd')
      eyes(pen, 45, 32, 8.5, 0.86, '#fdfdfd')
      // Quite sure about it.
      line(pen, 'M31 24.5 L41 27.5 M59 24.5 L49 27.5', INK, 2.6)
      shape(pen, 'M35 40 C38 36 52 36 55 40 L52 50 C49 53 41 53 38 50 Z', '#f0982f')
      line(pen, 'M37 45 H53', '#b9651a', 1.8)
      // Geese really do have these. Nobody likes to bring it up.
      if (gone(0.4)) for (let x = 38; x < 53; x += 3) shape(pen, `M${x} 45 h2 l-1 2.6 Z`, '#ffffff')
    },
  },
  parrot: {
    place: 'kitchen',
    draw: (pen) => {
      box(pen, 12, 106, 76, 7, '#8a5a2e', 3)
      shape(pen, 'M40 96 L36 124 L50 118 L64 124 L60 96 Z', '#2f7fe0')
      oval(pen, 50, 76, 27, 33, '#e2493f')
      oval(pen, 50, 86, 16, 20, '#ffcb2f')
      shape(
        pen,
        'M24 64 C14 78 18 98 30 104 C34 90 34 76 24 64 Z M76 64 C86 78 82 98 70 104 C66 90 66 76 76 64 Z',
        '#2f9e6b'
      )
      shape(pen, 'M44 24 C40 10 46 6 50 16 C54 4 62 8 56 24 Z', '#ffcb2f')
      oval(pen, 50, 42, 23, 22, '#e2493f')
      oval(pen, 38, 42, 9, 9.6, '#ffffff')
      oval(pen, 62, 42, 9, 9.6, '#ffffff')
      eyes(pen, 50, 42, 12, 1, '#e2493f', 1.4)
      shape(pen, 'M42 47 C44 41 56 41 58 47 C58 56 54 60 50 64 C46 60 42 56 42 47 Z', '#3d3a45')
      line(pen, 'M42 104 V109 M58 104 V109', '#3d3a45', 6)
    },
  },
  cat: {
    place: 'beach',
    draw: (pen) => {
      line(pen, 'M70 108 C92 110 94 88 86 78', '#d9822c', 8)
      oval(pen, 50, 95, 25, 21, '#ee9f45')
      oval(pen, 50, 100, 14, 14, '#fff1dc')
      shape(pen, 'M22 48 L20 16 L43 30 Z M78 48 L80 16 L57 30 Z', '#ee9f45')
      shape(pen, 'M26 38 L25 24 L36 31 Z M74 38 L75 24 L64 31 Z', '#f3b7a8')
      oval(pen, 50, 50, 31, 26, '#ee9f45')
      line(pen, 'M50 26 V35 M42 27 L43 35 M58 27 L57 35', '#d9822c', 3)
      oval(pen, 50, 61, 13, 9.5, '#fff1dc')
      oval(pen, 37, 49, 7, 7.6, '#d6e88a')
      oval(pen, 63, 49, 7, 7.6, '#d6e88a')
      for (const x of [37, 63]) {
        oval(pen, x, 49, 2.6 - art.sly * 1.5, 6, INK)
        box(pen, x - 9, 39.5, 18, 5.4 + art.sly * 3.4, '#ee9f45')
      }
      shape(pen, 'M46.5 56 H53.5 L50 60 Z', '#d4695f')
      line(pen, 'M44 63 Q47 66.5 50 63 Q53 66.5 56 63', INK, 2)
      line(pen, 'M29 59 L14 56 M29 63 L15 65 M71 59 L86 56 M71 63 L85 65', '#ffffff', 1.5)
      box(pen, 40, 84, 20, 30, '#17181d', 3.5)
      oval(pen, 50, 99, 3.4, 3.4, '#6b7180')
      oval(pen, 38, 100, 6.4, 5.6, '#fff1dc')
      oval(pen, 62, 100, 6.4, 5.6, '#fff1dc')
    },
  },
  dog: {
    place: 'studio',
    draw: (pen) => {
      line(pen, 'M70 104 C86 104 90 92 88 84', '#b98250', 8)
      oval(pen, 50, 96, 25, 20, '#c9925c')
      oval(pen, 50, 101, 15, 14, '#fbeedd')
      oval(pen, 50, 48, 28, 27, '#c9925c')
      oval(pen, 36, 44, 10.5, 12, '#fbeedd')
      oval(pen, 21, 50, 10, 22, '#7d5230', 0.22)
      oval(pen, 79, 50, 10, 22, '#7d5230', -0.22)
      // The last one to go. It takes a lot.
      const loyal = art.sly
      art.sly = Math.max(0, loyal * 1.6 - 0.7)
      eyes(pen, 50, 46, 13, 1.1, '#c9925c', 1.1)
      art.sly = loyal
      oval(pen, 50, 62, 15, 11, '#fbeedd')
      if (!gone(0.6)) {
        shape(pen, 'M43 68 H57 V79 C57 86 43 86 43 79 Z', '#ee7f86')
        line(pen, 'M50 70 V79', '#d4606a', 1.6)
      }
      line(pen, 'M40 66 Q45 71 50 66 Q55 71 60 66', INK, 2.2)
      oval(pen, 50, 57, 6.4, 4.6, INK)
      box(pen, 32, 78, 36, 6, '#2f7fe0', 3)
      oval(pen, 50, 87, 4.4, 4.4, '#ffcb2f')
      oval(pen, 38, 113, 9.4, 5, '#fbeedd')
      oval(pen, 62, 113, 9.4, 5, '#fbeedd')
    },
  },
  magpie: {
    place: 'park',
    draw: (pen) => {
      shape(pen, 'M66 82 L98 104 L88 112 L58 98 Z', '#1f4f7a')
      line(pen, 'M43 102 V112 M57 102 V112 M37 113 H47 M53 113 H63', '#3d3a45', 3.4)
      oval(pen, 49, 80, 26, 25, '#23242c')
      oval(pen, 49, 89, 19, 16, '#f4f5f8')
      shape(pen, 'M23 66 C14 80 20 98 34 102 C36 90 34 76 23 66 Z', '#2d6fa8')
      shape(pen, 'M75 66 C84 80 78 98 64 102 C62 90 64 76 75 66 Z', '#2d6fa8')
      shape(pen, 'M24 66 C28 70 30 74 30 80 C25 78 22 73 24 66 Z', '#f4f5f8')
      shape(pen, 'M74 66 C70 70 68 74 68 80 C73 78 76 73 74 66 Z', '#f4f5f8')
      oval(pen, 49, 43, 22, 21, '#23242c')
      oval(pen, 39, 41, 7.4, 8, '#ffffff')
      oval(pen, 59, 41, 7.4, 8, '#ffffff')
      eyes(pen, 49, 41, 10, 0.95, '#23242c', 1.3)
      shape(pen, 'M41 49 C45 46 53 46 57 49 L49 65 Z', '#6b6776')
      // She found it. It was on the floor, or near the floor.
      pen.strokeStyle = '#f2b630'
      pen.lineWidth = 3.6
      pen.beginPath()
      pen.arc(49, 70, 6.6, 0, Math.PI * 2)
      pen.stroke()
      oval(pen, 49, 78, 2.8, 2.8, '#8fe3ff')
    },
  },
  rabbit: {
    place: 'park',
    draw: (pen) => {
      // One of them's always been like that.
      shape(pen, 'M40 40 C28 26 26 2 34 0 C44 -1 47 22 47 38 Z', '#cda683')
      shape(pen, 'M40 34 C34 24 32 8 36 6 C41 7 43 22 44 34 Z', '#e8a79c')
      shape(
        pen,
        'M55 38 C57 18 62 4 70 6 C80 10 90 24 87 33 C83 40 78 28 70 24 C66 26 63 32 62 40 Z',
        '#cda683'
      )
      shape(pen, 'M70 24 C76 22 84 28 85 32 C81 34 77 27 70 24 Z', '#e8a79c')
      oval(pen, 74, 100, 8, 8, '#f6e9d6')
      oval(pen, 34, 112, 14, 6, '#cda683')
      oval(pen, 66, 112, 14, 6, '#cda683')
      oval(pen, 50, 90, 25, 23, '#cda683')
      shape(pen, 'M31 84 H69 L73 104 C66 114 34 114 27 104 Z', '#3f6fb0')
      line(pen, 'M35 86 L32 72 M65 86 L68 72', '#3f6fb0', 5)
      box(pen, 41, 88, 18, 13, '#345d95', 3)
      oval(pen, 50, 53, 27, 23, '#cda683')
      oval(pen, 50, 62, 17, 12.5, '#f6e9d6')
      eyes(pen, 50, 50, 13, 1.08, '#cda683', 1.1)
      box(pen, 46, 67, 3.7, 7.5, '#ffffff', 1)
      box(pen, 50.3, 67, 3.7, 7.5, '#ffffff', 1)
      line(pen, 'M42 66 Q46 69 50 65 Q54 69 58 66', INK, 2.1)
      shape(pen, 'M45 57 H55 L50 63 Z', '#d4695f')
      line(pen, 'M31 61 L20 58 M31 65 L20 67 M69 61 L80 58 M69 65 L80 67', '#a07a58', 1.2)
      // Hers. She hasn't touched it.
      shape(pen, 'M70 88 C66 74 76 70 82 72 C92 74 92 86 82 91 L78 99 Z', '#f5eef4')
      shape(pen, 'M69 82 C68 72 78 69 84 72 C90 75 90 80 88 83 Z', '#a8559a')
      line(pen, 'M79 71 L76 58 M80 71 L82 56 M81 72 L88 60', '#4f9d3a', 4)
      oval(pen, 70, 92, 7, 6, '#cda683')
      oval(pen, 31, 92, 6.5, 8, '#cda683')
    },
  },
  owl: {
    place: 'night',
    draw: (pen) => {
      line(pen, 'M41 108 V114 M59 108 V114', '#d99a3a', 5)
      oval(pen, 50, 84, 29, 28, '#8f6d4f')
      oval(pen, 50, 90, 19, 20, '#ecd9b8')
      line(
        pen,
        'M41 82 L44 86 L47 82 M53 82 L56 86 L59 82 M47 91 L50 95 L53 91 M39 92 L42 96 L45 92 M55 92 L58 96 L61 92',
        '#a9825c',
        2
      )
      shape(pen, 'M25 34 L22 10 L44 25 Z M75 34 L78 10 L56 25 Z', '#8f6d4f')
      oval(pen, 50, 44, 30, 25, '#8f6d4f')
      oval(pen, 37, 45, 14.5, 15, '#ecd9b8')
      oval(pen, 63, 45, 14.5, 15, '#ecd9b8')
      const iris = mix('#ffc23d', '#f0442e', art.sly)
      oval(pen, 37, 45, 9.6, 10, iris)
      oval(pen, 63, 45, 9.6, 10, iris)
      eyes(pen, 50, 45, 13, 1.1, '#8f6d4f', 1.5)
      shape(pen, 'M45 52 H55 L50 62 Z', '#d99a3a')
      shape(pen, 'M21 70 C12 82 18 102 32 106 C35 94 32 80 21 70 Z', '#7a5a40')
      // The torch, and what it's pointing at.
      box(pen, 72, 84, 9, 19, '#3d3a45', 2)
      shape(pen, 'M69 74 H84 L81 85 H72 Z', '#c4324a')
      oval(pen, 76.5, 74, 7.6, 2.6, '#fff3b0')
      shape(pen, 'M79 70 C89 80 86 100 74 105 C69 96 70 88 74 84 Z', '#7a5a40')
    },
  },
}

/** Three of the cousins. There are always more of them than there are in the photo. */
const drawTeam = (pen: Pen) => {
  goTo(pen, 'park')
  for (const [x, y, size, scarf] of [
    [-2, 36, 0.44, '#4d9de0'],
    [58, 33, 0.44, '#5fb878'],
    [24, 20, 0.52, '#f2c230'],
  ] as const) {
    oval(pen, x + size * 50, 101, size * 24, 2.4, 'rgb(30 60 20 / 0.3)')
    pen.save()
    pen.translate(x, y)
    pen.scale(size, size)
    // They stop laughing first. Then they come down.
    drawRaccoon(pen, { scarf, arms: gone(0.6) ? 'down' : 'up', mood: gone(0.3) ? 'smile' : 'glad' })
    pen.restore()
  }
}

// ————————————————————————————————————————————————— the photographs themselves

/** Us, on our own, for the top of the page. It's drawn again whenever something happens to it. */
export const drawPortrait = (pen: Pen, pose: Pose = {}, how: Art = FLAT, bare = false) =>
  drawnAs(how, () => {
    if (!bare) goTo(pen, 'studio')
    if (!bare) oval(pen, 54, 116, 36, 4, 'rgb(20 50 65 / 0.25)')
    drawRaccoon(pen, pose)
  })

/** Which photo, as text, so that it can be kept under it: `me`, `shot/3`, `team`, or who it is. */
export const drawPhoto = (pen: Pen, name: string, how: Art = FLAT) =>
  drawnAs(how, () => {
    const [first, second] = name.split('/')
    if (first === 'me') return drawPortrait(pen, { wears: gone(0.2) ? 'tie' : 'scarf' }, how)
    if (first === 'team') return drawTeam(pen)
    if (first === 'shot') {
      const { thing, place } = shot(Number(second))
      goTo(pen, place)
      behind(pen, thing)
      pen.save()
      const both = thing === 'laptop' || handOf(thing)[0] < 60
      if (!both) pen.translate(-9, 0)
      drawRaccoon(pen, { arms: both ? 'down' : 'left' })
      if (!both) line(pen, 'M68 88 L86 102', FUR, 9)
      pen.restore()
      return holding(pen, thing)
    }
    const { place, draw } = FRIENDS[first as Who]
    goTo(pen, place)
    oval(pen, 50, 111, 32, 4, 'rgb(20 30 40 / 0.22)')
    draw(pen)
  })

/** Only his head, for anything small. */
export const drawHead = (pen: Pen, pose: Pose = {}, how: Art = FLAT) =>
  drawnAs(how, () => drawFace(pen, pose))

/** One of them on their own, with nothing behind them, for walking about on the page. */
export const drawFriend = (pen: Pen, who: Who, how: Art = FLAT) =>
  drawnAs(how, () => FRIENDS[who].draw(pen))

const FULL = 320
const kept = new Map<string, string>()

const paper = (width: number, height: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')!
  pen.imageSmoothingQuality = 'high'
  return [canvas, pen] as const
}

const photoKey = (name: string, sharp: number, how: Art) =>
  `${name}@${sharp}/${how.level}/${how.sly}`

/** Draws it twice as big as it needs to be, so that the edges come out right. */
const develop = (name: string, sharp: number, how: Art) => {
  const size = Math.min(FULL, sharp * 2)
  const [big, pen] = paper(size, size * TALL)
  pen.scale(size / 100, size / 100)
  drawPhoto(pen, name, how)
  if (sharp >= FULL) return big
  const [small, dots] = paper(sharp, Math.round(sharp * TALL))
  dots.drawImage(big, 0, 0, small.width, small.height)
  return small
}

/** The photo, `sharp` dots across. The fewer there are, the more it looks like it was downloaded. */
export const photo = (name: string, sharp = FULL, how: Art = FLAT) => {
  const key = photoKey(name, sharp, how)
  const before = kept.get(key)
  if (before) return before
  const canvas = develop(name, sharp, how)
  const link = sharp >= FULL ? canvas.toDataURL('image/webp', 0.92) : canvas.toDataURL()
  kept.set(key, link)
  return link
}

const jobs = new Map<object, () => void>()
let pumping = 0
/** A bit of each frame, and never more than one more than there's time for. */
const pump = () => {
  const until = performance.now() + 3
  for (const [who, job] of jobs) {
    jobs.delete(who)
    job()
    if (performance.now() > until) break
  }
  pumping = jobs.size ? requestAnimationFrame(pump) : 0
}
/** Does something when there's time for it. Gives back a way to call it off. */
export const whenever = (job: () => void) => {
  const who = {}
  jobs.set(who, job)
  pumping ||= requestAnimationFrame(pump)
  return () => void jobs.delete(who)
}

/** The same photo, whenever there's time for it. Gives back a way to call it off. */
export const photoSoon = (name: string, sharp: number, how: Art, done: (link: string) => void) =>
  whenever(() => {
    const key = photoKey(name, sharp, how)
    const before = kept.get(key)
    if (before) return done(before)
    develop(name, sharp, how).toBlob(
      (blob) => {
        if (!blob) return
        const link = kept.get(key) ?? URL.createObjectURL(blob)
        kept.set(key, link)
        done(link)
      },
      sharp >= FULL ? 'image/webp' : 'image/png',
      0.92
    )
  })
export const photoKept = (name: string, sharp: number, how: Art) =>
  kept.get(photoKey(name, sharp, how))

// ————————————————————————————————————————————————— the shop

/** What each thing in the shop is shaped like, and where on it we go. */
const GOODS: {
  shape: string
  colour: string
  extra?: string
  face: [x: number, y: number, size: number]
}[] = [
  // A mug.
  {
    shape: 'M20 24 H68 V72 A10 10 0 0 1 58 82 H30 A10 10 0 0 1 20 72 Z',
    extra: 'M68 36 C88 34 88 66 68 64',
    colour: '#2f9c86',
    face: [44, 53, 34],
  },
  // A tea towel.
  {
    shape: 'M24 12 H76 V86 L70 83 L63 86 L57 83 L50 86 L43 83 L37 86 L30 83 L24 86 Z',
    colour: '#e7f0f5',
    face: [50, 47, 38],
  },
  // A cushion.
  {
    shape: 'M16 22 C38 28 62 28 84 22 C78 42 78 60 84 80 C62 74 38 74 16 80 C22 60 22 42 16 22 Z',
    colour: '#f0cf7a',
    face: [50, 51, 38],
  },
  // A T-shirt.
  {
    shape: 'M34 14 C40 23 60 23 66 14 L90 28 L81 46 L72 41 V88 H28 V41 L19 46 L10 28 Z',
    colour: '#38507c',
    face: [50, 54, 32],
  },
  // A clock.
  { shape: 'M50 10 a40 40 0 1 0 0.1 0 Z', colour: '#2e2f36', face: [50, 50, 54] },
  // A shower curtain.
  {
    shape:
      'M10 14 H90 V88 C84 84 80 92 74 88 C68 84 64 92 58 88 C52 84 48 92 42 88 C36 84 32 92 26 88 C20 84 16 92 10 88 Z',
    colour: '#a5d6d9',
    face: [50, 50, 50],
  },
  // A jigsaw, with one piece missing.
  { shape: 'M14 14 H86 V64 H64 V86 H14 Z', colour: '#7a97c9', face: [44, 46, 50] },
  // A cake.
  {
    shape: 'M12 34 C12 26 88 26 88 34 V74 C88 84 12 84 12 74 Z',
    colour: '#f7d3de',
    face: [50, 54, 38],
  },
  // A duvet.
  {
    shape: 'M8 26 C24 20 76 20 92 26 V84 C76 90 24 90 8 84 Z',
    colour: '#d8dcec',
    face: [50, 54, 50],
  },
  // A garden gnome, more or less.
  {
    shape: 'M50 2 L70 40 C82 50 82 88 76 92 H24 C18 88 18 50 30 40 Z',
    colour: '#3f8f5b',
    face: [50, 55, 34],
  },
  // A hot air balloon.
  {
    shape: 'M50 4 C82 4 88 40 72 58 L60 74 H40 L28 58 C12 40 18 4 50 4 Z M42 80 H58 V94 H42 Z',
    colour: '#5f9fd8',
    face: [50, 36, 40],
  },
  // A picture frame. Photo included.
  { shape: 'M18 8 H82 V92 H18 Z M26 16 V84 H74 V16 Z', colour: '#8a5a2e', face: [50, 50, 66] },
]

const goodsKey = (index: number, how: Art) => `goods/${index}/${how.level}/${how.sly}`
export const goodsKept = (index: number, how: Art) => kept.get(goodsKey(index, how))
export const goodsSoon = (index: number, how: Art, done: (link: string) => void) =>
  whenever(() => done(goods(index, how)))
export const goods = (index: number, how: Art = FLAT) => {
  const key = goodsKey(index, how)
  const before = kept.get(key)
  if (before) return before
  const { shape: outline, colour, extra, face } = GOODS[index % GOODS.length]
  const [canvas, pen] = paper(160, 160)
  pen.scale(1.6, 1.6)
  if (extra) line(pen, extra, colour, 7)
  const body = new Path2D(outline)
  pen.fillStyle = colour
  pen.fill(body, 'evenodd')
  const [x, y, size] = face
  pen.save()
  if (index % GOODS.length === GOODS.length - 1) {
    pen.beginPath()
    pen.rect(26, 16, 48, 68)
    pen.clip()
    pen.translate(23, 16)
    pen.scale(0.545, 0.545)
    drawPhoto(pen, 'me', how)
  } else {
    const scale = size / 72
    pen.translate(x - scale * 50, y - scale * 47)
    pen.scale(scale, scale)
    drawnAs(how, () => drawFace(pen))
  }
  pen.restore()
  if (index % GOODS.length === 4) {
    line(pen, 'M50 50 V26 M50 50 L66 58', '#17181d', 3)
    oval(pen, 50, 50, 3, 3, '#17181d')
  }
  const link = canvas.toDataURL()
  kept.set(key, link)
  return link
}

const friends = new Map<string, HTMLCanvasElement>()
/** The same drawing as something that can be put on a canvas or a page over and over. */
export const friendSprite = (who: Who, sharp: number, how: Art = FLAT) => {
  const key = `${who}@${sharp}/${how.level}/${how.sly}`
  let canvas = friends.get(key)
  if (!canvas) {
    const [big, pen] = paper(sharp * 2, sharp * 2 * TALL)
    pen.scale(sharp / 50, sharp / 50)
    drawFriend(pen, who, how)
    const [small, dots] = paper(sharp, Math.round(sharp * TALL))
    dots.drawImage(big, 0, 0, small.width, small.height)
    canvas = small
    friends.set(key, canvas)
  }
  return canvas
}

export const friendKept = (who: Who, sharp: number, how: Art) =>
  friends.has(`${who}@${sharp}/${how.level}/${how.sly}`)
export const friendSoon = (
  who: Who,
  sharp: number,
  how: Art,
  done: (sprite: HTMLCanvasElement) => void
) => whenever(() => done(friendSprite(who, sharp, how)))

const thumbs = new Map<string, HTMLCanvasElement>()
/** A very small photo, for when there are hundreds of them. */
export const thumb = (index: number, how: Art = FLAT, rough = false) => {
  const key = `${index}/${how.level}/${how.sly}/${rough}`
  let canvas = thumbs.get(key)
  if (!canvas) {
    const [made, pen] = rough ? paper(28, 35) : paper(80, 100)
    pen.scale(rough ? 0.28 : 0.8, rough ? 0.28 : 0.8)
    drawPhoto(pen, `shot/${index}`, how)
    canvas = made
    thumbs.set(key, canvas)
  }
  return canvas
}

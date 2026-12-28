import { shot, type Place, type Thing } from '../game/shots'
import type { Who } from '../game/types'
import { art, drawnAs, FLAT, type Art, type Pen } from './brush'
import type { Spot } from './coat'
import { FRIENDS } from './friends'
import { drawArm, drawFace, drawHand, drawLive, drawRaccoon, type Pose } from './rummage'

/**
 * Every photograph on the site, all drawn here from the same few parts. They are nearly all of the
 * same raccoon, holding something it found. The rest are whoever it has talked into working for it.
 *
 * A photo is 100 wide and 125 tall, whatever size it ends up.
 */

const TALL = 1.25

type Bounds = [x: number, y: number, w: number, h: number]

/** Fills it in, and then does whatever else there's the skill for. */
const paint = (pen: Pen, key: string, path: Path2D, bounds: Bounds | null, colour: string) => {
  pen.fillStyle = colour
  pen.fill(path)
  if (art.level < 4 || !bounds || colour.startsWith('rgb')) return
  const [x, y, w, h] = bounds
  if (w * h < 24) return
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

/** Where he's got hold of it. He needs both of them for the big things. */
const handsOn = (thing: Thing): readonly Spot[] =>
  thing === 'guitar'
    ? [
        [30, 107],
        [53, 113],
      ]
    : thing === 'fish'
      ? [
          [32, 111],
          [66, 111],
        ]
      : [[81, 105]]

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
  for (const [hx, hy] of handsOn(thing)) drawHand(pen, hx, hy)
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

/** Whether they've got to the point where something else shows. */
const gone = (from: number) => art.sly > from

/** Where each of them had their photo taken. */
const WHERE: Record<Who, Place> = {
  pigeon: 'office',
  mole: 'park',
  frog: 'studio',
  goose: 'park',
  parrot: 'kitchen',
  cat: 'beach',
  dog: 'studio',
  magpie: 'park',
  rabbit: 'park',
  owl: 'night',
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
    pen.translate(x, gone(0.6) ? 101 - size * 117 : y)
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
    drawLive(pen, pose)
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
      const hands = handsOn(thing)
      drawRaccoon(
        pen,
        both ? { wrists: hands.length > 1 ? hands : undefined } : { arms: 'left', tail: 'left' }
      )
      if (!both) drawArm(pen, [68.4, 87], [78, 97], [88, 104], null)
      pen.restore()
      return holding(pen, thing)
    }
    const who = first as Who
    goTo(pen, WHERE[who])
    oval(pen, 50, 115, 32, 4, 'rgb(20 30 40 / 0.22)')
    FRIENDS[who](pen)
  })

/** Only his head, for anything small. */
export const drawHead = (pen: Pen, pose: Pose = {}, how: Art = FLAT) =>
  drawnAs(how, () => drawFace(pen, pose))

/** One of them on their own, with nothing behind them, for walking about on the page. */
export const drawFriend = (pen: Pen, who: Who, how: Art = FLAT) =>
  drawnAs(how, () => FRIENDS[who](pen))

/** The same for him, all of him, for when he's out there in person. */
export const drawHim = (pen: Pen, pose: Pose = {}, how: Art = FLAT) =>
  drawnAs(how, () => drawRaccoon(pen, pose))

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
    // It's printed on, so it stops where the thing does.
    pen.clip(body)
    const scale = size / 84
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
const met = new Set<Who>()
export const friendSoon = (
  who: Who,
  sharp: number,
  how: Art,
  done: (sprite: HTMLCanvasElement) => void
) => {
  const draw = () => done(friendSprite(who, sharp, how))
  if (how.level < 5 || met.has(who)) return whenever(draw)
  // All of the hair's got to be worked out the first time, so that's done a frame before it's used.
  let stop = whenever(() => {
    met.add(who)
    const [, pen] = paper(4, 5)
    pen.scale(0.04, 0.04)
    drawFriend(pen, who, how)
    stop = whenever(draw)
  })
  return () => stop()
}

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

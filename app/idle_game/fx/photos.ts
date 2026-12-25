import { SHOTS, type Place, type Thing } from '../game/shots'

/**
 * Every photograph on the site, all drawn here from the same few parts. The one they are nearly all
 * of is a counter, the sort you press to count people in: a button on its head, a number on its
 * front. The rest of them are bits of other websites. What each one does is on its tummy.
 *
 * A photo is 100 wide and 125 tall, whatever size it ends up.
 */

const TALL = 1.25

type Pen = CanvasRenderingContext2D
export type Mood = 'smile' | 'glad' | 'rest'
export type Who = 'keyboard' | 'sign' | 'cross' | 'chart' | 'telephone' | 'camera' | 'help'

const oval = (pen: Pen, x: number, y: number, rx: number, ry: number, colour: string, turn = 0) => {
  pen.fillStyle = colour
  pen.beginPath()
  pen.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2)
  pen.fill()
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
  pen.fillStyle = colour
  pen.beginPath()
  pen.roundRect(x, y, w, h, round)
  pen.fill()
}
const shape = (pen: Pen, path: string, colour: string) => {
  pen.fillStyle = colour
  pen.fill(new Path2D(path))
}
const line = (pen: Pen, path: string, colour: string, width: number) => {
  pen.strokeStyle = colour
  pen.lineWidth = width
  pen.lineCap = 'round'
  pen.lineJoin = 'round'
  pen.stroke(new Path2D(path))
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
const handOf = (thing: Thing) => (thing === 'guitar' || thing === 'fish' ? [50, 113] : [79, 99])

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
  oval(pen, x + 1, y + 4, 5.4, 5, MINE.shade)
  if (x < 60) oval(pen, x - 20, y - 4, 5.4, 5, MINE.shade)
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

const INK = '#2b1b24'

/** Everybody here has the same face, whatever they are. It is the only thing they have in common. */
const face = (pen: Pen, x: number, y: number, mood: Mood, { blink = false, wide = 11 } = {}) => {
  pen.save()
  pen.translate(x, y)
  for (const side of [-1, 1]) {
    oval(pen, side * (wide + 8), 8, 4.4, 2.9, 'rgb(255 190 170 / 0.75)')
    if (mood === 'glad')
      line(pen, `M${side * wide - 4.4} 1.5 Q${side * wide} -5.5 ${side * wide + 4.4} 1.5`, INK, 2.7)
    else if (blink) line(pen, `M${side * wide - 4} 1 H${side * wide + 4}`, INK, 2.5)
    else {
      oval(pen, side * wide, 0, 4.5, 5.7, INK)
      oval(pen, side * wide + 1.4, -2.1, 1.8, 2, '#ffffff')
    }
    if (mood === 'rest') line(pen, `M${side * (wide + 4)} -9 L${side * (wide - 3)} -11.5`, INK, 1.9)
  }
  if (mood === 'glad') {
    shape(pen, 'M-5.5 6 H5.5 C5.5 14 -5.5 14 -5.5 6 Z', INK)
    oval(pen, 0, 10.6, 2.8, 1.5, '#ff8d85')
  } else if (mood === 'rest') line(pen, 'M-3 9 Q0 7.4 3 9', INK, 2.2)
  else line(pen, 'M-4.6 6.6 Q0 11.4 4.6 6.6', INK, 2.3)
  pen.restore()
}

const feet = (pen: Pen, colour: string, apart = 11, y = 98) => {
  for (const side of [-1, 1]) {
    line(pen, `M${50 + side * apart} ${y - 4} V${y + 7}`, colour, 6)
    oval(pen, 50 + side * (apart + 2), y + 10, 8.4, 4.6, colour)
  }
}

type Enamel = { body: string; shade: string; light: string; button: string; top: string }
const MINE: Enamel = {
  body: '#f26b4a',
  shade: '#c94a30',
  light: '#ff9c80',
  button: '#f0b429',
  top: '#ffd35c',
}
const OTHERS: Enamel[] = [
  { body: '#4d9de0', shade: '#2f75b3', light: '#8cc4f2', button: '#f4f1e8', top: '#ffffff' },
  { body: '#5fb878', shade: '#3b8f56', light: '#99dba9', button: '#f26b4a', top: '#ff9c80' },
  { body: '#f2c230', shade: '#c7951a', light: '#ffe07a', button: '#4d9de0', top: '#8cc4f2' },
]

export type Pose = {
  mood?: Mood
  /** How far down its button is, from 0 to 1. The rest of it goes down a little as well. */
  press?: number
  blink?: boolean
  /** What it says on its front. There's only room for three of them. */
  count?: number
  enamel?: Enamel
  arms?: 'down' | 'up' | 'left'
}

export const drawCounter = (
  pen: Pen,
  { mood = 'smile', press = 0, blink, count = 1, enamel = MINE, arms = 'down' }: Pose = {}
) => {
  const { body, shade, light, button, top } = enamel
  feet(pen, shade)
  pen.save()
  pen.translate(50, 104)
  pen.scale(1 + press * 0.045, 1 - press * 0.06)
  pen.translate(-50, -104)
  if (arms === 'up') line(pen, 'M24 66 L9 47 M76 66 L91 47', shade, 6.5)
  else line(pen, arms === 'down' ? 'M23 70 L12 84 M77 70 L88 84' : 'M23 70 L12 84', shade, 6.5)
  const down = press * 7
  box(pen, 45, 17 + down, 10, 16, '#aab4bf')
  box(pen, 33, 9 + down, 34, 13, button, [8, 8, 4, 4])
  box(pen, 36, 10.5 + down, 28, 5, top, [6, 6, 3, 3])
  box(pen, 38, 28, 24, 8, '#cdd5dd', 3)
  box(pen, 20, 33, 60, 68, shade, 26)
  box(pen, 20, 33, 60, 63, body, 25)
  line(pen, 'M27 52 C28 44 33 39 41 38', light, 4)
  face(pen, 50, 55, mood, { blink })
  box(pen, 30, 71, 40, 18, shade, 4)
  pen.font = '700 12px Arial, Helvetica, sans-serif'
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  for (const [at, digit] of [...String(count % 1000).padStart(3, '0')].entries()) {
    const x = 32 + at * 12.2
    box(pen, x, 73, 11.4, 14, '#fff6e2', 1.5)
    pen.fillStyle = INK
    pen.fillText(digit, x + 5.7, 80.6)
  }
  pen.restore()
}

const FRIENDS: Record<Who, { place: Place; draw: (pen: Pen) => void }> = {
  keyboard: {
    place: 'kitchen',
    draw: (pen) => {
      feet(pen, '#4f5b75', 18)
      box(pen, 8, 38, 84, 62, '#4f5b75', 12)
      box(pen, 8, 38, 84, 57, '#6f7f9f', 12)
      face(pen, 50, 51, 'smile', { wide: 12 })
      // The first one along is where the Q was.
      for (let row = 0; row < 3; row += 1)
        for (let key = 0; key < 6; key += 1)
          box(pen, 15 + key * 12, 66 + row * 9, 10, 7, row || key ? '#f4f1e8' : '#3e4860', 1.6)
    },
  },
  sign: {
    place: 'park',
    draw: (pen) => {
      line(pen, 'M41 84 L34 112 M59 84 L66 112', '#8a5a2e', 6)
      pen.save()
      pen.translate(50, 58)
      pen.rotate(Math.PI / 4)
      box(pen, -31, -31, 62, 62, INK, 9)
      box(pen, -28.5, -28.5, 57, 57, '#ffcb2f', 7)
      pen.restore()
      face(pen, 50, 53, 'smile')
      box(pen, 38, 72, 24, 3.4, INK, 1.7)
      box(pen, 43, 78, 14, 3.4, INK, 1.7)
    },
  },
  cross: {
    place: 'studio',
    draw: (pen) => {
      line(pen, 'M27 36 L73 100 M73 36 L27 100', '#a92b2b', 27)
      line(pen, 'M27 33 L73 97 M73 33 L27 97', '#e24a44', 27)
      face(pen, 50, 62, 'smile', { wide: 9 })
    },
  },
  chart: {
    place: 'office',
    draw: (pen) => {
      feet(pen, '#1d6b62', 14)
      box(pen, 14, 70, 24, 30, '#7fd1c1', [5, 0, 0, 5])
      box(pen, 38, 50, 24, 50, '#3fae9b', [5, 0, 0, 0])
      box(pen, 62, 26, 24, 74, '#2a8f80', [5, 5, 5, 0])
      face(pen, 60, 66, 'smile')
      line(pen, 'M16 56 L38 36 L50 38 L70 14 M60 14 H71 V25', '#e2412f', 3.4)
    },
  },
  telephone: {
    place: 'office',
    draw: (pen) => {
      feet(pen, '#553c86', 16)
      shape(
        pen,
        'M30 42 H70 C78 42 88 88 88 94 C88 100 84 101 80 101 H20 C16 101 12 100 12 94 C12 88 22 42 30 42 Z',
        '#553c86'
      )
      shape(
        pen,
        'M30 40 H70 C78 40 88 84 88 90 C88 96 84 97 80 97 H20 C16 97 12 96 12 90 C12 84 22 40 30 40 Z',
        '#7a5cb8'
      )
      line(pen, 'M20 34 C22 22 78 22 80 34', '#553c86', 11)
      oval(pen, 20, 36, 10, 8, '#553c86')
      oval(pen, 80, 36, 10, 8, '#553c86')
      face(pen, 50, 55, 'smile')
      for (let row = 0; row < 3; row += 1)
        for (let key = 0; key < 3; key += 1)
          box(pen, 34 + key * 11.5, 71 + row * 8, 9, 6, '#f4f1e8', 2)
    },
  },
  camera: {
    place: 'beach',
    draw: (pen) => {
      feet(pen, '#263a5e', 16)
      box(pen, 34, 27, 32, 16, '#263a5e', 5)
      box(pen, 16, 24 + 6, 13, 9, '#e2412f', 3)
      box(pen, 10, 37, 80, 64, '#263a5e', 13)
      box(pen, 10, 37, 80, 59, '#3d5a8c', 13)
      face(pen, 50, 51, 'smile')
      oval(pen, 50, 80, 15, 15, '#dfe5ec')
      oval(pen, 50, 80, 11.5, 11.5, '#1c2740')
      oval(pen, 46, 76, 3.4, 3.4, '#8cc4f2')
    },
  },
  help: {
    place: 'studio',
    draw: (pen) => {
      feet(pen, '#23683a')
      line(pen, 'M42 20 C42 9 58 9 58 19 C58 26 50 25 50 33', '#23683a', 5.6)
      oval(pen, 50, 70, 33, 32, '#23683a')
      oval(pen, 50, 67, 33, 31.5, '#3f9e5b')
      line(pen, 'M25 58 C28 48 35 42 43 40', '#8fd6a2', 4)
      face(pen, 50, 62, 'smile')
      pen.fillStyle = '#ffffff'
      pen.font = '700 12px Arial, Helvetica, sans-serif'
      pen.textAlign = 'center'
      pen.textBaseline = 'middle'
      pen.fillText('HELP', 50, 85)
    },
  },
}

/** Everyone in the photo has just left the ground, and will not be coming back to it. */
const drawTeam = (pen: Pen) => {
  PLACES.park(pen)
  for (const [index, [x, y, size]] of [
    [1, 34, 0.42],
    [57, 32, 0.42],
    [25, 18, 0.5],
  ].entries()) {
    oval(pen, x + size * 50, 101, size * 22, 2.4, 'rgb(30 60 20 / 0.3)')
    pen.save()
    pen.translate(x, y)
    pen.scale(size, size)
    drawCounter(pen, { enamel: OTHERS[index], arms: 'up', mood: 'glad', count: index + 2 })
    pen.restore()
  }
}

// ————————————————————————————————————————————————— the photographs themselves

/** Us, on our own, for the top of the page. It's drawn again whenever something happens to it. */
export const drawPortrait = (pen: Pen, pose?: Pose) => {
  PLACES.studio(pen)
  oval(pen, 50, 114, 30, 4, 'rgb(20 50 65 / 0.25)')
  drawCounter(pen, pose)
}

/** Which photo, as text, so that it can be kept under it: `me`, `shot/3`, `team`, or who it is. */
export const drawPhoto = (pen: Pen, name: string) => {
  const [first, second] = name.split('/')
  if (first === 'me') return drawPortrait(pen)
  if (first === 'team') return drawTeam(pen)
  if (first === 'shot') {
    const { thing, place } = SHOTS[Number(second) % SHOTS.length]
    PLACES[place](pen)
    behind(pen, thing)
    pen.save()
    const both = thing === 'laptop' || handOf(thing)[0] < 60
    if (!both) pen.translate(-11, 0)
    drawCounter(pen, { arms: both ? 'down' : 'left' })
    if (!both) line(pen, 'M77 72 L90 100', MINE.shade, 6.5)
    pen.restore()
    return holding(pen, thing)
  }
  const { place, draw } = FRIENDS[first as Who]
  PLACES[place](pen)
  oval(pen, 50, 111, 32, 4, 'rgb(20 30 40 / 0.22)')
  draw(pen)
}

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

/** The photo, `sharp` dots across. The fewer there are, the more it looks like it was downloaded. */
export const photo = (name: string, sharp = FULL) => {
  const key = `${name}@${sharp}`
  const before = kept.get(key)
  if (before) return before
  const [big, pen] = paper(FULL, FULL * TALL)
  pen.scale(FULL / 100, FULL / 100)
  drawPhoto(pen, name)
  let link: string
  if (sharp >= FULL) link = big.toDataURL('image/webp', 0.92)
  else {
    const [small, dots] = paper(sharp, Math.round(sharp * TALL))
    dots.drawImage(big, 0, 0, small.width, small.height)
    link = small.toDataURL()
  }
  kept.set(key, link)
  return link
}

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

export const goods = (index: number) => {
  const key = `goods/${index}`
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
    drawPhoto(pen, 'me')
  } else {
    const scale = size / 72
    pen.translate(x - scale * 50, y - scale * 60)
    pen.scale(scale, scale)
    drawCounter(pen)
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

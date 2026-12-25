import { SHOTS, type Place, type Thing } from '../game/shots'

/**
 * Every photograph on the site. They are all drawn here, from the same few parts, the way stock
 * photos are: somebody from the chest up, smiling, holding a thing, in front of a place.
 *
 * A photo is 100 wide and 125 tall, whatever size it ends up.
 */

const TALL = 1.25

type Pen = CanvasRenderingContext2D
export type Mood = 'grin' | 'rest' | 'smile'
export type Who = 'him' | 'salad' | 'grandmother' | 'pointing' | 'headset' | 'hardhat' | 'couple'

type Person = {
  skin: string
  shade: string
  hair: string
  style: 'part' | 'bob' | 'bun' | 'curls' | 'short' | 'tail'
  top: string
  collar?: string
  glasses?: boolean
}

const PEOPLE: Record<Who, Person> = {
  him: {
    skin: '#f2b991',
    shade: '#dc9a70',
    hair: '#5b3522',
    style: 'part',
    top: '#a3323f',
    collar: '#ffffff',
  },
  salad: { skin: '#c98a5e', shade: '#ae7148', hair: '#2a1a16', style: 'curls', top: '#f4f1e8' },
  grandmother: {
    skin: '#f4c9a8',
    shade: '#dba583',
    hair: '#dcdde2',
    style: 'bun',
    top: '#7d6aa8',
    glasses: true,
  },
  pointing: {
    skin: '#8a5a3c',
    shade: '#734829',
    hair: '#1b1413',
    style: 'bob',
    top: '#2b4c7e',
    collar: '#ffffff',
  },
  headset: { skin: '#eab088', shade: '#d3946a', hair: '#a5512a', style: 'tail', top: '#2f8f7a' },
  hardhat: { skin: '#b9794e', shade: '#a0653c', hair: '#20140f', style: 'short', top: '#f08a24' },
  couple: { skin: '#f0c19a', shade: '#d9a279', hair: '#d9a441', style: 'bob', top: '#3f9fc9' },
}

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
    box(pen, 0, 0, 100, 125, '#7a1626')
    for (let x = 0; x < 100; x += 12) box(pen, x, 0, 5, 125, '#941f31')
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

/** Holding something means an arm to hold it with. */
const holding = (pen: Pen, { top, skin }: Person, thing: Thing) => {
  if (thing === 'laptop') {
    shape(pen, 'M17 90 H83 L87 125 H13 Z', '#c9ccd4')
    oval(pen, 50, 107, 5, 5, '#ffffff')
    return
  }
  const [x, y] = thing === 'guitar' || thing === 'fish' ? [56, 106] : [71, 104]
  line(pen, `M88 126 L${x + 10} ${y + 7}`, top, 15)
  pen.save()
  pen.translate(x, y)
  if (thing === 'umbrella') line(pen, 'M0 4 V-78', '#4b4e59', 2.6)
  else if (thing === 'balloon') line(pen, 'M0 0 C6 -24 9 -40 12 -56', '#ffffff', 1.4)
  else THINGS[thing](pen)
  pen.restore()
  oval(pen, x + 1, y + 4, 7, 6, skin)
}

/** Some of them are bigger than he is, and go round the back. */
const behind = (pen: Pen, thing?: Thing) => {
  if (thing === 'umbrella') {
    shape(pen, 'M12 34 C12 4 36 -4 58 -4 C82 -4 104 6 106 34 Z', '#f2c230')
    shape(pen, 'M44 34 C44 8 50 -4 58 -4 C66 -4 73 8 74 34 Z', '#fff4cf')
  }
  if (thing === 'balloon') {
    oval(pen, 84, 30, 15, 18, '#e2382f')
    oval(pen, 79, 23, 3.4, 5, '#ff8d85', 0.4)
  }
}

// ————————————————————————————————————————————————— them

const HAIR: Record<Person['style'], { back?: string; front: string }> = {
  part: {
    front:
      'M30 48 C27 28 36 19 52 19 C67 19 74 30 70 49 C68 43 67 38 63 35 C54 37 44 35 38 30 C36 36 33 41 30 48 Z',
  },
  short: {
    front: 'M31 45 C29 27 38 21 50 21 C62 21 71 27 69 45 C66 36 60 32 50 32 C40 32 34 36 31 45 Z',
  },
  bob: {
    back: 'M25 74 C22 34 32 17 50 17 C68 17 78 34 75 74 C70 79 30 79 25 74 Z',
    front: 'M30 50 C30 32 39 26 52 26 C62 27 70 34 70 50 C64 45 58 40 54 33 C48 41 38 44 30 50 Z',
  },
  bun: {
    back: 'M40 15 a10 9 0 1 0 20 0 a10 9 0 1 0 -20 0 Z',
    front: 'M30 48 C28 28 38 20 50 20 C62 20 72 28 70 48 C66 37 59 31 50 31 C41 31 34 37 30 48 Z',
  },
  curls: {
    back: 'M24 70 C14 58 16 40 24 34 C24 20 38 12 50 15 C62 12 76 20 76 34 C84 40 86 58 76 70 C70 80 30 80 24 70 Z',
    front: 'M30 47 C28 32 38 25 50 25 C62 25 72 32 70 47 C64 42 60 34 50 34 C40 34 36 42 30 47 Z',
  },
  tail: {
    back: 'M66 24 C88 22 90 50 80 72 C76 60 76 46 66 36 Z',
    front: 'M30 48 C28 28 38 19 50 19 C62 19 72 28 70 48 C67 38 60 31 48 30 C40 32 34 38 30 48 Z',
  },
}

const MOUTHS: Record<Mood, (pen: Pen, person: Person) => void> = {
  // The only one he has ever been asked for.
  grin: (pen) => {
    shape(
      pen,
      'M36.5 58 C44 60.5 56 60.5 63.5 58 C63 69 57 74 50 74 C43 74 37 69 36.5 58 Z',
      '#7c2630'
    )
    shape(
      pen,
      'M38 59 C45 61 55 61 62 59 C61.4 65 57 68.4 50 68.4 C43 68.4 38.6 65 38 59 Z',
      '#ffffff'
    )
  },
  rest: (pen, { shade }) => {
    line(pen, 'M43 65 H57', '#a4553f', 2)
    line(pen, 'M46 70.5 H54', shade, 1.4)
  },
  smile: (pen) => line(pen, 'M42 63.5 C46 67.5 54 67.5 58 63.5', '#a4553f', 2.2),
}

const drawPerson = (pen: Pen, person: Person, who: Who, mood: Mood, thing?: Thing) => {
  const { skin, shade, hair, top, collar } = person
  const { back, front } = HAIR[person.style]
  if (back) shape(pen, back, hair)
  shape(pen, 'M2 126 C4 98 20 92 38 87 H62 C80 92 96 98 98 126 Z', top)
  shape(pen, 'M41 66 H59 V88 C56 95 44 95 41 88 Z', shade)
  if (collar) shape(pen, 'M40 84 L50 99 L60 84 L68 90 L58 105 L50 99 L42 105 L32 90 Z', collar)
  oval(pen, 30.5, 52, 4.6, 6.4, shade)
  oval(pen, 69.5, 52, 4.6, 6.4, shade)
  shape(
    pen,
    'M31 44 C31 26 40 22 50 22 C60 22 69 26 69 44 C70 64 62 79 50 79 C38 79 30 64 31 44 Z',
    skin
  )
  shape(pen, front, hair)
  line(pen, 'M37.5 42 C40 39.6 43.5 39.6 46 41 M54 41 C56.5 39.6 60 39.6 62.5 42', hair, 2)
  // They crease up when he smiles for the camera, and not otherwise.
  oval(pen, 42, 48.5, 2.3, 2.7, '#231a18')
  oval(pen, 58, 48.5, 2.3, 2.7, '#231a18')
  oval(pen, 42.8, 47.6, 0.7, 0.7, '#ffffff')
  oval(pen, 58.8, 47.6, 0.7, 0.7, '#ffffff')
  line(pen, 'M50 50 C48.6 54 48.4 56 51 56.2', shade, 1.7)
  if (mood === 'grin')
    line(pen, 'M33.8 55.5 C34.6 58 34.8 60 34 62 M66.2 55.5 C65.4 58 65.2 60 66 62', shade, 1.5)
  if (who === 'him') oval(pen, 62.4, 55.4, 0.85, 0.85, '#8a4f35')
  MOUTHS[mood](pen, person)
  if (person.glasses) {
    pen.strokeStyle = '#4a3a5f'
    pen.lineWidth = 1.6
    for (const x of [41, 59]) {
      pen.beginPath()
      pen.arc(x, 49, 6.6, 0, 7)
      pen.stroke()
    }
    line(pen, 'M47.6 48 H52.4', '#4a3a5f', 1.6)
  }
  if (who === 'headset') {
    line(pen, 'M29 50 C27 8 73 8 71 50', '#2b2d35', 3)
    box(pen, 25, 45, 7, 14, '#2b2d35', 3)
    line(pen, 'M29 58 C31 70 38 71 43 70', '#2b2d35', 2)
  }
  if (who === 'hardhat') {
    shape(pen, 'M29 36 C29 14 40 9 50 9 C60 9 71 14 71 36 Z', '#ffd23e')
    box(pen, 24, 33, 52, 5, '#f0b915', 2)
    box(pen, 46, 8, 8, 25, '#f0b915', 2)
  }
  if (thing) holding(pen, person, thing)
}

/** Just the hands. Nobody has ever seen the rest of them. */
const drawHands = (pen: Pen) => {
  PLACES.office(pen)
  pen.fillStyle = 'rgb(255 255 255 / 0.35)'
  pen.fillRect(0, 0, 100, 125)
  shape(pen, 'M-4 96 L-4 62 L30 58 L34 82 Z', '#2b3f63')
  shape(pen, 'M28 59 L36 58 L39 81 L32 83 Z', '#ffffff')
  shape(pen, 'M104 92 L104 58 L70 56 L66 82 Z', '#5b5f6b')
  shape(pen, 'M72 57 L64 57 L61 81 L68 82 Z', '#ffffff')
  shape(pen, 'M63 58 C54 53 46 55 40 60 L37 72 C40 82 48 86 56 84 L63 80 Z', '#8a5a3c')
  shape(
    pen,
    'M37 59 C46 55 54 58 59 64 C62 68 59 72 55 70 L48 66 L56 77 C57 81 53 83 50 80 L44 73 L48 81 C48 85 44 86 41 82 L36 75 Z',
    '#f2b991'
  )
  line(pen, 'M51 70 L56 77 M46 73 L50 80', '#dc9a70', 1.3)
}

/** Everyone in the photo has just left the ground, and will not be coming back to it. */
const drawTeam = (pen: Pen) => {
  PLACES.park(pen)
  for (const [x, y, top, skin, size] of [
    [22, 62, '#2b4c7e', '#f2b991', 0.92],
    [78, 60, '#5b5f6b', '#8a5a3c', 0.92],
    [50, 50, '#a3323f', '#c98a5e', 1.12],
  ] as const) {
    pen.save()
    pen.translate(x, y)
    pen.scale(size, size)
    line(pen, 'M-5 18 L-15 32 M5 18 L16 30', '#23262f', 7)
    line(pen, 'M-6 0 L-19 -17 M6 0 L19 -17', top, 6)
    box(pen, -9, -5, 18, 25, top, 5)
    oval(pen, -20, -19, 3.4, 3.4, skin)
    oval(pen, 20, -19, 3.4, 3.4, skin)
    oval(pen, 0, -15, 8.4, 9.4, skin)
    shape(pen, 'M-9 -15 C-9 -27 9 -27 9 -15 C5 -20 -5 -20 -9 -15 Z', '#33211a')
    shape(pen, 'M-4.5 -13 H4.5 C4 -8 -4 -8 -4.5 -13 Z', '#ffffff')
    pen.restore()
  }
}

// ————————————————————————————————————————————————— the photographs themselves

const HELD: Partial<Record<Who, [Thing | undefined, Place]>> = {
  salad: ['salad', 'kitchen'],
  grandmother: ['laptop', 'kitchen'],
  pointing: [undefined, 'office'],
  headset: [undefined, 'office'],
  hardhat: [undefined, 'park'],
  couple: ['ball', 'beach'],
}

/**
 * Which photo, as text, so that it can be kept under it: `him`, `him/rest`, `shot/3`, `hands`,
 * `team`, or anybody else by name.
 */
export const drawPhoto = (pen: Pen, name: string) => {
  const [first, second] = name.split('/')
  if (first === 'hands') return drawHands(pen)
  if (first === 'team') return drawTeam(pen)
  if (first === 'shot') {
    const { thing, place } = SHOTS[Number(second) % SHOTS.length]
    PLACES[place](pen)
    behind(pen, thing)
    return drawPerson(pen, PEOPLE.him, 'him', 'grin', thing)
  }
  const who = first as Who
  const [thing, place] = HELD[who] ?? [undefined, 'studio']
  PLACES[place](pen)
  drawPerson(pen, PEOPLE[who], who, (second as Mood | undefined) ?? 'grin', thing)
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

/** What each thing in the shop is shaped like, and where on it he goes. */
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
    colour: '#e3a93b',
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
  { shape: 'M14 14 H86 V64 H64 V86 H14 Z', colour: '#c7855a', face: [44, 46, 50] },
  // A cake.
  {
    shape: 'M12 34 C12 26 88 26 88 34 V74 C88 84 12 84 12 74 Z',
    colour: '#f3b7c8',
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
    colour: '#c43c34',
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
  const [him, his] = paper(200, 250)
  his.scale(2, 2)
  drawPhoto(his, 'him')
  pen.save()
  pen.beginPath()
  if (index % GOODS.length === GOODS.length - 1) pen.rect(26, 16, 48, 68)
  else pen.ellipse(x, y, size / 2, size / 2, 0, 0, 7)
  pen.clip()
  const wide = size * 1.15
  pen.drawImage(him, x - wide / 2, y - wide * 0.5, wide, wide * TALL)
  pen.restore()
  if (index % GOODS.length === 4) {
    line(pen, 'M50 50 V26 M50 50 L66 58', '#17181d', 3)
    oval(pen, 50, 50, 3, 3, '#17181d')
  }
  const link = canvas.toDataURL()
  kept.set(key, link)
  return link
}

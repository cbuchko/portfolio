import type { Mood } from '../../game/types'
import { drawRaccoon, drawnAs, drawTail } from '../photos'
import type { Act } from './prowl'

/** Him, once he's bigger than everything else. He's behind the planet, with his paws round the front. */

export type Giant = {
  mood: Mood
  wears: 'crown' | 'tie' | 'scarf'
  /** How he's holding himself. */
  act: Act
  /** How tall he is, going by how far it is from the middle of the planet to the edge. */
  size: number
  /** How far up he's got, from 0, out of sight, to 1. */
  up: number
  /** Whether he's sitting on top of it, now that he's small enough. */
  sits: number
  /** How tight he's holding on, from 0 to 1. */
  grip: number
  /** How far through grabbing for the screen he is, or -1. */
  swipe: number
  /** How hard he's shaking. */
  shake: number
}

/** Where to put something, measured from the middle of the screen, where the top of it is 1. */
export type Put = {
  what: string
  x: number
  y: number
  wide: number
  tall: number
  turn: number
  flip: boolean
  front: boolean
  dim: number
  /** It's lit from the inside, so it's as bright as it is wherever it is. */
  glows?: boolean
}

const MOODS: Mood[] = ['smile', 'grin', 'cross', 'rest']
/** He's drawn in pieces, so they can all go different ways. These are all of them that he'll need. */
export const picturesOf = ({ wears, sits }: Giant) =>
  sits > 0.02
    ? ['tail', `body/${wears}/small`, `head/${wears}/cross/small`]
    : [
        ...['tail', 'eyes', 'pupils', 'grip', 'finger', `body/${wears}/big`],
        ...MOODS.map((mood) => `head/${wears}/${mood}/big`),
      ]

const SIZE = 1024
/** There's some room round the edge of him, for his crown and his tail. */
export const ROOM = { x: 4, y: 6, wide: 112, tall: 128 }

const kept = new Map<string, HTMLCanvasElement>()
/** All of his pictures, each drawn once. They're too much to draw while anything's moving. */
export const picture = (name: string, small = false) => {
  const before = kept.get(name)
  if (before) return before
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')!
  const [what, wears, mood, far] = name.split('/')
  const across = small ? SIZE / 2 : SIZE
  const paper = (wide: number, tall: number, units: number) => {
    canvas.width = Math.round((across * wide) / units)
    canvas.height = Math.round((across * tall) / units)
    pen.scale(across / units, across / units)
  }
  if (what === 'grip') {
    paper(100, 100, 200)
    drawGrip(pen)
  } else if (what === 'finger') {
    paper(FINGER.wide, FINGER.tall, 200)
    drawFinger(pen)
  } else if (what === 'paw') {
    paper(100, 200, 200)
    drawPaw(pen)
  } else if (what === 'eyes' || what === 'pupils') {
    paper(EYES.wide, EYES.tall, ROOM.tall)
    pen.translate(EYES.wide / 2, EYES.tall / 2)
    if (what === 'eyes') drawEyes(pen)
    else drawPupils(pen)
  } else {
    paper(ROOM.wide, ROOM.tall, ROOM.tall)
    pen.translate(ROOM.x, ROOM.y)
    const big = far === 'big' || mood === 'big'
    drawnAs({ level: 5, sly: 1 }, () => {
      if (what === 'tail') return drawTail(pen)
      const only = what === 'head' ? 'head' : 'body'
      const pose = { wears: wears as Giant['wears'], only, blank: big } as const
      drawRaccoon(pen, only === 'head' ? { ...pose, mood: mood as Mood } : pose)
    })
    if (big || what === 'tail') fromBelow(pen, what === 'head')
  }
  // What he had on before isn't wanted again until he's got it back.
  if (kept.size > 18) kept.delete([...kept.keys()].find((key) => key.startsWith('head'))!)
  kept.set(name, canvas)
  return canvas
}

/**
 * The only light there is comes off the planet, so it gets him under the chin, and the top of him's
 * nearly gone. It's a trick that works with a torch as well.
 */
const fromBelow = (pen: CanvasRenderingContext2D, head: boolean) => {
  pen.globalCompositeOperation = 'source-atop'
  const dark = pen.createLinearGradient(0, -6, 0, head ? 84 : 122)
  dark.addColorStop(0, `rgb(14 6 26 / ${head ? 0.32 : 0.25})`)
  dark.addColorStop(head ? 0.52 : 0.5, `rgb(24 8 34 / ${head ? 0.42 : 0.4})`)
  dark.addColorStop(0.8, 'rgb(70 16 20 / 0.12)')
  dark.addColorStop(1, 'rgb(255 112 38 / 0.34)')
  pen.fillStyle = dark
  pen.fillRect(-ROOM.x, -ROOM.y, ROOM.wide, ROOM.tall)
  pen.globalCompositeOperation = 'source-over'
}

/** Where they go on his head, and how much room they need for the glow. */
const EYES = { x: 50, y: 54.5, wide: 72, tall: 36 }
const APART = 17
/** One of them, from the inside corner round to the outside one, which is higher. */
const EYE =
  'M-7.6 3.4 C-4 -2.4 2.4 -5.6 8 -5.4 C8.2 0.6 4.6 6.6 -1 6.8 C-4.4 6.8 -6.6 5.4 -7.6 3.4 Z'
const eachEye = (pen: CanvasRenderingContext2D, draw: () => void) => {
  for (const side of [-1, 1]) {
    pen.save()
    pen.translate(side * APART, 0)
    pen.scale(side, 1)
    draw()
    pen.restore()
  }
}
const drawEyes = (pen: CanvasRenderingContext2D) =>
  eachEye(pen, () => {
    const glow = pen.createRadialGradient(0, 0.5, 2, 0, 0.5, 17)
    glow.addColorStop(0, 'rgb(255 132 30 / 0.75)')
    glow.addColorStop(0.45, 'rgb(255 84 20 / 0.24)')
    glow.addColorStop(1, 'rgb(255 60 10 / 0)')
    pen.fillStyle = glow
    pen.fillRect(-18, -18, 36, 36)
    const fire = pen.createRadialGradient(0, 1.5, 0.5, 0, 1, 9)
    fire.addColorStop(0, '#fff8c4')
    fire.addColorStop(0.5, '#ffd23f')
    fire.addColorStop(1, '#ff7a1a')
    pen.fillStyle = fire
    pen.fill(new Path2D(EYE))
  })
const drawPupils = (pen: CanvasRenderingContext2D) =>
  eachEye(pen, () => {
    pen.fillStyle = '#1a0710'
    pen.fill(new Path2D('M0 -3.8 C1.9 -1 1.9 3.4 0 6 C-1.9 3.4 -1.9 -1 0 -3.8 Z'))
  })

/** One arm, reaching up from the bottom. It's 100 across and 200 tall. */
const drawPaw = (pen: CanvasRenderingContext2D) => {
  const fill = (path: string, colour: string | CanvasGradient) => {
    pen.fillStyle = colour
    pen.fill(new Path2D(path))
  }
  const arm = pen.createLinearGradient(20, 0, 82, 0)
  arm.addColorStop(0, '#6d6470')
  arm.addColorStop(0.45, '#a89ea3')
  arm.addColorStop(1, '#5f5763')
  fill('M27 78 C22 120 14 160 6 202 H94 C86 160 78 120 73 78 Z', arm)
  // Tufts, where the arm turns into the paw.
  pen.strokeStyle = '#8b8088'
  pen.lineCap = 'round'
  for (let hair = 0; hair < 150; hair++) {
    const y = 84 + ((hair * 37) % 114)
    const half = 24 + (y - 78) * 0.17
    const x = 50 + (((hair * 61) % 100) / 50 - 1) * half
    pen.globalAlpha = 0.25 + ((hair * 13) % 10) / 22
    pen.lineWidth = 0.7
    pen.beginPath()
    pen.moveTo(x, y)
    pen.quadraticCurveTo(x + (x - 50) * 0.06, y + 5, x + (x - 50) * 0.16, y + 10)
    pen.stroke()
  }
  pen.globalAlpha = 1
  const dark = pen.createLinearGradient(0, 18, 0, 104)
  dark.addColorStop(0, '#5a4d5c')
  dark.addColorStop(1, '#2f2734')
  // Claws first, so that they come out from under.
  for (const [x, y, turn] of [
    [17, 34, -0.34],
    [37, 15, -0.12],
    [61, 14, 0.1],
    [82, 31, 0.32],
  ]) {
    pen.save()
    pen.translate(x, y)
    pen.rotate(turn)
    fill('M-5 6 C-5 -5 -2 -12 1 -15 C4 -11 6 -4 5 6 Z', '#efe6d4')
    fill('M1 -15 C4 -11 6 -4 5 6 H1.5 Z', '#c9bca2')
    pen.fillStyle = dark
    pen.beginPath()
    pen.ellipse(0, 17, 10.5, 17, 0, 0, 7)
    pen.fill()
    pen.restore()
  }
  fill('M14 52 C14 40 86 38 88 52 C93 78 80 104 50 104 C20 104 8 78 14 52 Z', dark)
  for (const [x, y, wide, tall] of [
    [50, 74, 19, 14],
    [21, 48, 6.5, 8],
    [39, 36, 6.8, 8.5],
    [61, 36, 6.8, 8.5],
    [79, 47, 6.5, 8],
  ]) {
    pen.fillStyle = '#84727f'
    pen.beginPath()
    pen.ellipse(x, y, wide, tall, 0, 0, 7)
    pen.fill()
    pen.fillStyle = 'rgb(255 255 255 / 0.1)'
    pen.beginPath()
    pen.ellipse(x - wide * 0.2, y - tall * 0.3, wide * 0.6, tall * 0.4, 0, 0, 7)
    pen.fill()
  }
}

/** One finger, hanging down, from the knuckle. */
const FINGER = { wide: 30, tall: 66 }
/** Where the knuckles are on the back of the paw, how far round each of them is, and how long. */
const KNUCKLES = [
  [16, 40, 0.24, 0.9],
  [38, 48, 0.07, 1.04],
  [61, 48, -0.07, 1.04],
  [83, 40, -0.24, 0.9],
] as const
const furOf = (pen: CanvasRenderingContext2D, from: number, to: number) => {
  const fur = pen.createLinearGradient(0, from, 0, to)
  fur.addColorStop(0, '#6d6071')
  fur.addColorStop(0.45, '#463b4b')
  fur.addColorStop(1, '#2a2230')
  return fur
}
const drawFinger = (pen: CanvasRenderingContext2D) => {
  pen.translate(FINGER.wide / 2, 8)
  // The claw first, so that it comes out from under.
  pen.fillStyle = '#f1e8d6'
  pen.fill(new Path2D('M-5.6 25 C-5.4 38 -2.4 48 1 55 C4.6 46 6.4 36 5.6 25 Z'))
  pen.fillStyle = '#c4b492'
  pen.fill(new Path2D('M1 55 C4.6 46 6.4 36 5.6 25 H2 Z'))
  pen.fillStyle = furOf(pen, -40, 40)
  pen.beginPath()
  pen.ellipse(0, 11, 12.5, 22, 0, 0, 7)
  pen.fill()
}

/** The back of a paw. The fingers go underneath, on their own. It's 100 each way. */
const drawGrip = (pen: CanvasRenderingContext2D) => {
  const fur = furOf(pen, 0, 100)
  pen.fillStyle = fur
  pen.fill(
    new Path2D(
      'M4 44 C2 18 20 4 50 4 C80 4 98 18 96 44 C96 56 84 60 74 54 C66 62 56 62 50 55 C44 62 34 62 26 54 C16 60 4 56 4 44 Z'
    )
  )
  // The gaps between them, and what light there is along the top.
  pen.lineCap = 'round'
  pen.lineWidth = 2.6
  pen.strokeStyle = 'rgb(18 12 24 / 0.55)'
  for (const x of [27, 50, 73]) pen.stroke(new Path2D(`M${x} 40 V52`))
  pen.lineWidth = 0.8
  pen.strokeStyle = '#a598a6'
  for (let hair = 0; hair < 120; hair++) {
    const x = 9 + ((hair * 37) % 83)
    const y = 14 + ((hair * 23) % 38) + Math.abs(x - 50) * 0.18
    pen.globalAlpha = 0.16 + ((hair * 13) % 10) / 30
    pen.stroke(new Path2D(`M${x} ${y} q${(x - 50) * 0.03} 5 ${(x - 50) * 0.05} 10`))
  }
  pen.globalAlpha = 1
}

const ease = (part: number) => part * part * (3 - 2 * part)

/**
 * Where all of him goes. `middle` is the middle of the planet and `edge` is how far it is from there
 * to the edge of it. Everything behind the planet comes first.
 */
export const place = (
  giant: Giant,
  middle: { x: number; y: number },
  edge: number,
  aspect: number,
  now: number
): Put[] => {
  const { size, up, sits, grip, swipe, shake, act, wears, mood } = giant
  const all: Put[] = []
  const tall = edge * size
  const big = sits < 0.02
  const breath = Math.sin(now * 1.3)
  const jog = (rate: number) => Math.sin(now * rate) * shake * edge * 0.035
  if (up > 0.001) {
    // Behind it, what's below his middle is hidden, and he comes up from there.
    // His chin's always just clear of the rooftops, however big he is.
    const behind =
      middle.y +
      edge * 1.1 -
      tall * (0.3 + act.sink) -
      // Going along the edge of it, he has to go down with it as well.
      edge * 0.24 * act.x * act.x -
      (1 - ease(up)) * (tall * 0.72 + edge * 0.1)
    const on = middle.y + edge * 0.955
    const foot = behind + (on - behind) * ease(sits)
    const at = { x: middle.x + act.x * edge + jog(61), y: foot + tall / 2 + jog(53) }
    const unit = tall / ROOM.tall
    const front = sits > 0.5
    /** Somewhere on him, as he was drawn, and where that is when he's standing there. */
    const spot = (x: number, y: number) => ({
      x: (x + ROOM.x - ROOM.wide / 2) * unit,
      y: (ROOM.tall / 2 - y - ROOM.y) * unit,
    })
    const middleOfHim = spot(ROOM.wide / 2 - ROOM.x, ROOM.tall / 2 - ROOM.y)
    /** A piece of him, that's `size` as big as it was, and turned round somewhere that doesn't move. */
    const piece = (
      what: string,
      box: { x: number; y: number; wide: number; tall: number },
      round: { x: number; y: number },
      turn: number,
      grown: number,
      off: { x: number; y: number },
      high = 1
    ) => {
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      const [x, y] = [(box.x - round.x) * grown, (box.y - round.y) * grown]
      all.push({
        what,
        x: at.x + round.x + x * c - y * s + off.x,
        y: at.y + round.y + x * s + y * c + off.y,
        wide: box.wide * unit * grown,
        tall: box.tall * unit * grown * high,
        turn,
        flip: false,
        front,
        dim: 1,
        glows: what === 'eyes' || what === 'pupils',
      })
    }
    const whole = { ...middleOfHim, ...{ wide: ROOM.wide, tall: ROOM.tall } }
    const none = { x: 0, y: 0 }
    const far = big ? 'big' : 'small'
    // It never stops, and it gets quicker when he's about to do something.
    const swish = Math.sin(now * 1.9) * 0.16 + Math.sin(now * 0.83) * 0.1 + act.loom * 0.12
    piece('tail', whole, spot(60, 106), swish - act.tilt * 0.4, big ? 1.25 : 1, none)
    piece(`body/${wears}/${far}`, whole, spot(50, 114), act.tilt * -0.12, 1 + breath * 0.008, none)
    const neck = spot(50, 79)
    const tip = act.tilt + Math.sin(now * 0.7) * 0.014 * (1 - sits) + jog(41) * 0.2
    const grown = 1 + act.loom * 0.42
    const off = {
      x: act.lookX * unit * 1.6,
      y: (act.nod * tall + breath * unit * 0.7) * (1 - sits) + act.loom * unit * 3,
    }
    piece(`head/${wears}/${mood}/${far}`, whole, neck, tip, grown, off)
    if (big) {
      const { x, y, wide, tall: deep } = EYES
      piece('eyes', { ...spot(x, y), wide, tall: deep }, neck, tip, grown, off, act.open)
      const seen = spot(x + act.lookX * 2.7, y + 0.3 - act.lookY * 0.9)
      piece('pupils', { ...seen, wide, tall: deep }, neck, tip, grown, off, act.open * 0.94)
    }
  }
  if (grip > 0.001 && up > 0.6)
    for (const side of [-1, 1]) {
      // He's got hold of it by the edge. When he lets go, they come up and off.
      const held = ease(Math.min(1, grip)) * ease(Math.min(1, (up - 0.6) / 0.4))
      const angle = side * (0.86 + Math.sin(now * 1.3 + side) * 0.01) + act.x * 0.32
      const reach = edge * (0.99 + (1 - held) * 0.5 + Math.max(0, act.raise) * 0.42)
      const paw = edge * 0.5
      const turn = -angle * 0.9 - side * act.raise * 0.5
      const [x, y] = [
        middle.x + Math.sin(angle) * reach + jog(59) * 0.5,
        middle.y + Math.cos(angle) * reach,
      ]
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      KNUCKLES.forEach(([across, down, lean, long], index) => {
        // One after another, from the outside in, and then a wait.
        const beat = (now * 1.5 + (side < 0 ? 0.5 : 0) - index * 0.11) % 1
        const lift = act.drum * Math.max(0, Math.sin(Math.min(1, beat / 0.3) * Math.PI)) * 0.5
        const bent = side * lean + (1 - held) * 0.1
        const length = (paw * FINGER.tall * long * (1 - lift * 0.55)) / 100
        const [px, py] = [((across - 50) / 100) * paw * side, ((50 - down) / 100) * paw]
        const drop = length * 0.38
        const [fx, fy] = [px + Math.sin(bent) * drop, py - Math.cos(bent) * drop + lift * paw * 0.1]
        all.push({
          what: 'finger',
          x: x + fx * c - fy * s,
          y: y + fx * s + fy * c,
          wide: (paw * FINGER.wide) / 100,
          tall: length,
          turn: turn + bent,
          flip: side < 0,
          front: true,
          dim: held,
        })
      })
      all.push({
        what: 'grip',
        x,
        y,
        wide: paw,
        tall: paw,
        turn,
        flip: side < 0,
        front: true,
        dim: held,
      })
    }
  if (swipe >= 0) {
    // Back, and further back, and then all of it at once.
    const back = ease(Math.min(1, swipe / 0.62))
    const grab = Math.max(0, (swipe - 0.62) / 0.38) ** 2
    const paw = 0.95 + back * 0.35 + grab * 1.5
    all.push({
      what: 'paw',
      x:
        aspect * (0.95 - back * 0.12 - grab * 0.95) +
        Math.sin(now * 38) * 0.008 * back * (1 - grab),
      y: -1.25 + back * 1.05 - grab * 0.35,
      wide: paw,
      tall: paw * 2,
      turn: 0.5 - back * 0.62 + grab * 0.9,
      flip: true,
      front: true,
      dim: 1,
    })
  }
  return all
}

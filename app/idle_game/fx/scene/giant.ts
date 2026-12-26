import type { Mood } from '../../game/types'
import { drawPortrait } from '../photos'

/** Him, once he's bigger than everything else. He's behind the planet, with his paws round the front. */

export type Giant = {
  mood: Mood
  wears: 'crown' | 'tie' | 'scarf'
  /** How far gone he is, from 0 to 1. */
  sly: number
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
  /** How dark it is behind, so that he looks as far off as he is. */
  near: number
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
}

export const pictureOf = ({ mood, wears, sly }: Giant) => `him/${mood}/${wears}/${sly.toFixed(1)}`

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
  const [what, mood, wears, sly] = name.split('/')
  const across = small ? SIZE / 2 : SIZE
  if (what === 'grip') {
    canvas.width = canvas.height = across / 2
    pen.scale(across / 200, across / 200)
    drawGrip(pen)
  } else if (what === 'paw') {
    canvas.width = across / 2
    canvas.height = across
    pen.scale(across / 200, across / 200)
    drawPaw(pen)
  } else {
    canvas.width = Math.round((across * ROOM.wide) / ROOM.tall)
    canvas.height = across
    pen.scale(across / ROOM.tall, across / ROOM.tall)
    pen.translate(ROOM.x, ROOM.y)
    drawPortrait(
      pen,
      { mood: mood as Mood, wears: wears as Giant['wears'] },
      { level: 5, sly: Number(sly) },
      true
    )
  }
  // He's only ever got the last few of these on him.
  if (kept.size > 9) kept.delete([...kept.keys()].find((key) => key.startsWith('him'))!)
  kept.set(name, canvas)
  return canvas
}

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

/** The back of a paw, with the fingers hanging down over the edge of something. It's 100 each way. */
const drawGrip = (pen: CanvasRenderingContext2D) => {
  const fur = pen.createLinearGradient(0, 0, 0, 100)
  fur.addColorStop(0, '#7b6f7e')
  fur.addColorStop(0.45, '#4b404f')
  fur.addColorStop(1, '#2c2531')
  const fingers = [
    [16, 58, 0.24, 25],
    [38, 66, 0.07, 30],
    [61, 66, -0.07, 30],
    [83, 58, -0.24, 25],
  ]
  for (const [x, y, turn, long] of fingers) {
    pen.save()
    pen.translate(x, y - 18)
    pen.rotate(turn)
    // The claw first, so that it comes out from under.
    pen.fillStyle = '#f1e8d6'
    pen.fill(
      new Path2D(
        `M-5.4 ${long - 4} C-5 ${long + 7} -2 ${long + 15} 1 ${long + 19} C4 ${long + 12} 6 ${long + 4} 5.4 ${long - 4} Z`
      )
    )
    pen.fillStyle = '#cbbd9f'
    pen.fill(new Path2D(`M1 ${long + 19} C4 ${long + 12} 6 ${long + 4} 5.4 ${long - 4} H2 Z`))
    pen.fillStyle = fur
    pen.beginPath()
    pen.ellipse(0, long / 2 - 4, 12.5, long / 2 + 8, 0, 0, 7)
    pen.fill()
    pen.restore()
  }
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
  for (const x of [27, 50, 73])
    pen.stroke(new Path2D(`M${x} 44 Q${x + (50 - x) * 0.06} 56 ${x + (50 - x) * 0.02} 66`))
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
  const { size, up, sits, grip, swipe, shake, near } = giant
  const all: Put[] = []
  const tall = edge * size
  const breath = Math.sin(now * 1.3) * 0.008
  const jog = (rate: number) => Math.sin(now * rate) * shake * edge * 0.035
  if (up > 0.001) {
    // Behind it, what's below his middle is hidden, and he comes up from there.
    // His chin's always just clear of the rooftops, however big he is.
    const behind = middle.y + edge * 1.1 - tall * 0.3 - (1 - ease(up)) * (tall * 0.72 + edge * 0.1)
    const on = middle.y + edge * 0.955
    const foot = behind + (on - behind) * ease(sits)
    const high = tall * (1 + breath + Math.abs(jog(47)) * 0.3)
    all.push({
      what: pictureOf(giant),
      x: middle.x + jog(61),
      y: foot + high / 2 + jog(53),
      wide: (tall * ROOM.wide) / ROOM.tall,
      tall: high,
      turn: Math.sin(now * 0.7) * 0.012 * (1 - sits) + jog(41) * 0.2,
      flip: false,
      front: sits > 0.5,
      dim: near,
    })
  }
  if (grip > 0.001 && up > 0.6)
    for (const side of [-1, 1]) {
      // He's got hold of it by the edge. When he lets go, they come up and off.
      const held = ease(Math.min(1, grip)) * ease(Math.min(1, (up - 0.6) / 0.4))
      const angle = side * (0.86 + Math.sin(now * 1.3 + side) * 0.01)
      const reach = edge * (0.99 + (1 - held) * 0.5)
      const paw = edge * 0.5
      all.push({
        what: 'grip',
        x: middle.x + Math.sin(angle) * reach + jog(59) * 0.5,
        y: middle.y + Math.cos(angle) * reach,
        wide: paw,
        tall: paw,
        turn: -angle * 0.9,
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

import type { Mood } from '../../game/types'
import {
  drawFinger,
  drawGrip,
  drawMist,
  drawNightBody,
  drawNightCrown,
  drawNightEyes,
  drawNightHead,
  drawNightTail,
  drawPaw,
  drawShade,
  FINGER,
  NIGHT_BODY as BODY,
  NIGHT_EYES as EYES,
} from '../night'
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
  /** How far he's got from the one in all the photographs to the one that isn't, from 0 to 1. */
  turned: number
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
/**
 * He's drawn in pieces, so they can all go different ways. These are all of them that he'll need.
 * Once he's let go of it he's only the raccoon that he always was.
 */
export const picturesOf = ({ wears, sits, turned }: Giant) =>
  sits > 0.02
    ? ['tail', `body/${wears}`, `head/${wears}/cross`]
    : [
        ...(turned < GONE ? ['tail', `body/${wears}`, `head/${wears}/smile`] : []),
        ...['mist', 'shade', 'tail/night', 'eyes', 'crown', 'grip', 'finger'],
        `body/night/${wears}`,
        ...MOODS.map((mood) => `head/night/${mood}`),
      ]

/** When there's nothing left to see of who he was, when the rest of him's there, and then his eyes. */
const GONE = 0.74
const COMES = [0.4, 0.72] as const
const WAKES = 0.8
/** Every so often, all at once, there's more of him than there was. */
export const LURCHES = [0.2, 0.42, 0.62] as const
const LEAST = 0.6
export const lurch = (turned: number) =>
  LURCHES.reduce(
    (sum, at) => sum + ((1 - LEAST) / LURCHES.length) * ease(clamp((turned - at) / 0.055)),
    LEAST
  )

const SIZE = 1024
/** There's some room round the edge of him, for his crown and his tail. */
export const ROOM = { x: 4, y: 6, wide: 112, tall: 128 }

const ease = (part: number) => part * part * (3 - 2 * part)
const clamp = (part: number) => Math.max(0, Math.min(1, part))
const kept = new Map<string, HTMLCanvasElement>()
/** All of his pictures, each drawn once. They're too much to draw while anything's moving. */
export const picture = (name: string, small = false) => {
  const before = kept.get(name)
  if (before) return before
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')!
  const [what, wears, mood] = name.split('/')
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
  } else if (what === 'mist' || what === 'shade') {
    paper(20, 20, 100)
    pen.scale(0.2, 0.2)
    if (what === 'mist') drawMist(pen)
    else drawShade(pen)
  } else if (what === 'eyes') {
    paper(EYES.wide, EYES.tall, ROOM.tall)
    pen.translate(EYES.wide / 2, EYES.tall / 2)
    drawNightEyes(pen)
  } else if (what === 'body' && wears === 'night') {
    paper(BODY.wide, BODY.tall, ROOM.tall)
    pen.translate(BODY.x, BODY.y)
    drawNightBody(pen, mood === 'tie')
  } else {
    paper(ROOM.wide, ROOM.tall, ROOM.tall)
    pen.translate(ROOM.x, ROOM.y)
    if (what === 'crown') drawNightCrown(pen)
    else if (wears === 'night') {
      if (what === 'tail') drawNightTail(pen)
      else drawNightHead(pen, mood as Mood)
    } else
      drawnAs({ level: 5, sly: 1 }, () => {
        if (what === 'tail') return drawTail(pen)
        const pose = { wears: wears as Giant['wears'], only: what as 'head' | 'body' }
        drawRaccoon(pen, what === 'head' ? { ...pose, mood: mood as Mood } : pose)
      })
  }
  // What he had on before isn't wanted again until he's got it back.
  if (kept.size > 22) kept.delete([...kept.keys()].find((key) => key.startsWith('head'))!)
  kept.set(name, canvas)
  return canvas
}

/** Where the knuckles are on the back of the paw, how far round each of them is, and how long. */
const KNUCKLES = [
  [16, 40, 0.24, 0.9],
  [38, 48, 0.07, 1.04],
  [61, 48, -0.07, 1.04],
  [83, 40, -0.24, 0.9],
] as const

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
  const { size, up, sits, grip, swipe, shake, act, wears, mood, turned } = giant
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
    if (big) {
      // The mist's there before he is, and what light there was goes when he does it.
      const come = ease(up)
      const dark = Math.max(0.3, Math.min(1, (size - 0.8) / 1.2)) * (0.15 + 0.85 * turned)
      const wide = tall * 1.9
      const rest = { turn: 0, flip: false, glows: true }
      const mist = { x: at.x, y: at.y + tall * 0.12, wide, tall: wide }
      all.push({ what: 'mist', ...mist, ...rest, front: false, dim: come * (0.4 + 0.6 * dark) })
      all.push({
        what: 'shade',
        x: middle.x + act.x * edge * 0.6,
        y: middle.y + edge * (1.02 - act.loom * 0.12),
        wide: edge * 2.3,
        tall: edge * 1.5,
        ...rest,
        front: true,
        dim: come * dark * (0.62 + act.loom * 0.38),
      })
    }
    const middleOfHim = spot(ROOM.wide / 2 - ROOM.x, ROOM.tall / 2 - ROOM.y)
    /** A piece of him, that's `size` as big as it was, and turned round somewhere that doesn't move. */
    const piece = (
      what: string,
      box: { x: number; y: number; wide: number; tall: number },
      round: { x: number; y: number },
      turn: number,
      grown: number,
      off: { x: number; y: number },
      high = 1,
      seen = 1,
      glows = big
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
        dim: seen,
        // The dark's already on him.
        glows,
      })
    }
    const whole = { ...middleOfHim, ...{ wide: ROOM.wide, tall: ROOM.tall } }
    const none = { x: 0, y: 0 }
    // It never stops, and it gets quicker when he's about to do something.
    const swish = Math.sin(now * 1.9) * 0.16 + Math.sin(now * 0.83) * 0.1 + act.loom * 0.12
    // What light there was on him goes first, and then he's drawn over in the dark.
    const was = !big || turned < GONE
    const light = big ? 1 - 0.97 * clamp((turned - 0.06) / 0.44) : 1
    const is = big ? ease(clamp((turned - COMES[0]) / (COMES[1] - COMES[0]))) : 0
    const wags = swish - act.tilt * 0.4
    if (was) piece('tail', whole, spot(60, 106), wags, 1, none, 1, light, false)
    if (is) piece('tail/night', whole, spot(60, 106), wags, 1.25, none, 1, is)
    // You can see him breathing. It's mostly his back.
    const heave = 1 + breath * (big ? 0.016 : 0.008) + act.loom * (big ? 0.1 : 0)
    const back = spot(50, 114)
    const bends = act.tilt * -0.12
    if (was) piece(`body/${wears}`, whole, back, bends, heave, none, 1, light, false)
    if (is) {
      const all = { ...spot(BODY.wide / 2 - BODY.x, BODY.tall / 2 - BODY.y), wide: BODY.wide }
      piece(`body/night/${wears}`, { ...all, tall: BODY.tall }, back, bends, heave, none, 1, is)
    }
    const neck = spot(50, 79)
    const tip = act.tilt + Math.sin(now * 0.7) * 0.014 * (1 - sits) + jog(41) * 0.2
    const grown = 1 + act.loom * 0.42
    const off = {
      x: act.lookX * unit * 1.6,
      y: (act.nod * tall + breath * unit * 0.7) * (1 - sits) + act.loom * unit * 3,
    }
    if (was) {
      const face = big ? 'smile' : mood
      piece(`head/${wears}/${face}`, whole, neck, tip, grown, off, 1, light, false)
    }
    if (is) {
      piece(`head/night/${mood}`, whole, neck, tip, grown, off, 1, is)
      // It never quite sits straight, and it goes a bit further than he does.
      if (wears === 'crown')
        piece('crown', whole, neck, tip + act.tilt * 0.05 + breath * 0.004, grown, off, 1, is)
      // They're the last to come on, and they come on all at once.
      const lit = clamp((turned - WAKES) / 0.03)
      if (lit) {
        const { x, y, wide, tall: deep } = EYES
        const seen = spot(x + act.lookX * 1.5, y - act.lookY * 0.8)
        const flare = 1 + 0.5 * (1 - ease(clamp((turned - WAKES) / 0.16)))
        piece(
          'eyes',
          { ...seen, wide: wide * flare, tall: deep * flare },
          neck,
          tip,
          grown,
          off,
          act.open,
          lit
        )
      }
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

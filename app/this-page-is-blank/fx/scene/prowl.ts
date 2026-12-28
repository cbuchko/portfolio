import type { Sort } from '../../game/types'

/**
 * What he does with himself, once he's behind the planet and there's nobody left to be nice to. He
 * never keeps still. He watches the pointer, and he drums his claws, and he goes down behind the edge
 * of it and comes up somewhere else.
 */

/** How he's holding himself. Lengths are in planets, from the middle to the edge. */
export type Act = {
  /** How far to one side he's gone, and how much of him's come up, where 0 is all of him. */
  x: number
  sink: number
  /** His head: how far forward it's come, which way it's tipped, and how low he's holding it. */
  loom: number
  tilt: number
  nod: number
  /** Where he's looking, from -1 to 1 each way, and how wide his eyes are. */
  lookX: number
  lookY: number
  open: number
  /** How hard he's drumming, and how far up both paws are before they come down. */
  drum: number
  raise: number
  /** How far he's turned the planet, in radians. */
  twist: number
}
export type Doing = {
  phase: 'rising' | 'on' | 'beaten'
  time: number
  /** How far he's got with not being who he was. */
  turned: number
  sort: Sort | null
  /** How far through that he is. */
  part: number
  /** Which way he's pulling, when he's got hold of all of it. */
  pull: number
  reeling: boolean
  /** How much of it's been put right, from 0 to 1. The more there is, the less he can sit still. */
  worry: number
  /** Where the pointer is, from -1 to 1 each way. */
  x: number
  y: number
}
export type Face = 'smile' | 'grin' | 'cross' | 'rest'

const STILL: Act = {
  x: 0,
  sink: 0,
  loom: 0,
  tilt: 0,
  nod: 0,
  lookX: 0,
  lookY: 0,
  open: 1,
  drum: 0,
  raise: 0,
  twist: 0,
}

const smooth = (from: number, to: number, at: number) => {
  const part = Math.max(0, Math.min(1, (at - from) / (to - from)))
  return part * part * (3 - 2 * part)
}
/** Up, and then there for a bit, and then back. */
const held = (at: number, up: number, down: number) => smooth(0, up, at) * (1 - smooth(down, 1, at))

type Move = {
  lasts: number
  face: Face
  /** How he is, this far through it. */
  how: (part: number, side: number) => Partial<Act>
}
const MOVES: Record<string, Move> = {
  // Waiting, and making sure they know he's waiting.
  drum: {
    lasts: 4.6,
    face: 'smile',
    how: (part, side) => ({ x: side * 0.12, tilt: side * -0.07, drum: held(part, 0.12, 0.85) }),
  },
  // Right down until it's only his eyes, all the way along, and up again on the other side.
  prowl: {
    lasts: 7.4,
    face: 'grin',
    how: (part, side) => ({
      x: side * (0.1 + 0.62 * (1 - 2 * smooth(0.28, 0.72, part))) * held(part, 0.2, 0.86),
      sink: 0.24 * smooth(0, 0.24, part) * (1 - smooth(0.78, 0.86, part)),
      loom: 0.5 * smooth(0.79, 0.88, part) * (1 - smooth(0.92, 1, part)),
      tilt: side * 0.1 * Math.sin(part * 21) * held(part, 0.2, 0.8),
      open: 1.12,
    }),
  },
  // As near as he can get.
  loom: {
    lasts: 5.2,
    face: 'grin',
    how: (part, side) => ({
      loom: held(part, 0.34, 0.8),
      nod: -0.05 * held(part, 0.3, 0.8),
      tilt: side * 0.16 * held(part, 0.55, 0.82),
      open: 1 - 0.3 * held(part, 0.3, 0.8),
    }),
  },
  // He's only looking. His head goes over a lot further than it should.
  tip: {
    lasts: 4.8,
    face: 'smile',
    how: (part, side) => ({
      tilt: side * 0.5 * held(part, 0.6, 0.86),
      x: side * -0.14 * held(part, 0.5, 0.86),
      open: 1 + 0.25 * held(part, 0.6, 0.86),
      drum: smooth(0.5, 0.6, part) * (1 - smooth(0.8, 0.9, part)) * 0.6,
    }),
  },
  // It's his, so he can turn it round if he wants.
  turn: {
    lasts: 6,
    face: 'smile',
    how: (part, side) => ({
      twist: side * 0.17 * Math.sin(smooth(0, 1, part) * Math.PI * 2),
      x: side * 0.2 * Math.sin(smooth(0, 1, part) * Math.PI * 2),
      tilt: side * -0.12 * held(part, 0.3, 0.8),
    }),
  },
  slam: {
    lasts: 3.4,
    face: 'cross',
    how: (part) => ({
      raise: smooth(0, 0.42, part) * (1 - smooth(0.5, 0.54, part)),
      nod:
        0.09 * held(part, 0.4, 0.5) - 0.07 * smooth(0.5, 0.56, part) * (1 - smooth(0.7, 1, part)),
      loom: 0.35 * smooth(0.48, 0.56, part) * (1 - smooth(0.75, 1, part)),
    }),
  },
}
const LANDS = 0.53
const ORDER = ['drum', 'loom', 'prowl', 'tip', 'slam', 'turn']

/** What he's like while he's up to something in particular. */
const UP_TO: Record<Sort, (at: Doing, now: number) => [Face, Partial<Act>]> = {
  // His mouth's going the whole time.
  rant: (_, now) => {
    const shout = Math.abs(Math.sin(now * 5.4))
    return [
      shout > 0.36 ? 'cross' : 'grin',
      {
        loom: 0.42 + 0.3 * shout,
        tilt: 0.13 * Math.sin(now * 2.3),
        nod: 0.03 * shout,
        x: 0.16 * Math.sin(now * 1.7),
        open: 1.15,
      },
    ]
  },
  // He's looking at what he's about to have.
  swipe: ({ part }) => [
    'grin',
    { x: -0.18 * smooth(0, 0.6, part), tilt: -0.16, lookX: 0.6, lookY: -1, loom: 0.35 * part },
  ],
  windows: (_, now) => [
    'grin',
    { nod: 0.035 * Math.sin(now * 9), tilt: 0.09 * Math.sin(now * 3.1), drum: 1, open: 1.1 },
  ],
  shove: ({ pull }) => [
    'cross',
    { x: 0.34 * pull, tilt: -0.24 * pull, nod: -0.05, loom: 0.2, open: 0.75 },
  ],
  size: (_, now) => ['cross', { loom: 0.25, nod: 0.02 * Math.sin(now * 14), open: 1.3 }],
}

export const makeProwl = () => {
  const now: Act = { ...STILL }
  const speed: Act = { ...STILL, open: 0 }
  let move = ''
  let time = 0
  let side = 1
  let clock = 0
  let blink = 3
  let order: string[] = []

  const next = () => {
    // He starts by drumming, so that he's been seen before he goes anywhere.
    if (!order.length)
      order = move
        ? [...ORDER].sort(() => Math.random() - 0.5).filter((one) => one !== move)
        : ORDER
    ;[move, ...order] = order
    time = 0
    side = Math.random() < 0.5 ? -1 : 1
  }

  /** `calm` is for anybody who'd rather nothing moved much. Says when his paws have come down. */
  const step = (dt: number, doing: Doing, calm: boolean) => {
    clock += dt
    let face: Face = 'smile'
    let to: Partial<Act> = {}
    let slams = false
    const { phase, worry } = doing
    if (phase === 'beaten') {
      // It's all gone out of him, but he's still who he is.
      face = 'rest'
      const tired = Math.sin(clock * 0.6)
      to = {
        sink: 0.13 + 0.01 * tired,
        nod: -0.07,
        tilt: 0.12 + 0.03 * tired,
        open: 0.6,
        lookY: 0.7,
      }
      move = ''
      order = []
    } else if (phase === 'rising') {
      // Up he comes, and then a good look at whoever it is.
      const { time: at, turned } = doing
      const near = smooth(7.5, 8.2, at) * (1 - smooth(13.6, 15.4, at))
      const roars = at < 9.6
      face = near > 0.2 ? (roars ? 'cross' : 'grin') : 'smile'
      // In between he's folded up small, and none of him's staying where it's put.
      const bent = smooth(0.02, 0.2, turned) * (1 - smooth(0.76, 0.96, turned))
      to = {
        loom: near * (roars ? 1 : 0.7),
        nod: -0.04 * near - 0.12 * bent,
        sink: 0.1 * bent,
        tilt: 0.1 * near + bent * (0.3 * Math.sin(at * 7.3) + 0.14 * Math.sin(at * 17)),
        x: bent * 0.05 * Math.sin(at * 11),
      }
    } else if (doing.reeling) {
      face = 'rest'
      to = { nod: -0.1, tilt: 0.2 * Math.sin(clock * 1.9), sink: 0.1, open: 0.45, lookY: 1 }
      move = ''
      order = []
    } else if (doing.sort) {
      ;[face, to] = UP_TO[doing.sort](doing, clock)
      time = Infinity
    } else {
      const before = time / (MOVES[move]?.lasts ?? 1)
      time += dt * (1 + worry * 0.45)
      if (!move || before >= 1) next()
      const { lasts, how, face: its } = MOVES[move]
      const part = Math.min(1, time / lasts)
      to = how(part, side)
      face = (to.loom ?? 0) > 0.12 || its !== 'grin' || move === 'loom' ? its : 'smile'
      slams = move === 'slam' && before < LANDS && part >= LANDS
    }
    blink -= dt
    if (blink < -0.13) blink = 1.6 + Math.random() * 3.4
    const goal: Act = { ...STILL, lookX: doing.x, lookY: doing.y, ...to }
    // His head goes round after whatever he's looking at.
    goal.x += goal.lookX * 0.05
    goal.tilt -= goal.lookX * 0.05
    if (calm) Object.assign(goal, { ...STILL, lookX: goal.lookX, lookY: goal.lookY })
    for (const key in now) {
      const one = key as keyof Act
      // Paws and eyes are quick, and there's a lot of the rest of him to get going.
      const keen = one === 'raise' ? 26 : one.startsWith('look') || one === 'open' ? 13 : 7
      // In small enough steps that a slow frame can't throw him off the screen.
      for (let left = Math.min(dt, 0.1); left > 0; left -= 0.02) {
        const some = Math.min(left, 0.02)
        speed[one] += ((goal[one] - now[one]) * keen * keen - 2 * keen * speed[one]) * some
        now[one] += speed[one] * some
      }
    }
    return {
      face,
      slams,
      act: blink < 0 ? { ...now, open: 0.08 } : { ...now },
    }
  }
  return { step }
}

import { GLASS, LAMP, MATTE, METAL, PRINT, SCREEN, Shape, WINDOWS } from './shapes'

/**
 * One of everything there is in the world, in the round. They're all built standing on the ground at
 * nought, looking towards the camera, and about as big as they are next to a house, which is 2 high.
 */

const WOOD = '#8a5f3a'
const DARK_WOOD = '#5b3d27'
const IRON = '#3f434d'
const STEEL = '#8d93a0'
const STONE = '#cfc6b4'
const PALE = '#ece4d4'
const RED = '#c0392f'
const GOLD = '#e2a93b'
const DEEP_GOLD = '#a8731c'
const GLOW = '#ffcf7a'
const LEAF = '#4f7a3c'
const DARK_LEAF = '#2f5a37'
const RUBBER = '#22232a'
const FUR = '#a39a9c'
const MASK = '#3d3540'

const tents = (s: Shape) => {
  for (const [x, z, colour] of [
    [-4.2, 1.2, RED],
    [-5.6, -0.6, '#d59b3a'],
    [-3.4, -1.7, '#3f6f8f'],
  ] as const) {
    s.tube(x, -0.6, z, 0.85, 0.85, 1.6, PALE, MATTE, 12)
    s.tube(x, 1, z, 1.1, 0, 1.2, colour, MATTE, 12)
    s.ball(x, 2.25, z, 0.09, 0.09, 0.09, GOLD, METAL, 6)
  }
}

/** Him, sitting down, 4 high. As a statue he's all the one metal, with the dark bits darker. */
const raccoon = (
  s: Shape,
  fur: string,
  mask: string,
  belly: string,
  made: number,
  eye = '#fff'
) => {
  s.ball(0, 1.05, 0, 0.95, 1.1, 0.82, fur, made, 20)
  s.ball(0, 0.98, 0.28, 0.66, 0.85, 0.62, belly, made, 16)
  for (const side of [-1, 1]) {
    s.ball(side * 0.52, 0.2, 0.62, 0.32, 0.2, 0.44, mask, made, 10)
    s.pole([side * 0.78, 1.55, 0.2], [side * 0.3, 1.08, 0.84], 0.2, fur, made, 8, 0.15)
    s.ball(side * 0.25, 1.05, 0.88, 0.17, 0.15, 0.15, mask, made, 10)
    // His ears, and the insides of them.
    s.put(side * 0.72, 3.42, -0.05, { roll: -side * 0.42 }, () => {
      s.ball(0, 0, 0, 0.32, 0.44, 0.17, mask, made, 12)
      s.ball(0, -0.02, 0.1, 0.19, 0.3, 0.1, belly, made, 10)
    })
    s.put(side * 0.42, 2.72, 0.76, { roll: side * 0.34, tilt: -0.05 }, () =>
      s.ball(0, 0, 0, 0.45, 0.28, 0.24, mask, made, 14)
    )
    s.ball(side * 0.38, 2.75, 0.97, 0.12, 0.14, 0.09, eye, made === METAL ? METAL : LAMP, 10)
    // The fluff at the sides of his face.
    s.put(side * 0.95, 2.5, 0.05, { roll: -side * 1.15 }, () =>
      s.tube(0, 0, 0, 0.34, 0, 0.62, fur, made, 8)
    )
  }
  s.ball(0, 2.75, 0, 1.12, 0.9, 0.86, fur, made, 22)
  s.ball(0, 3.12, 0.6, 0.14, 0.42, 0.3, mask, made, 10)
  s.ball(0, 2.42, 0.78, 0.42, 0.32, 0.42, belly, made, 14)
  s.ball(0, 2.52, 1.17, 0.15, 0.11, 0.1, mask, made, 10)
  // The tail, with rings round it, curling up behind.
  for (let at = 0; at < 9; at++) {
    const turn = at / 8
    s.ball(
      0.75 + Math.sin(turn * 2.4) * 0.95,
      0.35 + turn * 1.75,
      -0.55 + Math.sin(turn * 3) * 0.1,
      0.36 - Math.abs(turn - 0.45) * 0.2,
      0.24,
      0.34 - Math.abs(turn - 0.45) * 0.2,
      at % 2 ? mask : fur,
      made,
      10
    )
  }
}

/** One piece of metal, bent round, with its points cut out of the top of it. */
const crown = (s: Shape, y: number, r: number) => {
  const many = 8
  const parts = many * 4
  const wall = r * 0.07
  const spot = (at: number, wide: number, h: number): [number, number, number] => {
    const turn = (at / parts) * Math.PI * 2
    return [Math.sin(turn) * wide, y + h, Math.cos(turn) * wide]
  }
  // It opens out as it goes up.
  const out = (h: number) => r * 0.92 + h * 0.16
  const top = (at: number) => r * (0.5 + 0.62 * (1 - Math.abs((at % 4) - 2) / 2) ** 1.25)
  for (let at = 0; at < parts; at++) {
    const [low, high] = [top(at), top(at + 1)]
    const [a, b] = [spot(at, out(0), 0), spot(at + 1, out(0), 0)]
    const [c, d] = [spot(at + 1, out(high), high), spot(at, out(low), low)]
    const [e, f] = [spot(at + 1, out(high) - wall, high), spot(at, out(low) - wall, low)]
    const [g, h] = [spot(at, out(0) - wall, 0), spot(at + 1, out(0) - wall, 0)]
    s.face([a, b, c, d], GOLD, METAL)
    s.face([h, g, f, e], DEEP_GOLD, METAL)
    s.face([d, c, e, f], GOLD, METAL)
  }
  // The rims, top and bottom of the band.
  s.tube(0, y - r * 0.02, 0, r * 0.98, r * 0.99, r * 0.1, GOLD, METAL, parts)
  s.tube(0, y + r * 0.34, 0, r * 1.02, r * 1.03, r * 0.07, GOLD, METAL, parts)
  for (let at = 0; at < many; at++) {
    const [x, tip, z] = spot(at * 4 + 2, out(r * 1.12) - wall / 2, r * 1.14)
    s.ball(x, tip, z, r * 0.09, r * 0.09, r * 0.09, GOLD, METAL, 8)
    const [gx, gy, gz] = spot(at * 4 + 2, out(r * 0.2), r * 0.21)
    s.ball(gx, gy, gz, r * 0.09, r * 0.1, r * 0.09, at % 2 ? '#2f6f9f' : RED, METAL, 8)
  }
}

const columns = (s: Shape, wide: number, y: number, z: number, h: number, many: number) => {
  for (let at = 0; at < many; at++) {
    const x = (at / (many - 1) - 0.5) * wide
    s.tube(x, y, z, 0.2, 0.16, h, PALE, MATTE, 10)
    s.box(x, y + h - 0.1, z, 0.46, 0.16, 0.46, PALE)
  }
}
const steps = (s: Shape, w: number, d: number, z: number, many = 3) => {
  for (let at = 0; at < many; at++)
    s.box(0, at * 0.16 - 0.5, z - at * 0.22, w - at * 0.3, 0.66, d - at * 0.3, STONE)
}
const flag = (s: Shape, x: number, y: number, z: number, h: number) => {
  s.pole([x, y, z], [x, y + h, z], 0.05, STEEL)
  s.ball(x, y + h, z, 0.1, 0.1, 0.1, GOLD, METAL, 6)
  s.sign(x + 0.72, y + h - 1.05, z, 1.35, 0.95, PRINT, RED)
}
/** Iron holding something up, criss-crossed all the way. */
const lattice = (s: Shape, h: number, wide: number, top: number, rows: number, colour: string) => {
  const at = (row: number, sx: number, sz: number): [number, number, number] => {
    const half = (wide + ((top - wide) * row) / rows) / 2
    return [sx * half, (h * row) / rows, sz * half]
  }
  const round = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ]
  for (let side = 0; side < 4; side++) {
    const [a, b] = [round[side], round[(side + 1) % 4]]
    s.pole(at(0, a[0], a[1]), at(rows, a[0], a[1]), wide * 0.035 + 0.03, colour, MATTE, 4)
    for (let row = 0; row < rows; row++) {
      const thin = wide * 0.016 + 0.02
      s.pole(at(row, a[0], a[1]), at(row + 1, b[0], b[1]), thin, colour, MATTE, 3)
      s.pole(at(row, b[0], b[1]), at(row + 1, a[0], a[1]), thin, colour, MATTE, 3)
    }
  }
}

const house =
  (wall: string, roof: string, long = 1) =>
  (s: Shape) => {
    s.box(0, -0.6, 0, 1.7 * long, 1.75, 1.35, wall, WINDOWS)
    s.roof(0, 1.15, 0, 1.95 * long, 0.95, 1.7, roof)
    s.box(-0.45 * long, 1.35, -0.2, 0.26, 0.85, 0.26, '#8d5b48')
    s.box(0.35 * long, 0, 0.69, 0.32, 0.62, 0.05, DARK_WOOD)
  }
const tower = (wall: string, made: number, crowned: boolean) => (s: Shape) => {
  s.box(0, -0.8, 0, 2, 5.6, 2, wall, made)
  s.box(0, 4.8, 0, 1.5, 2.6, 1.5, wall, made)
  s.box(0, 7.4, 0, 1, 0.5, 1, IRON)
  if (crowned) s.sign(0, 7.9, 0, 1.7, 1.7, SCREEN)
  else s.pole([0.2, 7.9, 0], [0.2, 9.4, 0], 0.04, IRON)
}
const car = (paint: string) => (s: Shape) => {
  s.box(0, 0.14, 0, 0.5, 0.26, 1.1, paint, METAL)
  s.box(0, 0.4, -0.06, 0.42, 0.22, 0.56, '#26313d', METAL, 0.8, paint)
  for (const side of [-1, 1]) {
    s.box(side * 0.23, 0.02, 0.34, 0.08, 0.2, 0.22, RUBBER)
    s.box(side * 0.23, 0.02, -0.34, 0.08, 0.2, 0.22, RUBBER)
    s.box(side * 0.16, 0.24, 0.56, 0.1, 0.07, 0.02, '#fff0c0', LAMP)
    s.box(side * 0.16, 0.24, -0.56, 0.1, 0.07, 0.02, '#ff3a24', LAMP)
  }
}
const person =
  (coat: string, holds = '') =>
  (s: Shape) => {
    s.tube(0, 0, 0, 0.13, 0.09, 0.44, coat, MATTE, 6)
    s.ball(0, 0.54, 0, 0.1, 0.11, 0.1, '#d9a888', MATTE, 6)
    if (!holds) return
    s.pole([0.14, 0.2, 0.08], [0.14, 1.05, 0.08], 0.02, WOOD, MATTE, 3)
    s.box(0.14, 0.86, 0.08, 0.6, 0.42, 0.03, holds)
  }

export const MODELS = {
  // ——————————————————————————————————————————————— what was there before he was
  cottage: house('#e8dcc2', '#a3553a'),
  terrace: house('#d8c3a5', '#6f5548', 1.35),
  cabin: house('#c9d2cf', '#55606e'),
  farm(s) {
    s.box(0, -0.6, 0, 2.8, 2.2, 2, '#a5402f')
    s.roof(0, 1.6, 0, 3.05, 1.2, 2.35, '#4d4144')
    s.box(0, 0, 1.01, 0.95, 1.2, 0.04, PALE)
    s.tube(2.1, -0.5, -0.4, 0.6, 0.6, 3.1, '#bfc3c4', METAL)
    s.ball(2.1, 2.6, -0.4, 0.6, 0.45, 0.6, '#9aa0a3', METAL, 12)
  },
  church(s) {
    s.box(0, -0.6, 0, 1.7, 2.3, 3, STONE, WINDOWS)
    s.put(0, 1.7, 0, { yaw: Math.PI / 2 }, () => s.roof(0, 0, 0, 3.2, 1.2, 2, '#5d5560'))
    s.box(0, -0.6, 1.9, 1.15, 4.5, 1.15, STONE)
    s.tube(0, 3.9, 1.9, 0.85, 0, 2.2, '#5d5560', MATTE, 4)
    s.tube(0, 3, 2.49, 0.34, 0.34, 0.02, PALE, MATTE, 14)
    s.put(0, 3, 2.49, { tilt: Math.PI / 2 }, () => s.tube(0, 0, 0, 0.36, 0.36, 0.05, GLOW, LAMP))
  },
  bakery(s) {
    s.box(0, -0.6, 0, 2.2, 2.4, 1.7, '#e9b98a', WINDOWS)
    s.box(0, 1.8, 0, 2.35, 0.2, 1.85, PALE)
    s.box(0, 1.02, 1.05, 2.1, 0.1, 0.5, RED)
    s.put(0, 2.6, 0.1, { roll: 0.24 }, () => {
      s.ball(0, 0, 0, 0.95, 0.36, 0.36, '#c98a3f', MATTE, 14)
      for (const x of [-0.45, 0, 0.45]) s.ball(x, 0.3, 0.05, 0.08, 0.08, 0.26, '#8f5a22')
    })
  },
  mill(s) {
    s.tube(0, -0.6, 0, 1.15, 0.72, 4.4, PALE, MATTE, 14)
    s.ball(0, 3.8, 0, 0.82, 0.7, 0.82, '#7a4a3a', MATTE, 14, 0.45)
    s.pole([0, 3.7, 0.5], [0, 3.7, 1.05], 0.1, DARK_WOOD)
    s.box(0, 0, 1.02, 0.45, 0.9, 0.1, DARK_WOOD)
  },
  sails(s) {
    for (let at = 0; at < 4; at++)
      s.put(0, 0, 0, { roll: (at * Math.PI) / 2 }, () => {
        s.box(0, 0, 0, 0.09, 2.7, 0.06, DARK_WOOD)
        s.box(0.26, 0.55, -0.02, 0.5, 2.05, 0.03, '#efe7d6')
      })
  },
  pine(s) {
    s.tube(0, -0.4, 0, 0.12, 0.1, 0.9, DARK_WOOD, MATTE, 5)
    s.tube(0, 0.35, 0, 0.66, 0.2, 0.85, DARK_LEAF, MATTE, 7)
    s.tube(0, 0.95, 0, 0.5, 0.12, 0.75, '#38663d', MATTE, 7)
    s.tube(0, 1.5, 0, 0.34, 0, 0.8, '#437345', MATTE, 7)
  },
  oak(s) {
    s.tube(0, -0.4, 0, 0.14, 0.1, 1.1, WOOD, MATTE, 5)
    s.ball(0, 1.25, 0, 0.66, 0.62, 0.62, LEAF, MATTE, 8)
    s.ball(0.32, 1.02, 0.2, 0.42, 0.38, 0.42, '#5f8a45', MATTE, 7)
    s.ball(-0.3, 1.1, -0.14, 0.44, 0.42, 0.4, '#446f36', MATTE, 7)
  },
  stump(s) {
    s.tube(0, -0.3, 0, 0.2, 0.17, 0.5, WOOD, MATTE, 7)
    s.tube(0, 0.2, 0, 0.17, 0.17, 0.02, '#d8b184', MATTE, 7)
  },
  sheep(s) {
    s.ball(0, 0.3, 0, 0.18, 0.17, 0.26, '#f0ebe0', MATTE, 8)
    s.ball(0, 0.38, 0.27, 0.08, 0.09, 0.1, RUBBER, MATTE, 6)
    for (const x of [-0.08, 0.08])
      for (const z of [-0.12, 0.12]) s.box(x, 0, z, 0.04, 0.2, 0.04, RUBBER)
  },
  duck(s) {
    s.ball(0, 0.1, 0, 0.13, 0.12, 0.22, '#f4f0e4', MATTE, 8)
    s.ball(0, 0.3, 0.14, 0.08, 0.09, 0.09, '#3f7a58', MATTE, 6)
    s.box(0, 0.26, 0.25, 0.06, 0.03, 0.08, '#e79a35')
  },
  boat(s) {
    s.put(0, 0.05, 0, {}, () => {
      s.box(0, 0, 0, 0.7, 0.35, 1.9, WOOD, MATTE, 1.25)
      s.pole([0, 0.3, 0.1], [0, 2.6, 0.1], 0.04, DARK_WOOD)
      s.face(
        [
          [0, 0.55, 0.05],
          [0, 0.55, -1],
          [0, 2.45, 0.05],
        ],
        PALE
      )
      s.face(
        [
          [0, 0.55, -1],
          [0, 0.55, 0.05],
          [0, 2.45, 0.05],
        ],
        PALE
      )
    })
  },
  red: car('#c23b30'),
  blue: car('#3a6ea5'),
  cream: car('#e6dcc4'),
  black: car('#1d1e24'),
  green_coat: person('#4d6b57'),
  red_coat: person('#a8483c'),
  blue_coat: person('#3f5877'),
  cross: person('#4a3f3a', '#e8d9b8'),

  /** Somebody who's come about something. The sign's big enough to see from the other end of town. */
  marcher(s) {
    s.tube(0, 0, 0, 0.14, 0.09, 0.46, '#c2872e', MATTE, 6)
    s.ball(0, 0.56, 0, 0.1, 0.11, 0.1, '#d9a888', MATTE, 6)
    s.pole([0.13, 0.2, 0.08], [0.13, 1.1, 0.08], 0.025, WOOD, MATTE, 3)
    s.box(0.13, 0.9, 0.08, 0.72, 0.5, 0.04, '#fffaf0')
    s.box(0.13, 1.2, 0.105, 0.54, 0.08, 0.01, '#c2221c')
    s.box(0.13, 1.04, 0.105, 0.38, 0.08, 0.01, '#c2221c')
  },

  // ——————————————————————————————————————————————— the big screen
  /** The frame's put round the website, so this is only what's holding it up. */
  legs(s) {
    for (const x of [-4.4, 4.4])
      s.put(x, -0.8, -0.9, {}, () => lattice(s, 8.2, 1.7, 1.2, 5, '#4a4350'))
    s.pole([-4.4, 1.2, -0.9], [4.4, 6.6, -0.9], 0.07, '#4a4350')
    s.pole([4.4, 1.2, -0.9], [-4.4, 6.6, -0.9], 0.07, '#4a4350')
    s.box(0, 6.7, -0.7, 12, 0.22, 1.5, '#38323c')
  },
  /** Round the outside of the page, which is the bit in the middle. 10 across and 10 tall. */
  frame(s) {
    const [edge, deep] = [0.34, 0.7]
    s.box(0, 5, -0.4, 10 + edge * 2, edge, deep, '#2b2730', METAL)
    s.box(0, -5 - edge, -0.4, 10 + edge * 2, edge, deep, '#2b2730', METAL)
    for (const x of [-5 - edge / 2, 5 + edge / 2])
      s.box(x, -5, -0.4, edge, 10, deep, '#2b2730', METAL)
    s.box(0, -5, -0.62, 10, 10, 0.4, '#1d1a22')
  },
  /** What there is on the back of it, now that people go round there. */
  badge(s) {
    const flat = (x: number, y: number, w: number, h: number, out: number, colour: string) =>
      s.ball(x, y, -0.86 - out, w, h, 0.12, colour, METAL, 22)
    for (const y of [-3.4, 3.4]) s.box(0, y - 0.12, -0.92, 9.6, 0.24, 0.16, '#4a4350')
    for (const x of [-4, 4]) s.box(x, -4.6, -0.92, 0.24, 9.2, 0.16, '#4a4350')
    for (const side of [-1, 1]) {
      flat(side * 1.72, 1.75, 0.82, 1.05, 0, DEEP_GOLD)
      flat(side * 1.72, 1.65, 0.46, 0.66, 0.08, '#f0c766')
    }
    flat(0, 0, 2.7, 2.1, 0.05, GOLD)
    for (const side of [-1, 1]) {
      flat(side * 1.12, 0.12, 0.98, 0.66, 0.14, '#2b2730')
      flat(side * 1.02, 0.2, 0.27, 0.32, 0.24, '#fff3c9')
    }
    flat(0, -0.78, 1.05, 0.72, 0.15, '#f0c766')
    flat(0, -0.5, 0.36, 0.25, 0.27, '#2b2730')
  },
  page(s) {
    s.face(
      [
        [-5, -5, 0],
        [5, -5, 0],
        [5, 5, 0],
        [-5, 5, 0],
      ],
      '#ffffff',
      SCREEN
    )
  },
  crown(s) {
    crown(s, 0, 2.1)
  },
  spotlight(s) {
    s.pole([0, 0, -0.1], [0, 0.55, 1], 0.05, IRON)
    s.put(0, 0.55, 1.05, { tilt: -0.9 }, () => {
      s.tube(0, -0.1, 0, 0.1, 0.24, 0.34, IRON, MATTE, 8)
      s.tube(0, 0.2, 0, 0.2, 0.2, 0.06, GLOW, LAMP, 8)
    })
  },
  banner(s) {
    s.box(0, 0, 0, 1.7, 0.12, 0.16, GOLD, METAL)
    s.sign(0, -4.6, 0.02, 1.5, 4.6, PRINT, RED)
  },

  // ——————————————————————————————————————————————— and everything he's put up since
  hall(s) {
    steps(s, 5.4, 1.4, 1.9)
    s.box(0, -0.8, 0, 4.8, 3.6, 2.6, PALE, WINDOWS)
    columns(s, 3, 0, 1.5, 2.5, 5)
    s.box(0, 2.5, 1.45, 3.7, 0.3, 0.8, STONE)
    s.put(0, 2.8, 1.2, {}, () => s.roof(0, 0, 0, 3.7, 0.95, 1.4, STONE))
    s.box(0, 2.8, -0.1, 1.5, 1.5, 1.5, PALE)
    s.put(0, 3.6, 0.66, { tilt: Math.PI / 2 }, () => s.tube(0, 0, 0, 0.46, 0.46, 0.06, GLOW, LAMP))
    s.ball(0, 4.3, -0.1, 0.8, 0.95, 0.8, '#4f8f83', METAL, 16, 0.5)
    flag(s, 0, 5.1, -0.1, 1.9)
  },
  /** The front of a statue is towards the camera, and there's a good deal of front. */
  statue(s) {
    s.box(0, -0.8, 0, 2.7, 1.3, 2.5, '#8d8a86')
    s.box(0, 0.5, 0, 2.2, 0.8, 2, STONE)
    s.sign(0, 0.62, 1.02, 0.9, 0.55, PRINT)
    s.put(0, 1.3, 0, { size: 1.05 }, () =>
      raccoon(s, '#a5a29d', '#77736f', '#bdbab4', MATTE, '#d8d5cf')
    )
  },
  golden(s) {
    s.box(0, -0.8, 0, 2.7, 1.3, 2.5, STONE)
    s.box(0, 0.5, 0, 2.2, 0.8, 2, PALE)
    s.sign(0, 0.62, 1.02, 0.9, 0.55, PRINT)
    s.put(0, 1.3, 0, { size: 1.05 }, () => raccoon(s, GOLD, DEEP_GOLD, '#f0c766', METAL, '#fff3c9'))
  },
  bank(s) {
    steps(s, 4.6, 1.4, 1.7)
    s.box(0, -0.8, 0, 4, 3.3, 2.6, STONE)
    columns(s, 3.3, 0, 1.55, 2.3, 6)
    s.put(0, 2.4, 1.1, {}, () => s.roof(0, 0, 0, 4.4, 1, 1.9, PALE))
    s.ball(0, 2.45, -0.4, 1.25, 1.35, 1.25, GOLD, METAL, 20, 0.5)
    s.put(0, 2.52, 2.02, {}, () => s.ball(0, 0.3, 0, 0.26, 0.26, 0.06, GOLD, METAL, 12))
  },
  coins(s) {
    const heaps = [
      [0, 0, 9],
      [0.8, 0.2, 6],
      [-0.7, 0.35, 7],
      [0.3, 0.85, 4],
      [-0.35, -0.6, 5],
    ]
    for (const [x, z, many] of heaps)
      for (let at = -2; at < many; at++)
        s.tube(x + Math.sin(at * 9) * 0.04, at * 0.17, z, 0.36, 0.36, 0.14, GOLD, METAL, 12)
  },
  campus(s) {
    s.box(0, -0.8, 0, 7, 1, 5, '#b9bec6')
    s.box(-1.7, 0.2, -0.6, 1.9, 9, 1.9, '#5f8fae', GLASS)
    s.box(0.4, 0.2, -0.9, 1.7, 6.2, 1.7, '#6aa0b8', GLASS)
    s.box(2.2, 0.2, 0.1, 1.6, 4.2, 1.6, '#5f8fae', GLASS)
    s.sign(-1.7, 9.4, -0.6, 2.2, 2.2, SCREEN)
    s.ball(0.6, 0.2, 1.4, 1.1, 0.9, 1.1, '#8fc0cf', GLASS, 16, 0.5)
  },
  envelopes(s) {
    for (let at = 0; at < 7; at++)
      s.put(Math.sin(at * 4) * 0.12, at * 0.34 - 0.2, 0, { yaw: Math.sin(at * 7) * 0.24 }, () => {
        s.box(0, 0, 0, 2.2, 0.3, 1.5, '#b98a52')
        s.face(
          [
            [-1.05, 0.31, -0.72],
            [0, 0.31, 0.15],
            [1.05, 0.31, -0.72],
          ].reverse() as [number, number, number][],
          '#94693a'
        )
        s.tube(0, 0.3, 0.1, 0.17, 0.17, 0.05, RED, MATTE, 10)
      })
  },
  island(s) {
    s.ball(0, -0.5, 0, 5.2, 1.3, 4.2, '#e6cf98', MATTE, 24, 0.5)
    s.ball(-0.6, 0.2, -0.5, 3.3, 1.1, 2.6, '#6d9a4c', MATTE, 18, 0.5)
    s.box(-0.3, 0.9, -0.6, 1.7, 6.2, 1.5, '#e9e4da', GLASS)
    s.box(-0.3, 7.1, -0.6, 2, 0.24, 1.8, PALE)
    s.sign(-0.3, 7.3, -0.2, 1.8, 1.8, SCREEN)
    for (const [x, z, lean] of [
      [2.5, 0.9, 0.25],
      [3.2, -0.4, 0.4],
      [-3.1, 1.1, -0.35],
      [-2.4, 1.9, -0.12],
    ])
      s.put(x, 0.4, z, { roll: -lean }, () => {
        s.tube(0, 0, 0, 0.13, 0.08, 2.4, WOOD, MATTE, 6)
        for (let leaf = 0; leaf < 6; leaf++)
          s.put(0, 2.4, 0, { yaw: leaf * 1.05, tilt: 1.75 }, () =>
            s.tube(0, 0, 0, 0.2, 0.02, 1.15, '#4f8f45', MATTE, 4)
          )
      })
    s.box(3.6, 0, 1.9, 0.5, 0.14, 2.6, WOOD)
  },
  sale(s) {
    s.pole([0, -0.5, 0], [0, 2.1, 0], 0.07, DARK_WOOD)
    s.sign(0, 1, 0.08, 1.9, 1.25, PRINT, PALE)
  },
  factory(s) {
    s.box(0, -0.8, 0, 7, 3, 4, '#a08878', WINDOWS)
    for (let at = 0; at < 4; at++) {
      const x = -2.6 + at * 1.75
      s.face(
        [
          [x - 0.87, 2.2, 2],
          [x + 0.87, 2.2, 2],
          [x + 0.87, 3.4, 2],
        ],
        '#8a7466'
      )
      s.face(
        [
          [x - 0.87, 2.2, -2],
          [x - 0.87, 2.2, 2],
          [x + 0.87, 3.4, 2],
          [x + 0.87, 3.4, -2],
        ],
        '#5c5257'
      )
      s.face(
        [
          [x + 0.87, 2.2, 2],
          [x + 0.87, 2.2, -2],
          [x + 0.87, 3.4, -2],
          [x + 0.87, 3.4, 2],
        ],
        GLOW,
        LAMP
      )
    }
    for (const [x, h] of [
      [-2.4, 7.4],
      [-0.9, 6.4],
      [0.6, 8],
    ]) {
      s.tube(x, 1.8, -2.6, 0.5, 0.36, h - 1.8, '#9d5a48', MATTE, 12)
      s.tube(x, h - 0.7, -2.6, 0.41, 0.4, 0.4, PALE, MATTE, 12)
    }
    s.sign(1.9, 0.2, 2.02, 1.7, 1.7, SCREEN)
  },
  crates(s) {
    const tones = [RED, '#3f6f8f', '#d59b3a', '#5a7d56']
    for (let at = 0; at < 9; at++)
      s.box(
        ((at % 3) - 1) * 1.2,
        Math.floor(at / 6) * 0.95 - 0.1,
        (Math.floor(at / 3) % 2) * 1.1,
        1.1,
        0.92,
        1,
        tones[(at * 3) % 4]
      )
  },
  ship(s) {
    s.box(0, 0, 0, 1.9, 1, 6.2, '#8c2f2a', MATTE, 1.12)
    s.box(0, 1, -2.2, 1.6, 1.5, 1.1, PALE, WINDOWS)
    s.tube(0, 2.5, -2.2, 0.3, 0.26, 0.7, RED, MATTE, 10)
    const tones = ['#3f6f8f', '#d59b3a', '#5a7d56', RED]
    for (let at = 0; at < 10; at++)
      s.box(
        at % 2 ? 0.45 : -0.45,
        1 + Math.floor(at / 6) * 0.62,
        -0.9 + (at % 5) * 0.86,
        0.82,
        0.58,
        0.8,
        tones[(at * 7) % 4]
      )
  },
  derrick(s) {
    lattice(s, 8, 3, 0.7, 6, IRON)
    s.box(0, 8, 0, 1.1, 0.35, 1.1, '#6d5136')
    s.box(0, -0.6, 0, 3.6, 0.8, 3.6, '#4d4a4e')
    s.pole([0, 0, 0], [0, 8, 0], 0.09, STEEL)
    s.ball(0, 8.7, 0, 0.16, 0.16, 0.16, '#ff4a30', LAMP, 8)
  },
  jack(s) {
    s.box(0, -0.5, 0, 2.6, 0.62, 0.9, '#55525a')
    for (const z of [-0.26, 0.26]) {
      s.pole([-0.5, 0.1, z], [0, 1.75, z * 0.5], 0.07, RED)
      s.pole([0.5, 0.1, z], [0, 1.75, z * 0.5], 0.07, RED)
    }
    s.box(1.02, 0.1, 0, 0.55, 0.7, 0.62, IRON)
    s.pole([-1.25, 0, 0], [-1.25, 1.1, 0], 0.05, STEEL)
  },
  /** The part that nods. */
  nod(s) {
    s.box(0, -0.1, 0, 2.6, 0.22, 0.24, RED)
    s.box(-1.35, -0.42, 0, 0.3, 0.72, 0.3, RED)
    s.box(1.22, -0.35, 0, 0.42, 0.62, 0.42, '#2d2f36')
  },
  /** One letter off the hill. */
  letter(s) {
    s.sign(0, 0.5, 0, 3.4, 4.6, SCREEN)
    s.pole([-1, -0.8, -0.1], [-1, 4.2, -0.1], 0.07, IRON)
    s.pole([1, -0.8, -0.1], [1, 4.2, -0.1], 0.07, IRON)
    s.pole([-1, -0.8, -1.6], [-1, 3, -0.1], 0.06, IRON)
    s.pole([1, -0.8, -1.6], [1, 3, -0.1], 0.06, IRON)
  },
  lobster(s) {
    s.box(0, -0.8, 0, 4, 2.7, 2.6, '#dbe4e2', WINDOWS)
    s.box(0, 1.9, 0, 4.3, 0.24, 2.9, '#2f5f73')
    const shell = '#d2432f'
    s.put(0, 2.5, 0, { size: 1.1 }, () => {
      s.ball(0, 0.25, 0.25, 0.62, 0.45, 0.85, shell, METAL, 14)
      for (let at = 0; at < 4; at++)
        s.ball(0, 0.22 + at * 0.12, -0.6 - at * 0.32, 0.5 - at * 0.08, 0.34, 0.28, shell, METAL, 12)
      s.ball(0, 0.75, -1.85, 0.62, 0.1, 0.36, shell, METAL, 10)
      for (const side of [-1, 1]) {
        s.pole([side * 0.45, 0.35, 0.7], [side * 1.35, 0.95, 1], 0.13, shell, METAL, 6)
        s.ball(side * 1.55, 1.35, 1.05, 0.34, 0.55, 0.24, shell, METAL, 12)
        s.put(side * 1.28, 1.25, 1.05, { roll: side * 0.5 }, () =>
          s.ball(0, 0, 0, 0.16, 0.42, 0.17, shell, METAL, 10)
        )
        s.pole([side * 0.18, 0.6, 1], [side * 0.8, 1.9, 1.5], 0.03, shell, METAL, 4)
        s.ball(side * 0.24, 0.66, 0.96, 0.09, 0.09, 0.09, RUBBER, METAL, 8)
        for (let leg = 0; leg < 3; leg++)
          s.pole(
            [side * 0.5, 0.2, 0.3 - leg * 0.35],
            [side * 1.15, -0.25, 0.35 - leg * 0.5],
            0.05,
            shell,
            METAL,
            4
          )
      }
    })
  },
  mast(s) {
    lattice(s, 9, 1.7, 0.4, 7, '#a33c34')
    for (let at = 0; at < 3; at++)
      s.put(0, 6.6 + at * 0.75, 0, { yaw: at * 2.1 }, () => {
        s.ball(0, 0, 0.42, 0.42, 0.42, 0.16, PALE, MATTE, 10)
        s.pole([0, 0, 0.5], [0, 0, 0.84], 0.03, IRON)
      })
    s.pole([0, 9, 0], [0, 10.6, 0], 0.05, STEEL)
    s.ball(0, 10.6, 0, 0.17, 0.17, 0.17, '#ff4a30', LAMP, 8)
  },
  /** What gets hung on a mast to make it better at it. */
  dishes(s) {
    for (let at = 0; at < 6; at++)
      s.put(0, 3.2 + at * 0.95, 0, { yaw: at * 1.35 }, () => {
        const reach = 1.35 - at * 0.13
        s.pole([0, 0, 0.2], [0, 0, reach], 0.05, IRON)
        s.ball(0, 0, reach, 0.82, 0.82, 0.24, PALE, METAL, 14)
        s.ball(0, 0, reach + 0.36, 0.13, 0.13, 0.13, '#ff4a30', LAMP, 6)
      })
  },
  /** And what gets hung on it so that nobody can say they didn't hear. */
  horns(s) {
    for (let at = 0; at < 4; at++)
      s.put(0, 9.4, 0, { yaw: (at * Math.PI) / 2 + 0.4 }, () =>
        s.put(0, 0, 0.35, { tilt: Math.PI / 2 }, () => {
          s.tube(0, 0, 0, 0.16, 0.82, 1.5, '#d8d2c6', METAL, 14)
          s.tube(0, 1.5, 0, 0.82, 0.86, 0.1, RED, MATTE, 14)
        })
      )
  },
  /** The wheel's another piece, so that it can go round. */
  park(s) {
    for (const z of [-0.5, 0.5]) {
      s.pole([-2, -0.6, z], [0, 4.6, z], 0.12, PALE)
      s.pole([2, -0.6, z], [0, 4.6, z], 0.12, PALE)
    }
    tents(s)
  },
  coaster(s) {
    // Up, round, and down again.
    const track: [number, number, number][] = Array.from({ length: 34 }, (_, at) => {
      const turn = (at / 33) * Math.PI * 2
      return [
        6 + Math.cos(turn) * 3.2,
        1 + Math.max(0, Math.sin(turn * 2 + 0.6)) * 2.8 + Math.sin(turn * 3) * 0.4,
        Math.sin(turn) * 2.2,
      ]
    })
    for (let at = 1; at < track.length; at++) {
      s.pole(track[at - 1], track[at], 0.09, RED)
      if (at % 2) s.pole([track[at][0], -0.6, track[at][2]], track[at], 0.045, PALE)
    }
  },
  wheel(s) {
    s.ring(0, 0, 0.4, 3.9, 0.08, PALE)
    s.ring(0, 0, -0.4, 3.9, 0.08, PALE)
    const tones = [RED, '#d59b3a', '#3f6f8f', '#5a7d56']
    for (let at = 0; at < 12; at++) {
      const turn = (at / 12) * Math.PI * 2
      const [x, y] = [Math.cos(turn) * 3.9, Math.sin(turn) * 3.9]
      s.pole([0, 0, 0.4], [x, y, 0.4], 0.035, PALE, MATTE, 3)
      s.pole([0, 0, -0.4], [x, y, -0.4], 0.035, PALE, MATTE, 3)
      s.ball(x, y, 0, 0.4, 0.4, 0.34, tones[at % 4], MATTE, 8)
      s.ball(x, y, 0.45, 0.12, 0.12, 0.08, GLOW, LAMP, 6)
    }
  },
  palace(s) {
    steps(s, 9, 2, 3, 4)
    s.box(0, -0.8, 0, 8.4, 4.2, 4, PALE, WINDOWS)
    columns(s, 5.4, 0.1, 2.35, 3, 8)
    s.box(0, 3.1, 2.2, 6.2, 0.36, 1, STONE)
    s.put(0, 3.45, 1.9, {}, () => s.roof(0, 0, 0, 6.2, 1.3, 1.8, STONE))
    s.tube(0, 3.4, -0.2, 1.9, 1.8, 1.5, PALE, WINDOWS, 20)
    s.ball(0, 4.9, -0.2, 1.9, 2.1, 1.9, GOLD, METAL, 24, 0.5)
    crown(s, 6.9, 0.6)
    for (const side of [-1, 1]) {
      s.box(side * 5.6, -0.8, -0.2, 3, 3.2, 3, PALE, WINDOWS)
      flag(s, side * 6, 2.4, 0, 2)
      flag(s, side * 3.6, 3.4, 0, 1.7)
    }
  },
  /** His face goes on the front of it, and the rest is only the back of his head. */
  balloon(s) {
    s.ball(0, 6.4, 0, 2.5, 2.25, 2.2, FUR, MATTE, 24)
    s.mask(0, 6.4, 0.05, 2.52, 2.27, 2.24, PRINT)
    for (const side of [-1, 1])
      s.put(side * 1.55, 8.3, -0.1, { roll: -side * 0.42 }, () => {
        s.ball(0, 0, 0, 0.72, 0.98, 0.42, MASK, MATTE, 14)
        s.ball(0, -0.05, 0.24, 0.42, 0.66, 0.24, '#d9a7a0', MATTE, 12)
      })
    s.tube(0, 3.3, 0, 0.5, 1.3, 1.1, '#d8453b', MATTE, 14)
    for (const x of [-0.42, 0.42])
      for (const z of [-0.42, 0.42]) s.pole([x, 2.2, z], [x * 1.1, 3.4, z * 1.1], 0.025, WOOD)
    s.box(0, 1.35, 0, 1, 0.8, 1, '#a9743f', MATTE, 1.1)
    s.box(0, 2.1, 0, 1.16, 0.12, 1.16, DARK_WOOD)
  },
  ballots(s) {
    s.box(0, -0.6, 0, 2, 2.3, 1.7, '#3f5f97')
    s.box(0, 1.7, 0, 2.2, 0.22, 1.9, '#2f4876')
    s.box(0, 1.92, 0, 1, 0.03, 0.2, RUBBER)
    for (let at = 0; at < 5; at++)
      s.put(-0.3 + at * 0.16, 1.75 + (at % 3) * 0.24, 0, { roll: (at - 2) * 0.17 }, () =>
        s.box(0, 0, 0, 0.62, 0.72, 0.04, '#fbf6ea')
      )
    s.sign(0, 0.3, 0.87, 1.1, 1.1, PRINT)
  },
  papers(s) {
    s.box(0, -0.8, 0, 4.2, 4.3, 2.8, '#8f6a55', WINDOWS)
    s.box(0, 3.5, 0, 4.5, 0.26, 3.1, PALE)
    s.put(0, 4.6, 0.2, { tilt: Math.PI / 2, yaw: Math.PI / 2 }, () =>
      s.tube(0, -1.7, 0, 0.95, 0.95, 3.4, '#efe9da', MATTE, 18)
    )
    s.sign(0, 0.3, 1.43, 2.5, 3, PRINT)
  },
  school(s) {
    s.box(0, -0.8, 0, 5.2, 2.6, 2.1, '#c57d5a', WINDOWS)
    s.roof(0, 1.8, 0, 5.5, 1.1, 2.5, '#554b50')
    s.box(0, 1.8, 0.4, 1.2, 1.9, 1.2, PALE)
    s.tube(0, 3.7, 0.4, 0.95, 0, 1.1, '#554b50', MATTE, 4)
    s.ball(0, 3.05, 1.02, 0.26, 0.3, 0.2, GOLD, METAL, 10)
    flag(s, 3.1, -0.6, 0.6, 4)
  },
  loud(s) {
    s.pole([0, -0.6, 0], [0, 5.4, 0], 0.1, IRON, MATTE, 6)
    for (let at = 0; at < 4; at++)
      s.put(0, 5.1, 0, { yaw: at * (Math.PI / 2) + 0.4, tilt: Math.PI / 2 - 0.2 }, () => {
        s.tube(0, 0.1, 0, 0.12, 0.62, 1.15, '#b9b3a6', METAL, 12)
        s.ball(0, 1.1, 0, 0.24, 0.12, 0.24, RUBBER, MATTE, 8)
      })
  },
  /** What a neighbourhood's called, on two posts. */
  name(s) {
    for (const x of [-1.25, 1.25]) {
      s.pole([x, -0.6, 0], [x, 1.95, 0], 0.07, '#26352d', MATTE, 6)
      s.ball(x, 2, 0, 0.11, 0.11, 0.11, GOLD, METAL, 8)
    }
    s.box(0, 0.62, -0.06, 2.62, 1.3, 0.09, '#163a2b')
    s.sign(0, 0.67, 0.01, 2.5, 1.2, PRINT, '#163a2b')
  },
  /** One of his flags on a pole, with a gold knob on the end. */
  pennant(s) {
    s.pole([0, -0.5, 0], [0, 3.9, 0], 0.05, '#e8dfcf', MATTE, 6)
    s.ball(0, 3.95, 0, 0.12, 0.12, 0.12, GOLD, METAL, 8)
    s.pole([0, 3.7, 0.03], [1.15, 3.7, 0.03], 0.035, GOLD, METAL, 4)
    s.sign(0.6, 2.35, 0.05, 1.05, 1.3, PRINT, RED)
  },
  /** Him, in a gold frame, lit from below, as big as somebody's house. */
  portrait(s) {
    for (const x of [-0.95, 0.95]) s.pole([x, -0.8, -0.1], [x, 1.1, -0.1], 0.1, IRON)
    s.box(0, 0.86, -0.12, 3.1, 3.34, 0.2, GOLD, METAL)
    s.sign(0, 1.08, 0.02, 2.7, 2.9, SCREEN, GOLD)
    for (const x of [-0.9, 0, 0.9]) s.tube(x, 0.6, 0.45, 0.1, 0.16, 0.16, GLOW, LAMP, 8)
  },
  /** Something to stand on, with a bit of cloth round the front of it. */
  stage(s) {
    s.box(0, -0.5, 0, 4.2, 1.36, 2.4, '#7a5533')
    s.box(0, 0.86, 0, 4.4, 0.08, 2.6, '#a3774a')
    s.box(0, -0.2, 1.22, 4.2, 1, 0.05, '#2456c4')
    for (let at = 0; at < 9; at++) {
      const x = -1.86 + at * 0.465
      s.put(x, 0.8, 1.26, { roll: Math.PI }, () =>
        s.tube(0, 0, 0, 0.2, 0, 0.36, at % 2 ? RED : PALE, MATTE, 4)
      )
    }
    for (const side of [-1, 1]) {
      s.pole([side * 2.05, 0.9, -1], [side * 2.05, 3.9, -1], 0.06, '#e8dfcf', MATTE, 6)
      s.sign(side * 1.52, 2.6, -0.98, 1, 1.2, PRINT, RED)
      s.box(side * 1.75, 0.94, 0.65, 0.56, 0.8, 0.5, '#1d1e24')
      s.put(side * 1.75, 1.34, 0.9, { tilt: Math.PI / 2 }, () =>
        s.tube(0, 0, 0, 0.18, 0.2, 0.04, STEEL, METAL, 10)
      )
    }
  },
  /** Full of somebody's money, and nobody's. */
  envelope(s) {
    s.put(0, 0.1, 0, { tilt: 1.05 }, () => {
      s.box(0, -0.62, 0, 1.9, 1.24, 0.24, '#b98a52')
      s.face(
        [
          [-0.93, 0.6, 0.13],
          [0, -0.12, 0.17],
          [0.93, 0.6, 0.13],
        ],
        '#94693a'
      )
      s.box(-0.1, 0.3, -0.02, 1.35, 0.55, 0.1, '#7fae72')
      s.ball(0, -0.1, 0.16, 0.14, 0.14, 0.05, RED, MATTE, 10)
    })
  },
  /** A van with somebody's old sofa hanging out of the back of it. */
  tipper(s) {
    s.box(-0.5, 0.22, 0, 1.5, 1.05, 0.95, '#e6e3da', MATTE)
    s.box(-1.5, 0.22, 0, 0.55, 0.68, 0.92, '#e6e3da', MATTE)
    s.box(-1.42, 0.62, 0, 0.42, 0.36, 0.86, '#26313d', METAL)
    for (const x of [-1.35, -0.1])
      for (const z of [-0.45, 0.45])
        s.put(x, 0.24, z, { tilt: Math.PI / 2 }, () =>
          s.tube(0, -0.06, 0, 0.24, 0.24, 0.12, RUBBER, MATTE, 12)
        )
    s.put(0.95, 0.16, 0.1, { roll: -0.34, yaw: 0.3 }, () => {
      s.box(0, 0, 0, 1.3, 0.34, 0.62, '#a8483c')
      s.box(0, 0.3, -0.24, 1.3, 0.42, 0.18, '#a8483c')
      for (const x of [-0.6, 0.6]) s.box(x, 0.2, 0, 0.18, 0.34, 0.62, '#8f3a30')
    })
    s.box(0.7, 0, -0.65, 0.4, 0.42, 0.4, '#b98a52')
    s.ball(1.5, 0.2, -0.5, 0.32, 0.3, 0.32, '#26282e', MATTE, 10)
  },
  /** With the lid not quite on. */
  bin(s) {
    s.tube(0, 0, 0, 0.42, 0.5, 1.15, STEEL, METAL, 16)
    for (const y of [0.3, 0.62, 0.94]) s.tube(0, y, 0, 0.47, 0.48, 0.05, '#737885', METAL, 16)
    s.put(0.1, 1.2, 0, { roll: -0.24 }, () => {
      s.tube(0, 0, 0, 0.55, 0.5, 0.08, STEEL, METAL, 16)
      s.ball(0, 0.12, 0, 0.12, 0.08, 0.12, IRON, METAL, 8)
    })
    s.ball(-0.3, 1.16, 0.2, 0.2, 0.12, 0.2, '#d59b3a', MATTE, 8)
  },
  /** What there is over the top of anything worth having. */
  glint(s) {
    for (const turn of [0, Math.PI / 2])
      s.put(0, 0, 0, { yaw: turn }, () => {
        s.tube(0, 0, 0, 0.17, 0, 0.62, '#ffd97a', LAMP, 4)
        s.put(0, 0, 0, { roll: Math.PI }, () => s.tube(0, 0, 0, 0.17, 0, 0.62, '#ffd97a', LAMP, 4))
      })
  },
  /** Another one of him, for anybody who couldn't see the first. */
  hoarding(s) {
    for (const x of [-1.3, 1.3]) s.pole([x, -0.8, -0.1], [x, 1.8, -0.1], 0.1, IRON)
    s.box(0, 1.6, -0.12, 3.6, 4.4, 0.16, '#2d2a30')
    s.sign(0, 1.75, 0, 3.3, 4.1, SCREEN)
    s.pole([-1.8, 6.3, 0.5], [1.8, 6.3, 0.5], 0.05, IRON)
  },
  court(s) {
    steps(s, 5, 1.4, 1.7)
    s.box(0, -0.8, 0, 4.4, 3.5, 2.5, STONE)
    columns(s, 3.6, 0, 1.5, 2.4, 6)
    s.put(0, 2.5, 1, {}, () => s.roof(0, 0, 0, 4.7, 1.15, 2, PALE))
    s.pole([0, 3.5, 0.6], [0, 6.1, 0.6], 0.09, GOLD, METAL)
    // One side's a good bit heavier.
    s.pole([-1.35, 5.3, 0.6], [1.35, 6.2, 0.6], 0.07, GOLD, METAL)
    for (const [x, y] of [
      [-1.35, 5.3],
      [1.35, 6.2],
    ]) {
      s.pole([x, y, 0.6], [x - 0.35, y - 0.95, 0.6], 0.02, GOLD, METAL, 3)
      s.pole([x, y, 0.6], [x + 0.35, y - 0.95, 0.6], 0.02, GOLD, METAL, 3)
      s.ball(x, y - 0.9, 0.6, 0.5, 0.24, 0.5, GOLD, METAL, 12, 0, 0.5)
    }
  },
  weather(s) {
    s.box(0, -0.8, 0, 3, 1.6, 3, '#6f7480', WINDOWS)
    s.tube(0, 0.8, 0, 1.1, 0.5, 5.2, '#8d93a0', METAL, 16)
    for (let at = 0; at < 4; at++)
      s.put(0, 2 + at * 1.15, 0, { tilt: Math.PI / 2 }, () =>
        s.ring(0, 0, 0, 1.35 - at * 0.17, 0.12, '#c7874a', METAL)
      )
    s.ball(0, 6.4, 0, 0.72, 0.72, 0.72, '#a8dcff', LAMP, 16)
  },
  cloud(s) {
    for (const [x, y, z, r] of [
      [0, 0, 0, 1.5],
      [1.5, -0.2, 0.2, 1.05],
      [-1.5, -0.15, 0, 1.15],
      [0.6, 0.75, -0.2, 1],
      [-0.7, 0.6, 0.3, 0.9],
      [2.4, -0.4, 0, 0.6],
    ])
      s.ball(x, y, z, r, r * 0.78, r, '#e4dfe2', MATTE, 12)
  },
  drone(s) {
    s.box(0, 0, 0, 0.7, 0.24, 0.9, '#2b2d34', METAL, 0.8)
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        s.pole([x * 0.25, 0.15, z * 0.3], [x * 0.85, 0.22, z * 0.85], 0.05, IRON)
        s.tube(x * 0.85, 0.28, z * 0.85, 0.44, 0.44, 0.02, '#70747e', MATTE, 10)
      }
    s.ball(0, -0.04, 0.42, 0.13, 0.13, 0.13, '#ff3a24', LAMP, 8)
  },
  tank(s) {
    const paint = '#6d6b47'
    for (const x of [-0.75, 0.75]) s.box(x, -0.1, 0, 0.42, 0.62, 2.6, RUBBER, MATTE, 0.86)
    s.box(0, 0.32, 0, 1.4, 0.45, 2.4, paint, MATTE, 0.9)
    s.box(0, 0.77, -0.2, 1, 0.46, 1.15, paint, MATTE, 0.82)
    s.pole([0, 0.98, 0.3], [0, 1.22, 2.3], 0.09, '#54533a', MATTE, 8)
    s.pole([-0.35, 1.2, -0.5], [-0.35, 2.6, -0.5], 0.03, IRON, MATTE, 3)
    s.sign(0.05, 1.9, -0.5, 0.8, 0.6, PRINT, RED)
  },
  padlock(s) {
    s.box(0, 0, 0, 2.4, 2, 0.9, GOLD, METAL, 0.96)
    s.put(0, 2, 0, {}, () => {
      for (let at = 0; at < 10; at++) {
        const [p, q] = [at, at + 1].map((one) => (one / 10) * Math.PI)
        s.pole(
          [Math.cos(p) * 0.78, 0.35 + Math.sin(p) * 0.95, 0],
          [Math.cos(q) * 0.78, 0.35 + Math.sin(q) * 0.95, 0],
          0.17,
          STEEL,
          METAL,
          8
        )
      }
      for (const x of [-0.78, 0.78]) s.pole([x, -0.1, 0], [x, 0.4, 0], 0.17, STEEL, METAL, 8)
    })
    s.put(0, 1.12, 0.46, { tilt: Math.PI / 2 }, () => s.tube(0, 0, 0, 0.24, 0.24, 0.04, RUBBER))
    s.box(0, 0.45, 0.46, 0.18, 0.6, 0.05, RUBBER)
  },
  satellite(s) {
    s.box(0, -0.5, 0, 0.9, 1, 0.9, '#d9b15a', METAL)
    for (const side of [-1, 1]) {
      s.pole([side * 0.45, 0, 0], [side * 0.9, 0, 0], 0.05, STEEL)
      s.box(side * 2, -0.45, 0, 2.1, 0.9, 0.05, '#2f4f8f', GLASS)
    }
    s.put(0, 0.5, 0.2, { tilt: 0.6 }, () => {
      s.ball(0, 0.6, 0, 0.75, 0.5, 0.75, PALE, METAL, 14, 0, 0.5)
      s.pole([0, 0.1, 0], [0, 0.85, 0], 0.04, IRON)
    })
  },
  /** His picture, hung underneath, big enough to be read from the ground. */
  spacead(s) {
    s.pole([-1.5, -0.4, 0], [-1.5, -1, 0], 0.04, IRON)
    s.pole([1.5, -0.4, 0], [1.5, -1, 0], 0.04, IRON)
    s.sign(0, -4.1, 0, 3.4, 3.1, PRINT)
  },
  /** One long light, from up there to down here. */
  beam(s) {
    s.tube(0, -1, 0, 0.05, 0.3, 1, '#ffe9b0', LAMP, 8)
  },
  lowrise: tower('#96816f', WINDOWS, false),
  office: tower('#5d6b7c', WINDOWS, false),
  glassy: tower('#3f7597', GLASS, true),
  flat(s) {
    s.box(0, -0.8, 0, 2.4, 3.9, 1.8, '#c4a98e', WINDOWS)
    s.box(0.5, 3.1, 0, 0.7, 0.5, 0.7, IRON)
  },
  /** One of his flyers, on its way somewhere. */
  flyer(s) {
    s.sign(0, 0, 0, 0.7, 0.9, PRINT, PALE)
  },
} satisfies Record<string, (s: Shape) => void>

export type Model = keyof typeof MODELS
export const build = (name: Model, detail = 1) => {
  const shape = new Shape(detail)
  ;(MODELS[name] as (s: Shape) => void)(shape)
  return shape.data
}

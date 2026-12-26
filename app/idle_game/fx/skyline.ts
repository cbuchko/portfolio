import { stand, type Landmark } from './landmarks'
import { spin } from './planet'

/** Something of his that's still up, how many there are, and how many of them there's room for. */
export type Built = { what: Landmark; many: number; times: number }

const TIP = 0.32
/** The same numbers the planet's drawn with, or nothing would be standing on it. */
const SIZE = 0.56
const RING = { slope: 0.3, roll: -0.28, from: 1.27, to: 1.77 }
const TALL: Partial<Record<Landmark, number>> = {
  tower: 0.5,
  cloud: 0.3,
  balloon: 0.46,
  board: 0.18,
  well: 0.17,
  tank: 0.15,
  statue: 0.3,
}
const DAY = { dark: '#2b2622', edge: '#cbbba0' }
const GOLD = { dark: '#7a5a1f', edge: '#dcab45' }
const FLUFF = { dark: '#8f8a92', edge: '#f4f1ee' }

/** Everything he's built, standing on the planet and going round with it. */
export const makeSkyline = (canvas: HTMLCanvasElement) => {
  const pen = canvas.getContext('2d')!
  /** How much of each there is, so that they sink into the ground and don't just vanish. */
  const ups = new Map<string, number>()
  return (now: number, dt: number, near: number, built: Built[]) => {
    const { width, height } = canvas.getBoundingClientRect()
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)]
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.clearRect(0, 0, width, height)
    const half = Math.min(width, height) / 2
    const wide = 1 + near * 5
    const t = now / 1000

    const wanted = new Map<string, Built>()
    // They take turns, so that no two of the same are ever next to each other.
    for (let turn = 0; turn < 9; turn++)
      for (const one of built) if (turn < one.times) wanted.set(`${one.what}-${turn}`, one)
    for (const key of wanted.keys()) if (!ups.has(key)) ups.set(key, 0)

    const seen = [...ups].flatMap(([key, up]) => {
      const one = wanted.get(key)
      const next = up + ((one ? 1 : 0) - up) * Math.min(1, dt * 1.6)
      if (!one && next < 0.03) {
        ups.delete(key)
        return []
      }
      ups.set(key, next)
      const [what, turn] = key.split('-') as [Landmark, string]
      // Each has a place of its own, worked out from its name, so nothing moves when another goes.
      const seed = KINDS.indexOf(what) + Number(turn) * 7.13
      const along = (seed * 0.618034 + 0.05) % 1
      const up01 = (seed * 0.7548777) % 1
      // Above or below the name, never on it.
      const lat = seed % 2 < 1 ? 0.2 + up01 * 0.72 : -0.42 - up01 * 0.4
      const angle = (along - spin(now)) * Math.PI * 2
      const [mx, my, mz] = [
        Math.sin(angle) * Math.cos(lat),
        Math.sin(lat),
        Math.cos(angle) * Math.cos(lat),
      ]
      const y = Math.cos(TIP) * my + Math.sin(TIP) * mz
      const z = -Math.sin(TIP) * my + Math.cos(TIP) * mz
      return z < -0.12 ? [] : [{ what, x: mx, y, z, up: next, many: one?.many ?? 1, seed }]
    })
    // The ones round the back first.
    seen.sort((a, b) => a.z - b.z)
    for (const { what, x, y, z, up, many, seed } of seen) {
      const [qx, qy] = [x * SIZE, y * SIZE]
      // The ring goes in front of whatever's behind it.
      const ex = Math.cos(RING.roll) * x + Math.sin(RING.roll) * y
      const ey = -Math.sin(RING.roll) * x + Math.cos(RING.roll) * y
      const far = Math.hypot(ex, ey / RING.slope)
      const under = ey < 0 ? Math.min(far - RING.from, RING.to - far) : -1
      const clear = 1 - Math.min(1, Math.max(0, under * 8 + 0.5))
      if (clear <= 0) continue
      const px = width / 2 + qx * wide * half
      const py = height / 2 - ((qy - near * 0.47) * wide - near * 0.5) * half
      const tall = (TALL[what] ?? 0.27) * SIZE * wide * half
      const out = Math.hypot(x, y)
      const lift = what === 'cloud' ? tall * 0.7 : 0
      const lean = Math.atan2(x, Math.max(y, -0.2) + (1 - out) * 1.6)
      pen.globalAlpha = Math.min(1, (z + 0.12) * 6) * clear
      const inks = what === 'statue' ? GOLD : what === 'cloud' ? FLUFF : DAY
      stand(pen, what, px + Math.sin(lean) * lift, py - Math.cos(lean) * lift + 2, tall, inks, {
        t: t + seed,
        many,
        up,
        lean,
      })
    }
    pen.globalAlpha = 1
  }
}

/** In the order they get their places. */
const KINDS: Landmark[] = [
  'hall',
  'lobster',
  'cloud',
  'bank',
  'tower',
  'school',
  'statue',
  'island',
  'court',
  'papers',
  'balloon',
  'ballots',
  'factory',
  'envelopes',
  'loud',
  'locked',
  'board',
  'drone',
  'well',
  'tank',
]

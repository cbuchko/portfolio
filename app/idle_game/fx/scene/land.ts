/**
 * The lie of the land. Everything's worked out as if it were flat, with the big screen in the middle,
 * and the graphics card bends it round afterwards. Angles are in degrees: 0 is towards the camera,
 * and 90 is off to the right.
 */

/** How big the world is, once you can see that it's round. */
export const ROUND = 60
/** As far as it goes in any direction, which is the other side. */
export const EDGE = ROUND * Math.PI
export const SEA = -1.6
export const POND = { angle: -40, far: 21, wide: 5 }
/** Roads going round the screen, and how many go out from it. */
export const RINGS = [14, 25, 37, 50]
export const SPOKES = 10

export const rand = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}
export const smooth = (from: number, to: number, value: number) => {
  const part = Math.max(0, Math.min(1, (value - from) / (to - from)))
  return part * part * (3 - 2 * part)
}
export const at = (angle: number, far: number) => {
  const turn = (angle * Math.PI) / 180
  return [Math.sin(turn) * far, Math.cos(turn) * far] as const
}
/** How far apart two angles are, from 0 to 180. */
export const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

const corner = (x: number, y: number, z: number) => rand(x * 1.7 + y * 57.3 + z * 113.9)
/** It's written out in full because the ground's made of a few million of these. */
const noise = (x: number, y: number, z: number) => {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const k = Math.floor(z)
  const u = (x - i) * (x - i) * (3 - 2 * (x - i))
  const v = (y - j) * (y - j) * (3 - 2 * (y - j))
  const w = (z - k) * (z - k) * (3 - 2 * (z - k))
  return (
    corner(i, j, k) * (1 - u) * (1 - v) * (1 - w) +
    corner(i, j, k + 1) * (1 - u) * (1 - v) * w +
    corner(i, j + 1, k) * (1 - u) * v * (1 - w) +
    corner(i, j + 1, k + 1) * (1 - u) * v * w +
    corner(i + 1, j, k) * u * (1 - v) * (1 - w) +
    corner(i + 1, j, k + 1) * u * (1 - v) * w +
    corner(i + 1, j + 1, k) * u * v * (1 - w) +
    corner(i + 1, j + 1, k + 1) * u * v * w
  )
}
const lumps = (x: number, y: number, z: number) =>
  noise(x, y, z) * 0.55 +
  noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 +
  noise(x * 4.3, y * 4.3, z * 4.3) * 0.15

const PONDS = at(POND.angle, POND.far)

/** How high it is. Anything under `SEA` is under the sea. */
export const land = (x: number, z: number) => {
  const far = Math.hypot(x, z)
  const angle = (Math.atan2(x, z) * 180) / Math.PI
  const round = far / ROUND
  const flat = far ? Math.sin(round) / far : 1 / ROUND
  const px = x * flat * ROUND
  const py = Math.cos(round) * ROUND
  const pz = z * flat * ROUND
  const rough = far > 50 ? lumps(px * 0.045 + 9, py * 0.045 + 4, pz * 0.045 + 2) : 0.47
  // Out past the town it's whatever it happens to be. There's a good deal of sea.
  const wild = (rough - 0.47) * 26
  const out = smooth(50, 74, far)
  const peaks =
    out && wild > 0 ? Math.max(0, lumps(px * 0.11, py * 0.11 + 7, pz * 0.11) - 0.52) * 34 : 0
  let high = (noise(x * 0.13 + 40, 3, z * 0.13 + 40) - 0.5) * 0.7 * smooth(8, 20, far)
  // A bit of a rise for the screen to stand on.
  high += 0.9 * (1 - smooth(5, 13, far)) - 0.4
  // The hills behind the town, that the letters go on.
  const back = smooth(100, 128, Math.abs(angle)) * smooth(43, 55, far) * (1 - smooth(66, 84, far))
  if (back) high += back * (5.4 + noise(x * 0.09, 8, z * 0.09) * 7)
  // The bay, off to the right.
  const bay = smooth(46, 24, apart(angle, 78)) * smooth(27, 35, far)
  high = high * (1 - out) + (wild > 0 ? wild * 0.32 + peaks * smooth(0, 3, wild) : wild) * out
  high = high * (1 - bay) - 3.4 * bay * (1 - smooth(72, 92, far)) + high * bay * smooth(72, 92, far)
  const wet = 1 - smooth(POND.wide * 0.75, POND.wide, Math.hypot(x - PONDS[0], z - PONDS[1]))
  return high * (1 - wet) - 0.75 * wet
}
export const dry = (x: number, z: number, by = 0.25) => land(x, z) > SEA + by

/** Everywhere else there is. They all had somebody else's name on once. */
export const CITIES = (() => {
  const found: { x: number; z: number; far: number; angle: number }[] = []
  for (let seed = 0; seed < 900 && found.length < 22; seed++) {
    // Spread evenly over a ball, which puts fewer of them near the other side.
    const far = Math.acos(1 - 2 * rand(seed * 3 + 5)) * ROUND
    const angle = rand(seed * 7 + 11) * 360 - 180
    if (far < 74 || far > EDGE - 10) continue
    const [x, z] = at(angle, far)
    const high = land(x, z)
    if (high < SEA + 0.6 || high > 4.5) continue
    const close = (one: { far: number; angle: number }) => {
      const [a, b] = [far / ROUND, one.far / ROUND]
      const turn = (apart(angle, one.angle) * Math.PI) / 180
      const between = Math.acos(
        Math.min(1, Math.cos(a) * Math.cos(b) + Math.sin(a) * Math.sin(b) * Math.cos(turn))
      )
      return between * ROUND < 17
    }
    if (!found.some(close)) found.push({ x, z, far, angle })
  }
  return found
})()

/** How finely the heights that are kept are kept, in bits of a degree. */
const FINE = 4
const kept = new Map<number, Float32Array>()
/**
 * How high it is for something going round and round in a circle. It's only worked out the first time
 * anything goes past each bit, because otherwise every car does it again for every frame.
 */
export const high = (angle: number, far: number) => {
  const key = Math.round(far * 100)
  let ring = kept.get(key)
  if (!ring) kept.set(key, (ring = new Float32Array(360 * FINE).fill(NaN)))
  const place = (((angle % 360) + 360) % 360) * FINE
  const first = Math.floor(place) % ring.length
  const next = (first + 1) % ring.length
  for (const one of [first, next])
    if (Number.isNaN(ring[one])) {
      const [x, z] = at(one / FINE, far)
      ring[one] = land(x, z)
    }
  const part = place - Math.floor(place)
  return ring[first] * (1 - part) + ring[next] * part
}

/** How far out one of the rings the ground's made of is. */
export const ringAt = (ring: number, rings: number) => {
  const part = ring / rings
  return EDGE * (0.36 * part + 0.64 * part ** 2.2)
}

/**
 * The ground itself: where each bit is, how high, and which way it faces. It takes a while, so it's
 * made a ring at a time. `more` makes as many as there's time for, and says whether that's the lot.
 * They go outwards, so whatever's round the other side can be left off the end.
 */
export const groundMesh = (rings: number, around: number) => {
  const points = new Float32Array((rings + 1) * (around + 1) * 6)
  let ring = 0
  let next = 0
  const more = (ms = Infinity) => {
    const till = performance.now() + ms
    for (; ring <= rings; ring++) {
      if (performance.now() > till) return false
      const far = ringAt(ring, rings)
      // Which way it faces only means something this side of the world. Past that it's nearly flat.
      const fade = 1 - smooth(110, 165, far)
      for (let spot = 0; spot <= around; spot++) {
        const [x, z] = at((spot / around) * 360, far)
        const high = land(x, z)
        const step = 0.4
        const dx = fade && land(x + step, z) - land(x - step, z)
        const dz = fade && land(x, z + step) - land(x, z - step)
        const long = Math.hypot(dx, step * 2, dz)
        points[next++] = x
        points[next++] = Math.max(SEA, high)
        points[next++] = z
        points[next++] = (-dx / long) * fade
        points[next++] = high
        points[next++] = (-dz / long) * fade
      }
    }
    return true
  }
  const faces = new Uint32Array(rings * around * 6)
  let last = 0
  for (let ring = 0; ring < rings; ring++)
    for (let spot = 0; spot < around; spot++) {
      const a = ring * (around + 1) + spot
      const b = a + around + 1
      faces[last++] = a
      faces[last++] = b
      faces[last++] = a + 1
      faces[last++] = a + 1
      faces[last++] = b
      faces[last++] = b + 1
    }
  return { points, faces, more }
}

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
const noise = (x: number, y: number, z: number) => {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const [u, v, w] = [x - i, y - j, z - k].map((one) => one * one * (3 - 2 * one))
  let sum = 0
  for (let a = 0; a < 2; a++)
    for (let b = 0; b < 2; b++)
      for (let c = 0; c < 2; c++)
        sum += corner(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w)
  return sum
}
const lumps = (x: number, y: number, z: number) =>
  noise(x, y, z) * 0.55 +
  noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 +
  noise(x * 4.3, y * 4.3, z * 4.3) * 0.15

/** How high it is. Anything under `SEA` is under the sea. */
export const land = (x: number, z: number) => {
  const far = Math.hypot(x, z)
  const angle = (Math.atan2(x, z) * 180) / Math.PI
  const round = far / ROUND
  const flat = far ? Math.sin(round) / far : 1 / ROUND
  const [px, py, pz] = [x * flat * ROUND, Math.cos(round) * ROUND, z * flat * ROUND]
  const rough = lumps(px * 0.045 + 9, py * 0.045 + 4, pz * 0.045 + 2)
  // Out past the town it's whatever it happens to be. There's a good deal of sea.
  const wild = (rough - 0.47) * 26
  const peaks = Math.max(0, lumps(px * 0.11, py * 0.11 + 7, pz * 0.11) - 0.52) * 34
  const out = smooth(50, 74, far)
  let high = (noise(x * 0.13 + 40, 3, z * 0.13 + 40) - 0.5) * 0.7 * smooth(8, 20, far)
  // A bit of a rise for the screen to stand on.
  high += 0.9 * (1 - smooth(5, 13, far)) - 0.4
  // The hills behind the town, that the letters go on.
  const back = smooth(100, 128, Math.abs(angle)) * smooth(43, 55, far) * (1 - smooth(66, 84, far))
  high += back * (5.4 + noise(x * 0.09, 8, z * 0.09) * 7)
  // The bay, off to the right.
  const bay = smooth(46, 24, apart(angle, 78)) * smooth(27, 35, far)
  high = high * (1 - out) + (wild > 0 ? wild * 0.32 + peaks * smooth(0, 3, wild) : wild) * out
  high = high * (1 - bay) - 3.4 * bay * (1 - smooth(72, 92, far)) + high * bay * smooth(72, 92, far)
  const [ponds, pondz] = at(POND.angle, POND.far)
  const wet = 1 - smooth(POND.wide * 0.75, POND.wide, Math.hypot(x - ponds, z - pondz))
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

/** The ground itself: where each bit is, how high, and which way it faces. */
export const groundMesh = (rings = 170, around = 240) => {
  const points = new Float32Array((rings + 1) * (around + 1) * 6)
  const far = (ring: number) => {
    const part = ring / rings
    return EDGE * (0.36 * part + 0.64 * part ** 2.2)
  }
  let next = 0
  for (let ring = 0; ring <= rings; ring++)
    for (let spot = 0; spot <= around; spot++) {
      const [x, z] = at((spot / around) * 360, far(ring))
      const high = land(x, z)
      const step = 0.4
      const dx = land(x + step, z) - land(x - step, z)
      const dz = land(x, z + step) - land(x, z - step)
      const long = Math.hypot(dx, step * 2, dz)
      // Which way it faces only means something this side of the world. Past that it's nearly flat.
      const fade = 1 - smooth(110, 165, far(ring))
      points.set([x, Math.max(SEA, high), z, (-dx / long) * fade, high, (-dz / long) * fade], next)
      next += 6
    }
  const faces = new Uint32Array(rings * around * 6)
  next = 0
  for (let ring = 0; ring < rings; ring++)
    for (let spot = 0; spot < around; spot++) {
      const a = ring * (around + 1) + spot
      const b = a + around + 1
      faces.set([a, b, a + 1, a + 1, b, b + 1], next)
      next += 6
    }
  return { points, faces }
}

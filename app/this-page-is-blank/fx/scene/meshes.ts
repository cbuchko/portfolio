import { build, type Model } from './models'
import { FLOATS } from './shapes'

/**
 * One of everything, packed up small for the graphics card. Corners that are shared are only sent the
 * once, and there are a few of each, from one for close to down to one that's only ever a dot.
 */

export const DETAILS = [1, 0.6, 0.36, 0.1]

/** Bytes to a corner: where it is, which way it faces, its colour, what it's made of, and its picture. */
const BYTES = 28
const WORDS = BYTES / 4

export type Mesh = { points: ArrayBuffer; faces: Uint16Array | Uint32Array; reach: Reach }
/** How much room it takes up: how wide it is from the middle, and where its bottom and top are. */
export type Reach = { wide: number; low: number; high: number }

const small = (one: number) => Math.round(Math.max(-1, Math.min(1, one)) * 511) & 1023
const big = (one: number) => Math.round(Math.max(0, Math.min(1, one)) * 65535)

export const meshOf = (model: Model, detail: number): Mesh => {
  const from = build(model, detail)
  const many = from.length / FLOATS
  const buffer = new ArrayBuffer(many * BYTES)
  const floats = new Float32Array(buffer)
  const words = new Uint32Array(buffer)
  const halves = new Uint16Array(buffer)
  const faces = new Uint32Array(many)
  const reach = { wide: 0, low: Infinity, high: -Infinity }

  // Which corners there have been so far, found by what they look like.
  const room = 2 ** Math.ceil(Math.log2(many * 2 + 1))
  const seen = new Int32Array(room).fill(-1)
  let kept = 0
  for (let one = 0; one < many; one++) {
    const at = one * FLOATS
    // It's written on the end, and only stays there if it's a new one.
    const word = kept * WORDS
    const half = word * 2
    floats[word] = from[at]
    floats[word + 1] = from[at + 1]
    floats[word + 2] = from[at + 2]
    words[word + 3] =
      small(from[at + 3]) | (small(from[at + 4]) << 10) | (small(from[at + 5]) << 20)
    halves[half + 8] = big(from[at + 6])
    halves[half + 9] = big(from[at + 7])
    halves[half + 10] = big(from[at + 8])
    halves[half + 11] = from[at + 9]
    halves[half + 12] = big(from[at + 10])
    halves[half + 13] = big(from[at + 11])
    let hash = 0
    for (let part = 0; part < WORDS; part++)
      hash = Math.imul(hash ^ words[word + part], 0x5bd1e995) ^ (hash >>> 15)
    let slot = (hash >>> 0) & (room - 1)
    for (; seen[slot] >= 0; slot = (slot + 1) & (room - 1)) {
      const other = seen[slot] * WORDS
      let same = true
      for (let part = 0; same && part < WORDS; part++)
        same = words[other + part] === words[word + part]
      if (same) break
    }
    if (seen[slot] < 0) {
      seen[slot] = kept++
      reach.wide = Math.max(reach.wide, Math.hypot(from[at], from[at + 2]))
      reach.low = Math.min(reach.low, from[at + 1])
      reach.high = Math.max(reach.high, from[at + 1])
    }
    faces[one] = seen[slot]
  }
  return {
    points: buffer.slice(0, kept * BYTES),
    faces: kept < 65536 ? Uint16Array.from(faces) : faces,
    reach,
  }
}

/** Tells the graphics card which bit of a corner is which. */
export const cornersOf = (gl: WebGL2RenderingContext) => {
  for (const at of [0, 1, 2, 3, 7]) gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, BYTES, 0)
  gl.vertexAttribPointer(1, 4, gl.INT_2_10_10_10_REV, true, BYTES, 12)
  gl.vertexAttribPointer(2, 3, gl.UNSIGNED_SHORT, true, BYTES, 16)
  gl.vertexAttribPointer(7, 1, gl.UNSIGNED_SHORT, false, BYTES, 22)
  gl.vertexAttribPointer(3, 2, gl.UNSIGNED_SHORT, true, BYTES, 24)
}

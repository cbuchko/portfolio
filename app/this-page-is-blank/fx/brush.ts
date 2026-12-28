/** What everything drawn by hand has in common: the pen, and how good whoever's holding it is. */

export type Pen = CanvasRenderingContext2D

/**
 * How it's all drawn. The drawings stay the same underneath. What goes on top of them doesn't:
 * up to level 3 they're flat, at 4 somebody has lit them, and at 5 there's fur.
 * `sly` is how far gone everybody in them is, from 0 to 1. `turn` and `tilt` are where they look.
 */
export type Art = { level: number; sly: number; turn?: number; tilt?: number }
export const FLAT: Art = { level: 3, sly: 0 }
export let art: Required<Art> = { ...FLAT, turn: 0, tilt: 0 }

export const drawnAs = (how: Art, draw: () => void) => {
  const before = art
  art = { turn: 0, tilt: 0, ...how }
  draw()
  art = before
}

export const mix = (from: string, to: string, part: number) => {
  const at = (hex: string, place: number) => parseInt(hex.slice(place, place + 2), 16)
  return `#${[1, 3, 5]
    .map((place) => Math.round(at(from, place) + (at(to, place) - at(from, place)) * part))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`
}

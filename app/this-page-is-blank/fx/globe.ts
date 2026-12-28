/** The globe on the website: the world in dots, and a light on everywhere that's open. */

type Spot = [lat: number, long: number]

/** Roughly where everything is. Nobody should sail by it. */
const LAND = [
  // North America, Greenland, South America
  '70 -165 71 -156 69 -135 70 -110 73 -85 62 -78 58 -94 52 -80 62 -72 58 -62 47 -53 45 -65 41 -71 35 -76 30 -81 25 -80 30 -85 29 -95 22 -98 18 -95 21 -87 16 -88 9 -80 8 -78 15 -95 20 -106 31 -115 38 -123 48 -125 58 -137 60 -150 55 -163 62 -166',
  '83 -35 81 -15 72 -22 65 -38 60 -44 66 -53 76 -68 82 -60',
  '12 -72 10 -62 5 -52 0 -50 -5 -35 -13 -38 -23 -42 -34 -53 -39 -58 -47 -66 -55 -68 -50 -75 -37 -73 -18 -70 -5 -81 2 -79 8 -77',
  // Africa and Madagascar
  '37 10 33 12 31 20 32 32 22 37 12 43 12 51 2 45 -5 39 -15 41 -25 33 -34 26 -35 19 -22 14 -12 13 -1 9 5 9 4 -8 10 -15 21 -17 30 -10 36 -6',
  '-12 49 -16 50 -25 47 -25 44 -16 44',
  // Europe and Asia
  '71 26 69 40 68 55 73 70 77 100 73 115 72 140 70 160 69 178 62 178 60 165 52 157 60 155 59 143 53 141 45 136 39 128 35 129 38 124 40 118 30 122 22 114 21 108 11 109 9 105 13 100 1 104 8 98 16 95 22 90 15 80 8 77 20 73 25 66 26 57 30 49 24 52 22 59 13 45 28 35 36 36 37 28 41 27 38 23 45 13 38 16 44 9 43 3 37 -2 37 -9 43 -9 44 -1 48 -4 51 3 54 9 57 10 54 14 59 25 65 24 56 14 59 6 63 6',
  '58 -5 54 -1 51 1 50 -5 55 -5',
  '45 142 41 141 35 140 33 131 36 136 41 140',
  '6 95 -6 105 -5 104 5 98',
  '7 117 1 119 -4 115 1 109',
  '-1 131 -3 141 -10 150 -8 138',
  '18 121 13 124 7 126 10 122 15 120',
  // Australia and New Zealand
  '-11 142 -19 147 -28 153 -38 149 -38 141 -32 134 -35 118 -26 113 -20 119 -14 127 -12 136 -17 140',
  '-35 173 -38 178 -46 169 -45 167 -40 173',
].map((line) => {
  const numbers = line.split(' ').map(Number)
  return numbers.flatMap((lat, at) => (at % 2 ? [] : [[lat, numbers[at + 1]] as Spot]))
})

const inside = (lat: number, long: number, shape: Spot[]) => {
  let is = false
  for (let at = 0, before = shape.length - 1; at < shape.length; before = at++) {
    const [a, b] = shape[at]
    const [c, d] = shape[before]
    if (a > lat !== c > lat && long < ((d - b) * (lat - a)) / (c - a) + b) is = !is
  }
  return is
}

let dots: Spot[] | null = null
const land = () => {
  if (dots) return dots
  dots = []
  // The same distance apart all over, going round and round from the top to the bottom.
  const many = 5200
  for (let at = 0; at < many; at++) {
    const lat = (Math.asin(1 - (2 * (at + 0.5)) / many) * 180) / Math.PI
    const long = ((at * 137.508) % 360) - 180
    if (LAND.some((shape) => inside(lat, long, shape))) dots.push([lat, long])
  }
  return dots
}

/** Where the first lot are, in the order they're opened. */
const KNOWN =
  '47 2 40 -4 51 10 43 12 39 -8 36 138 52 5 62 15 52 19 39 35 39 22 36 128 64 26 54 -2 35 103 50 15 47 19 65 -18 46 25 16 107 -10 -52 -35 -64 23 -102 58 -105 -25 134 -41 174 21 78 53 -8 62 9 56 9 51 4 47 8 47 14 27 30 32 -6 9 8 0 38 -29 25 8 -1 14 -14 9 39 -6 35 1 32'
    .split(' ')
    .map(Number)

export const whereIs = (index: number): Spot => {
  if (KNOWN[index * 2 + 1] !== undefined) return [KNOWN[index * 2], KNOWN[index * 2 + 1]]
  const all = land()
  return all[(index * 7919 + 1201) % all.length]
}

type Pen = CanvasRenderingContext2D
const PLANE = [
  [2.6, 0],
  [0.6, 0.5],
  [-0.6, 2.5],
  [-1.2, 2.5],
  [-0.5, 0.45],
  [-1.8, 0.35],
  [-2.5, 1.1],
  [-2.2, 0],
  [-2.5, -1.1],
  [-1.8, -0.35],
  [-0.5, -0.45],
  [-1.2, -2.5],
  [-0.6, -2.5],
  [0.6, -0.5],
]

/** It's 200 wide, and as tall as `tall`. */
export const drawGlobe = (
  pen: Pen,
  how: {
    now: number
    tall: number
    count: number
    turn: number
    /** What time it is everywhere, and what's been bought to go on it. */
    busy: boolean
    flags: boolean
    flights: boolean
    lights: boolean
    hours: number
  }
) => {
  const { now, tall, count, turn, busy, flags, flights, lights, hours } = how
  const t = now / 1000
  const r = tall * 0.45
  const [cx, cy, lean] = [100, tall / 2, 0.38]
  const [cl, sl] = [Math.cos(lean), Math.sin(lean)]
  const at = ([lat, long]: Spot, up = 1) => {
    const a = (lat * Math.PI) / 180
    const b = (long * Math.PI) / 180 + turn
    const x = Math.cos(a) * Math.sin(b)
    const y = Math.sin(a)
    const z = Math.cos(a) * Math.cos(b)
    return { x: cx + x * r * up, y: cy - (y * cl - z * sl) * r * up, z: y * sl + z * cl }
  }
  pen.clearRect(0, 0, 200, tall)
  const sea = pen.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.1, cx, cy, r)
  sea.addColorStop(0, busy ? '#31568f' : '#a9cfe0')
  sea.addColorStop(1, busy ? '#0d1a3a' : '#5f9dba')
  pen.fillStyle = sea
  pen.beginPath()
  pen.arc(cx, cy, r, 0, 7)
  pen.fill()
  // It's night on whichever side of it the sun isn't.
  const sun = ((12 - hours) * 15 * Math.PI) / 180
  for (const spot of land()) {
    const { x, y, z } = at(spot)
    if (z < 0.02) continue
    const day = Math.cos((spot[1] * Math.PI) / 180 - sun) * Math.cos((spot[0] * Math.PI) / 180)
    pen.fillStyle = busy ? (day > 0 ? '#8fd0a6' : '#3f6f86') : '#3f7f55'
    const size = r * 0.0145 * (0.45 + z * 0.55)
    pen.fillRect(x - size, y - size, size * 2, size * 2)
    // Everybody who's still up.
    if (!lights || day > 0.05 || Math.sin(spot[0] * 91 + spot[1] * 37) < 0.1) continue
    pen.fillStyle = 'rgb(255 196 92 / .22)'
    pen.fillRect(x - size * 2.2, y - size * 2.2, size * 4.4, size * 4.4)
    pen.fillStyle = '#ffd98a'
    pen.fillRect(x - size, y - size, size * 2, size * 2)
  }
  const home = whereIs(13)
  const lit = Math.min(count, 260)
  for (let index = 0; index < lit; index++) {
    const spot = whereIs(index)
    const { x, y, z } = at(spot)
    const fresh = index === count - 1
    if (z > 0) {
      const size = r * (fresh ? 0.032 : 0.02)
      pen.fillStyle = busy ? 'rgb(255 190 90 / .3)' : 'rgb(255 255 255 / .55)'
      pen.beginPath()
      pen.arc(x, y, size * (fresh ? 2 + Math.sin(t * 4) * 0.7 : 1.9), 0, 7)
      pen.fill()
      pen.fillStyle = busy ? '#ffd58a' : '#d8453b'
      pen.beginPath()
      pen.arc(x, y, size, 0, 7)
      pen.fill()
      if (flags && index < 90) {
        const up = r * (fresh ? 0.16 : 0.1)
        const wave = Math.sin(t * 3 + index) * up * 0.08
        pen.strokeStyle = busy ? '#fff3da' : '#5a4632'
        pen.lineWidth = r * 0.008
        pen.beginPath()
        pen.moveTo(x, y)
        pen.lineTo(x, y - up)
        pen.stroke()
        pen.fillStyle = `hsl(${(index * 67) % 360} 72% 56%)`
        pen.beginPath()
        pen.moveTo(x, y - up)
        pen.lineTo(x + up * 0.8, y - up * 0.76 + wave)
        pen.lineTo(x, y - up * 0.48)
        pen.fill()
      }
    }
    // Somebody setting off from there to have a look at him.
    if (!flights || index > 40 || index === 13) continue
    const gone = (t * 0.16 + index * 0.381) % 1.5
    if (gone > 1.2) continue
    pen.strokeStyle = busy ? 'rgb(255 213 138 / .75)' : 'rgb(255 255 255 / .85)'
    pen.lineWidth = r * 0.009
    pen.beginPath()
    let drawing = false
    let last = null as { x: number; y: number } | null
    let before = last
    for (let step = 0; step <= 14; step++) {
      const along = Math.min(1, Math.max(0, gone - 0.2 + step * 0.0143))
      const by = ((home[1] - spot[1] + 540) % 360) - 180
      const here = at(
        [spot[0] + (home[0] - spot[0]) * along, spot[1] + by * along],
        1 + Math.sin(along * Math.PI) * 0.2
      )
      if (here.z < 0) {
        drawing = false
        continue
      }
      if (drawing) pen.lineTo(here.x, here.y)
      else pen.moveTo(here.x, here.y)
      drawing = true
      if (!last || Math.hypot(here.x - last.x, here.y - last.y) > 0.1) before = last
      last = here
    }
    pen.stroke()
    if (!last || !before) continue
    // And the plane they're on.
    pen.save()
    pen.translate(last.x, last.y)
    pen.rotate(Math.atan2(last.y - before.y, last.x - before.x))
    pen.scale(r / 62, r / 62)
    pen.fillStyle = '#ffffff'
    pen.beginPath()
    for (const [px, py] of PLANE) pen.lineTo(px, py)
    pen.fill()
    pen.restore()
  }
}

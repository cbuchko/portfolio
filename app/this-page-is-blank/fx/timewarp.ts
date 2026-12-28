/**
 * What it looks like when time goes the other way. Everything that ever came out of the button goes
 * back into it, the days go past backwards, and it's all a bit the worse for being wound.
 *
 * It's one sheet of glass in front of everything, and nothing on it is ever more than a line.
 */

type Streak = { angle: number; far: number; quick: number; colour: string }
type Tear = { y: number; tall: number; quick: number }

const COLOURS = ['#8fa2ff', '#ffc24b', '#ffffff', '#6fd6ff', '#ff8f6b']
const STREAKS = 64
/** How many clocks there are, one inside the other, and how much smaller each of them is. */
const CLOCKS = 6
const SMALLER = 1.75

export const makeTimewarp = (canvas: HTMLCanvasElement) => {
  const pen = canvas.getContext('2d')!
  let [wide, tall] = [0, 0]
  const between = (from: number, to: number) => from + Math.random() * (to - from)
  const streak = (far = between(1, 1.5)): Streak => ({
    angle: Math.random() * Math.PI * 2,
    far,
    quick: between(0.5, 1.2),
    colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
  })
  const streaks = Array.from({ length: STREAKS }, () => streak(between(0.1, 1.4)))
  const tears: Tear[] = [0, 1, 2].map((at) => ({
    y: at / 3 + Math.random() * 0.2,
    tall: between(0.02, 0.07),
    quick: between(0.25, 0.6),
  }))
  let into = 0
  let turned = 0
  let day = 0
  let flash = 0
  let clean = true
  // How far the light's gone from round the number, how lately it was hit, and the last of it going.
  let [dusk, toDusk, beat, ring] = [0, 0, 0, -1]

  const fit = () => {
    const box = canvas.getBoundingClientRect()
    // Nobody can tell how sharp a line is when it's going past this quickly.
    const sharp = Math.min(1, 1100 / Math.max(box.width, 1))
    ;[wide, tall] = [Math.round(box.width * sharp), Math.round(box.height * sharp)]
    canvas.width = wide
    canvas.height = tall
  }

  /** Everything but the number goes dark, a bit more every time it's hit. It's all lines out here too. */
  const close = (dt: number, cx: number, cy: number) => {
    dusk += (toDusk - dusk) * (1 - Math.exp(-dt * (toDusk ? 5 : 2.6)))
    beat *= Math.exp(-dt * 4.5)
    const size = Math.hypot(Math.max(cx, wide - cx), Math.max(cy, tall - cy))
    const lit = size * (1.05 - 0.72 * dusk + 0.1 * beat)
    const night = pen.createRadialGradient(cx, cy, lit * 0.3, cx, cy, lit)
    const much = dusk * (1 - 0.22 * beat)
    night.addColorStop(0, 'rgb(9 9 30 / 0)')
    night.addColorStop(0.5, `rgb(9 9 30 / ${0.42 * much})`)
    night.addColorStop(1, `rgb(9 9 30 / ${0.97 * much})`)
    pen.fillStyle = night
    pen.fillRect(0, 0, wide, tall)
    if (ring < 0) return
    ring += dt / 1.7
    if (ring >= 1) return void (ring = -1)
    const far = 1 - (1 - ring) ** 3
    for (const [behind, colour] of [
      [0, '#ffffff'],
      [0.06, '#ffc24b'],
      [0.13, '#a8261c'],
    ] as const) {
      pen.globalAlpha = (1 - ring) ** 1.5
      pen.strokeStyle = colour
      pen.lineWidth = 1 + (1 - ring) * 9
      pen.beginPath()
      pen.arc(cx, cy, Math.max(0, far - behind) * size, 0, Math.PI * 2)
      pen.stroke()
    }
    pen.globalAlpha = 1
  }

  /**
   * `speed` is how quickly it's all going, from 0 to 1, and `x` and `y` are where it's all going to,
   * out of the size of the glass. `pale` is for when there's only a white page behind it.
   */
  const draw = (dt: number, speed: number, x: number, y: number, pale: boolean) => {
    if (!wide) fit()
    if (speed < 0.01 && flash < 0.01 && dusk < 0.005 && !toDusk && ring < 0) {
      if (!clean) pen.clearRect(0, 0, wide, tall)
      clean = true
      return
    }
    clean = false
    pen.clearRect(0, 0, wide, tall)
    const [cx, cy] = [x * wide, y * tall]
    if (dusk > 0.005 || toDusk || ring >= 0) close(dt, cx, cy)
    if (speed < 0.01 && flash < 0.01) return
    const size = Math.hypot(Math.max(cx, wide - cx), Math.max(cy, tall - cy))

    // The days. The sun comes up on the wrong side, again and again.
    day += dt * (0.25 + speed * 1.5)
    const at = 1 - (day % 1)
    const sun = pen.createLinearGradient((at * 3 - 1) * wide, 0, (at * 3 - 0.1) * wide, tall * 0.3)
    const much = speed * (pale ? 0.5 : 1)
    sun.addColorStop(0, 'rgb(12 14 44 / 0)')
    sun.addColorStop(0.3, `rgb(12 14 44 / ${0.3 * much})`)
    sun.addColorStop(0.52, `rgb(255 138 60 / ${0.2 * much})`)
    sun.addColorStop(0.64, `rgb(255 226 150 / ${0.22 * much})`)
    sun.addColorStop(1, 'rgb(255 226 150 / 0)')
    pen.fillStyle = sun
    pen.fillRect(0, 0, wide, tall)

    // It's dark round the edges, because there's nothing out there yet.
    const edge = pen.createRadialGradient(cx, cy, size * 0.22, cx, cy, size)
    const ink = pale ? '40 44 90' : '10 9 40'
    edge.addColorStop(0, `rgb(${ink} / 0)`)
    edge.addColorStop(0.55, `rgb(${ink} / ${speed * (pale ? 0.1 : 0.34)})`)
    edge.addColorStop(1, `rgb(${ink} / ${speed * (pale ? 0.34 : 0.82)})`)
    pen.fillStyle = edge
    pen.fillRect(0, 0, wide, tall)

    // Clocks, one after another, all going round the wrong way and off into the distance.
    into += dt * (0.12 + speed * 1.15)
    turned -= dt * (0.15 + speed * 1.1)
    pen.lineCap = 'butt'
    for (let ring = 0; ring < CLOCKS; ring++) {
      const depth = ring + (into % 1)
      const round = (size * 1.35) / SMALLER ** depth
      const seen = Math.min(1, depth * 0.9) * Math.min(1, (CLOCKS - depth) * 0.6)
      const turn = turned * (Math.floor(into) - ring + 40) * 0.14 + turned
      const mark = (long: number, many: number, wider: number) => {
        const every = (Math.PI * 2 * (round - long / 2)) / many
        pen.lineWidth = long
        pen.setLineDash([wider, every - wider])
        pen.beginPath()
        pen.arc(cx, cy, round - long / 2, turn, turn + Math.PI * 2)
        pen.stroke()
      }
      pen.strokeStyle = pale ? '#5b63a8' : '#cfd6ff'
      pen.globalAlpha = seen * speed * (pale ? 0.3 : 0.42)
      mark(round * 0.045, 60, Math.max(1, round * 0.006))
      pen.strokeStyle = pale ? '#a8261c' : '#ffc24b'
      pen.globalAlpha = seen * speed * (pale ? 0.45 : 0.72)
      mark(round * 0.1, 12, Math.max(1.5, round * 0.016))
    }
    pen.setLineDash([])

    // Everything's being pulled back to where it came from.
    pen.lineCap = 'round'
    const seen = Math.round(STREAKS * Math.min(1, speed * 1.3))
    for (let index = 0; index < seen; index++) {
      const one = streaks[index]
      one.far -= dt * one.quick * (0.35 + speed * 1.7) * (0.35 + one.far)
      if (one.far < 0.05) streaks[index] = streak()
      const long = one.far * (0.06 + speed * 0.42)
      const [c, s] = [Math.cos(one.angle) * size, Math.sin(one.angle) * size]
      const near = Math.min(1, one.far * 1.6)
      pen.globalAlpha = near * (0.12 + speed * 0.75)
      pen.strokeStyle = pale && one.colour === '#ffffff' ? '#a8261c' : one.colour
      pen.lineWidth = 0.7 + near * 2.2
      pen.beginPath()
      pen.moveTo(cx + c * one.far, cy + s * one.far)
      pen.lineTo(cx + c * (one.far + long), cy + s * (one.far + long))
      pen.stroke()
    }

    // Where the tape's been wound too many times.
    for (const tear of tears) {
      tear.y -= dt * tear.quick * (0.3 + speed)
      if (tear.y < -0.1) Object.assign(tear, { y: 1.05, tall: between(0.015, 0.07) })
      const [top, high] = [tear.y * tall, tear.tall * tall]
      pen.globalAlpha = speed * 0.17
      pen.fillStyle = pale ? '#5b678c' : '#dfe6ff'
      pen.fillRect(0, top, wide, high)
      pen.globalAlpha = speed * 0.75
      for (let line = 0; line < 14; line++) {
        pen.fillStyle = line % 4 ? (pale ? '#3a4260' : '#ffffff') : line % 8 ? '#ff5470' : '#4fe0ff'
        pen.fillRect(
          Math.random() * wide,
          top + Math.random() * high,
          between(8, 90) * speed,
          line % 3 ? 1 : 2
        )
      }
    }

    if (flash > 0.01) {
      pen.globalAlpha = flash * 0.5
      pen.fillStyle = '#fff'
      pen.fillRect(0, 0, wide, tall)
      flash *= Math.exp(-dt * 7)
    }
    pen.globalAlpha = 1
  }

  return {
    fit,
    draw,
    /** It's a different place all of a sudden. */
    jump: () => {
      flash = 0.7
    },
    /** One fewer of them. `part` is how nearly there's nobody, up to 1. */
    hit: (part: number) => {
      toDusk = part
      beat = 1
    },
    /** That was the last one. */
    none: () => {
      beat = 1
      ring = 0
    },
    /** And the light comes back. */
    lift: () => {
      toDusk = 0
    },
  }
}
export type Timewarp = ReturnType<typeof makeTimewarp>

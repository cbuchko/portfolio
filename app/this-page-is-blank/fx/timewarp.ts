/**
 * What it looks like when time goes the other way. It's dark round the edges, there's a flash when
 * it's suddenly somewhere else, and the light closes in on the last few people.
 *
 * It's one sheet of glass in front of everything.
 */

export const makeTimewarp = (canvas: HTMLCanvasElement) => {
  const pen = canvas.getContext('2d')!
  let [wide, tall] = [0, 0]
  let flash = 0
  let clean = true
  // How far the light's gone from round the number, and how lately it was hit.
  let [dusk, toDusk, beat] = [0, 0, 0]

  const fit = () => {
    const box = canvas.getBoundingClientRect()
    // It's all soft, so nobody can tell how sharp it is.
    const sharp = Math.min(1, 1100 / Math.max(box.width, 1))
    ;[wide, tall] = [Math.round(box.width * sharp), Math.round(box.height * sharp)]
    canvas.width = wide
    canvas.height = tall
  }

  /** Everything but the number goes dark, a bit more every time it's hit. */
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
  }

  /**
   * `speed` is how quickly it's all going, from 0 to 1, and `x` and `y` are where it's all going to,
   * out of the size of the glass. `pale` is for when there's only a white page behind it.
   */
  const draw = (dt: number, speed: number, x: number, y: number, pale: boolean) => {
    if (!wide) fit()
    if (speed < 0.01 && flash < 0.01 && dusk < 0.005 && !toDusk) {
      if (!clean) pen.clearRect(0, 0, wide, tall)
      clean = true
      return
    }
    clean = false
    pen.clearRect(0, 0, wide, tall)
    const [cx, cy] = [x * wide, y * tall]
    if (dusk > 0.005 || toDusk) close(dt, cx, cy)
    if (speed < 0.01 && flash < 0.01) return
    const size = Math.hypot(Math.max(cx, wide - cx), Math.max(cy, tall - cy))

    // It's dark round the edges, because there's nothing out there yet.
    const edge = pen.createRadialGradient(cx, cy, size * 0.22, cx, cy, size)
    const ink = pale ? '40 44 90' : '10 9 40'
    edge.addColorStop(0, `rgb(${ink} / 0)`)
    edge.addColorStop(0.55, `rgb(${ink} / ${speed * (pale ? 0.1 : 0.34)})`)
    edge.addColorStop(1, `rgb(${ink} / ${speed * (pale ? 0.34 : 0.82)})`)
    pen.fillStyle = edge
    pen.fillRect(0, 0, wide, tall)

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
    },
    /** And the light comes back. */
    lift: () => {
      toDusk = 0
    },
  }
}
export type Timewarp = ReturnType<typeof makeTimewarp>

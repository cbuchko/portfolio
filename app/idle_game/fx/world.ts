/**
 * Everything outside the website. To begin with the site fills the screen and there's nothing to see.
 * Then the camera pulls back, and it turns out to be on a big screen, on a hill, above a town. What
 * he does with the town is all drawn here, and the further back we get the more of it there is.
 *
 * Distances are in screens: 1 is as wide as the big screen is.
 */

import { stand, type Landmark } from './landmarks'

export type WorldLook = {
  /** 1 is the site filling the view. It's how big the big screen is drawn. */
  scale: number
  /** All of these are from 0 to 1. */
  smog: number
  fire: number
  town: number
  forest: number
  tech: number
  works: number
  army: number
  drones: number
  banners: number
  crowd: number
  /** The new name of the town, up on the hill. */
  name: number
  hall: number
  bank: number
  island: number
  lunch: number
  papers: number
  school: number
  loud: number
  judges: number
  weather: number
  locked: number
  /** And these are how many. */
  wells: number
  statues: number
  sold: number
  selling: number
  taxes: number
  envelopes: number
  ballots: number
  balloons: number
  holidays: number
}

/** Where the big screen is and how big, for a view of a certain size. The page goes there too. */
export const screenAt = (scale: number, width: number, height: number) => {
  const back = 1 - scale
  const w = width * scale
  const h = height * scale
  // It drifts up onto its hill as we back away from it.
  const x = (width - w) * (0.5 + back * 0.06)
  const y = (height - h) * (0.08 + back * 0.24)
  return { x, y, w, h }
}

const rand = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}
const mixed = (a: number[], b: number[], part: number) =>
  a.map((one, at) => one + (b[at] - one) * part)
const css = (colour: number[], alpha = 1) =>
  `rgb(${colour.map((one) => Math.round(one)).join(' ')} / ${alpha})`

/** The sky: a very good evening, and then what's left of it. */
const CLEAN = {
  top: [38, 52, 96],
  mid: [226, 134, 110],
  low: [255, 214, 158],
  sun: [255, 244, 214],
  haze: [240, 178, 146],
  far: [120, 108, 146],
  near: [30, 34, 52],
}
const FOUL = {
  top: [22, 16, 18],
  mid: [92, 44, 26],
  low: [176, 84, 34],
  sun: [255, 120, 50],
  haze: [112, 62, 40],
  far: [74, 48, 42],
  near: [13, 10, 11],
}

const roll = (x: number, seed: number) =>
  Math.sin(x * 1.3 + seed) * 0.5 +
  Math.sin(x * 2.9 + seed * 2.3) * 0.28 +
  Math.sin(x * 6.1 + seed * 4.1) * 0.12

const INKLESS = { dark: '#15110f', edge: '#4a3f38' }
const SPARKS = ['#ffd23e', '#ff7a5c', '#8fd0ff', '#ffffff', '#c69bff']

/** From the back to the front. `far` is how big things are there, against the big screen's hill. */
const LAYERS = [
  { far: 0.16, base: 0.0, hill: 0.2, seed: 1.7 },
  { far: 0.3, base: 0.035, hill: 0.12, seed: 4.2 },
  { far: 0.5, base: 0.09, hill: 0.07, seed: 7.9 },
  { far: 0.78, base: 0.17, hill: 0.05, seed: 2.4 },
  { far: 1.15, base: 0.3, hill: 0.05, seed: 9.3 },
]

export const makeWorld = (canvas: HTMLCanvasElement) => {
  const pen = canvas.getContext('2d')!
  let width = 0
  let height = 0
  let ratio = 1
  let glow: HTMLCanvasElement | null = null

  /** A soft round light, to be drawn at any size. */
  const light = () => {
    if (glow) return glow
    glow = document.createElement('canvas')
    glow.width = glow.height = 128
    const dots = glow.getContext('2d')!
    const shade = dots.createRadialGradient(64, 64, 0, 64, 64, 64)
    shade.addColorStop(0, 'rgb(255 190 110 / 1)')
    shade.addColorStop(0.3, 'rgb(255 130 50 / 0.45)')
    shade.addColorStop(1, 'rgb(255 80 20 / 0)')
    dots.fillStyle = shade
    dots.fillRect(0, 0, 128, 128)
    return glow
  }
  const puffs: HTMLCanvasElement[] = []
  const puff = (dark: number) => {
    const at = Math.min(3, Math.floor(dark * 4))
    if (puffs[at]) return puffs[at]
    const made = document.createElement('canvas')
    made.width = made.height = 96
    const dots = made.getContext('2d')!
    const tone = mixed([206, 176, 160], [26, 20, 20], at / 3)
    for (let blob = 0; blob < 9; blob++) {
      const x = 48 + (rand(blob + at) - 0.5) * 34
      const y = 48 + (rand(blob * 3 + at) - 0.5) * 34
      const r = 16 + rand(blob * 7) * 14
      const shade = dots.createRadialGradient(x, y, 0, x, y, r)
      shade.addColorStop(0, css(tone, 0.34))
      shade.addColorStop(1, css(tone, 0))
      dots.fillStyle = shade
      dots.fillRect(0, 0, 96, 96)
    }
    puffs[at] = made
    return made
  }

  return {
    draw(now: number, look: WorldLook, lean = 0) {
      const box = canvas.getBoundingClientRect()
      const dots = Math.min(window.devicePixelRatio || 1, 1.5)
      if (box.width !== width || box.height !== height || dots !== ratio) {
        width = box.width
        height = box.height
        ratio = dots
        canvas.width = Math.max(1, Math.round(width * ratio))
        canvas.height = Math.max(1, Math.round(height * ratio))
      }
      if (look.scale >= 0.999 || !width) return
      pen.setTransform(ratio, 0, 0, ratio, 0, 0)
      const t = now / 1000
      const { smog } = look
      const tone = (name: keyof typeof CLEAN) => mixed(CLEAN[name], FOUL[name], smog)
      const screen = screenAt(look.scale, width, height)
      const middle = screen.x + screen.w / 2
      const back = 1 - look.scale
      /** One screen's width, on the hill it stands on. */
      const unit = screen.w
      const horizon = height * (0.62 - back * 0.1)
      // The world is round. It's only from a long way off that it shows.
      const round = Math.max(width * 0.9, width * 26 * look.scale ** 2.1)
      const bend = (x: number) => (x - middle) ** 2 / (2 * round)

      // ——————————————————————————————————————————— the sky
      const sky = pen.createLinearGradient(0, 0, 0, horizon)
      sky.addColorStop(0, css(tone('top')))
      sky.addColorStop(0.62, css(tone('mid')))
      sky.addColorStop(1, css(tone('low')))
      pen.fillStyle = sky
      pen.fillRect(0, 0, width, height)
      if (smog < 0.6) {
        pen.fillStyle = '#fff'
        for (let star = 0; star < 70; star++) {
          const y = rand(star * 2.7) * horizon * 0.42
          pen.globalAlpha =
            (0.6 - smog) *
            (1 - y / (horizon * 0.42)) *
            (0.5 + 0.5 * Math.sin(t * (0.5 + rand(star)) + star))
          pen.fillRect(rand(star) * width, y, 1.4, 1.4)
        }
        pen.globalAlpha = 1
      }
      const sunX = width * 0.2 - lean * 6
      const sunY = horizon - height * 0.1 + bend(width * 0.2) * 0.4
      const sunSize = Math.min(width, height) * 0.055
      const halo = pen.createRadialGradient(sunX, sunY, 0, sunX, sunY, height * 0.62)
      halo.addColorStop(0, css(tone('sun'), 0.8))
      halo.addColorStop(0.12, css(tone('sun'), 0.34))
      halo.addColorStop(1, css(tone('sun'), 0))
      pen.fillStyle = halo
      pen.fillRect(0, 0, width, height)
      pen.fillStyle = css(tone('sun'), 1 - smog * 0.35)
      pen.beginPath()
      pen.arc(sunX, sunY, sunSize, 0, 7)
      pen.fill()
      // Long thin evening clouds.
      for (let cloud = 0; cloud < 9; cloud++) {
        const y = horizon * (0.3 + rand(cloud * 5) * 0.52)
        const long = width * (0.16 + rand(cloud) * 0.26)
        const x =
          ((rand(cloud * 9) * width * 1.5 + t * (2 + rand(cloud) * 3)) % (width * 1.5)) -
          width * 0.25
        const shade = pen.createLinearGradient(x, 0, x + long, 0)
        const colour = mixed(tone('low'), tone('mid'), rand(cloud * 3))
        shade.addColorStop(0, css(colour, 0))
        shade.addColorStop(0.5, css(colour, 0.5 - smog * 0.3))
        shade.addColorStop(1, css(colour, 0))
        pen.fillStyle = shade
        pen.beginPath()
        pen.ellipse(x + long / 2, y, long / 2, 3 + rand(cloud * 4) * 7, 0, 0, 7)
        pen.fill()
      }

      // ——————————————————————————————————————————— the land, from the back
      LAYERS.forEach(({ far, base, hill, seed }, depth) => {
        const size = unit * far
        const part = depth / (LAYERS.length - 1)
        const ground = mixed(tone('far'), tone('near'), part ** 0.8)
        const shift = -lean * far * 26
        const top = (x: number) => {
          const at = (x - middle - shift) / size
          return (
            horizon +
            base * height -
            (roll(at * 0.55, seed) * hill * 0.6 + hill * 0.35) *
              Math.min(size * 1.6, height * 0.8) +
            bend(x) * (0.55 + part * 0.45)
          )
        }
        const land = pen.createLinearGradient(0, horizon - height * 0.1, 0, height)
        land.addColorStop(0, css(mixed(ground, tone('haze'), 0.3 * (1 - part))))
        land.addColorStop(1, css(mixed(ground, tone('near'), 0.55)))
        pen.fillStyle = land
        pen.beginPath()
        pen.moveTo(0, height)
        for (let x = 0; x <= width + 8; x += 8) pen.lineTo(x, top(x))
        pen.lineTo(width, height)
        pen.fill()

        // What he's built never gets too small to make out, however far back we are.
        const reach = Math.max(size, width * 0.235)
        const dark = css(mixed(ground, tone('near'), 0.45))
        const edge = css(mixed(ground, tone('low'), 0.32))
        /** Everything that stands on this strip of land, spaced along it. */
        const along = (every: number, draw: (x: number, y: number, key: number) => void) => {
          const from = Math.floor((-middle - shift) / size / every) - 1
          const to = Math.ceil((width - middle - shift) / size / every) + 1
          if (to - from > 260) return
          for (let key = from; key <= to; key++) {
            const x = middle + shift + (key + (rand(key * 3.1 + seed) - 0.5) * 0.7) * every * size
            if (x > -size && x < width + size) draw(x, top(x), key + seed * 100)
          }
        }
        const window = (x: number, y: number, w: number, h: number, key: number) => {
          if (h < 2.2) return
          const rows = Math.min(16, Math.floor(h / Math.max(3.2, size * 0.013)))
          const columns = Math.min(6, Math.max(1, Math.floor(w / Math.max(3.2, size * 0.013))))
          pen.fillStyle = css(mixed([255, 214, 130], [255, 150, 60], smog), 0.85)
          for (let row = 1; row < rows; row++)
            for (let column = 0; column < columns; column++)
              if (rand(key + row * 7.3 + column * 3.7) > 0.52)
                pen.fillRect(
                  x + ((column + 0.3) * w) / columns,
                  y + (row * h) / rows,
                  (w / columns) * 0.36,
                  (h / rows) * 0.42
                )
        }

        // Trees, until they're flyers.
        const woods = 1 - look.forest
        if (depth > 0 && size > 60)
          along(0.034 + 0.02 * (1 - woods), (x, y, key) => {
            if (rand(key * 1.9) > 0.62) return
            const tall = size * (0.03 + rand(key) * 0.03)
            if (rand(key * 5.3) > woods) {
              pen.fillStyle = dark
              pen.fillRect(x, y - tall * 0.12, tall * 0.14, tall * 0.14)
              return
            }
            pen.fillStyle = dark
            pen.beginPath()
            if (rand(key * 2.2) > 0.4) {
              pen.moveTo(x, y - tall)
              pen.lineTo(x + tall * 0.24, y + 2)
              pen.lineTo(x - tall * 0.24, y + 2)
            } else pen.ellipse(x, y - tall * 0.45, tall * 0.33, tall * 0.48, 0, 0, 7)
            pen.fill()
          })

        // Houses, and then a good deal more than houses.
        if (depth > 0 && depth < 4)
          along(0.062, (x, y, key) => {
            const luck = rand(key * 7.7)
            if (luck > 0.34 + look.town * 0.6) return
            const grows = look.town * rand(key * 3.3) ** 2
            const w = size * (0.022 + rand(key * 1.3) * 0.02)
            const h = size * (0.024 + rand(key * 2.9) * 0.016 + grows * 0.22)
            pen.fillStyle = dark
            pen.fillRect(x - w / 2, y - h, w, h + 3)
            if (grows < 0.12) {
              pen.beginPath()
              pen.moveTo(x - w * 0.6, y - h)
              pen.lineTo(x, y - h - w * 0.5)
              pen.lineTo(x + w * 0.6, y - h)
              pen.fill()
            } else {
              // The side that gets what's left of the sun.
              pen.fillStyle = edge
              pen.fillRect(x - w / 2, y - h, Math.max(1, w * 0.08), h)
            }
            window(x - w / 2, y - h, w, h, key)
          })

        // Rumtech. All glass, and every floor with the lights on.
        if (depth === 3 && look.tech > 0) {
          const x = middle + shift - reach * 0.88
          const y = top(x)
          const h = reach * 0.5 * look.tech
          const w = reach * 0.085
          const glass = pen.createLinearGradient(x - w, 0, x + w, 0)
          glass.addColorStop(0, css(mixed(tone('low'), tone('top'), 0.3)))
          glass.addColorStop(0.5, css(tone('top')))
          glass.addColorStop(1, css(tone('near')))
          pen.fillStyle = glass
          pen.beginPath()
          pen.moveTo(x - w / 2, y + 4)
          pen.lineTo(x - w * 0.42, y - h)
          pen.lineTo(x + w * 0.1, y - h * 1.08)
          pen.lineTo(x + w / 2, y - h * 0.9)
          pen.lineTo(x + w / 2, y + 4)
          pen.fill()
          pen.fillStyle = 'rgb(150 220 255 / 0.5)'
          for (let floor = 0; floor < 22; floor++) {
            const at = y - (h * floor) / 23
            pen.globalAlpha = 0.35 + 0.35 * rand(floor + Math.floor(t * 0.7))
            pen.fillRect(x - w * 0.42, at, w * 0.86, Math.max(1, h * 0.012))
          }
          pen.globalAlpha = 1
          if (h > 40) {
            pen.fillStyle = '#fff'
            pen.font = `700 ${w * 0.23}px Archivo, sans-serif`
            pen.textAlign = 'center'
            pen.fillText('RUMTECH', x, y - h * 0.8)
          }
        }

        // Chimneys, and what comes out of them.
        if ((depth === 2 || depth === 3) && look.works > 0)
          along(0.36, (x, y, key) => {
            if (rand(key * 4.4) > look.works * 0.85 || Math.abs(x - middle) < unit * 0.3) return
            const h = size * (0.13 + rand(key) * 0.08)
            const w = size * 0.022
            pen.fillStyle = dark
            pen.fillRect(x - size * 0.075, y - size * 0.045, size * 0.17, size * 0.06)
            for (const stack of [0, 1, 2]) {
              const sx = x - size * 0.05 + stack * size * 0.045
              const sh = h * (0.7 + rand(key + stack) * 0.3)
              pen.beginPath()
              pen.moveTo(sx - w * 0.6, y)
              pen.lineTo(sx - w * 0.36, y - sh)
              pen.lineTo(sx + w * 0.36, y - sh)
              pen.lineTo(sx + w * 0.6, y)
              pen.fill()
              for (let one = 0; one < 6; one++) {
                const age = (t * 0.07 + one / 6 + rand(key + stack)) % 1
                const r = size * (0.03 + age * 0.14)
                pen.globalAlpha = (1 - age) * 0.8
                pen.drawImage(
                  puff(0.4 + smog * 0.55),
                  sx + age * size * 0.2 - r,
                  y - sh - age * size * 0.32 - r,
                  r * 2,
                  r * 2
                )
              }
              pen.globalAlpha = 1
              pen.fillStyle = dark
            }
          })

        // Oil wells, nodding. One for every one there is, as long as there's room to stand.
        if (depth > 1 && look.wells > 0) {
          const mine = Math.min(40, Math.ceil(look.wells / 3))
          for (let well = 0; well < mine; well++) {
            const side = well % 2 ? 1 : -1
            const x =
              middle + shift + side * size * (0.72 + well * 0.17 + rand(well + depth) * 0.08)
            if (x < -40 || x > width + 40) continue
            const y = top(x)
            const s = size * 0.075
            const nod = Math.sin(t * 1.5 + well * 1.9 + depth) * 0.26
            pen.strokeStyle = dark
            pen.fillStyle = dark
            pen.lineWidth = Math.max(1, s * 0.1)
            pen.beginPath()
            pen.moveTo(x - s * 0.3, y)
            pen.lineTo(x, y - s * 0.8)
            pen.lineTo(x + s * 0.3, y)
            const dx = Math.cos(nod) * s * 0.7
            const dy = Math.sin(nod) * s * 0.7
            pen.moveTo(x - dx, y - s * 0.8 - dy)
            pen.lineTo(x + dx, y - s * 0.8 + dy)
            pen.moveTo(x + dx, y - s * 0.8 + dy)
            pen.lineTo(x + dx, y)
            pen.stroke()
            pen.beginPath()
            pen.arc(x - dx, y - s * 0.8 - dy, s * 0.17, 0, 7)
            pen.fill()
          }
        }

        const inks = { dark, edge }
        const place = (what: Landmark, at: number, tall: number, up: number, many = 1) => {
          const x = middle + shift + at * reach
          const s = reach * tall
          if (up > 0 && x > -s && x < width + s)
            stand(pen, what, x, top(x) + 3, s, inks, { t, up, many })
        }
        // One of everything he's put up, further out the later it comes.
        if (depth === 3) {
          place('hall', 0.66, 0.24, look.hall)
          place('envelopes', 0.42, 0.2, look.envelopes, Math.round(look.envelopes))
          place('bank', -0.62, 0.21, look.bank, Math.round(look.taxes))
          place('island', 0.98, 0.2, look.island)
          place('lobster', -1.13, 0.24, look.lunch)
          place('ballots', 1.27, 0.22, look.ballots, Math.round(look.ballots))
          place('papers', 1.54, 0.23, look.papers)
          place('school', -1.43, 0.24, look.school)
          place('court', -1.76, 0.24, look.judges)
          place('locked', 1.85, 0.25, look.locked)
        }
        if ((depth === 2 || depth === 3) && look.loud > 0.02)
          for (const at of [-2.3, -1.6, -0.98, -0.46, 0.8, 1.4, 2.2])
            place('loud', at + depth * 0.03, 0.19, look.loud)
        if (depth > 1 && depth < 4 && look.selling > 0)
          for (let one = 0; one < 3 + Math.min(6, look.sold / 4); one++) {
            const side = (one + depth) % 2 ? -1 : 1
            const at = side * (0.36 + one * 0.25 + rand(one * 7 + depth) * 0.1)
            // Not behind the name, or you can't read either.
            if (depth === 2 && look.name > 0 && at > 0.36 && at < 1.9) continue
            place('board', at, 0.1, look.selling, look.sold - one * 2 - (depth - 2))
          }

        // Statues, and more of them all the time.
        if (depth > 0 && depth < 4 && look.statues > 0) {
          const mine = Math.min(24, Math.ceil((look.statues - (depth - 1)) / 3))
          const s = size * (0.13 + Math.min(0.117, look.statues * 0.0016))
          const gold = css(mixed([196, 160, 84], tone('near'), 0.42 + smog * 0.2))
          for (let one = 0; one < mine; one++) {
            const side = (one + depth) % 2 ? 1 : -1
            const x =
              middle + shift + side * size * (0.62 + one * 0.29 + rand(one * 3 + depth) * 0.12)
            if (x < -60 || x > width + 60) continue
            stand(pen, 'statue', x, top(x), s, { dark, edge: gold })
          }
        }

        // The new name, in letters as big as houses.
        if (depth === 2 && look.name > 0) {
          const letters = 'RUMMAGETON'
          const tall = reach * 0.17 * look.name
          pen.font = `800 ${tall}px Archivo, sans-serif`
          pen.textAlign = 'center'
          for (let at = 0; at < letters.length; at++) {
            const x = middle + shift + reach * (0.46 + at * 0.145)
            const y = top(x)
            pen.save()
            pen.translate(x, y)
            pen.rotate((rand(at * 5.1) - 0.5) * 0.1)
            pen.fillStyle = dark
            pen.fillRect(-tall * 0.2, -tall * 0.1, tall * 0.05, tall * 0.2)
            pen.fillRect(tall * 0.15, -tall * 0.1, tall * 0.05, tall * 0.2)
            pen.fillStyle = css(mixed([255, 246, 228], tone('low'), 0.2 + smog * 0.3))
            pen.fillText(letters[at], 0, -tall * 0.06)
            pen.restore()
          }
        }

        // The balloons from the parades, going round over the roofs.
        if (depth === 3 && look.balloons > 0)
          for (let one = 0; one < Math.min(8, Math.ceil(look.balloons / 3)); one++) {
            const x = ((one * 0.29 + t * 0.006) % 1.2) * width - width * 0.1
            const s = reach * (0.36 + rand(one * 3) * 0.14)
            stand(pen, 'balloon', x, top(x) - s * (0.2 + rand(one) * 0.3), s, inks, {
              t: t + one * 2,
              up: Math.min(1, look.balloons - one * 3),
              lean: Math.sin(t * 0.7 + one) * 0.06,
            })
          }

        // Fires, once people have had enough.
        if (depth > 0 && look.fire > 0)
          along(0.27, (x, y, key) => {
            if (rand(key * 8.8) > look.fire * 0.75) return
            const beat = 0.8 + 0.2 * Math.sin(t * 9 + key) + 0.12 * Math.sin(t * 17 + key * 2)
            const r = size * (0.09 + rand(key) * 0.08) * beat
            pen.globalCompositeOperation = 'lighter'
            pen.globalAlpha = 0.75 * Math.min(1, look.fire * 1.4)
            pen.drawImage(light(), x - r, y - r * 1.15, r * 2, r * 2)
            pen.globalCompositeOperation = 'source-over'
            for (let one = 0; one < 5; one++) {
              const age = (t * 0.09 + one / 5 + rand(key)) % 1
              const s = size * (0.04 + age * 0.17)
              pen.globalAlpha = (1 - age) * 0.7
              pen.drawImage(
                puff(0.95),
                x + age * size * 0.24 - s,
                y - age * size * 0.5 - s,
                s * 2,
                s * 2
              )
            }
            pen.globalAlpha = 1
          })

        // People, with signs. They all face the screen.
        if (depth === 4 && look.crowd > 0) {
          const many = Math.floor(look.crowd * 150)
          for (let one = 0; one < many; one++) {
            const x = width * rand(one * 1.7)
            const y = top(x) + height * 0.03 + rand(one * 4.1) * height * 0.08
            const s = Math.max(4, height * (0.012 + rand(one * 2.2) * 0.008))
            const hop = Math.abs(Math.sin(t * 3 + one)) * s * 0.3
            pen.fillStyle = css(mixed(tone('near'), tone('low'), 0.12 + rand(one * 3.9) * 0.2))
            pen.beginPath()
            pen.arc(x, y - s * 1.5 - hop, s * 0.34, 0, 7)
            pen.fill()
            pen.fillRect(x - s * 0.36, y - s * 1.2 - hop, s * 0.72, s * 1.7)
            if (one % 6 === 0) {
              pen.fillRect(x + s * 0.3, y - s * 3 - hop, s * 0.12, s * 2.2)
              pen.fillStyle = css(mixed(tone('low'), [255, 255, 255], 0.3), 0.9)
              pen.fillRect(x - s * 0.5, y - s * 3.7 - hop, s * 1.7, s)
            } else if (one % 11 === 0) {
              pen.globalCompositeOperation = 'lighter'
              pen.drawImage(light(), x - s, y - s * 4 - hop, s * 2.6, s * 2.6)
              pen.globalCompositeOperation = 'source-over'
            }
          }
        }

        // Tanks go past at the front.
        if (depth === 3 && look.army > 0)
          for (let tank = 0; tank < 7; tank++) {
            const x = ((tank * 0.17 + t * 0.012) % 1.2) * width - width * 0.1
            const y = top(x)
            const s = Math.max(14, size * 0.075) * look.army
            const near = css(tone('near'))
            stand(pen, 'tank', x, y, s, { dark: near, edge: near })
          }

        // The air between this and the next one.
        const mist = pen.createLinearGradient(
          0,
          horizon - height * 0.05,
          0,
          horizon + height * 0.24
        )
        const thick = (1 - part) * (0.3 + smog * 0.36)
        mist.addColorStop(0, css(tone('haze'), 0))
        mist.addColorStop(0.5, css(tone('haze'), thick))
        mist.addColorStop(1, css(tone('haze'), 0))
        pen.fillStyle = mist
        pen.fillRect(0, horizon - height * 0.05, width, height * 0.3)

        // The big screen stands on the second hill from the front.
        if (depth === 3) this.stand(screen, top, css(tone('near')), look)
      })

      // The weather, now that it's his.
      const damp = {
        dark: css(mixed(tone('top'), tone('haze'), 0.4)),
        edge: css(mixed(tone('haze'), [235, 215, 205], 0.35)),
      }
      if (look.weather > 0)
        for (let one = 0; one < 3; one++) {
          const x = ((one * 0.41 + 0.1 + t * 0.004) % 1.3) * width - width * 0.15
          const s = Math.min(width, height) * (0.17 + rand(one * 5) * 0.08)
          stand(pen, 'cloud', x, horizon * (0.34 + rand(one * 2) * 0.24), s, damp, {
            t,
            up: look.weather,
          })
        }

      // Fireworks. It's always some holiday or other.
      if (look.holidays > 0) {
        pen.globalCompositeOperation = 'lighter'
        for (let one = 0; one < Math.min(6, Math.ceil(look.holidays / 2)); one++) {
          const beat = t * 0.36 + rand(one * 3) * 5
          const age = beat % 1
          const go = Math.floor(beat) + one * 31
          const x = width * (0.06 + rand(go) * 0.88)
          const y = horizon * (0.14 + rand(go * 2) * 0.42)
          const r = Math.min(width, height) * (0.05 + rand(go * 3) * 0.06) * (1 - (1 - age) ** 3)
          pen.fillStyle = SPARKS[go % SPARKS.length]
          pen.globalAlpha = (1 - age) * 0.9
          for (let spark = 0; spark < 22; spark++) {
            const way = (spark / 22) * Math.PI * 2
            const out = r * (spark % 2 ? 1 : 0.62)
            pen.beginPath()
            pen.arc(x + Math.cos(way) * out, y + Math.sin(way) * out + age * age * 16, 1.8, 0, 7)
            pen.fill()
          }
        }
        pen.globalAlpha = 1
        pen.globalCompositeOperation = 'source-over'
      }

      // Envelopes on their way to somebody.
      for (let one = 0; one < Math.min(14, look.envelopes); one++) {
        const gone = (t * (0.02 + rand(one) * 0.02) + rand(one * 4)) % 1
        const x = width * (gone * 1.2 - 0.1)
        const y = horizon * (0.6 + rand(one * 6) * 0.4) + Math.sin(t * 1.3 + one) * 14
        stand(pen, 'envelopes', x, y, 90, INKLESS, { lean: Math.sin(t + one) * 0.4 })
      }

      // Drones, with their lights on.
      if (look.drones > 0)
        for (let one = 0; one < Math.ceil(look.drones * 9); one++) {
          const x = width * (0.5 + 0.56 * Math.sin(t * (0.05 + rand(one) * 0.05) + one * 2.1))
          const y = horizon * (0.16 + rand(one * 3) * 0.5) + Math.sin(t * 0.9 + one) * 8
          const down = height * 0.36
          const sway = Math.sin(t * 0.5 + one * 3) * 50
          const beam = pen.createLinearGradient(0, y, 0, y + down)
          beam.addColorStop(0, 'rgb(255 60 50 / 0.36)')
          beam.addColorStop(1, 'rgb(255 60 50 / 0)')
          pen.fillStyle = beam
          pen.beginPath()
          pen.moveTo(x, y)
          pen.lineTo(x + sway - 34, y + down)
          pen.lineTo(x + sway + 34, y + down)
          pen.fill()
          pen.fillStyle = css(tone('near'))
          pen.fillRect(x - 11, y - 2, 22, 3)
          pen.fillRect(x - 4, y - 4, 8, 7)
          pen.fillStyle = Math.sin(t * 7 + one) > 0 ? '#ff4a3a' : '#5c1712'
          pen.fillRect(x - 1.5, y + 1, 3, 3)
        }

      // And over all of it, what everybody's breathing.
      if (smog > 0.05) {
        for (let one = 0; one < 12; one++) {
          const x =
            ((rand(one) * 1.6 + t * 0.006 * (1 + rand(one * 2))) % 1.6) * width - width * 0.3
          const r = width * (0.16 + rand(one * 4) * 0.14)
          pen.globalAlpha = smog * 0.34
          pen.drawImage(
            puff(0.55),
            x - r,
            horizon * (0.5 + rand(one * 6) * 0.7) - r * 0.5,
            r * 2,
            r
          )
        }
        pen.globalAlpha = 1
        pen.fillStyle = css(tone('haze'), smog * 0.12)
        pen.fillRect(0, 0, width, height)
      }
    },

    /** The big screen itself: two legs, a frame, and the light that falls out of it. */
    stand(
      { x, y, w, h }: { x: number; y: number; w: number; h: number },
      top: (x: number) => number,
      dark: string,
      look: WorldLook
    ) {
      const frame = Math.max(3, w * 0.012)
      const shine = pen.createRadialGradient(
        x + w / 2,
        y + h * 0.7,
        0,
        x + w / 2,
        y + h * 0.7,
        w * 0.95
      )
      shine.addColorStop(0, `rgb(255 236 200 / ${0.3 - look.smog * 0.1})`)
      shine.addColorStop(1, 'rgb(255 236 200 / 0)')
      pen.fillStyle = shine
      pen.fillRect(x - w, y - h, w * 3, h * 3.4)
      pen.fillStyle = dark
      for (const leg of [0.2, 0.8]) {
        const at = x + w * leg
        const foot = top(at) + 10
        pen.fillRect(at - w * 0.014, y + h - 2, w * 0.028, Math.max(0, foot - y - h))
      }
      pen.strokeStyle = dark
      pen.lineWidth = w * 0.008
      pen.beginPath()
      pen.moveTo(x + w * 0.2, y + h)
      pen.lineTo(x + w * 0.8, top(x + w * 0.8))
      pen.moveTo(x + w * 0.8, y + h)
      pen.lineTo(x + w * 0.2, top(x + w * 0.2))
      pen.stroke()
      pen.fillRect(x - frame, y - frame, w + frame * 2, h + frame * 2)
      // His colours, down both sides.
      if (look.banners > 0)
        for (const side of [-1, 1]) {
          const bw = w * 0.07
          const bx = side < 0 ? x - frame - bw * 1.5 : x + w + frame + bw * 0.5
          const long = h * 0.8 * look.banners
          pen.fillStyle = '#9c2a1f'
          pen.beginPath()
          pen.moveTo(bx, y)
          pen.lineTo(bx + bw, y)
          pen.lineTo(bx + bw, y + long)
          pen.lineTo(bx + bw / 2, y + long - bw * 0.4)
          pen.lineTo(bx, y + long)
          pen.fill()
          pen.fillStyle = '#f2e3c2'
          pen.font = `900 ${bw * 0.7}px Georgia, serif`
          pen.textAlign = 'center'
          pen.fillText('R', bx + bw / 2, y + Math.min(long * 0.4, bw * 1.6))
        }
    },
  }
}

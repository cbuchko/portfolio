type Mote = {
  x: number
  y: number
  vx: number
  vy: number
  fall: number
  age: number
  life: number
  size: number
  colour: string
  turn: number
  spin: number
  round?: boolean
}
type Words = {
  x: number
  y: number
  text: string
  age: number
  size: number
  colour: string
  toss: number
}
type Visitor = {
  x: number
  y: number
  toX: number
  toY: number
  wait: number
  press: number
  colour: number
  name: string
  clicker: boolean
  angle: number
  far: number
  leaving: boolean
}
const MOST_MOTES = 420
const MOST_WORDS = 36

/** How the visitors look, going by how the page does. The first of them are all the same arrow. */
const COATS = [
  ['#ffffff'],
  ['#ffffff', '#1f4fe0', '#e23b2e', '#12a05c'],
  ['#ffffff', '#ffe9a8', '#cfe4ff', '#d9f3c4'],
  ['#ffffff', '#ffd76a', '#ff9f9f', '#a7d2ff'],
  ['#ffffff'],
]
const NAMES = [
  'Keith',
  'Somebody’s mother',
  'A dentist',
  'Belgium',
  'Just looking',
  'Here for the mug',
  'Lost',
  'A neighbour',
  'Bored at work',
  'The cat',
  'Denmark',
  'Sent by a cousin',
  'Looking for the exit',
  'A retired judge',
  'Meant to be asleep',
  'Second visit today',
  'Three children in a coat',
]

const FONTS = [
  '"Times New Roman", Times, serif',
  'Verdana, Geneva, sans-serif',
  'Archivo, "Helvetica Neue", sans-serif',
  'Archivo, "Helvetica Neue", sans-serif',
]

const arrow = (pen: CanvasRenderingContext2D) => {
  pen.beginPath()
  pen.moveTo(0, 0)
  pen.lineTo(0, 15.5)
  pen.lineTo(3.7, 12)
  pen.lineTo(6.2, 17.8)
  pen.lineTo(8.8, 16.7)
  pen.lineTo(6.3, 11)
  pen.lineTo(11.2, 11)
  pen.closePath()
}

/** One sheet of glass over the whole page, for everything that flies, falls or walks about. */
export class Stage {
  private pen: CanvasRenderingContext2D
  private motes: Mote[] = []
  private words: Words[] = []
  private visitors: Visitor[] = []
  private arrows = new Map<string, HTMLCanvasElement>()
  private places: DOMRect[] = []
  /** Things in front of the page. Visitors go behind them. */
  private covers: DOMRect[] = []
  private button: DOMRect | null = null
  private look = 0
  private width = 0
  private height = 0
  /** Visitors keep to the page. They've got no business with the list. */
  private bounds = { left: 0, right: 0, bottom: 0 }
  private ratio = 1
  private blank = true
  /** How far along the colours and the type are. Everybody visiting dresses to match. */
  private coat = 0
  private font = 0
  ink = '#000'
  crowd = 0
  clickers = 0
  calm = false
  /** Where the planet is, once there is one. */
  planet: { x: number; y: number; r: number } | null = null
  onVisitorClick?: (x: number, y: number) => void

  constructor(
    private canvas: HTMLCanvasElement,
    private root: HTMLElement
  ) {
    this.pen = canvas.getContext('2d')!
    this.fit()
  }

  fit() {
    this.ratio = Math.min(window.devicePixelRatio || 1, 2)
    this.width = window.innerWidth
    this.height = window.innerHeight
    this.canvas.width = Math.round(this.width * this.ratio)
    this.canvas.height = Math.round(this.height * this.ratio)
    this.look = 0
  }

  middle(selector: string) {
    const box = this.root.querySelector(selector)?.getBoundingClientRect()
    return box?.width ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null
  }

  /** `toss` throws it to one side to fall away, instead of letting it rise. */
  say(x: number, y: number, text: string, colour = this.ink, size = 16, toss = 0) {
    if (this.words.length >= MOST_WORDS) this.words.shift()
    this.words.push({ x, y, text, age: 0, size, colour, toss })
  }

  burst(
    x: number,
    y: number,
    count: number,
    colours: string[],
    {
      speed = 180,
      fall = 500,
      size = 5,
      life = 0.8,
      up = 0,
      round,
    }: {
      speed?: number
      fall?: number
      size?: number
      life?: number
      up?: number
      round?: boolean
    } = {}
  ) {
    const many = this.calm ? Math.ceil(count / 4) : count
    for (let made = 0; made < many && this.motes.length < MOST_MOTES; made++) {
      const angle = Math.random() * Math.PI * 2
      const push = speed * (0.35 + Math.random() * 0.65)
      this.motes.push({
        x,
        y,
        vx: Math.cos(angle) * push,
        vy: Math.sin(angle) * push - up,
        fall,
        age: 0,
        life: life * (0.6 + Math.random() * 0.6),
        size: size * (0.6 + Math.random() * 0.8),
        colour: colours[made % colours.length],
        turn: Math.random() * 6,
        spin: (Math.random() - 0.5) * 10,
        round,
      })
    }
  }

  frame(dt: number, now: number) {
    const { pen } = this
    const busy = this.motes.length || this.words.length || this.visitors.length || this.crowd
    if (!busy && this.blank) return
    pen.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
    pen.clearRect(0, 0, this.width, this.height)
    this.blank = !busy
    if (!busy) return
    this.moveVisitors(dt, now)
    this.moveMotes(dt)
    this.moveWords(dt)
  }

  private moveMotes(dt: number) {
    const { pen } = this
    let kept = 0
    for (const mote of this.motes) {
      mote.age += dt
      if (mote.age >= mote.life) continue
      this.motes[kept++] = mote
      mote.vy += mote.fall * dt
      mote.x += mote.vx * dt
      mote.y += mote.vy * dt
      mote.turn += mote.spin * dt
      const left = 1 - mote.age / mote.life
      pen.globalAlpha = Math.min(1, left * 2)
      const half = mote.size / 2
      if (mote.round) {
        pen.fillStyle = mote.colour
        pen.beginPath()
        pen.arc(mote.x, mote.y, half * (0.4 + left * 0.6), 0, 7)
        pen.fill()
      } else {
        pen.fillStyle = mote.colour
        pen.fillRect(
          mote.x - half,
          mote.y - half,
          mote.size,
          mote.vy > 400 && !mote.fall ? 9 : mote.size
        )
      }
    }
    this.motes.length = kept
    pen.globalAlpha = 1
  }

  private covered(x: number, y: number) {
    return this.covers.some(
      ({ left, right, top, bottom }) => x > left && x < right && y > top && y < bottom + 20
    )
  }

  private moveWords(dt: number) {
    const { pen } = this
    let kept = 0
    pen.textAlign = 'center'
    pen.lineJoin = 'round'
    const dark = this.coat > 3
    for (const word of this.words) {
      word.age += dt
      if (word.age >= 0.95) continue
      this.words[kept++] = word
      // Never over something that's being read.
      if (this.covered(word.x, word.y)) continue
      const done = word.age / 0.95
      const rise = 1 - (1 - done) ** 3
      pen.globalAlpha = done < 0.6 ? 1 : (1 - done) / 0.4
      const pop =
        word.age < 0.09
          ? 0.7 + (word.age / 0.09) * 0.45
          : Math.max(1, 1.15 - (word.age - 0.09) * 1.5)
      pen.font = `700 ${word.size * pop}px ${FONTS[this.font]}`
      pen.strokeStyle = dark ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.85)'
      pen.lineWidth = 3
      const x = word.x + word.toss * word.age
      const y = word.toss ? word.y - 150 * word.age + 230 * word.age ** 2 : word.y - rise * 52
      pen.strokeText(word.text, x, y)
      pen.fillStyle = word.colour
      pen.fillText(word.text, x, y)
    }
    this.words.length = kept
    pen.globalAlpha = 1
  }

  // ————————————————————————————————————————————————— everybody else

  private arrowFor(colour: string) {
    const kept = this.arrows.get(colour)
    if (kept) return kept
    const canvas = document.createElement('canvas')
    canvas.width = 32
    canvas.height = 44
    const pen = canvas.getContext('2d')!
    pen.scale(2, 2)
    pen.translate(2, 2)
    arrow(pen)
    pen.fillStyle = colour
    pen.strokeStyle = '#000'
    pen.lineWidth = 1.3
    pen.lineJoin = 'round'
    pen.stroke()
    pen.fill()
    this.arrows.set(colour, canvas)
    return canvas
  }

  /** Everybody goes at once. */
  empty() {
    this.visitors = []
  }

  wear(coat: number, font: number) {
    this.font = font
    if (coat === this.coat) return
    this.coat = coat
    this.arrows.clear()
  }

  /** Reads the page a couple of times a second at most, never every frame. */
  private lookAround(now: number) {
    if (now < this.look) return
    this.look = now + 300
    this.button =
      (
        this.root.querySelector('.pinned .refresh') ?? this.root.querySelector('.site .refresh')
      )?.getBoundingClientRect() ?? null
    const view = this.root.querySelector('.view')?.getBoundingClientRect()
    if (view) this.bounds = { left: view.left, right: view.right, bottom: view.bottom }
    this.covers = [...this.root.querySelectorAll('.dock, .card, .popup')].map((one) =>
      one.getBoundingClientRect()
    )
    this.places = []
    for (const element of this.root.querySelectorAll('.site [data-bit]')) {
      const box = element.getBoundingClientRect()
      if (box.bottom > 40 && box.top < this.bounds.bottom - 160 && box.width) this.places.push(box)
    }
  }

  private moveVisitors(dt: number, now: number) {
    const { pen, visitors, planet } = this
    this.lookAround(now)
    const staying = visitors.filter(({ leaving }) => !leaving).length
    if (staying < this.crowd && Math.random() < dt * 5) this.arrive()
    else if (staying > this.crowd) {
      const one = visitors.find(({ leaving }) => !leaving)
      if (one) {
        one.leaving = true
        one.toX = -40
        one.toY = one.y + (Math.random() - 0.5) * 300
      }
    }
    let kept = 0
    let clicking = 0
    for (const visitor of visitors) {
      if (planet && !visitor.leaving) {
        visitor.angle += dt * (0.5 / visitor.far)
        const to = {
          x: planet.x + Math.cos(visitor.angle) * planet.r * visitor.far,
          y: planet.y + Math.sin(visitor.angle) * planet.r * visitor.far * 0.92,
        }
        visitor.x += (to.x - visitor.x) * Math.min(1, dt * 3)
        visitor.y += (to.y - visitor.y) * Math.min(1, dt * 3)
      } else {
        visitor.clicker = !visitor.leaving && clicking < this.clickers
        if (visitor.clicker) clicking += 1
        this.walk(visitor, dt)
      }
      if (visitor.leaving && (visitor.x < -30 || visitor.x > this.width + 30)) continue
      visitors[kept++] = visitor
      const { x, y } = visitor
      if (x > this.bounds.right - 14 || y > this.bounds.bottom - 18) continue
      if (
        this.covers.some(
          ({ left, right, top, bottom }) => x > left - 14 && x < right && y > top - 20 && y < bottom
        )
      )
        continue
      const coats = COATS[this.coat]
      const colour = coats[visitor.colour % coats.length]
      const size = planet ? 0.62 : 1 - visitor.press * 0.22
      pen.save()
      pen.translate(visitor.x, visitor.y)
      if (planet) pen.rotate(visitor.angle + Math.PI)
      pen.scale(size, size)
      pen.globalAlpha = visitor.leaving ? 0.6 : 0.92
      pen.drawImage(this.arrowFor(colour), -2, -2, 16, 22)
      if (this.coat > 2 && visitor.colour % 6 === 0 && !planet) {
        pen.font = `600 10px ${FONTS[this.font]}`
        pen.textAlign = 'left'
        const wide = pen.measureText(visitor.name).width
        pen.fillStyle = colour
        pen.beginPath()
        pen.rect(11, 14, wide + 10, 15)
        pen.fill()
        pen.fillStyle = '#120f0e'
        pen.fillText(visitor.name, 16, 25)
      }
      pen.restore()
    }
    visitors.length = kept
    pen.globalAlpha = 1
  }

  private arrive() {
    const { right, bottom } = this.bounds
    const side = Math.random() < 0.5
    const id = Math.floor(Math.random() * 1000)
    this.visitors.push({
      x: side ? -20 : Math.random() * right,
      y: side ? Math.random() * bottom : bottom + 20,
      toX: this.width / 2,
      toY: this.height / 2,
      wait: 0,
      press: 0,
      colour: id,
      name: NAMES[Math.floor(Math.random() * NAMES.length)],
      clicker: false,
      angle: Math.random() * Math.PI * 2,
      far: 1.12 + Math.random() * 0.5,
      leaving: false,
    })
  }

  private walk(visitor: Visitor, dt: number) {
    const dx = visitor.toX - visitor.x
    const dy = visitor.toY - visitor.y
    const away = Math.hypot(dx, dy)
    visitor.press = Math.max(0, visitor.press - dt * 7)
    if (visitor.leaving) {
      visitor.x += (dx / (away || 1)) * 260 * dt
      visitor.y += (dy / (away || 1)) * 260 * dt
      return
    }
    if (away > 3) {
      // Quick across the page and slow at the end, the way a hand does it.
      const step = Math.min(away, Math.max(26, away * 3.4) * dt)
      visitor.x += (dx / away) * step
      visitor.y += (dy / away) * step
      return
    }
    visitor.wait -= dt
    if (visitor.wait > 0) return
    if (visitor.clicker && this.button) {
      const { left, top, width, height } = this.button
      const home =
        visitor.toX >= left &&
        visitor.toX <= left + width &&
        visitor.toY >= top &&
        visitor.toY <= top + height
      if (home) {
        visitor.press = 1
        this.onVisitorClick?.(visitor.x, visitor.y)
        visitor.wait = 0.8 + Math.random() * 1.4
        if (Math.random() < 0.8) return
      }
      visitor.toX = left + width * (0.12 + Math.random() * 0.76)
      visitor.toY = top + height * (0.35 + Math.random() * 0.55)
      return
    }
    const place = this.places[Math.floor(Math.random() * this.places.length)]
    if (!place) {
      visitor.wait = 1
      return
    }
    visitor.toX = Math.min(this.bounds.right - 16, place.left + Math.random() * place.width)
    visitor.toY = Math.max(
      10,
      Math.min(this.bounds.bottom - 150, place.top + Math.random() * place.height)
    )
    visitor.wait = 0.4 + Math.random() * 3
    if (Math.random() < 0.4) visitor.press = 1
  }
}

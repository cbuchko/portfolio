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
  round?: boolean
}
const MOST_MOTES = 420
/** Everything that's nearer than the page is. */
const IN_FRONT = '.dock, .card, .popup, .cards-left > *, .table, .desk, .desk-ready'
const MOST_WORDS = 36
/** How long some words last, in seconds, and how many places they're put in on the way. */
const LASTS = 0.95
const STOPS = 19
/** How much bigger they get as they turn up. They're drawn this big, so that they're never blurred. */
const POPS = 1.15
/** Milliseconds between looking at what's in front of the page. */
const LOOKS = 300

const FONTS = [
  '"Times New Roman", Times, serif',
  'Verdana, Geneva, sans-serif',
  'Archivo, "Helvetica Neue", sans-serif',
  'Archivo, "Helvetica Neue", sans-serif',
]

const popAt = (age: number) =>
  age < 0.09 ? 0.7 + (age / 0.09) * 0.45 : Math.max(1, POPS - (age - 0.09) * 1.5)

/**
 * One sheet of glass over the whole page, for everything that flies or falls. It's only there while
 * something is. Words are drawn the once, and the browser does the moving.
 */
export class Stage {
  private glass = document.createElement('canvas')
  private pen = this.glass.getContext('2d')!
  private motes: Mote[] = []
  private words: HTMLElement[] = []
  /** Things in front of the page. Words go behind them. */
  private covers: DOMRect[] = []
  private looked = -Infinity
  private ratio = 1
  /** What was drawn on last time, so that's all there is to clean. */
  private left = 0
  private top = 0
  private right = 0
  private bottom = 0
  /** How far along the colours and the type are. */
  private coat = 0
  private font = 0
  ink = '#000'
  calm = false

  /** `busy` is told as soon as there's something to be drawn. */
  constructor(
    private box: HTMLElement,
    private root: HTMLElement,
    private busy: () => void
  ) {
    this.glass.hidden = true
    box.append(this.glass)
    this.fit()
  }

  fit() {
    this.ratio = Math.min(window.devicePixelRatio || 1, 2)
    this.glass.width = Math.round(window.innerWidth * this.ratio)
    this.glass.height = Math.round(window.innerHeight * this.ratio)
    this.looked = -Infinity
  }

  stop() {
    this.motes = []
    this.words = []
    this.box.replaceChildren()
  }

  wear(coat: number, font: number) {
    this.coat = coat
    this.font = font
  }

  middle(selector: string) {
    const box = this.root.querySelector(selector)?.getBoundingClientRect()
    return box?.width ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null
  }

  private covered(x: number, y: number) {
    return this.covers.some(
      ({ left, right, top, bottom }) => x > left && x < right && y > top && y < bottom + 20
    )
  }

  /** `toss` throws it to one side to fall away, instead of letting it rise. */
  say(x: number, y: number, text: string, colour = this.ink, size = 16, toss = 0) {
    const now = performance.now()
    if (now - this.looked > LOOKS) {
      this.looked = now
      this.covers = [...this.root.querySelectorAll(IN_FRONT)].map((one) =>
        one.getBoundingClientRect()
      )
    }
    if (this.words.length >= MOST_WORDS) this.words.shift()?.remove()
    const { canvas, wide, tall } = this.letters(text, colour, size)
    this.box.append(canvas)
    this.words.push(canvas)
    const steps = Array.from({ length: STOPS + 1 }, (_, step) => {
      const done = step / STOPS
      const age = done * LASTS
      const right = x + toss * age
      const down = toss ? y - 150 * age + 230 * age ** 2 : y - (1 - (1 - done) ** 3) * 52
      return {
        transform: `translate(${(right - wide / 2).toFixed(1)}px, ${(down - tall / 2).toFixed(1)}px) scale(${(popAt(age) / POPS).toFixed(3)})`,
        // Never over something that's being read.
        opacity: this.covered(right, down) ? 0 : done < 0.6 ? 1 : (1 - done) / 0.4,
      }
    })
    canvas.animate(steps, { duration: LASTS * 1000, fill: 'forwards' }).onfinish = () => {
      canvas.remove()
      this.words = this.words.filter((one) => one !== canvas)
    }
  }

  private letters(text: string, colour: string, size: number) {
    const canvas = document.createElement('canvas')
    const pen = canvas.getContext('2d')!
    const font = `700 ${size * POPS}px ${FONTS[this.font]}`
    pen.font = font
    const wide = Math.ceil(pen.measureText(text).width + 10)
    const tall = Math.ceil(size * POPS * 2)
    canvas.width = wide * this.ratio
    canvas.height = tall * this.ratio
    canvas.style.width = `${wide}px`
    canvas.style.height = `${tall}px`
    pen.scale(this.ratio, this.ratio)
    pen.font = font
    pen.textAlign = 'center'
    pen.lineJoin = 'round'
    pen.strokeStyle = this.coat > 3 ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.85)'
    pen.lineWidth = 3
    pen.strokeText(text, wide / 2, tall / 2)
    pen.fillStyle = colour
    pen.fillText(text, wide / 2, tall / 2)
    return { canvas, wide, tall }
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
        round,
      })
    }
    this.busy()
  }

  /** Moves everything on a bit, and says whether there's still anything to move. */
  frame(dt: number) {
    const { pen, glass, motes } = this
    if (!motes.length && glass.hidden) return false
    pen.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
    pen.clearRect(this.left, this.top, this.right - this.left, this.bottom - this.top)
    glass.hidden = !motes.length
    this.left = this.top = 1e5
    this.right = this.bottom = 0
    let kept = 0
    for (const mote of motes) {
      mote.age += dt
      if (mote.age >= mote.life) continue
      motes[kept++] = mote
      mote.vy += mote.fall * dt
      mote.x += mote.vx * dt
      mote.y += mote.vy * dt
      const { x, y, size, round } = mote
      const left = 1 - mote.age / mote.life
      const half = size / 2
      pen.globalAlpha = Math.min(1, left * 2)
      pen.fillStyle = mote.colour
      if (round) {
        pen.beginPath()
        pen.arc(x, y, half * (0.4 + left * 0.6), 0, 7)
        pen.fill()
      } else pen.fillRect(x - half, y - half, size, size)
      this.left = Math.min(this.left, x - half - 1)
      this.top = Math.min(this.top, y - half - 1)
      this.right = Math.max(this.right, x + half + 1)
      this.bottom = Math.max(this.bottom, y + half + 1)
    }
    motes.length = kept
    pen.globalAlpha = 1
    return true
  }
}

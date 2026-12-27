/**
 * Everybody visiting. Each of them's an arrow that the browser moves by itself, so nothing has to be
 * worked out while they're on their way. It's only when one of them gets somewhere that there's
 * anything to decide.
 */

type Visitor = {
  element: HTMLElement
  arrow: Element
  /** However it's getting there. */
  walk?: Animation
  name: HTMLElement
  colour: number
  x: number
  y: number
  /** When there's next something to do about them. */
  next: number
  leaving: boolean
}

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
/** The arrow's in a box of its own, because a browser can move a box without drawing it again. */
const ARROW =
  '<i><svg viewBox="-2 -2 16 22" width="16" height="22"><path d="M0 0V15.5L3.7 12L6.2 17.8L8.8 16.7L6.3 11H11.2Z"/></svg></i>'

/** Milliseconds between looking at where everything on the page is. */
const LOOKS = 900
/** Quick across the page and slow at the end, the way a hand does it. */
const EASE = 'cubic-bezier(0.15, 0.75, 0.35, 1)'
/** How much of the way's left goes down by this much a second, until it's nearly there. */
const EAGER = 3.4
const NEARLY = 7.6
const LEAVES_AT = 260
/** Milliseconds before they get there that they might as well have done. */
const NEAR = 60

const place = (x: number, y: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`

export class Crowd {
  private all: Visitor[] = []
  private places: DOMRect[] = []
  private view = { left: 0, top: 0, width: 0, height: 0 }
  private looked = -Infinity
  private comes = 0
  private coat = 0

  constructor(
    private box: HTMLElement,
    private page: Element
  ) {}

  /** Reads the page about once a second at most, and only when somebody wants to know. */
  private look(now: number) {
    if (now - this.looked < LOOKS) return
    this.looked = now
    const { left, top, width, height } = this.box.getBoundingClientRect()
    this.view = { left, top, width, height }
    this.places = []
    for (const element of this.page.querySelectorAll('[data-bit]')) {
      const box = element.getBoundingClientRect()
      if (box.width && box.bottom > 40 && box.top < top + height - 160) this.places.push(box)
    }
  }

  /** Has everybody dressed to match the page. */
  wear(coat: number) {
    if (coat === this.coat) return
    this.coat = coat
    for (const one of this.all) this.dress(one)
  }

  private dress({ element, name, colour }: Visitor) {
    const coats = COATS[this.coat]
    element.style.setProperty('--coat', coats[colour % coats.length])
    name.hidden = this.coat < 3 || colour % 6 > 0
  }

  empty() {
    if (!this.all.length) return
    this.all = []
    this.box.replaceChildren()
  }

  /** Whatever's due. It gives back how many seconds there'll be nothing to do for. */
  step(now: number, many: number) {
    const staying = this.all.filter(({ leaving }) => !leaving)
    if (staying.length < many && now >= this.comes) {
      this.arrive(now)
      this.comes = now + 60 + Math.random() * 280
    } else if (staying.length > many) {
      const one = staying.find(({ next }) => now >= next - 400)
      if (one) this.leave(one, now)
    }
    let next = staying.length < many ? this.comes : Infinity
    for (const one of [...this.all]) {
      if (now >= one.next - NEAR) {
        if (one.leaving) {
          one.element.remove()
          this.all = this.all.filter((other) => other !== one)
          continue
        }
        this.wander(one, now)
      }
      next = Math.min(next, one.next)
    }
    return Math.max(0, (next - now) / 1000)
  }

  private arrive(now: number) {
    this.look(now)
    const { width, height } = this.view
    const element = document.createElement('span')
    element.className = 'visitor'
    element.innerHTML = ARROW
    const name = document.createElement('b')
    name.textContent = NAMES[Math.floor(Math.random() * NAMES.length)]
    element.append(name)
    const side = Math.random() < 0.5
    const one: Visitor = {
      element,
      name,
      arrow: element.firstElementChild!,
      colour: Math.floor(Math.random() * 1000),
      x: side ? -20 : Math.random() * width,
      y: side ? Math.random() * height : height + 20,
      next: 0,
      leaving: false,
    }
    this.dress(one)
    element.style.transform = place(one.x, one.y)
    this.box.append(element)
    this.all.push(one)
    this.go(one, width / 2, height / 2, now, 0)
  }

  private go(one: Visitor, x: number, y: number, now: number, waits: number) {
    const away = Math.hypot(x - one.x, y - one.y)
    const takes = one.leaving
      ? away / LEAVES_AT
      : Math.log(Math.max(1, away / NEARLY)) / EAGER + 0.18
    const from = place(one.x, one.y)
    one.x = x
    one.y = y
    one.next = now + (takes + waits) * 1000
    const to = place(x, y)
    one.element.style.transform = to
    // Two at once and the browser gives up on both, and does them the slow way.
    one.walk?.cancel()
    one.walk = one.element.animate([{ transform: from }, { transform: to }], {
      duration: takes * 1000,
      easing: one.leaving ? 'linear' : EASE,
    })
  }

  private leave(one: Visitor, now: number) {
    one.leaving = true
    one.element.style.opacity = '0.6'
    this.go(one, -40, one.y + (Math.random() - 0.5) * 300, now, 0)
  }

  private wander(one: Visitor, now: number) {
    this.look(now)
    const { places, view } = this
    const spot = places[Math.floor(Math.random() * places.length)]
    if (!spot) {
      one.next = now + 1000
      return
    }
    const x = Math.min(view.width - 16, spot.left - view.left + Math.random() * spot.width)
    const y = spot.top - view.top + Math.random() * spot.height
    this.go(one, x, Math.max(10, Math.min(view.height - 150, y)), now, 0.4 + Math.random() * 3)
    if (Math.random() < 0.4)
      one.arrow.animate([{ transform: 'scale(0.78)' }, { transform: 'none' }], 143)
  }
}

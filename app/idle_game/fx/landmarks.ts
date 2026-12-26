/**
 * Everything he's put up, one drawing each. The same ones stand on the hills and, later on, on the
 * planet. Each is drawn standing at 0, 0 and one unit tall, so it can go anywhere at any size.
 */

type Pen = CanvasRenderingContext2D
export type Inks = {
  /** The side that's in the dark, and the side that isn't. */
  dark: string
  edge: string
}
type Draw = (pen: Pen, inks: Inks, t: number, many: number) => void

const LAMP = '#ffd98a'
const GOLD = '#d9a441'
const RED = '#c8322b'
const PAPER = '#f1e6cf'
const BROWN = '#c79a5e'

const box = (pen: Pen, colour: string, x: number, y: number, w: number, h: number) => {
  pen.fillStyle = colour
  pen.fillRect(x, y, w, h)
}
const shape = (pen: Pen, colour: string, points: number[]) => {
  pen.fillStyle = colour
  pen.beginPath()
  for (let at = 0; at < points.length; at += 2) pen.lineTo(points[at], points[at + 1])
  pen.fill()
}
const disc = (pen: Pen, colour: string, x: number, y: number, rx: number, ry = rx) => {
  pen.fillStyle = colour
  pen.beginPath()
  pen.ellipse(x, y, rx, ry, 0, 0, 7)
  pen.fill()
}
/** Letters this small have to be drawn big and shrunk, or the browser rounds them off to nothing. */
const words = (pen: Pen, colour: string, text: string, x: number, y: number, tall: number) => {
  pen.save()
  pen.translate(x, y)
  pen.scale(tall / 100, tall / 100)
  pen.fillStyle = colour
  pen.font = '800 100px Archivo, sans-serif'
  pen.textAlign = 'center'
  pen.fillText(text, 0, 0)
  pen.restore()
}
const lamps = (pen: Pen, x: number, y: number, across: number, down: number, gap: number) => {
  for (let row = 0; row < down; row++)
    for (let at = 0; at < across; at++)
      box(pen, LAMP, x + at * gap, y + row * gap * 1.2, gap * 0.45, gap * 0.6)
}
const columns = (pen: Pen, { dark, edge }: Inks, wide: number, tall: number, many: number) => {
  box(pen, dark, -wide / 2, -tall, wide, tall)
  for (let at = 0; at < many; at++)
    box(pen, edge, -wide / 2 + (wide * (at + 0.3)) / many, -tall, (wide / many) * 0.4, tall)
  box(pen, edge, -wide * 0.56, -0.05, wide * 1.12, 0.06)
  shape(pen, dark, [-wide * 0.58, -tall, 0, -tall - wide * 0.24, wide * 0.58, -tall])
}
/** His head, from the front, as something you'd recognize from a long way off. */
const head = (pen: Pen, x: number, y: number, r: number, fur: string, mask: string) => {
  for (const ear of [-1, 1]) {
    disc(pen, fur, x + ear * r * 0.68, y - r * 0.72, r * 0.32)
    disc(pen, mask, x + ear * r * 0.68, y - r * 0.7, r * 0.17)
  }
  disc(pen, fur, x, y, r, r * 0.88)
  disc(pen, mask, x - r * 0.45, y - r * 0.05, r * 0.36, r * 0.26)
  disc(pen, mask, x + r * 0.45, y - r * 0.05, r * 0.36, r * 0.26)
  disc(pen, '#fff', x - r * 0.4, y - r * 0.07, r * 0.1)
  disc(pen, '#fff', x + r * 0.4, y - r * 0.07, r * 0.1)
  disc(pen, mask, x, y + r * 0.35, r * 0.13, r * 0.09)
}

export const LANDMARKS = {
  /** The town hall, with his flag on it. */
  hall(pen, inks, t) {
    columns(pen, inks, 0.9, 0.34, 6)
    box(pen, inks.dark, -0.1, -0.78, 0.2, 0.4)
    shape(pen, inks.dark, [-0.13, -0.78, 0, -0.95, 0.13, -0.78])
    disc(pen, LAMP, 0, -0.67, 0.065)
    box(pen, inks.edge, -0.008, -1.2, 0.016, 0.28)
    const flap = Math.sin(t * 3) * 0.03
    shape(pen, RED, [0, -1.2, 0.27, -1.18 + flap, 0.27, -1.03 + flap, 0, -1.03])
  },
  /** The treasury. There's more on the pile for every tax. */
  bank(pen, inks, _, many) {
    columns(pen, inks, 0.8, 0.42, 5)
    disc(pen, GOLD, 0, -0.5, 0.06)
    const coins = Math.min(28, 3 + many)
    for (let at = 0; at < coins; at++)
      disc(
        pen,
        at % 3 ? GOLD : '#f3cf72',
        0.62 + ((at % 7) - 3) * 0.055 * (1 - Math.floor(at / 7) * 0.2),
        -0.03 - Math.floor(at / 7) * 0.06,
        0.045,
        0.03
      )
  },
  /** Pell Island: one palm tree, and the filing cabinet that owns everything. */
  island(pen, inks, t) {
    disc(pen, '#3f7f96', 0, 0.02, 0.95, 0.17)
    disc(pen, '#8fc3cc', -0.3 + Math.sin(t * 0.6) * 0.05, 0.08, 0.2, 0.012)
    disc(pen, '#dcc089', 0, -0.02, 0.5, 0.09)
    box(pen, '#8b939b', 0.05, -0.44, 0.24, 0.42)
    for (const drawer of [0, 1, 2]) {
      box(pen, '#5d656d', 0.07, -0.42 + drawer * 0.135, 0.2, 0.115)
      box(pen, PAPER, 0.14, -0.38 + drawer * 0.135, 0.06, 0.025)
    }
    pen.strokeStyle = '#6b4a2c'
    pen.lineWidth = 0.045
    pen.beginPath()
    pen.moveTo(-0.22, -0.03)
    pen.quadraticCurveTo(-0.24, -0.45, -0.12, -0.78)
    pen.stroke()
    for (const leaf of [-2.9, -2.3, -0.9, -0.3, 0.2, 2.9]) {
      const [x, y] = [-0.12 + Math.cos(leaf) * 0.3, -0.78 + Math.sin(leaf) * 0.16 + 0.08]
      shape(pen, '#3f7044', [-0.12, -0.8, (x - 0.12) / 2, y - 0.1, x, y, (x - 0.12) / 2, y])
    }
  },
  /** Where the lunches are. */
  lobster(pen, inks, t) {
    box(pen, inks.dark, -0.42, -0.4, 0.84, 0.4)
    lamps(pen, -0.36, -0.26, 6, 1, 0.13)
    box(pen, inks.edge, -0.46, -0.43, 0.92, 0.05)
    const snap = Math.sin(t * 2) * 0.04
    disc(pen, RED, 0, -0.72, 0.13, 0.2)
    shape(pen, RED, [-0.07, -0.55, 0, -0.43, 0.07, -0.55])
    for (const side of [-1, 1]) {
      pen.strokeStyle = RED
      pen.lineWidth = 0.04
      pen.beginPath()
      pen.moveTo(side * 0.08, -0.8)
      pen.lineTo(side * 0.27, -0.84)
      pen.moveTo(side * 0.1, -0.68)
      pen.lineTo(side * 0.24, -0.62)
      pen.stroke()
      disc(pen, RED, side * 0.32, -0.97 + snap * side, 0.09, 0.13)
      disc(pen, '#fff', side * 0.05, -0.88, 0.022)
    }
  },
  /** The papers, which all say the same thing now. */
  papers(pen, inks, t) {
    box(pen, inks.dark, -0.5, -0.62, 1, 0.62)
    lamps(pen, -0.44, -0.3, 7, 2, 0.13)
    box(pen, PAPER, -0.46, -0.84, 0.92, 0.3)
    words(pen, '#1b1712', 'GOOD NEWS', 0, -0.63, 0.15)
    for (const sheet of [0, 1, 2]) {
      const gone = (t * 0.22 + sheet / 3) % 1
      box(pen, PAPER, 0.5 + gone * 0.55, -0.2 - Math.sin(gone * 3) * 0.24, 0.13, 0.1)
    }
  },
  /** The school. The book on the roof is his blog. */
  school(pen, inks) {
    box(pen, inks.dark, -0.55, -0.36, 1.1, 0.36)
    lamps(pen, -0.47, -0.27, 8, 1, 0.125)
    shape(pen, inks.edge, [-0.58, -0.36, 0, -0.5, 0.58, -0.36])
    shape(pen, PAPER, [0, -0.52, -0.42, -0.62, -0.42, -0.98, 0, -0.86])
    shape(pen, '#fffaf0', [0, -0.52, 0.42, -0.62, 0.42, -0.98, 0, -0.86])
    head(pen, -0.21, -0.74, 0.1, '#7d7f86', '#26272b')
    for (const line of [0, 1, 2, 3]) box(pen, '#8d8371', 0.08, -0.84 + line * 0.06, 0.26, 0.018)
  },
  /** The court. The scales have been seen to. */
  court(pen, inks) {
    columns(pen, inks, 1, 0.4, 7)
    box(pen, GOLD, -0.012, -1.05, 0.024, 0.42)
    pen.strokeStyle = GOLD
    pen.lineWidth = 0.025
    pen.beginPath()
    pen.moveTo(-0.32, -0.86)
    pen.lineTo(0.32, -1.14)
    pen.moveTo(-0.32, -0.86)
    pen.lineTo(-0.32, -0.74)
    pen.moveTo(0.32, -1.14)
    pen.lineTo(0.32, -1.02)
    pen.stroke()
    disc(pen, GOLD, -0.32, -0.72, 0.13, 0.04)
    disc(pen, GOLD, 0.32, -1, 0.13, 0.04)
    head(pen, -0.32, -0.8, 0.08, '#8a8c93', '#26272b')
  },
  /** Loudspeakers, so that nobody forgets to visit. */
  loud(pen, inks, t) {
    const seen = pen.globalAlpha
    box(pen, inks.dark, -0.02, -0.9, 0.04, 0.9)
    for (const side of [-1, 1]) {
      shape(pen, inks.edge, [0, -0.9, side * 0.26, -1.02, side * 0.26, -0.7, 0, -0.8])
      pen.strokeStyle = LAMP
      pen.lineWidth = 0.018
      for (const ring of [0, 1]) {
        const out = (t * 0.6 + ring / 2) % 1
        pen.globalAlpha = seen * (1 - out)
        pen.beginPath()
        pen.arc(side * 0.24, -0.86, 0.1 + out * 0.3, side > 0 ? -0.7 : 2.44, side > 0 ? 0.7 : 3.84)
        pen.stroke()
      }
      pen.globalAlpha = seen
    }
  },
  /** The last ballot box there'll ever be, and what's keeping it shut. */
  locked(pen, inks) {
    box(pen, inks.dark, -0.42, -0.56, 0.84, 0.56)
    box(pen, inks.edge, -0.46, -0.64, 0.92, 0.1)
    box(pen, '#0d0b0a', -0.16, -0.61, 0.32, 0.03)
    pen.strokeStyle = '#a7adb3'
    pen.lineWidth = 0.05
    pen.setLineDash([0.07, 0.03])
    pen.beginPath()
    pen.moveTo(-0.42, -0.5)
    pen.lineTo(0.42, -0.06)
    pen.moveTo(0.42, -0.5)
    pen.lineTo(-0.42, -0.06)
    pen.stroke()
    pen.setLineDash([])
    pen.beginPath()
    pen.arc(0, -0.38, 0.09, Math.PI, 0)
    pen.stroke()
    box(pen, GOLD, -0.13, -0.38, 0.26, 0.21)
  },
  /** Ballot boxes that came already full, stacked up. */
  ballots(pen, inks, _, many) {
    const boxes = Math.min(15, many)
    let left = boxes
    const wide = Math.ceil((Math.sqrt(8 * boxes + 1) - 1) / 2)
    for (let row = 0; left > 0; row++)
      for (let at = 0; at < wide - row && left > 0; at++, left--) {
        const x = (at - (wide - row) / 2) * 0.27
        const y = -(row + 1) * 0.21
        box(pen, inks.dark, x, y, 0.25, 0.2)
        box(pen, '#4a7bff', x + 0.02, y + 0.07, 0.21, 0.08)
        shape(pen, PAPER, [x + 0.08, y, x + 0.1, y - 0.07, x + 0.18, y - 0.05, x + 0.17, y])
      }
  },
  /** Brown envelopes. Nobody's counting, which is the point. */
  envelopes(pen, _, __, many) {
    const all = Math.min(30, many)
    for (let at = 0; at < all; at++) {
      const row = Math.floor(at / 8)
      pen.save()
      pen.translate(((at % 8) - 3.5 + (row % 2) / 2) * 0.13 * (1 - row * 0.16), -0.05 - row * 0.1)
      pen.rotate(Math.sin(at * 7.3) * 0.35)
      box(pen, at % 2 ? BROWN : '#ddb67c', -0.09, -0.06, 0.18, 0.12)
      pen.strokeStyle = '#5e3f1b'
      pen.lineWidth = 0.012
      pen.beginPath()
      pen.moveTo(-0.09, -0.06)
      pen.lineTo(0, 0.01)
      pen.lineTo(0.09, -0.06)
      pen.stroke()
      pen.restore()
    }
  },
  /** One of the balloons from the parade. He's let go of the string. */
  balloon(pen, { dark }, t) {
    pen.strokeStyle = dark
    pen.lineWidth = 0.012
    pen.beginPath()
    pen.moveTo(0, 0)
    pen.quadraticCurveTo(Math.sin(t) * 0.06, -0.3, 0, -0.56)
    pen.stroke()
    head(pen, 0, -0.8, 0.28, '#9a9ca4', '#2a2b30')
    shape(pen, RED, [-0.2, -0.6, 0.2, -0.6, 0.13, -0.5, -0.13, -0.5])
  },
  /** His weather. It's the same shape as he is. */
  cloud(pen, { dark, edge }, t) {
    const drift = Math.sin(t * 0.3) * 0.02
    for (const [x, y, r] of [
      [-0.46, -0.18, 0.2],
      [0.46, -0.18, 0.2],
      [-0.24, -0.12, 0.22],
      [0.24, -0.12, 0.22],
      [0, -0.1, 0.24],
    ])
      disc(pen, edge, x, y + drift, r, r * 0.72)
    head(pen, 0, -0.45, 0.36, edge, dark)
  },
  /** He's got one hand up. It isn't clear whether he's waving. */
  statue(pen, { edge }) {
    box(pen, edge, -0.18, -0.23, 0.36, 0.26)
    disc(pen, edge, 0, -0.46, 0.15, 0.25)
    disc(pen, edge, 0, -0.78, 0.177, 0.146)
    for (const ear of [-1, 1])
      shape(pen, edge, [ear * 0.154, -0.815, ear * 0.138, -1, ear * 0.023, -0.9])
    shape(pen, edge, [0.09, -0.6, 0.32, -0.954, 0.385, -0.923, 0.154, -0.46])
  },
  well(pen, { dark }, t) {
    const nod = Math.sin(t * 1.5) * 0.26
    const [dx, dy] = [Math.cos(nod) * 0.56, Math.sin(nod) * 0.56]
    pen.strokeStyle = dark
    pen.lineWidth = 0.09
    pen.beginPath()
    pen.moveTo(-0.24, 0)
    pen.lineTo(0, -0.66)
    pen.lineTo(0.24, 0)
    pen.moveTo(-dx, -0.66 - dy)
    pen.lineTo(dx, -0.66 + dy)
    pen.lineTo(dx, 0)
    pen.stroke()
    disc(pen, dark, -dx, -0.66 - dy, 0.14)
  },
  tower(pen, { dark, edge }) {
    shape(pen, edge, [-0.11, 0, -0.09, -0.92, 0.02, -1, 0.11, -0.83, 0.11, 0])
    shape(pen, dark, [0.02, -1, 0.11, -0.83, 0.11, 0, 0.03, 0])
    lamps(pen, -0.075, -0.82, 2, 11, 0.055)
  },
  factory(pen, { dark, edge }, t) {
    const seen = pen.globalAlpha
    box(pen, dark, -0.5, -0.3, 1, 0.3)
    lamps(pen, -0.42, -0.2, 6, 1, 0.15)
    for (const stack of [0, 1, 2]) {
      box(pen, edge, -0.38 + stack * 0.3, -0.72, 0.11, 0.44)
      for (const puff of [0, 1, 2]) {
        const up = (t * 0.1 + puff / 3 + stack * 0.2) % 1
        pen.globalAlpha = seen * 0.7 * (1 - up)
        disc(pen, '#3a302c', -0.32 + stack * 0.3 + up * 0.2, -0.76 - up * 0.4, 0.07 + up * 0.1)
      }
      pen.globalAlpha = seen
    }
  },
  tank(pen, { dark }) {
    box(pen, dark, -0.5, -0.3, 1, 0.32)
    box(pen, dark, -0.22, -0.5, 0.44, 0.24)
    box(pen, dark, 0.1, -0.44, 0.66, 0.07)
  },
  drone(pen, { dark }) {
    shape(pen, 'rgb(255 60 50 / 0.45)', [0, -0.8, -0.35, 0, 0.35, 0])
    box(pen, dark, -0.4, -0.88, 0.8, 0.07)
    box(pen, dark, -0.13, -0.94, 0.26, 0.2)
    disc(pen, '#ff4a3a', 0, -0.76, 0.06)
  },
  /** For sale, until it isn't. `many` is how many have gone so far. */
  board(pen, { dark }, _, many) {
    box(pen, dark, -0.04, -0.75, 0.08, 0.77)
    box(pen, many > 0 ? RED : PAPER, -0.55, -1.05, 1.1, 0.5)
    if (many > 0) words(pen, '#fff', 'SOLD', 0, -0.68, 0.36)
    else words(pen, '#1b1712', 'FOR SALE', 0, -0.73, 0.21)
  },
} satisfies Record<string, Draw>
export type Landmark = keyof typeof LANDMARKS

/** Stands one of them somewhere. `up` is how much of it has been built so far. */
export const stand = (
  pen: Pen,
  what: Landmark,
  x: number,
  y: number,
  tall: number,
  inks: Inks,
  { t = 0, many = 1, up = 1, lean = 0 } = {}
) => {
  if (up < 0.02) return
  pen.save()
  pen.translate(x, y)
  pen.rotate(lean)
  pen.scale(tall, tall * Math.min(1, up))
  const draw: Draw = LANDMARKS[what]
  draw(pen, inks, t, many)
  pen.restore()
}

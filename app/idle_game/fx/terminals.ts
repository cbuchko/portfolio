/**
 * What the player's own programs look like. They're real windows, more or less: each has something
 * to get on with, and it goes at it a line at a time, quicker the more of them there are. It's all
 * one picture, and a window's only drawn again when there's something new in it.
 */

type Pen = CanvasRenderingContext2D
type Kind = {
  name: string
  ink: string
  paper: string
  /** The next line of it, for how many there have been. */
  line: (at: number) => string
}

const pad = (one: number, long: number) => String(one).padStart(long, '0')
/** The same number every time for the same line, and a different one for the next. */
const mix = (at: number, most: number) => ((Math.imul(at + 7, 2654435761) >>> 9) % most) + 1
const turns = (all: string[]) => (at: number) => all[at % all.length]

const FILES = ['pond', 'high-street', 'bandstand', 'library', 'woods', 'ducks', 'harbour', 'sky']
const LOOP = [
  'while (king) {',
  '  await click(refresh)',
  '  clicks += 1',
  '  if (king.isLooking()) wait(2)',
  '  if (king.isShouting()) mute(king)',
  '  if (king.isReaching()) pause(king)',
  '}',
  '',
]
const REPLIES = [
  'who is this',
  'stop that',
  'I am the king',
  'who gave you a number',
  'STOP THAT',
  'I can see you',
  'I can’t see you',
  'where are you',
]
/** The world, from the side, a bit further round every line. */
const globe = (at: number) => {
  const land = '  .oOo.     .oo.   oOOo.      .o. '
  const row = at % 9
  if (row > 6) return ''
  const half = [5, 8, 9, 10, 9, 8, 5][row]
  const from = Math.floor(at / 9) * 2 + row * 5
  const text = Array.from({ length: half * 2 }, (_, x) => land[(from + x) % land.length]).join('')
  return `${' '.repeat(12 - half)}(${text})`
}

const KINDS: Kind[] = [
  {
    name: 'refresh.sh',
    ink: '#8ff0a4',
    paper: '#0b120d',
    line: (at) =>
      at % 6 ? `refreshed ${at * 37 + 204} ok ${mix(at, 40)}ms` : '$ ./refresh.sh --forever',
  },
  { name: 'king.js', ink: '#ffd479', paper: '#15120c', line: turns(LOOP) },
  {
    name: 'ping rummage.planet',
    ink: '#8fd3ff',
    paper: '#0b1016',
    line: (at) =>
      at % 2 ? `  “${REPLIES[(at >> 1) % REPLIES.length]}”` : `reply from king, seq=${at}`,
  },
  {
    name: 'put_it_back.py',
    ink: '#ffb3c7',
    paper: '#160c11',
    line: (at) => `${FILES[at % FILES.length]}_${pad(at, 4)}  ${'#'.repeat(mix(at, 9))} found`,
  },
  {
    name: 'top',
    ink: '#e6e6e6',
    paper: '#101014',
    line: (at) => {
      const some = mix(at, 14)
      return `${['refresh', 'king.js', 'cursors', 'raccoon'][at % 4].padEnd(8)}${'|'.repeat(some)}${'.'.repeat(15 - some)} ${some * 7}%`
    },
  },
  { name: 'where_is_he', ink: '#7df0e0', paper: '#081312', line: globe },
  {
    name: 'recount.sh',
    ink: '#cdb4ff',
    paper: '#100c18',
    line: (at) => `box ${pad(at * 3 + 11, 5)}: he said ${mix(at, 900)}K, it’s ${mix(at, 5) - 1}`,
  },
  {
    name: 'keys.log',
    ink: '#ff9d6e',
    paper: '#170e0a',
    line: (at) => `[${pad(at % 60, 2)}] F5 F5 F5 ${'F5 '.repeat(mix(at, 4))}`,
  },
]
export const WINDOWS = KINDS.length

const WIDE = 342
const TALL = 214
const BAR = 26
const ROW = 17
const ROWS = Math.floor((TALL - BAR - 12) / ROW)
const TYPE = '13px ui-monospace, Menlo, Consolas, monospace'

type Window = { x: number; y: number; at: number; next: number; lit: number }

/** `sharp` is how many dots there are to each of the game's own pixels. */
export const makeTerminals = (
  canvas: HTMLCanvasElement,
  wide: number,
  tall: number,
  sharp: number
) => {
  canvas.width = Math.round(wide * sharp)
  canvas.height = Math.round(tall * sharp)
  const pen = canvas.getContext('2d')!
  pen.scale(sharp, sharp)
  const step = (tall - TALL - 12) / (WINDOWS - 1)
  const windows: Window[] = KINDS.map((_, index) => ({
    x: ((index * 29) % Math.max(1, wide - WIDE - 6)) + 3,
    y: 6 + index * step,
    at: 0,
    next: 0,
    lit: 1,
  }))

  const one = (index: number, admin: boolean) => {
    const { x, y, at, lit } = windows[index]
    const { name, ink, paper, line } = KINDS[index]
    pen.fillStyle = 'rgb(0 0 0 / 0.35)'
    pen.fillRect(x - 2, y - 1, WIDE + 4, TALL + 4)
    pen.fillStyle = paper
    pen.fillRect(x, y, WIDE, TALL)
    pen.fillStyle = admin ? '#7c1f24' : '#33363f'
    pen.fillRect(x, y, WIDE, BAR)
    pen.font = TYPE
    pen.textBaseline = 'middle'
    pen.fillStyle = '#eef0f5'
    pen.fillText(admin ? `administrator: ${name}` : name, x + 12, y + BAR / 2 + 1)
    pen.fillText('–  ×', x + WIDE - 44, y + BAR / 2 + 1)
    pen.fillStyle = ink
    const from = Math.max(0, at - ROWS + 1)
    for (let row = from; row <= at; row++) {
      pen.globalAlpha = row === at ? 1 : 0.78
      pen.fillText(line(row), x + 12, y + BAR + 14 + (row - from) * ROW, WIDE - 20)
    }
    pen.globalAlpha = 1
    if (lit > 0) {
      pen.fillStyle = `rgb(255 255 255 / ${lit * 0.4})`
      pen.fillRect(x, y, WIDE, TALL)
    }
  }

  let shown = 0
  let was = false
  /** Draws whatever's changed, and says how long it is until something else will have. */
  const draw = (dt: number, many: number, rate: number, admin: boolean) => {
    const now = Math.min(WINDOWS, many)
    let first = now
    if (now < shown || admin !== was) {
      pen.clearRect(0, 0, wide, tall)
      first = 0
    }
    // All of a new one's lines at once would be a lot to say, so it starts with a few.
    for (let index = shown; index < now; index++) windows[index].at = 2
    if (now > shown) first = Math.min(first, shown)
    shown = now
    was = admin
    for (let index = 0; index < now; index++) {
      const window = windows[index]
      window.next -= dt
      if (window.lit > 0) {
        window.lit = Math.max(0, window.lit - dt * 3)
        first = Math.min(first, index)
      }
      if (window.next > 0) continue
      window.at += 1
      window.next = (0.7 + (index % 3) * 0.17) / rate
      first = Math.min(first, index)
    }
    // Whatever's in front of it has to go on again as well.
    for (let index = first; index < now; index++) one(index, admin)
    return 0.1
  }
  return { draw }
}

/** The same sort of thing for the other screens, which are too far off to read. It's only the once. */
export const drawFar = (pen: Pen, wide: number, tall: number, across: number, seed: number) => {
  pen.fillStyle = '#0c1018'
  pen.fillRect(0, 0, wide, tall)
  const down = Math.max(1, Math.round((across * tall * 1.5) / wide))
  const [w, h] = [wide / across, tall / down]
  for (let index = 0; index < across * down; index++) {
    const { ink, paper } = KINDS[(index + seed) % KINDS.length]
    const [x, y] = [(index % across) * w + 3, Math.floor(index / across) * h + 3]
    pen.fillStyle = paper
    pen.fillRect(x, y, w - 6, h - 6)
    pen.fillStyle = '#3b404c'
    pen.fillRect(x, y, w - 6, 9)
    pen.fillStyle = ink
    for (let row = 0; row < (h - 24) / 8; row++) {
      pen.globalAlpha = 0.85
      const from = row % 5 === 3 ? 12 : 6
      pen.fillRect(
        x + from,
        y + 15 + row * 8,
        ((w - 26) * mix(row + index * 31 + seed, 100)) / 100,
        3.4
      )
    }
    pen.globalAlpha = 1
  }
}

import { AREAS } from '../../game/streets'
import { drawPhoto } from '../photos'
import { drawFace, drawRaccoon } from '../rummage'

/** Everything that's printed on anything out there, on one big sheet. */

const SQUARES = 8
const SIZE = 256
export const SHEET = SQUARES

/** Which square each thing's in. */
export const CELL = {
  photos: 0,
  many: 14,
  face: 14,
  flag: 15,
  mask: 16,
  sold: 17,
  sale: 18,
  news: 19,
  vote: 20,
  site: 21,
  letters: 24,
  names: 40,
}
const WORD = 'RUMMAGETON'
const EACH = [...new Set(WORD)]
export const LETTERS = [...WORD].map((letter) => CELL.letters + EACH.indexOf(letter))

type Pen = CanvasRenderingContext2D
const words = (pen: Pen, text: string, y: number, size: number, colour: string) => {
  pen.fillStyle = colour
  pen.font = `800 ${size}px Archivo, sans-serif`
  pen.textAlign = 'center'
  const wide = Math.min(1, 92 / pen.measureText(text).width)
  pen.save()
  pen.translate(50, y)
  pen.scale(wide, 1)
  pen.fillText(text, 0, 0)
  pen.restore()
}

/** He's got three designs, and whichever they picked is on everything. */
const FLAGS: [paper: string, draw: (pen: CanvasRenderingContext2D) => void][] = [
  [
    '#a3231f',
    (pen) => {
      pen.fillStyle = '#f2e3c6'
      pen.beginPath()
      pen.arc(50, 50, 40, 0, 7)
      pen.fill()
      pen.translate(17, 18)
      pen.scale(0.66, 0.66)
      drawFace(pen, { mood: 'smile' })
    },
  ],
  [
    '#c9c2b4',
    (pen) => {
      pen.fillStyle = '#2b2730'
      for (const y of [0, 34, 68]) pen.fillRect(0, y, 100, 17)
    },
  ],
  [
    '#1d5c43',
    (pen) => {
      pen.fillStyle = '#f2e3c6'
      pen.beginPath()
      pen.moveTo(26, 36)
      pen.lineTo(74, 36)
      pen.lineTo(68, 86)
      pen.lineTo(32, 86)
      pen.fill()
      pen.fillRect(20, 24, 60, 8)
      pen.fillRect(42, 15, 16, 9)
      pen.fillStyle = '#1d5c43'
      for (const x of [38, 48.5, 59]) pen.fillRect(x, 45, 3, 32)
    },
  ],
]

export const drawPrints = (flag = 0) => {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = SQUARES * SIZE
  const pen = sheet.getContext('2d')!
  /** Each square's 100 across, whatever it ends up on. */
  const square = (cell: number, paper: string, draw: () => void) => {
    pen.save()
    pen.beginPath()
    pen.translate((cell % SQUARES) * SIZE, Math.floor(cell / SQUARES) * SIZE)
    pen.rect(0, 0, SIZE, SIZE)
    pen.clip()
    pen.scale(SIZE / 100, SIZE / 100)
    pen.fillStyle = paper
    pen.fillRect(0, 0, 100, 100)
    draw()
    pen.restore()
  }
  const how = { level: 4, sly: 0.8 }
  for (let one = 0; one < CELL.many; one++)
    square(CELL.photos + one, '#222', () => {
      // They're taller than they're wide, and what they're printed on is too.
      pen.scale(1, 0.8)
      drawPhoto(pen, `shot/${one * 5 + 3}`, how)
    })
  square(CELL.face, '#e8a33d', () => {
    pen.translate(5, 6)
    pen.scale(0.9, 0.9)
    drawFace(pen, { mood: 'smile' })
  })
  const [paper, draw] = FLAGS[flag] ?? FLAGS[0]
  square(CELL.flag, paper, () => draw(pen))
  square(CELL.mask, '#a39a9c', () => {
    pen.translate(-9, -13)
    pen.scale(1.18, 1.18)
    drawFace(pen, { mood: 'glad' })
  })
  square(CELL.sale, '#f4efe2', () => {
    words(pen, 'FOR', 44, 34, '#1d5c43')
    words(pen, 'SALE', 82, 38, '#1d5c43')
  })
  square(CELL.sold, '#c0392f', () => words(pen, 'SOLD', 68, 50, '#fff'))
  square(CELL.news, '#efe9da', () => {
    words(pen, 'THE RUMMAGE', 17, 15, '#1a1a1a')
    pen.fillRect(6, 22, 88, 1.4)
    pen.save()
    pen.translate(28, 24)
    pen.scale(0.44, 0.44)
    drawRaccoon(pen, { wears: 'tie' })
    pen.restore()
    pen.fillStyle = '#8b857a'
    for (let line = 0; line < 5; line++)
      for (const x of [6, 53]) pen.fillRect(x, 80 + line * 4, 41 - (line % 3) * 7, 1.6)
  })
  square(CELL.vote, '#f4efe2', () => {
    words(pen, 'VOTE', 32, 32, '#a3231f')
    pen.translate(20, 32)
    pen.scale(0.6, 0.6)
    drawFace(pen, {})
  })
  // The website, from too far away to read.
  square(CELL.site, '#0b0f1c', () => {
    words(pen, 'Rummage', 24, 20, '#f4efe6')
    pen.save()
    pen.translate(27, 30)
    pen.scale(0.46, 0.46)
    drawRaccoon(pen, { wears: 'tie' })
    pen.restore()
    pen.fillStyle = '#7ea2ff'
    pen.fillRect(36, 88, 28, 8)
  })
  AREAS.forEach(({ name }, index) =>
    square(CELL.names + index, '#1f4d3a', () => {
      pen.strokeStyle = '#f4efe2'
      pen.lineWidth = 2.4
      pen.strokeRect(4, 4, 92, 92)
      const [first, second] = name.split(' ')
      // It's three times as wide as it's tall on the sign, so it's written tall to make up for it.
      pen.scale(1, 1.9)
      words(pen, second ? first : name, second ? 23 : 31, 19, '#f4efe2')
      if (second) words(pen, second, 43, 19, '#f4efe2')
    })
  )
  EACH.forEach((letter, index) =>
    square(CELL.letters + index, '#fdf6e4', () => words(pen, letter, 88, 108, '#a3231f'))
  )
  return sheet
}

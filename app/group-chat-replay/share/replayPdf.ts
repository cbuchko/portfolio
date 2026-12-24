import { replayUrl } from './send'

/*
 * The replay goes out as a PDF. Its one page says what it is and links here, and the replay itself
 * is attached inside. A message sent next to a file gets lost in some apps, and Chrome won't share
 * a file type it doesn't know, so the file carries its own message.
 *
 * The second line of the PDF says where the replay starts, so opening one never reads it all.
 */

const WIDTH = 400
const HEIGHT = 600
const SCALE = 3
const MIDDLE = WIDTH / 2
const BUTTON = { x: 60, y: 448, width: 280, height: 58 }
const START_LINE = '%GroupChatReplay '
const START_DIGITS = 12
const PINK = '#ff4fa3'
const INK = '#0b0b0d'

const STEPS = [
  ['Save this PDF somewhere you can', 'find it, like Files or your Desktop'],
  ['Click below to open the app, where', 'you can open the PDF'],
]

type Pen = CanvasRenderingContext2D

const breakWord = (pen: Pen, word: string, width: number) => {
  const pieces = ['']
  for (const letter of word) {
    const longer = pieces[pieces.length - 1] + letter
    if (pen.measureText(longer).width <= width) pieces[pieces.length - 1] = longer
    else pieces.push(letter)
  }
  return pieces
}

const linesOf = (pen: Pen, text: string, width: number) => {
  const lines: string[] = []
  for (const word of text.split(/\s+/).flatMap((part) => breakWord(pen, part, width))) {
    const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word
    if (lines.length && pen.measureText(longer).width <= width) lines[lines.length - 1] = longer
    else lines.push(word)
  }
  return lines
}

// As big as it can be while all of it fits. Chat names can be very long.
const writeToFit = (
  pen: Pen,
  text: string,
  box: { y: number; height: number; size: number },
  font: string
) => {
  let size = box.size
  let lines: string[]
  do {
    pen.font = `700 ${size}px ${font}`
    lines = linesOf(pen, text, WIDTH - 56)
    size -= 1
  } while (lines.length * (size + 1) * 1.2 > box.height && size > 5)
  const step = (size + 1) * 1.2
  const top = box.y + (box.height - lines.length * step) / 2
  lines.forEach((line, index) => pen.fillText(line, MIDDLE, top + step * (index + 0.5)))
}

const drawMascot = (pen: Pen, x: number, y: number, size: number) => {
  pen.save()
  pen.translate(x, y)
  pen.scale(size / 40, size / 40)
  pen.fillStyle = PINK
  pen.fill(new Path2D('M20 0a20 20 0 1 1 0 40H5a5 5 0 0 1-5-5V20A20 20 0 0 1 20 0Z'))
  pen.fillStyle = INK
  for (const eye of [11.4, 23.4]) {
    pen.beginPath()
    pen.roundRect(eye, 12, 5.2, 13, 2.6)
    pen.fill()
  }
  pen.restore()
}

const drawPage = async (title: string, link: string) => {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH * SCALE
  canvas.height = HEIGHT * SCALE
  const pen = canvas.getContext('2d')
  if (!pen) throw new Error('This browser could not draw the page')
  const font = getComputedStyle(document.querySelector('.gcw') ?? document.body).fontFamily
  pen.scale(SCALE, SCALE)
  pen.fillStyle = INK
  pen.fillRect(0, 0, WIDTH, HEIGHT)
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  drawMascot(pen, MIDDLE - 38, 40, 76)

  pen.fillStyle = '#fff'
  writeToFit(pen, title, { y: 130, height: 104, size: 34 }, font)
  pen.font = `500 20px ${font}`
  pen.fillStyle = '#b9b9c2'
  pen.fillText('Your group chat has a replay', MIDDLE, 256)

  pen.fillStyle = '#fff'
  pen.font = `600 19px ${font}`
  pen.textAlign = 'left'
  STEPS.forEach((lines, index) => {
    const y = 312 + index * 66
    pen.fillText(`${index + 1}.`, 44, y)
    lines.forEach((line, row) => pen.fillText(line, 70, y + row * 25))
  })
  pen.textAlign = 'center'

  pen.fillStyle = PINK
  pen.beginPath()
  pen.roundRect(BUTTON.x, BUTTON.y, BUTTON.width, BUTTON.height, BUTTON.height / 2)
  pen.fill()
  pen.fillStyle = INK
  pen.font = `700 21px ${font}`
  pen.fillText('Open Group Chat Replay', MIDDLE, BUTTON.y + BUTTON.height / 2 + 1.5)

  // Written out too, for apps that show a PDF but don't let anyone tap it.
  pen.fillStyle = '#b9b9c2'
  let size = 15
  const address = link.replace(/^https?:\/\//, '')
  do pen.font = `500 ${size}px ${font}`
  while (pen.measureText(address).width > WIDTH - 32 && (size -= 0.5) > 6)
  pen.fillText(address, MIDDLE, 540)

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not draw the page'))),
      'image/jpeg',
      0.92
    )
  )
}

const quoted = (text: string) => `(${text.replace(/[\\()]/g, '\\$&')})`

export const wrapInPdf = async (replay: Blob, title: string, name: string) => {
  const link = `${replayUrl()}/open`
  const page = await drawPage(title, link)
  const paint = `q ${WIDTH} 0 0 ${HEIGHT} 0 0 cm /Page Do Q`
  const { x, y, width, height } = BUTTON
  // PDFs measure up from the bottom.
  const spot = [x, HEIGHT - y - height, x + width, HEIGHT - y].join(' ')
  const objects: Array<{ says: string; holds?: Blob | string }> = [
    {
      says: '<< /Type /Catalog /Pages 2 0 R /Names << /EmbeddedFiles << /Names [(replay) 7 0 R] >> >> >>',
    },
    { says: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>' },
    {
      says: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH} ${HEIGHT}] /Resources << /XObject << /Page 5 0 R >> >> /Contents 4 0 R /Annots [6 0 R] >>`,
    },
    { says: `<< /Length ${paint.length} >>`, holds: paint },
    {
      says: `<< /Type /XObject /Subtype /Image /Width ${WIDTH * SCALE} /Height ${HEIGHT * SCALE} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.size} >>`,
      holds: page,
    },
    {
      says: `<< /Type /Annot /Subtype /Link /Rect [${spot}] /Border [0 0 0] /A << /S /URI /URI ${quoted(link)} >> >>`,
    },
    { says: '<< /Type /Filespec /F (replay.recap) /UF (replay.recap) /EF << /F 8 0 R >> >>' },
    { says: `<< /Type /EmbeddedFile /Length ${replay.size} >>`, holds: replay },
  ]

  const head = '%PDF-1.4\n'
  const parts: BlobPart[] = []
  const starts: number[] = []
  let at = head.length + START_LINE.length + START_DIGITS + 1
  let replayAt = 0
  const add = (part: Blob | string) => {
    parts.push(part)
    // Every string in here is plain ASCII, so letters are bytes.
    at += typeof part === 'string' ? part.length : part.size
  }
  objects.forEach(({ says, holds }, index) => {
    starts.push(at)
    add(`${index + 1} 0 obj\n${says}\n`)
    if (holds !== undefined) {
      add('stream\n')
      if (holds === replay) replayAt = at
      add(holds)
      add('\nendstream\n')
    }
    add('endobj\n')
  })
  const listAt = at
  const count = objects.length + 1
  add(`xref\n0 ${count}\n0000000000 65535 f \n`)
  starts.forEach((start) => add(`${String(start).padStart(10, '0')} 00000 n \n`))
  add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${listAt}\n%%EOF\n`)
  const where = `${START_LINE}${String(replayAt).padStart(START_DIGITS, '0')}\n`
  return new File([head, where, ...parts], name, { type: 'application/pdf' })
}

// The replay inside the PDF. Anything else comes back as it was.
export const unwrapPdf = async (file: File): Promise<Blob> => {
  const head = await file.slice(0, 64).text()
  const start = head.match(new RegExp(`^%PDF-1\\.4\\n${START_LINE}(\\d{${START_DIGITS}})\\n`))
  return start ? file.slice(Number(start[1])) : file
}

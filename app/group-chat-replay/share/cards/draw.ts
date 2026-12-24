import { WrappedStats } from '../../stats/types'
import { EYES, HEAD, Look } from '../../ui/people'

/*
 * Share cards are drawn straight onto a canvas, so what is on screen is the exact picture that gets
 * sent, in every browser. Text always shrinks to its space: nothing is ever cut off.
 */

export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1920
export const EDGE = 44
export const INNER = CARD_WIDTH - EDGE * 2

export const BACKGROUND = '#0b0b0d'
export const PINK = '#ff4fa3'
export const WHITE = '#ffffff'
export const SOFT = '#c9c9d4'

// `faces` is how far down the picture the faces start and end, from 0 to 1.
export type Picture = { image: HTMLImageElement; faces?: { top: number; bottom: number } | null }

export type CardArt = {
  stats: WrappedStats
  title: string
  lookOf: (name: string) => Look
  // The page's own font, the chat's handwriting, and the chunky one on the cereal box.
  fonts: { body: string; hand: string; loud: string }
  cover?: Picture
  yours?: Picture
  // The tapbacks that are drawings and not emoji.
  glyphs: Map<string, HTMLImageElement>
}

export type Ctx = CanvasRenderingContext2D

type TextStyle = {
  font: string
  size: number
  weight?: number
  color?: string
  align?: 'left' | 'center' | 'right'
  // The widest it can be before it shrinks.
  max?: number
}

const fontOf = ({ font, weight = 400 }: TextStyle, size: number) => `${weight} ${size}px ${font}`

export const measure = (ctx: Ctx, value: string, style: TextStyle) => {
  ctx.font = fontOf(style, style.size)
  const width = ctx.measureText(value).width
  const scale = style.max && width > style.max ? style.max / width : 1
  return { width: width * scale, size: style.size * scale }
}

// `y` is the line the letters sit on. Returns how wide it came out.
export const text = (ctx: Ctx, value: string, x: number, y: number, style: TextStyle) => {
  const { width, size } = measure(ctx, value, style)
  ctx.font = fontOf(style, size)
  ctx.textAlign = style.align ?? 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = style.color ?? WHITE
  ctx.fillText(value, x, y)
  return width
}

// Somebody's name. One too long for its space goes on two lines before it gets too small to read.
export const nameText = (ctx: Ctx, value: string, x: number, y: number, style: TextStyle) => {
  const words = value.split(/\s+/)
  if (words.length < 2 || measure(ctx, value, style).size >= style.size * 0.7) return text(ctx, value, x, y, style)
  const splits = words.slice(1).map((_, index) => [words.slice(0, index + 1).join(' '), words.slice(index + 1).join(' ')])
  const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length))
  const lines = splits.sort((a, b) => longest(a) - longest(b))[0]
  const small = { ...style, size: style.size * 0.74 }
  const size = Math.min(...lines.map((line) => measure(ctx, line, small).size))
  const widths = lines.map((line, index) => text(ctx, line, x, y - (1 - index) * size * 1.02, { ...small, size }))
  return Math.max(...widths)
}

export const wrap = (ctx: Ctx, value: string, style: TextStyle, width: number) => {
  ctx.font = fontOf(style, style.size)
  const lines: string[] = []
  let line = ''
  value.split(/\s+/).forEach((word) => {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else line = next
  })
  if (line) lines.push(line)
  return lines
}

export const alpha = (hex: string, amount: number) =>
  `rgba(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(',')},${amount})`

export const box = (
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string | CanvasGradient,
  radius = 20
) => {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, Math.min(radius, width / 2, height / 2))
  ctx.fillStyle = fill
  ctx.fill()
}

export const panel = (ctx: Ctx, x: number, y: number, width: number, height: number) =>
  box(ctx, x, y, width, height, 'rgba(255,255,255,0.07)')

let head: Path2D | null = null

export const face = (ctx: Ctx, look: Look, x: number, y: number, size: number) => {
  head ??= new Path2D(HEAD)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 40, size / 40)
  ctx.fillStyle = look.color
  ctx.fill(head)
  ctx.shadowColor = 'transparent'
  ctx.fillStyle = BACKGROUND
  EYES[look.eyes].forEach(([left, top, width, height, turn]) => {
    ctx.save()
    ctx.translate(left, top)
    ctx.beginPath()
    if (turn === 'lid') {
      ctx.rect(-width / 2, -height / 2, width, 0.5)
      ctx.arc(0, -height / 2 + 0.4, width / 2, 0, Math.PI)
    } else {
      ctx.rotate((turn * Math.PI) / 180)
      ctx.roundRect(-width / 2, -height / 2, width, height, Math.min(width, height) / 2)
    }
    ctx.fill()
    ctx.restore()
  })
  ctx.restore()
}

// Fills the space, with the faces above whatever is written over the bottom half.
export const photo = (ctx: Ctx, { image, faces }: Picture, height: number) => {
  const scale = Math.max(CARD_WIDTH / image.naturalWidth, height / image.naturalHeight)
  const width = image.naturalWidth * scale
  const tall = image.naturalHeight * scale
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, CARD_WIDTH, height)
  ctx.clip()
  const line = faces ? (faces.top + faces.bottom) / 2 : image.naturalHeight > image.naturalWidth ? 0.3 : 0.4
  // A crowd taller than the space keeps its back row.
  const wanted = Math.max(height * 0.34 - line * tall, faces ? height * 0.12 - faces.top * tall : -Infinity)
  const top = Math.min(0, Math.max(height - tall, wanted))
  ctx.drawImage(image, (CARD_WIDTH - width) / 2, top, width, tall)
  ctx.restore()
}

export const glow = (ctx: Ctx, x: number, y: number, radius: number, color: string, strength = 0.5) => {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius)
  light.addColorStop(0, alpha(color, strength))
  light.addColorStop(1, alpha(color, 0))
  ctx.fillStyle = light
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

// The picture at the top of a dark card, melting into the numbers below it.
export const hero = (ctx: Ctx, picture: Picture | undefined, height: number, colors: string[]) => {
  ctx.fillStyle = BACKGROUND
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
  if (picture) photo(ctx, picture, height)
  else {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, CARD_WIDTH, height)
    ctx.clip()
    colors.slice(0, 8).forEach((color, index, list) => {
      const across = list.length > 1 ? index / (list.length - 1) : 0.5
      glow(ctx, across * CARD_WIDTH, height * (index % 2 ? 0.62 : 0.2), height * 0.7, color, 0.55)
    })
    ctx.restore()
  }
  const shade = ctx.createLinearGradient(0, 0, 0, height + 2)
  shade.addColorStop(0, alpha(BACKGROUND, 0.62))
  shade.addColorStop(0.22, alpha(BACKGROUND, 0.08))
  shade.addColorStop(0.45, alpha(BACKGROUND, 0.15))
  shade.addColorStop(0.78, alpha(BACKGROUND, 0.82))
  shade.addColorStop(1, BACKGROUND)
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, CARD_WIDTH, height + 2)
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const monthLabel = (ms: number, after = 0) => {
  const date = new Date(ms)
  const month = new Date(date.getFullYear(), date.getMonth() + after, 1)
  return `${MONTHS[month.getMonth()]} ${month.getFullYear()}`
}

export const dayLabel = (isoDate: string) => {
  const [year, month, day] = isoDate.split('-').map(Number)
  return `${MONTHS[month - 1]} ${day}, ${year}`
}

export const span = ({ startMs, endMs }: WrappedStats) => {
  if (!startMs || !endMs) return ''
  const [from, to] = [monthLabel(startMs), monthLabel(endMs)]
  return from === to ? from : `${from} – ${to}`
}

export const masthead = (ctx: Ctx, { fonts, stats }: CardArt, color: string, right: string) => {
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 14
  face(ctx, { color, eyes: 0 }, EDGE, 36, 44)
  text(ctx, 'Group Chat Replay', EDGE + 58, 69, { font: fonts.body, size: 32, weight: 700 })
  text(ctx, right || span(stats), CARD_WIDTH - EDGE, 69, {
    font: fonts.body,
    size: 30,
    weight: 600,
    align: 'right',
    max: 520,
  })
  ctx.restore()
}

export const heading = (ctx: Ctx, { fonts }: CardArt, title: string, note: string, y: number) => {
  const width = text(ctx, title, EDGE, y, { font: fonts.body, size: 40, weight: 700, max: INNER * 0.6 })
  if (note)
    text(ctx, note, CARD_WIDTH - EDGE, y, {
      font: fonts.body,
      size: 27,
      weight: 600,
      color: SOFT,
      align: 'right',
      max: INNER - width - 30,
    })
}

export type Fact = [value: string, label: string]

// The four headline numbers, on glass over the end of the photo.
export const headline = (ctx: Ctx, { fonts }: CardArt, facts: Fact[], y: number, color: string) => {
  const gap = 12
  const width = (INNER - gap * (facts.length - 1)) / facts.length
  facts.forEach(([value, label], index) => {
    const x = EDGE + index * (width + gap)
    box(ctx, x, y, width, 116, 'rgba(20,20,25,0.82)')
    box(ctx, x + 20, y, 44, 6, color, 3)
    text(ctx, value, x + 20, y + 62, { font: fonts.body, size: 52, weight: 700, max: width - 36 })
    text(ctx, label, x + 20, y + 96, { font: fonts.body, size: 26, weight: 600, color: SOFT, max: width - 36 })
  })
}

// Bare numbers in a grid, to finish a card.
export const factGrid = (
  ctx: Ctx,
  { fonts }: CardArt,
  facts: Fact[],
  y: number,
  columns: number,
  rowHeight: number,
  color = SOFT
) => {
  const width = INNER / columns
  facts.forEach(([value, label], index) => {
    const x = EDGE + (index % columns) * width
    const top = y + Math.floor(index / columns) * rowHeight
    text(ctx, value, x, top + 38, { font: fonts.body, size: 44, weight: 700, max: width - 20 })
    text(ctx, label, x, top + 68, { font: fonts.body, size: 25, weight: 600, color, max: width - 20 })
  })
}

export const bars = (
  ctx: Ctx,
  values: number[],
  x: number,
  y: number,
  width: number,
  height: number,
  colorOf: (index: number, isTop: boolean) => string
) => {
  const top = Math.max(1, ...values)
  const step = width / Math.max(1, values.length)
  const thick = Math.min(step * 0.74, 40)
  values.forEach((value, index) => {
    const tall = Math.max(4, (value / top) * height)
    box(ctx, x + index * step + (step - thick) / 2, y + height - tall, thick, tall, colorOf(index, value === top), 6)
  })
}

// One reaction, as its tapback drawing or as an emoji.
export const reaction = (ctx: Ctx, art: CardArt, value: string, emoji: string, x: number, y: number, size: number) => {
  const drawing = art.glyphs.get(value.trim().toLowerCase())
  if (drawing) ctx.drawImage(drawing, x, y, size, size)
  else text(ctx, emoji, x + size / 2, y + size * 0.86, { font: art.fonts.body, size: size * 0.86, align: 'center' })
}

export const count = (value: number) => value.toLocaleString()

export const plural = (value: number, one: string) => `${count(value)} ${one}${value === 1 ? '' : 's'}`

export const ordinal = (place: number) => {
  const tail = place % 100 > 10 && place % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][place % 10] ?? 'th')
  return `${place}${tail}`
}

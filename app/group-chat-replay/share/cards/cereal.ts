import { formatHour, percent } from '../../stats/helpers'
import {
  bars,
  box,
  CARD_HEIGHT,
  CARD_WIDTH,
  CardArt,
  count,
  Ctx,
  face,
  PINK,
  plural,
  span,
  text,
  WHITE,
  wrap,
} from './draw'

const INK = '#17130a'
const YELLOW = '#ffd23f'
const LABEL = 56
const LABEL_WIDTH = CARD_WIDTH - LABEL * 2
const PAD = 26
const ROW = 45

// Keeps a right-to-left name from pulling the brackets after it to the wrong side.
const isolated = (name: string) => `\u2068${name}\u2069`

const line = (ctx: Ctx, y: number, thick: number) => {
  ctx.fillStyle = INK
  ctx.fillRect(LABEL + PAD, y, LABEL_WIDTH - PAD * 2, thick)
}

// Repeatable scatter, so the same chat always gets the same box.
const shuffled = (seed: number) => {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

const burst = (ctx: Ctx, x: number, y: number, radius: number, color: string) => {
  ctx.beginPath()
  for (let step = 0; step < 36; step += 1) {
    const angle = (step / 36) * Math.PI * 2
    const reach = step % 2 ? radius * 0.86 : radius
    ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach)
  }
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

// The group chat as a box of cereal, faces and all, with the facts on the label.
export const drawCerealCard = (ctx: Ctx, art: CardArt) => {
  const { stats, fonts, lookOf, title } = art
  const { cards } = stats
  const body = fonts.body
  const people = stats.messagesByPerson
  const total = stats.socialMessageCount || stats.messageCount
  const habits = cards.habits

  ctx.fillStyle = YELLOW
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
  ctx.fillStyle = '#ffc21a'
  for (let ray = 0; ray < 18; ray += 1) {
    const angle = (ray / 18) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(540, 470)
    ctx.arc(540, 470, 2000, angle, angle + Math.PI / 18)
    ctx.fill()
  }

  // The label, sized to what is on it, sits at the bottom of the box.
  const ingredients = `INGREDIENTS: ${people
    .slice(0, -1)
    .map((row) => `${isolated(row.name)} (${percent(row.count, total)}%)`)
    .join(', ')}.${stats.topPhrases.length ? ` CONTAINS: ${stats.topPhrases.slice(0, 3).map((row) => `“${row.label}”`).join(', ')}.` : ''}${
    people.length > 1 ? ` MAY CONTAIN TRACES OF: ${isolated(people[people.length - 1].name)}.` : ''
  }`
  const listing = { font: body, size: 25, weight: 600, color: INK }
  let listed = wrap(ctx, ingredients, listing, LABEL_WIDTH - PAD * 2)
  while (listed.length > 6 && listing.size > 15) {
    listing.size -= 1
    listed = wrap(ctx, ingredients, listing, LABEL_WIDTH - PAD * 2)
  }
  const leading = listing.size * 1.24
  const words = (stats.slang?.words ?? []).slice(0, 6)
  const wordRows = Math.ceil(words.length / 3)
  const labelHeight =
    292 + habits.length * ROW + (wordRows ? wordRows * 40 + 26 : 0) + 12 + listed.length * leading + 22
  const labelTop = CARD_HEIGHT - 158 - labelHeight

  // A full bowl. Everybody floats in it.
  const bowl = labelTop - 20
  const rim = bowl - 130
  ctx.fillStyle = 'rgba(120,70,0,0.2)'
  ctx.beginPath()
  ctx.ellipse(540, bowl + 8, 420, 60, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = PINK
  ctx.beginPath()
  ctx.ellipse(540, rim, 470, 260, 0, 0, Math.PI)
  ctx.fill()
  ctx.fillStyle = '#ff86c0'
  ctx.beginPath()
  ctx.ellipse(540, rim, 470, 84, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fffaf0'
  ctx.beginPath()
  ctx.ellipse(540, rim + 4, 438, 68, 0, 0, Math.PI * 2)
  ctx.fill()
  const random = shuffled(777)
  const floating = people.slice(0, 16)
  const back = Math.ceil(floating.length / 2)
  const piece = Math.min(floating.length < 5 ? 210 : floating.length < 9 ? 172 : 136, 960 / Math.max(5, back + 0.5))
  floating
    .map((person, index) => {
      const front = index < floating.length - back
      const row = front ? index : index - (floating.length - back)
      const seats = front ? floating.length - back : back
      const spread = front ? 700 : 760
      return {
        person,
        front,
        x: 540 + (seats > 1 ? row / (seats - 1) - 0.5 : 0) * Math.min(spread - piece * 0.6, piece * 1.06 * (seats - 1)),
        y: front ? rim - 4 : rim - piece * 0.62,
        turn: (random() - 0.5) * 0.5,
      }
    })
    .sort((a, b) => Number(a.front) - Number(b.front))
    .forEach(({ person, x, y, turn }) => {
      ctx.save()
      ctx.translate(x, y + (random() - 0.5) * 20)
      ctx.rotate(turn)
      ctx.shadowColor = 'rgba(90,50,0,0.35)'
      ctx.shadowBlur = 12
      ctx.shadowOffsetY = 6
      face(ctx, lookOf(person.name), -piece / 2, -piece / 2, piece)
      ctx.restore()
    })

  // The name of the box, as loud as it fits.
  const loud = { font: fonts.loud, weight: 700, size: 230 }
  const room = rim - piece * 1.15 - 104
  const setAt = (width: number) => {
    const lines = wrap(ctx, title, loud, width)
    const shapes = lines.map((row) => {
      ctx.font = `700 ${loud.size}px ${fonts.loud}`
      return ctx.measureText(row)
    })
    // How tall the letters really are, so a y or a g never dips into the bowl.
    const rise = shapes[0].actualBoundingBoxAscent / loud.size
    const tall = rise + shapes[shapes.length - 1].actualBoundingBoxDescent / loud.size + (lines.length - 1) * 0.98
    const widest = Math.max(...shapes.map((shape) => shape.width))
    // The outline and the shadow add a bit all round.
    return { lines, rise, tall, size: Math.min(loud.size, (loud.size * 900) / widest, room / (tall + 0.32)) }
  }
  // However many lines let it be biggest.
  const { lines, rise, tall, size } = [Infinity, 4000, 3000, 2400, 1900, 1500, 1100]
    .map(setAt)
    .reduce((best, next) => (next.size > best.size * 1.05 ? next : best))
  ctx.save()
  ctx.translate(540, 104 + room / 2)
  ctx.rotate(-0.045)
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `700 ${size}px ${fonts.loud}`
  const lineAt = (index: number) => (rise - tall / 2 + index * 0.98) * size
  ;[
    { shift: size * 0.075, stroke: INK, thick: size * 0.2 },
    { shift: 0, stroke: INK, thick: size * 0.2 },
    { shift: 0, stroke: PINK, thick: size * 0.09 },
  ].forEach(({ shift, stroke, thick }) => {
    ctx.strokeStyle = stroke
    ctx.lineWidth = thick
    lines.forEach((row, index) => ctx.strokeText(row, 0, lineAt(index) + shift))
  })
  ctx.fillStyle = WHITE
  lines.forEach((row, index) => ctx.fillText(row, 0, lineAt(index)))
  ctx.restore()

  text(ctx, 'Group Chat Replay', 56, 66, { font: body, size: 32, weight: 700, color: INK })
  text(ctx, span(stats), CARD_WIDTH - 56, 66, { font: body, size: 30, weight: 700, color: INK, align: 'right' })

  box(ctx, LABEL - 5, labelTop - 5, LABEL_WIDTH + 10, labelHeight + 10, INK, 14)
  box(ctx, LABEL, labelTop, LABEL_WIDTH, labelHeight, WHITE, 10)
  if (people[0]) {
    ctx.save()
    ctx.translate(932, labelTop - 14)
    ctx.rotate(0.16)
    burst(ctx, 0, 0, 108, INK)
    burst(ctx, 0, 0, 97, '#e8352e')
    text(ctx, `${percent(people[0].count, total)}%`, 0, 6, { font: fonts.loud, size: 58, weight: 700, align: 'center' })
    text(ctx, people[0].name, 0, 42, { font: body, size: 32, weight: 700, align: 'center', max: 146 })
    ctx.restore()
  }

  const left = LABEL + PAD
  const right = LABEL + LABEL_WIDTH - PAD
  const inside = LABEL_WIDTH - PAD * 2
  const ink = { font: body, color: INK }
  let y = labelTop
  text(ctx, 'Nutrition Facts', left - 2, y + 76, { ...ink, font: fonts.loud, size: 80, weight: 700, max: inside })
  line(ctx, y + 94, 3)
  text(ctx, `${plural(cards.activeDays, 'serving')} per container`, left, y + 126, { ...ink, size: 29, weight: 600 })
  const perDay = Math.round(stats.messageCount / Math.max(1, cards.activeDays))
  text(ctx, `Serving size 1 day (${plural(perDay, 'message')})`, right, y + 126, {
    ...ink,
    size: 29,
    weight: 700,
    align: 'right',
  })
  line(ctx, y + 140, 14)
  text(ctx, 'Amount per chat', left, y + 180, { ...ink, size: 26, weight: 700 })
  const main = cards.swears.count
    ? { label: 'Swear words', value: cards.swears.count }
    : { label: 'Messages', value: stats.messageCount }
  const named = text(ctx, main.label, left - 2, y + 236, { ...ink, size: 66, weight: 700 })
  const amount = text(ctx, count(main.value), right, y + 236, { ...ink, size: 84, weight: 700, align: 'right' })
  if (cards.swears.count && cards.swears.by) {
    const at = left + named + 26
    face(ctx, lookOf(cards.swears.by), at, y + 199, 40)
    text(ctx, cards.swears.by, at + 52, y + 230, { ...ink, size: 32, weight: 600, max: right - amount - 28 - at - 52 })
  }
  line(ctx, y + 252, 8)
  y += 260

  text(ctx, 'Worst offender', right, y + 22, { ...ink, size: 22, weight: 700, align: 'right' })
  y += 32
  habits.forEach((habit) => {
    line(ctx, y, 2)
    const label = text(ctx, habit.label, left, y + 33, { ...ink, size: 31, weight: 700, max: 460 })
    text(ctx, count(habit.count), left + label + 14, y + 33, { ...ink, size: 31, weight: 400 })
    const name = text(ctx, habit.by, right, y + 33, { ...ink, size: 29, weight: 600, align: 'right', max: 330 })
    face(ctx, lookOf(habit.by), right - name - 44, y + 7, 32)
    y += ROW
  })
  line(ctx, y, 14)
  y += 14

  if (words.length) {
    words.forEach((word, index) => {
      const cell = inside / 3
      const at = left + (index % 3) * cell
      const used = text(ctx, `Vitamin ${word.word}`, at, y + 32 + Math.floor(index / 3) * 40, {
        ...ink,
        size: 28,
        weight: 700,
        max: cell - 90,
      })
      text(ctx, count(word.count), at + used + 10, y + 32 + Math.floor(index / 3) * 40, { ...ink, size: 28 })
    })
    y += wordRows * 40 + 8
    line(ctx, y, 3)
    y += 4
  }
  y += 8
  listed.forEach((row, index) => text(ctx, row, left, y + listing.size + index * leading, listing))

  // The barcode is the chat itself, one bar a month, or an hour when it is too young for that.
  const code = cards.months.length >= 12 ? cards.months : stats.hours.map((row) => row.count)
  const foot = CARD_HEIGHT - 132
  box(ctx, 620, foot, CARD_WIDTH - LABEL - 620, 104, WHITE, 10)
  bars(ctx, code, 640, foot + 12, CARD_WIDTH - LABEL - 660, 80, () => INK)
  text(ctx, 'NET WT', LABEL, foot + 32, { ...ink, size: 28, weight: 700 })
  text(ctx, plural(stats.messageCount, 'message'), LABEL, foot + 78, { ...ink, size: 50, weight: 700, max: 530 })
  if (stats.peakHour)
    text(ctx, `Best served at ${formatHour(stats.peakHour.hour)}`, LABEL, foot + 108, { ...ink, size: 26, weight: 600 })
}

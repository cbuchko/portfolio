import { formatHour, percent } from '../../stats/helpers'
import { reactionGlyph } from '../../stats/reactions'
import {
  alpha,
  bars,
  box,
  CardArt,
  count,
  Ctx,
  dayLabel,
  EDGE,
  face,
  Fact,
  factGrid,
  heading,
  headline,
  hero,
  INNER,
  masthead,
  nameText,
  monthLabel,
  panel,
  PINK,
  plural,
  reaction,
  SOFT,
  text,
  WHITE,
  wrap,
} from './draw'

const GAP = 10
const MOST_TILES = 18
const TILE_MAX = 128

// The whole chat: the photo, everybody in it, and how much they all talk.
export const drawGroupCard = (ctx: Ctx, art: CardArt) => {
  const { stats, fonts, lookOf, title } = art
  const { cards } = stats
  const body = fonts.body
  const people = stats.messagesByPerson
  const seats = people.length > MOST_TILES ? people.slice(0, MOST_TILES - 1) : people
  const columns = seats.length > 12 ? 3 : 2
  const filled = seats.length + (people.length > seats.length ? 1 : 0)
  const rows = Math.ceil(filled / columns)
  // Whoever talks the most stretches across any seats left over.
  const spare = rows * columns - filled

  // The roster takes what it needs, and a small chat leaves more room for the photo.
  const phrases = stats.topPhrases.slice(0, 4)
  const room = 650 + (phrases.length ? 0 : 114)
  const tile = Math.min(TILE_MAX, (room - GAP * (rows - 1)) / rows)
  const top = 560 + room - (tile * rows + GAP * (rows - 1))

  hero(ctx, art.cover, top + 30, people.map((row) => lookOf(row.name).color))
  // Without a photo, the people are the picture.
  if (!art.cover) {
    const crowd = people.slice(0, 12)
    const each = Math.min(INNER / crowd.length, (top - 460) * 1.1, 230)
    crowd.forEach((person, index) => face(ctx, lookOf(person.name), EDGE + index * each, 104, each * 0.9))
  }
  masthead(ctx, art, PINK, '')

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.55)'
  ctx.shadowBlur = 26
  const big = { font: body, size: 128, weight: 700 }
  ctx.font = `700 128px ${body}`
  const short = ctx.measureText(title).width <= INNER * 1.35
  const lines = short ? [title] : wrap(ctx, title, { ...big, size: 84 }, INNER)
  const size = short ? 128 : Math.min(84, 168 / lines.length)
  ctx.font = `700 ${size}px ${body}`
  // A y or a g hangs down, so the name moves up to clear the line under it.
  const hang = ctx.measureText(lines[lines.length - 1]).actualBoundingBoxDescent
  lines.forEach((line, index) =>
    text(ctx, line, EDGE - 4, top - 208 - Math.max(0, hang - 4) - (lines.length - 1 - index) * size, { ...big, size, max: INNER })
  )
  const perDay = stats.messageCount / Math.max(1, cards.activeDays)
  text(ctx, `${people.length} people, ${Math.round(perDay)} messages a day`, EDGE, top - 164, {
    font: body,
    size: 34,
    weight: 600,
    max: INNER,
  })
  ctx.restore()

  headline(
    ctx,
    art,
    [
      [stats.messageCount, 'Messages'],
      [stats.reactionCount, 'Reactions'],
      [stats.photoCount, 'Photos'],
      [cards.words, 'Words'],
      [cards.activeDays, 'Days active'],
    ]
      .filter(([value]) => value)
      .slice(0, 4)
      .map(([value, label]): Fact => [count(Number(value)), String(label)]),
    top - 138,
    PINK
  )

  let y = top + 34
  heading(ctx, art, 'The lineup', 'Messages sent', y)
  y += 20
  const column = (INNER - GAP * (columns - 1)) / columns
  const total = stats.socialMessageCount || stats.messageCount
  const most = Math.max(1, people[0]?.count ?? 1)
  seats.forEach((person, index) => {
    const seat = index ? index + spare : 0
    const left = EDGE + (seat % columns) * (column + GAP)
    const up = y + Math.floor(seat / columns) * (tile + GAP)
    const width = index ? column : column + spare * (column + GAP)
    const look = lookOf(person.name)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(left, up, width, tile, 18)
    ctx.clip()
    ctx.fillStyle = '#19191f'
    ctx.fillRect(left, up, width, tile)
    // Each tile fills up with that person's share of the talking.
    ctx.fillStyle = alpha(look.color, 0.34)
    ctx.fillRect(left, up, width * (person.count / most), tile)
    ctx.restore()

    const small = columns > 2
    const head = Math.min(tile * 0.68, small ? 50 : 84)
    face(ctx, look, left + 14, up + (tile - head) / 2, head)
    const start = left + head + 28
    const award = stats.awards.find((row) => row.winner === person.name)
    const middle = up + tile / 2
    const numbers = small ? 80 : 118
    const names = width - head - 28 - numbers - 24
    nameText(ctx, person.name, start, award ? middle - 3 : middle + 11, { font: body, size: 32, weight: 700, max: names })
    if (award)
      text(ctx, `${award.emblem} ${award.title}`, start, middle + 27, {
        font: body,
        size: 24,
        weight: 600,
        color: '#dedee6',
        max: names,
      })
    text(ctx, count(person.count), left + width - 16, middle - 3, {
      font: body,
      size: 32,
      weight: 700,
      align: 'right',
      max: numbers,
    })
    text(ctx, `${percent(person.count, total)}%`, left + width - 16, middle + 27, {
      font: body,
      size: 24,
      weight: 600,
      color: '#dedee6',
      align: 'right',
    })
  })
  if (people.length > seats.length) {
    const index = seats.length + spare
    text(
      ctx,
      `and ${people.length - seats.length} more`,
      EDGE + (index % columns) * (column + GAP) + column / 2,
      y + Math.floor(index / columns) * (tile + GAP) + tile / 2 + 10,
      { font: body, size: 30, weight: 700, color: SOFT, align: 'center', max: column - 20 }
    )
  }
  y += rows * (tile + GAP) - GAP + 24

  // How it went over the years, and through the day.
  const chart = 214
  const wide = 600
  const narrow = INNER - wide - GAP
  panel(ctx, EDGE, y, wide, chart)
  panel(ctx, EDGE + wide + GAP, y, narrow, chart)
  const caption = (label: string, value: string, left: number, space: number) => {
    const used = text(ctx, label, left + 20, y + 40, { font: body, size: 26, weight: 700, max: space * 0.45 })
    text(ctx, value, left + space - 20, y + 40, {
      font: body,
      size: 24,
      weight: 600,
      color: SOFT,
      align: 'right',
      max: space - used - 60,
    })
  }
  const topMonth = cards.months.indexOf(Math.max(...cards.months))
  if (cards.months.length) {
    caption('By month', `Peaked ${monthLabel(stats.startMs, topMonth)}`, EDGE, wide)
    bars(ctx, cards.months, EDGE + 18, y + 60, wide - 36, 108, (_, isTop) => (isTop ? PINK : alpha(PINK, 0.42)))
    const ends = { font: body, size: 21, weight: 600, color: SOFT }
    text(ctx, monthLabel(stats.startMs), EDGE + 20, y + 197, ends)
    if (cards.months.length > 1) text(ctx, monthLabel(stats.endMs), EDGE + wide - 20, y + 197, { ...ends, align: 'right' })
  }
  const hours = Array.from({ length: 24 }, (_, hour) => stats.hours.find((row) => row.hour === hour)?.count ?? 0)
  const side = EDGE + wide + GAP
  if (stats.peakHour) caption('By hour', `Peaks ${formatHour(stats.peakHour.hour)}`, side, narrow)
  bars(ctx, hours, side + 18, y + 60, narrow - 36, 108, (_, isTop) => (isTop ? WHITE : 'rgba(255,255,255,0.32)'))
  ;['12 AM', '6 AM', '12 PM', '6 PM'].forEach((label, index) =>
    text(ctx, label, side + 18 + ((narrow - 36) / 4) * index, y + 197, { font: body, size: 20, weight: 600, color: SOFT })
  )
  y += chart + 58

  heading(ctx, art, 'On repeat', '', y)
  y += 18
  const cell = (INNER - GAP * 3) / 4
  phrases.forEach((phrase, index) => {
    const left = EDGE + index * (cell + GAP)
    box(ctx, left, y, cell, 104, 'rgba(255,255,255,0.07)')
    text(ctx, phrase.label, left + cell / 2, y + 56, {
      font: fonts.hand,
      size: 52,
      weight: 700,
      color: PINK,
      align: 'center',
      max: cell - 24,
    })
    text(ctx, `${count(phrase.count)} times`, left + cell / 2, y + 88, {
      font: body,
      size: 23,
      weight: 600,
      color: SOFT,
      align: 'center',
    })
  })
  if (phrases.length) y += 104 + GAP

  // Reactions given on the left, emoji typed on the right.
  const half = (INNER - GAP) / 2
  const reactions = stats.topReactions
  const emojis = stats.topEmojis
  const strip = (left: number, items: typeof emojis, reactions: boolean, alone: boolean) => {
    if (!items.length) return
    const width = alone ? INNER : half
    const shown = items.slice(0, alone ? 9 : 5)
    panel(ctx, left, y, width, 100)
    const step = (width - 20) / shown.length
    shown.forEach((item, index) => {
      const center = left + 10 + step * (index + 0.5)
      reaction(ctx, art, reactions ? item.label : '', reactions ? reactionGlyph(item.label) : item.label, center - 23, y + 12, 46)
      text(ctx, count(item.count), center, y + 86, {
        font: body,
        size: 24,
        weight: 700,
        align: 'center',
        max: step - 10,
      })
    })
  }
  strip(EDGE, reactions, true, !emojis.length)
  strip(reactions.length ? EDGE + half + GAP : EDGE, emojis, false, !reactions.length)
  y += 100 + 22

  const facts: Fact[] = [
    ...(cards.laughs ? ([[count(cards.laughs), 'Laugh reactions']] as Fact[]) : []),
    [plural(cards.streak, 'day'), 'Longest streak'],
    ...(stats.busiestDay
      ? ([[count(stats.busiestDay.count), `texts on ${dayLabel(stats.busiestDay.isoDate)}`]] as Fact[])
      : []),
    ...(stats.slang ? ([[count(stats.slang.vocabulary), 'Slang words']] as Fact[]) : []),
    ...(stats.videoCount ? ([[count(stats.videoCount), 'Videos']] as Fact[]) : []),
    ...(stats.shareStats ? ([[count(stats.shareStats.shareCount), 'Posts shared']] as Fact[]) : []),
  ]
  factGrid(ctx, art, facts.slice(0, 4), y, Math.min(4, facts.length), 84)
}

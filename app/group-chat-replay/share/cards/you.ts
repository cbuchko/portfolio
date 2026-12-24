import { formatHour } from '../../stats/helpers'
import { reactionGlyph } from '../../stats/reactions'
import {
  alpha,
  box,
  CARD_WIDTH,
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
  measure,
  nameText,
  ordinal,
  panel,
  plural,
  reaction,
  SOFT,
  span,
  text,
  wrap,
} from './draw'

const GAP = 10
const MEDALS = ['#ffd23f', '#d5dae3', '#e39a5b']

// The person whose recap it is, in their own colour, leading with what they win at.
export const drawYouCard = (ctx: Ctx, art: CardArt) => {
  const { stats, fonts, lookOf, title } = art
  const you = stats.cards.you
  const user = stats.user
  if (!you || !user) return
  const body = fonts.body
  const look = lookOf(user.name)
  const color = look.color
  const sent = stats.messagesByPerson.find((row) => row.name === user.name)?.count ?? user.messageCount

  // Whatever a quiet person has no numbers for goes to the photo instead.
  const rankRows = Math.ceil(you.ranks.length / 3)
  const friendRows = Math.ceil(you.friends.length / 2)
  const quote = you.quote
  const quoteStyle = { font: body, size: 36, weight: 600 }
  const quoteLines = quote ? wrap(ctx, quote.text, quoteStyle, 760) : []
  const quoteHeight = quote ? quoteLines.length * 44 + 40 : 0
  const height =
    (rankRows ? 60 + rankRows * 132 + (rankRows - 1) * GAP + 44 : 0) +
    (friendRows ? 60 + friendRows * 104 + (friendRows - 1) * GAP + 28 : 0) +
    262 +
    26 +
    (quote ? quoteHeight + 40 : 0) +
    76
  const top = Math.max(520, 1914 - height)

  const picture = art.yours ?? art.cover
  hero(ctx, picture, top + 10, [color, color, color])
  if (!picture) {
    ctx.save()
    ctx.globalAlpha = 0.22
    face(ctx, look, CARD_WIDTH - 560, 60, 640)
    ctx.restore()
  }
  tint(ctx, color, top)
  masthead(ctx, art, color, title)

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.55)'
  ctx.shadowBlur = 26
  face(ctx, look, EDGE, top - 376, 200)
  const start = EDGE + 230
  const space = CARD_WIDTH - EDGE - start
  const award = stats.awards.find((row) => row.winner === user.name)
  const place = stats.messagesByPerson.findIndex((row) => row.name === user.name) + 1
  const talkative = place === 1 ? 'Most talkative' : `${ordinal(place)} most talkative`
  // Nobody shares a card that calls them last.
  const boast = place <= Math.max(3, stats.participantCount / 2) && place < stats.participantCount
  text(ctx, boast ? `${talkative} of ${stats.participantCount}` : span(stats), start, top - 336, {
    font: body,
    size: 32,
    weight: 600,
    max: space,
  })
  text(ctx, user.name, start - 4, top - 236, { font: body, size: 116, weight: 700, max: space })
  if (award)
    text(ctx, `${award.emblem} ${award.title}`, start, top - 184, { font: body, size: 40, weight: 700, max: space })
  ctx.restore()

  headline(
    ctx,
    art,
    [
      [sent, 'Messages'],
      [you.laughs, 'Laughs earned'],
      [you.received, 'Reactions earned'],
      [you.activeDays, 'Days active'],
      [you.words, 'Words'],
    ]
      .filter(([value]) => value)
      .slice(0, 4)
      .map(([value, label]): Fact => [count(Number(value)), String(label)]),
    top - 142,
    color
  )

  let y = top + 38
  if (you.ranks.length) {
    heading(ctx, art, 'Rankings', `out of ${stats.participantCount}`, y)
    y += 22
    const width = (INNER - GAP * 2) / 3
    you.ranks.forEach((rank, index) => {
      const left = EDGE + (index % 3) * (width + GAP)
      const up = y + Math.floor(index / 3) * (132 + GAP)
      const medal = MEDALS[rank.place - 1] ?? '#ffffff'
      panel(ctx, left, up, width, 132)
      if (rank.place <= 3) {
        const shine = ctx.createLinearGradient(left, up, left + width, up + 132)
        shine.addColorStop(0, alpha(medal, 0.3))
        shine.addColorStop(0.7, alpha(medal, 0))
        box(ctx, left, up, width, 132, shine)
      }
      const used = text(ctx, ordinal(rank.place), left + 20, up + 72, { font: body, size: 68, weight: 700, color: medal })
      text(ctx, rank.value, left + width - 20, up + 72, {
        font: body,
        size: 40,
        weight: 700,
        align: 'right',
        max: width - used - 60,
      })
      text(ctx, rank.label, left + 20, up + 110, { font: body, size: 27, weight: 600, color: SOFT, max: width - 40 })
    })
    y += rankRows * 132 + (rankRows - 1) * GAP + 60
  }

  if (you.friends.length) {
    heading(ctx, art, 'Inner circle', 'Reactions traded', y)
    y += 22
    const width = (INNER - GAP) / 2
    you.friends.forEach((friend, index) => {
      const left = EDGE + (index % 2) * (width + GAP)
      const up = y + Math.floor(index / 2) * (104 + GAP)
      const theirs = lookOf(friend.name)
      box(ctx, left, up, width, 104, alpha(theirs.color, 0.2))
      face(ctx, theirs, left + 16, up + 17, 70)
      const from = left + 102
      const right = 148
      const names = width - 102 - right - 24
      nameText(ctx, friend.name, from, up + 48 + (friend.together ? 0 : 14), { font: body, size: 32, weight: 700, max: names })
      if (friend.together) text(ctx, plural(friend.together, 'chat') + ' together', from, up + 79, {
        font: body,
        size: 24,
        weight: 600,
        color: '#dedee6',
        max: names,
      })
      const edge = left + width - 18
      const line = (label: string, value: number, at: number) => {
        text(ctx, count(value), edge, at, { font: body, size: 28, weight: 700, align: 'right' })
        text(ctx, label, edge - right + 10, at, { font: body, size: 23, weight: 600, color: '#dedee6' })
      }
      line('Gave', friend.fromYou, up + 45)
      line('Got', friend.toYou, up + 80)
    })
    y += friendRows * 104 + (friendRows - 1) * GAP + 26
  }

  // When they text, and what they say.
  const favourites = you.emojis.slice(0, 5)
  const phrases = you.phrases.slice(0, favourites.length ? 3 : 4)
  const talks = phrases.length > 0 || favourites.length > 0
  const wide = talks ? 596 : INNER
  panel(ctx, EDGE, y, wide, 262)
  text(ctx, 'When the texts happen', EDGE + 20, y + 40, { font: body, size: 26, weight: 700 })
  if (user.peakHour)
    text(ctx, `Peaks ${formatHour(user.peakHour.hour)}`, EDGE + wide - 20, y + 40, {
      font: body,
      size: 24,
      weight: 600,
      color: SOFT,
      align: 'right',
    })
  const busiest = Math.max(1, ...you.week.flat())
  const step = (wide - 76) / 24
  you.week.forEach((hours, day) => {
    text(ctx, 'MTWTFSS'[day], EDGE + 20, y + 74 + day * 23, { font: body, size: 19, weight: 700, color: SOFT })
    hours.forEach((value, hour) =>
      box(
        ctx,
        EDGE + 50 + hour * step,
        y + 57 + day * 23,
        step - 3,
        20,
        value ? alpha(color, 0.18 + 0.82 * Math.sqrt(value / busiest)) : 'rgba(255,255,255,0.07)',
        5
      )
    )
  })
  ;['12 AM', '6 AM', '12 PM', '6 PM'].forEach((label, index) =>
    text(ctx, label, EDGE + 50 + index * 6 * step, y + 244, { font: body, size: 20, weight: 600, color: SOFT })
  )

  const side = EDGE + wide + GAP
  const narrow = INNER - wide - GAP
  if (talks) panel(ctx, side, y, narrow, 262)
  phrases.forEach((phrase, index) => {
    const at = y + 50 + index * 46
    const tally = text(ctx, `${count(phrase.count)}×`, side + narrow - 20, at, {
      font: body,
      size: 24,
      weight: 700,
      color: SOFT,
      align: 'right',
    })
    text(ctx, phrase.label, side + 20, at, { font: fonts.hand, size: 44, weight: 700, color, max: narrow - tally - 56 })
  })
  favourites.forEach((emoji, index) => {
    const each = (narrow - 20) / Math.max(4, favourites.length)
    const center = side + 10 + each * (index + 0.5)
    const lift = phrases.length ? 0 : -50
    text(ctx, emoji.label, center, y + 206 + lift, { font: body, size: 40, align: 'center' })
    text(ctx, count(emoji.count), center, y + 240 + lift, { font: body, size: 23, weight: 700, align: 'center' })
  })
  y += 262 + 26

  // Their biggest hit, the way it looked in the chat.
  if (quote) {
    const widest = Math.max(...quoteLines.map((line) => measure(ctx, line, quoteStyle).width))
    const width = Math.min(widest + 60, 830)
    const left = CARD_WIDTH - EDGE - width
    y += 14
    box(ctx, left, y, width, quoteHeight, color, 38)
    quoteLines.forEach((line, index) =>
      text(ctx, line, left + 30, y + 50 + index * 44, { ...quoteStyle, color: '#0b0b0d', max: width - 60 })
    )
    const shown = [...new Set(quote.reactions)].slice(0, 3)
    const pill = shown.length * 42 + 62
    const from = left - pill + 34
    box(ctx, from, y - 24, pill, 54, '#3a3a3c', 27)
    shown.forEach((value, index) =>
      reaction(ctx, art, value, reactionGlyph(value), from + 14 + index * 42, y - 16, 38)
    )
    text(ctx, count(quote.reactions.length), from + pill - 18, y + 13, { font: body, size: 28, weight: 700, align: 'right' })
    y += quoteHeight + 26
  }

  const ranked = new Set(you.ranks.map((rank) => rank.label))
  const facts: Fact[] = [
    [plural(you.streak, 'day'), 'Longest streak'],
    ...(you.bestDay ? ([[count(you.bestDay.count), `texts on ${dayLabel(you.bestDay.isoDate)}`]] as Fact[]) : []),
    ...(ranked.has('photos sent') || !you.photos ? [] : ([[count(you.photos), 'Photos sent']] as Fact[])),
    ...(ranked.has('words written') ? [] : ([[count(you.words), 'Words written']] as Fact[])),
    ...(you.run > 2 ? ([[`${count(you.run)} in a row`, 'Longest monologue']] as Fact[]) : []),
  ]
  factGrid(ctx, art, facts.slice(0, 4), y, Math.min(4, facts.length), 76)
}

// Their colour catches the edge of the photo.
const tint = (ctx: Ctx, color: string, top: number) => {
  const light = ctx.createLinearGradient(0, top - 420, 0, top + 10)
  light.addColorStop(0, alpha(color, 0))
  light.addColorStop(0.6, alpha(color, 0.3))
  light.addColorStop(1, alpha(color, 0))
  ctx.fillStyle = light
  ctx.fillRect(0, top - 420, CARD_WIDTH, 430)
}

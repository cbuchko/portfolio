import type { Game } from '../engine'
import type { Auction, Card, Pull } from '../types'
import { HINTS } from '../story'
import * as friends from './friends'
import { bring, front } from './queue'
import { between, chance, newId, pick } from '../random'
import {
  ALL,
  BUYERS,
  COMBOS,
  comboOf,
  EVERY_KIND,
  KITCHEN,
  rank,
  RARITIES,
  SOME,
  website,
  WEBSITES,
  type Kind,
  type Rarity,
  type Trait,
} from '../websites'

/**
 * Collecting other people's websites. They come in boxes, and nobody knows what's in one until it's
 * open. There's only room to run a few of them at once, so the rest get shut or stuck together. The
 * good ones come up at auction as well, one at a time, and those go to whoever wants it most.
 */

// ————————————————————————————————————————————————— what they're worth

/** What each adds to all visits while it's running, and how much more for each one after the first. */
const LIFTS: Record<Rarity, number> = { common: 0.08, rare: 0.16, epic: 0.36, legendary: 0.8 }
const LEVELS = 0.5
export const TOP = 5
/** Shutting one gives this much of that for good, and doesn't take up any room. */
const SHUTS = 0.35
/** And everybody who was on it turns up here at once. This is how many seconds of visits that is. */
const CROWDS: Record<Rarity, number> = { common: 8, rare: 18, epic: 45, legendary: 120 }
/** Two that are stuck together are worth more than the two of them. */
const TOGETHER = 1.35
const ROOM = 6
const MORE_ROOM = 2

export const single = (site: number, level = 1) =>
  LIFTS[website(site).rarity] * (1 + LEVELS * (level - 1))
export const power = (card: Card) => card.by ?? single(card.site, card.level)
/** What everything that's ours is multiplied by. */
export const helped = (game: Game) =>
  (friends.perk(game, 'guests') ? 1.5 : 1) * (game.has('redirect') ? 2 : 1)

export const room = (game: Game) => ROOM + (game.has('shelves') ? MORE_ROOM : 0)
export const live = ({ state }: Game) => state.rivals.cards.filter((card) => card.live)
export const spare = ({ state }: Game) => state.rivals.cards.filter((card) => !card.live)
export const card = ({ state }: Game, id: number) => state.rivals.cards.find((one) => one.id === id)

/** How good it is, from 0 to 3. Sticking two together always makes something better than either. */
export const grade = ({ site, with: other }: Pick<Card, 'site' | 'with'>) =>
  other === undefined ? rank(site) : Math.min(3, Math.max(rank(site), rank(other)) + 1)

export const lift = (game: Game) => {
  const { cards, shut } = game.state.rivals
  let sum = 0
  for (const one of cards) if (one.live) sum += power(one)
  for (const { by } of shut) sum += by
  return sum * helped(game)
}
/** What one of them says it does, once everything's been counted. */
export const running = (game: Game, one: Card) => power(one) * helped(game)
export const shutting = (game: Game, one: Card) => power(one) * SHUTS * helped(game)
const crowdOf = ({ site, with: other, level }: Card) =>
  (CROWDS[website(site).rarity] + (other === undefined ? 0 : CROWDS[website(other).rarity])) *
  (1 + LEVELS * (level - 1))
export const crowd = (game: Game, one: Card) => crowdOf(one) * game.rates.perSecond

/** Everything the ones that are running do, besides bringing people. */
export const traitsOf = ({ site, with: other }: Pick<Card, 'site' | 'with'>): Trait[] => {
  const own = [site, other].flatMap((one) => (one === undefined ? [] : (website(one).trait ?? [])))
  if (other === undefined) return own
  return [COMBOS[comboOf(website(site).kind, website(other).kind)], ...own]
}
export const traits = (game: Game) => live(game).flatMap(traitsOf)

// ————————————————————————————————————————————————— the collection

export const found = ({ state }: Game) => Object.keys(state.rivals.seen).length
export const ofKind = ({ state }: Game, kind: Kind) =>
  WEBSITES.filter((one, at) => one.kind === kind && at in state.rivals.seen).length
/** How far along each set is: nothing, some of it, or the lot. */
const reached = (many: number) => (many >= ALL ? 2 : many >= SOME ? 1 : 0)
export const setOf = (game: Game, kind: Kind) => reached(ofKind(game, kind))
export const sets = (game: Game) =>
  Object.fromEntries(EVERY_KIND.map((kind) => [kind, setOf(game, kind)])) as Record<Kind, 0 | 1 | 2>

export const fused = ({ state }: Game) => state.rivals.cards.filter((one) => one.with !== undefined)
/** How many of them are helping. The ones that are two in one count as more. */
export const many = (game: Game) =>
  game.state.rivals.cards.length + game.state.rivals.shut.length + fused(game).length * 2
export const known = ({ state }: Game, combo: string) => combo in state.rivals.combos

/** It goes in the book, and if that finishes something, so much the better. */
const discover = (game: Game, site: number) => {
  const { rivals, playedFor } = game.state
  if (site in rivals.seen) return false
  const { kind } = website(site)
  const before = setOf(game, kind)
  rivals.seen = { ...rivals.seen, [site]: playedFor }
  const now = setOf(game, kind)
  if (now > before) game.emit({ type: 'set', kind, all: now > 1 })
  return true
}

// ————————————————————————————————————————————————— boxes

/** What a box costs, in seconds of what's coming in, and how much more the next one is. */
const COSTS = 32
const DEARER = 1.06
const LEAP = 3
const LEAST = 6000
const ODDS: Record<Rarity, number> = { common: 0.64, rare: 0.26, epic: 0.08, legendary: 0.02 }
/** Nobody goes longer than this many boxes without a good one. */
const UNLUCKY = { epic: 6, legendary: 16 }
/** How often it's one they haven't got yet, if there's still one to be had. */
const KIND = 0.45

/** The first prices. After that they go by what's coming in, and they never come down. */
export const open = (game: Game) => {
  const { rivals } = game.state
  rivals.base = Math.max(LEAST, rivals.takings * COSTS)
}
const off = (game: Game) => (friends.perk(game, 'fingers') ? 0.75 : 1)
export const boxCost = (game: Game) =>
  game.state.rivals.boxes ? game.state.rivals.base * off(game) : 0
export const canOpen = (game: Game) => {
  const { rivals, money, stage } = game.state
  return (
    game.has('rivals') &&
    (stage === 'site' || stage === 'world') &&
    !rivals.auction &&
    money >= boxCost(game) &&
    !(rivals.showing && !shown(rivals.showing.pulls))
  )
}
const shown = (pulls: Pull[]) => pulls.every(({ turned }) => turned)

const draw = (game: Game, rarity: Rarity, not: number[]) => {
  const all = WEBSITES.flatMap((one, at) =>
    one.rarity === rarity && at !== KITCHEN && !not.includes(at) ? [at] : []
  )
  const fresh = all.filter((at) => !(at in game.state.rivals.seen))
  return pick(fresh.length && chance(KIND) ? fresh : all)
}
const luck = (game: Game, least: number) => {
  const better = game.has('shinybox') ? 2 : 1
  const roll = Math.random()
  const { legendary, epic, rare } = ODDS
  if (roll < legendary * better) return 3
  if (roll < (legendary + epic) * better) return 2
  return Math.max(least, roll < (legendary + epic) * better + rare ? 1 : 0)
}

export const openBox = (game: Game) => {
  if (!canOpen(game)) return
  if (game.state.rivals.showing) finish(game)
  const { state } = game
  const { rivals } = state
  state.money -= boxCost(game)
  const size = game.has('bigbox') ? 4 : 3
  const dry = { epic: rivals.dry.epic + 1, legendary: rivals.dry.legendary + 1 }
  // There's always something decent at the bottom, and it's better if there hasn't been for a while.
  const ranks = Array.from({ length: size }, (_, at) => luck(game, +(at === size - 1)))
  if (!rivals.boxes) ranks.splice(0, size, 0, 0, 1)
  else if (dry.legendary >= UNLUCKY.legendary && !ranks.includes(3)) ranks[size - 1] = 3
  else if (dry.epic >= UNLUCKY.epic && !ranks.some((one) => one > 1)) ranks[size - 1] = 2
  const best = Math.max(...ranks)
  const sites: number[] = []
  for (const one of ranks) sites.push(draw(game, RARITIES[one], sites))
  if (rivals.boxes)
    rivals.base = Math.min(
      rivals.base * LEAP,
      Math.max(rivals.base * DEARER, rivals.takings * COSTS)
    )
  rivals.boxes += 1
  rivals.dry = {
    epic: best > 1 ? 0 : dry.epic,
    legendary: best > 2 ? 0 : dry.legendary,
  }
  rivals.showing = { sort: 'box', id: newId(), pulls: sites.map(pull) }
  game.emit({ type: 'box', best })
}
const pull = (site: number): Pull => ({
  id: newId(),
  site,
  turned: false,
  fresh: false,
  up: 0,
  card: null,
})

/** Turns one of them over. Another one of something that's already ours makes it better. */
export const turn = (game: Game, id: number) => {
  const { rivals, playedFor } = game.state
  const { showing } = rivals
  const one = showing?.pulls.find((other) => other.id === id)
  if (!showing || !one || one.turned) return
  const { site } = one
  const has = rivals.cards.find(
    (other) => other.site === site && other.with === undefined && other.level < TOP
  )
  const fresh = discover(game, site)
  let now: Pull
  if (has) {
    const level = has.level + 1
    rivals.cards = rivals.cards.map((other) => (other === has ? { ...other, level } : other))
    now = { ...one, turned: true, fresh, up: level, card: has.id }
  } else {
    const made = { id: newId(), site, level: 1, live: false, at: playedFor }
    rivals.cards = [...rivals.cards, made]
    now = { ...one, turned: true, fresh, card: made.id }
  }
  const pulls = showing.pulls.map((other) => (other === one ? now : other))
  rivals.showing = { ...showing, pulls }
  game.work()
  game.emit({ type: 'turned', id, rank: rank(site), fresh })
  if (!shown(pulls)) return
  // He only talks about the best of them.
  const best = pulls.filter((other) => other.fresh).sort((a, b) => rank(b.site) - rank(a.site))[0]
  const says = best && website(best.site).says
  if (says) game.say(says, undefined, true)
}

/** Puts them all away. Anything nobody's decided about gets run, if there's room. */
export const finish = (game: Game) => {
  const { rivals } = game.state
  const { showing } = rivals
  if (!showing) return
  if (showing.mix?.fresh) {
    const { a, b } = showing.mix
    game.say(COMBOS[comboOf(website(a.site).kind, website(b.site).kind)].says, undefined, true)
  }
  for (const { id } of showing.pulls) turn(game, id)
  for (const { card: id } of rivals.showing!.pulls)
    if (id !== null && live(game).length < room(game)) run(game, id)
  rivals.showing = null
  if (rivals.boxes > 1) game.hint('auction', HINTS.auction)
}

/** One that didn't come in a box. */
const give = (game: Game, site: number, sort: 'lot' | 'prize') => {
  if (game.state.rivals.showing) finish(game)
  game.state.rivals.showing = { sort, id: newId(), pulls: [pull(site)] }
}
/** Hers, once there's nobody left in it. */
export const prize = (game: Game) => give(game, KITCHEN, 'prize')

// ————————————————————————————————————————————————— what's to be done with them

/** The one that'd have to go to make room. */
export const weakest = (game: Game) =>
  live(game).reduce<Card | null>(
    (least, one) => (least && power(least) <= power(one) ? least : one),
    null
  )

/** Gets it going, and if there isn't the room, the one that's doing the least has a rest. */
export const run = (game: Game, id: number) => {
  const { rivals } = game.state
  const one = card(game, id)
  if (!one || one.live) return
  const rests = live(game).length >= room(game) ? weakest(game) : null
  rivals.cards = rivals.cards.map((other) =>
    other === one ? { ...one, live: true } : other === rests ? { ...other, live: false } : other
  )
  game.work()
  game.emit({ type: 'kept', id })
}
export const rest = (game: Game, id: number) => {
  const { rivals } = game.state
  rivals.cards = rivals.cards.map((one) => (one.id === id ? { ...one, live: false } : one))
  game.work()
}

/** Closes it, and sends everybody here. There's no opening it again, unless it turns up in a box. */
export const shutDown = (game: Game, id: number) => {
  const { rivals, playedFor } = game.state
  const one = card(game, id)
  if (!one) return
  const amount = crowd(game, one)
  rivals.cards = rivals.cards.filter((other) => other !== one)
  rivals.shut = [
    ...rivals.shut,
    { id, site: one.site, with: one.with, by: power(one) * SHUTS, at: playedFor },
  ]
  game.work()
  game.earn('family', amount)
  game.emit({ type: 'shut', id, amount })
}

/** Two of them, that haven't been stuck to anything yet. */
export const canCombine = (game: Game, a: number, b: number) => {
  const [first, second] = [card(game, a), card(game, b)]
  return (
    game.has('mash') &&
    a !== b &&
    !!first &&
    !!second &&
    first.with === undefined &&
    second.with === undefined
  )
}
/** What it'd be, before anybody's done it. */
export const mixed = (game: Game, a: Card, b: Card): Card => ({
  id: 0,
  site: a.site,
  with: b.site,
  level: 1,
  by: (power(a) + power(b)) * TOGETHER,
  live: a.live || b.live || live(game).length < room(game),
  at: game.state.playedFor,
})
export const combine = (game: Game, a: number, b: number) => {
  if (!canCombine(game, a, b)) return
  const { rivals, playedFor } = game.state
  const [first, second] = [card(game, a)!, card(game, b)!]
  const made = { ...mixed(game, first, second), id: newId() }
  const combo = comboOf(website(first.site).kind, website(second.site).kind)
  const fresh = !known(game, combo)
  rivals.cards = [...rivals.cards.filter((one) => one !== first && one !== second), made]
  if (fresh) rivals.combos = { ...rivals.combos, [combo]: playedFor }
  rivals.showing = {
    sort: 'mix',
    id: newId(),
    pulls: [],
    mix: { a: first, b: second, made: made.id, fresh },
  }
  game.work()
  game.emit({ type: 'combined', combo, found: fresh, rank: grade(made) })
}

// ————————————————————————————————————————————————— the auction

const OPENS = 0.25
const RAISE = 1.12
const BIG = 1.6
/** How likely a big bid is to put somebody off who could've gone on. */
const SCARES = 0.35
/** Going once, going twice, gone. */
export const GOING = 2
export const GONE = GOING * 3
/** How long the hammer's looked at. */
const AFTER = 2.2
/** What they go for, next to a box, and how often each sort comes up. */
const WORTH: Record<Rarity, number> = { common: 1, rare: 1.6, epic: 3.2, legendary: 7 }
const COMES: [Rarity, number][] = [
  ['rare', 0.4],
  ['epic', 0.42],
  ['legendary', 0.18],
]
/** Seconds that each one's there for, and until the next. */
const STAYS = [150, 210] as const
const BETWEEN = [25, 50] as const
/** How many boxes before anybody tells us about it. */
const TOLD = 3

const lotFor = (game: Game) => {
  let roll = Math.random()
  const rarity = COMES.find(([, often]) => (roll -= often) < 0)?.[0] ?? 'rare'
  return draw(game, rarity, [])
}
/** About what it'll go for. */
export const worth = ({ state }: Game) => state.rivals.lot?.worth ?? 0

export const enter = (game: Game) => {
  const { rivals } = game.state
  const { lot } = rivals
  if (rivals.auction || rivals.showing || !lot) return
  // Nobody's any good at their first auction, and that goes for the others as well.
  const keen = rivals.bought || rivals.lost ? 1 : 0.55
  rivals.auction = {
    id: newId(),
    site: lot.site,
    stage: 'ready',
    price: lot.worth * OPENS,
    leader: 'nobody',
    buyers: BUYERS.map(() => ({
      // Every now and then somebody really wants it.
      limit: lot.worth * keen * (chance(0.15) ? between(1.2, 1.9) : between(0.5, 1.1)),
      out: false,
    })),
    since: 0,
    next: 0,
    bids: 0,
  }
  bring(game, 'auction')
}

const change = (game: Game, by: Partial<Auction>) => {
  const { rivals } = game.state
  if (rivals.auction) rivals.auction = { ...rivals.auction, ...by }
}

/** What the next bid has to be. */
export const nextBid = ({ price, leader }: Auction, big = false) =>
  leader === 'nobody' && !big ? price : price * (big ? BIG : RAISE)

/** Somebody's bid, so everybody else thinks about whether it's worth going on. */
const raise = (game: Game, leader: Auction['leader'], price: number, scares = 0) => {
  const { auction } = game.state.rivals
  if (!auction) return
  const buyers = auction.buyers.map((one, at) =>
    one.out || at === leader || (one.limit >= price * RAISE && !chance(scares))
      ? one
      : { ...one, out: true }
  )
  if (buyers.some(({ out }, at) => out && !auction.buyers[at].out)) game.emit({ type: 'dropped' })
  change(game, {
    stage: 'live',
    price,
    leader,
    buyers,
    since: 0,
    // Now and then somebody leaves it right to the end.
    next: chance(0.25) ? between(GOING * 1.6, GOING * 2.6) : between(0.7, 1.7),
    bids: auction.bids + 1,
  })
  game.emit({ type: 'bid', ours: leader === 'us' })
}

export const canBid = ({ state }: Game, big = false) => {
  const { auction } = state.rivals
  return (
    !!auction &&
    (auction.stage === 'ready' || auction.stage === 'live') &&
    auction.leader !== 'us' &&
    state.money >= nextBid(auction, big)
  )
}

export const bid = (game: Game, big = false) => {
  const { auction } = game.state.rivals
  if (!auction || !canBid(game, big)) return
  const scares = big ? (game.has('paddle') ? SCARES * 1.8 : SCARES) : 0
  raise(game, 'us', nextBid(auction, big), scares)
}

/** It goes to somebody else. */
const lose = (game: Game) => {
  const { rivals } = game.state
  if (!rivals.auction) return
  rivals.lost += 1
  change(game, { stage: 'lost', since: 0 })
  game.emit({ type: 'hammer', won: false })
}

export const walkAway = (game: Game) => {
  const { rivals } = game.state
  if (rivals.auction?.stage === 'ready') rivals.auction = null
  else if (rivals.auction?.stage === 'live' && rivals.auction.leader !== 'us') lose(game)
}

const win = (game: Game) => {
  const { state } = game
  const { rivals } = state
  if (!rivals.auction) return
  state.money = Math.max(0, state.money - rivals.auction.price)
  rivals.bought += 1
  change(game, { stage: 'won', since: 0 })
  game.emit({ type: 'hammer', won: true })
}

/** There's one up at a time, and if nobody's bothered about it, it goes. */
const lots = (game: Game, dt: number) => {
  const { rivals } = game.state
  if (rivals.boxes < TOLD || rivals.auction) return
  rivals.nextLot -= dt
  if (rivals.nextLot > 0) return
  if (rivals.lot) {
    rivals.lot = null
    rivals.nextLot = between(...BETWEEN)
    return
  }
  const site = lotFor(game)
  rivals.lot = { site, worth: rivals.base * WORTH[website(site).rarity] * off(game) }
  rivals.nextLot = between(...STAYS)
  game.emit({ type: 'lot' })
}

export const tick = (game: Game, dt: number) => {
  const { rivals, stage } = game.state
  if (stage !== 'site' && stage !== 'world') return
  // Everything that's come in, however it did, and evened out so a good minute doesn't put prices up.
  const { earned } = game.state
  const came = (earned - (rivals.counted ?? earned)) / dt
  rivals.counted = earned
  rivals.takings += (came - rivals.takings) * Math.min(1, dt / 90)
  if (!game.has('rivals')) return
  lots(game, dt)
  const { auction } = rivals
  if (!auction || auction.stage === 'ready' || front(game) !== 'auction') return
  // There's no sense in hanging about once everybody else has gone home.
  const alone = auction.stage === 'live' && auction.buyers.every(({ out }) => out)
  // There's longer to think about it while it's going to somebody else.
  const hurry = auction.stage !== 'live' ? 1 : alone ? 2 : auction.leader === 'us' ? 1.2 : 0.75
  const since = auction.since + dt * hurry
  change(game, { since })
  if (auction.stage !== 'live') {
    if (since < AFTER) return
    rivals.auction = null
    rivals.lot = null
    rivals.nextLot = between(...BETWEEN)
    if (auction.stage === 'won') give(game, auction.site, 'lot')
    return
  }
  const wanting = auction.buyers.flatMap(({ out }, at) =>
    out || at === auction.leader ? [] : [at]
  )
  if (wanting.length && since >= auction.next) return raise(game, pick(wanting), nextBid(auction))
  if (Math.floor(since / GOING) > Math.floor(auction.since / GOING) && since < GONE)
    game.emit({ type: 'going' })
  if (since < GONE) return
  if (auction.leader === 'us') win(game)
  else lose(game)
}

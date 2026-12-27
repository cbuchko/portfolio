import type { Game } from '../engine'
import type { Auction, Mash } from '../types'
import { HINTS } from '../story'
import * as friends from './friends'
import { bring, front } from './queue'
import { between, chance, newId, pick } from '../random'
import { BUYERS, COMBOS, comboOf, EVERY_KIND, website, type Kind } from '../websites'

/**
 * Buying other people's websites. It's what the money's for: cash goes in, and everybody who used to
 * go to one of them comes here. They're sold at auction, and it doesn't start until we do.
 */

const FOR_SALE = 3
/** What one of them's worth, in seconds of what's coming in, and how much more the next one is. */
const COSTS = 45
const DEARER = 1.12
const LEAP = 3
const LEAST = 6000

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

/** What each adds to all visits for good, and the seconds of visits that come with it. */
export const KEEPS = { lift: 0.03, most: 0.12, brings: 0 }
export const SHUTS = { lift: 0.07, brings: 30 }
/** What being stuck to another one does for it. */
const TOGETHER = 2
/** One that's left alone goes on growing. This is how long it takes to get as big as it'll get. */
const GROWS = 8 * 60

export const forSale = ({ state }: Game) => state.rivals.queue.slice(0, FOR_SALE)
/** About what it'll go for. */
export const worth = (game: Game, site: number) =>
  game.state.rivals.base * website(site).size * (friends.perk(game, 'fingers') ? 0.75 : 1)

export const owned = ({ state }: Game, kind: Kind) =>
  state.rivals.sites.filter(({ site }) => website(site).kind === kind).length
export const whole = (game: Game, kind: Kind) => owned(game, kind) >= 3
export const wholeSets = (game: Game) => EVERY_KIND.filter((kind) => whole(game, kind))

/** Every one that's stuck to another. */
const stuck = { mashes: null as Mash[] | null, both: new Set<number>() }

export const lift = (game: Game) => {
  const { state } = game
  let sum = 0
  const { mashes } = state.rivals
  if (stuck.mashes !== mashes) {
    stuck.mashes = mashes
    stuck.both = new Set(mashes.flatMap(({ a, b }) => [a, b]))
  }
  const { both } = stuck
  for (const { site, kept, at } of state.rivals.sites)
    sum += kept
      ? (KEEPS.lift + (KEEPS.most - KEEPS.lift) * Math.min(1, (state.playedFor - at) / GROWS)) *
        (both.has(site) ? TOGETHER : 1)
      : SHUTS.lift
  return sum * (friends.perk(game, 'guests') ? 1.5 : 1)
}
export const kept = ({ state }: Game) => state.rivals.sites.filter((one) => one.kept).length
export const shut = ({ state }: Game) => state.rivals.sites.filter((one) => !one.kept).length

/** How many of them are helping, counting the ones that are stuck together twice. */
export const many = ({ state: { rivals } }: Game) => rivals.sites.length + rivals.mashes.length * 2

/** The ones that are still running, and still by themselves. */
export const loose = ({ state: { rivals } }: Game) => {
  const used = new Set(rivals.mashes.flatMap(({ a, b }) => [a, b]))
  return rivals.sites.filter(({ kept, site }) => kept && !used.has(site)).map(({ site }) => site)
}
/** What every pair that's been made turned out to be. */
export const combos = ({ state: { rivals } }: Game) =>
  rivals.mashes.map(({ a, b }) => {
    const id = comboOf(website(a).kind, website(b).kind)
    return { id, combo: COMBOS[id] }
  })
export const found = (game: Game) => new Set(combos(game).map(({ id }) => id))

/** Sticks two of them together, so they're one website and nobody gets to look after either. */
export const combine = (game: Game, a: number, b: number) => {
  const { state } = game
  const free = loose(game)
  if (!game.has('mash') || a === b || !free.includes(a) || !free.includes(b)) return
  const id = comboOf(website(a).kind, website(b).kind)
  const known = found(game).has(id)
  state.rivals.mashes = [...state.rivals.mashes, { id: newId(), a, b, at: state.playedFor }]
  game.work()
  if (!known) game.say(COMBOS[id].says, undefined, true)
  game.emit({ type: 'combined', combo: id, found: !known })
}

/** What winning this one would let us make that we haven't made yet. */
export const wouldMake = (game: Game, site: number) => {
  if (!game.has('mash')) return false
  const known = found(game)
  return loose(game).some((one) => !known.has(comboOf(website(one).kind, website(site).kind)))
}

/** The first prices. After that they go by what the last one was worth. */
export const open = (game: Game) => {
  const { rivals } = game.state
  rivals.base = Math.max(LEAST, rivals.takings * COSTS)
}

export const enter = (game: Game, site: number) => {
  const { rivals } = game.state
  if (rivals.auction || rivals.deciding !== null || !forSale(game).includes(site)) return
  const value = worth(game, site)
  // Nobody's any good at their first auction, and that goes for the others as well.
  const keen = rivals.sites.length || rivals.lost ? 1 : 0.55
  rivals.auction = {
    id: newId(),
    site,
    stage: 'ready',
    price: value * OPENS,
    leader: 'nobody',
    buyers: BUYERS.map(() => ({
      // Every now and then somebody really wants it.
      limit: value * keen * (chance(0.15) ? between(1.2, 1.9) : between(0.5, 1.1)),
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

/** It goes to somebody else, and in the end they'll get bored of it and sell it. */
const lose = (game: Game) => {
  const { rivals } = game.state
  const { auction } = rivals
  if (!auction) return
  rivals.lost += 1
  rivals.queue = [...rivals.queue.filter((site) => site !== auction.site), auction.site]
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
  const { auction } = rivals
  if (!auction) return
  state.money = Math.max(0, state.money - auction.price)
  rivals.queue = rivals.queue.filter((site) => site !== auction.site)
  while (rivals.queue.length < FOR_SALE) rivals.queue = [...rivals.queue, rivals.made++]
  rivals.base = Math.min(rivals.base * LEAP, Math.max(rivals.base * DEARER, rivals.takings * COSTS))
  change(game, { stage: 'won', since: 0 })
  game.emit({ type: 'hammer', won: true })
}

/** What's to be done with it: leave it be, or close it and send everybody here. */
export const decide = (game: Game, keep: boolean) => {
  const { state } = game
  const { rivals } = state
  const site = rivals.deciding
  if (site === null) return
  const { kind, says } = website(site)
  const before = whole(game, kind)
  rivals.deciding = null
  rivals.sites = [...rivals.sites, { id: newId(), site, kept: keep, at: state.playedFor }]
  game.work()
  game.earn('family', (keep ? KEEPS : SHUTS).brings * game.rates.perSecond)
  if (says) game.say(says, undefined, true)
  game.hint('auction', HINTS.auction)
  game.emit({ type: 'taken', kept: keep, whole: !before && whole(game, kind) ? kind : null })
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
    if (auction.stage === 'won') rivals.deciding = auction.site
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

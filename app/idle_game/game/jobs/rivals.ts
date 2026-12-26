import type { Game } from '../engine'
import type { Auction } from '../types'
import { HINTS } from '../story'
import * as friends from './friends'
import { between, chance, newId, pick } from '../random'
import { BUYERS, EVERY_KIND, website, WEBSITES, type Kind } from '../websites'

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
export const GOING = 1.7
export const GONE = GOING * 3
/** How long the hammer's looked at. */
const AFTER = 2.2

/** What each adds to all visits for good, and the seconds of visits that come with it. */
export const KEEPS = { lift: 0.03, most: 0.12, brings: 0 }
export const SHUTS = { lift: 0.07, brings: 30 }
/** One that's left alone goes on growing. This is how long it takes to get as big as it'll get. */
const GROWS = 8 * 60

export const forSale = ({ state }: Game) => state.rivals.queue.slice(0, FOR_SALE)
/** About what it'll go for. */
export const worth = ({ state }: Game, site: number) => state.rivals.base * website(site).size

export const owned = ({ state }: Game, kind: Kind) =>
  state.rivals.sites.filter(({ site }) => site < WEBSITES.length && website(site).kind === kind)
    .length
export const whole = (game: Game, kind: Kind) => owned(game, kind) >= 3
export const wholeSets = (game: Game) => EVERY_KIND.filter((kind) => whole(game, kind))

export const lift = (game: Game, doubled: boolean) => {
  const { state } = game
  let sum = 0
  for (const { kept, at } of state.rivals.sites)
    sum += kept
      ? KEEPS.lift + (KEEPS.most - KEEPS.lift) * Math.min(1, (state.playedFor - at) / GROWS)
      : SHUTS.lift
  return sum * (doubled ? 2 : 1) * (friends.perk(game, 'guests') ? 1.5 : 1)
}
export const kept = ({ state }: Game) => state.rivals.sites.filter((one) => one.kept).length
export const shut = ({ state }: Game) => state.rivals.sites.filter((one) => !one.kept).length

/** Whether there's bidding going on, which nobody ought to be called away from. */
export const busy = ({ state }: Game) => {
  const { auction } = state.rivals
  return !!auction && auction.stage !== 'ready'
}

/** The first prices. After that they go by what the last one was worth. */
export const open = (game: Game) => {
  const { rivals } = game.state
  rivals.takings = game.takes()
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
  if (!game.has('rivals') || (stage !== 'site' && stage !== 'world')) return
  // Evened out, so that a good minute doesn't put the prices up.
  rivals.takings += (game.takes() - rivals.takings) * Math.min(1, dt / 60)
  const { auction } = rivals
  if (!auction || auction.stage === 'ready') return
  // There's no sense in hanging about once everybody else has gone home.
  const alone = auction.stage === 'live' && auction.buyers.every(({ out }) => out)
  const since = auction.since + dt * (alone ? 2 : 1)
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

import type { Game } from '../engine'
import type { Card, Pull } from '../types'
import { HINTS } from '../story'
import * as friends from './friends'
import { chance, newId, pick } from '../random'
import { KITCHEN, rank, website, WEBSITES, type Power } from '../websites'

/**
 * Collecting other people's websites. Each of them does one thing nothing else in the game does, and
 * there's only room to run a few, so it's all about which. They come in boxes, and there's only one to
 * be kept out of each. The other way to get one is to beat whoever's got it. See battle.ts.
 */

const ROOM = 3

export const room = (game: Game) => ROOM + +game.has('shelves') + +game.has('nextdoor')
export const live = ({ state }: Game) => state.rivals.cards.filter((card) => card.live)
export const spare = ({ state }: Game) => state.rivals.cards.filter((card) => !card.live)
export const card = ({ state }: Game, id: number) => state.rivals.cards.find((one) => one.id === id)
export const powers = (cards: Card[]) =>
  new Set<Power>(cards.filter((one) => one.live).map(({ site }) => website(site).power))

/** Whether it's ours, or it was until somebody took it. */
const spoken = ({ state }: Game, site: number) =>
  state.rivals.cards.some((one) => one.site === site) ||
  state.rivals.taken.some((one) => one.site === site)
/** Everything there still is to find. Hers isn't something that turns up in a box. */
export const missing = (game: Game) =>
  WEBSITES.flatMap((_, site) => (site === KITCHEN || spoken(game, site) ? [] : [site]))

// ————————————————————————————————————————————————— boxes

/** What a box costs, in seconds of what's coming in, and how much more the next one is. */
const COSTS = 60
const DEARER = 1.1
/** Seconds until the man with the boxes comes round again. There's only ever the one on the van. */
const ROUND = 150
const LEAST = 6000
const ODDS = { legendary: 0.025, epic: 0.1, rare: 0.32 }
/** Nobody goes longer than this many boxes without seeing a good one. */
const UNLUCKY = { epic: 4, legendary: 9 }

/** The first one's on the house, so there's something to play with straight away. */
export const open = (game: Game) => {
  const { rivals } = game.state
  rivals.base = Math.max(LEAST, rivals.takings * COSTS)
  rivals.free += 1
  rivals.nextBox = ROUND
}
const off = (game: Game) => (friends.perk(game, 'fingers') ? 0.75 : 1)
export const boxCost = (game: Game) =>
  game.state.rivals.free ? 0 : game.state.rivals.base * off(game)
export const size = (game: Game) => (game.has('bigbox') ? 4 : 3)
/** How many can be kept. The first lot's all theirs, or there'd be nothing to play with. */
export const keeps = (game: Game) => {
  if (!game.state.rivals.boxes) return size(game)
  return game.has('bothhands') ? 2 : 1
}
export const canOpen = (game: Game) => {
  const { rivals, money, stage } = game.state
  return (
    game.has('rivals') &&
    (stage === 'site' || stage === 'world') &&
    !rivals.match &&
    money >= boxCost(game) &&
    (rivals.free > 0 || rivals.nextBox <= 0) &&
    missing(game).length > 0 &&
    !(rivals.showing && toKeep(game))
  )
}
/** How many there still are to choose out of whatever's open. */
export const toKeep = ({ state }: Game) => {
  const { showing } = state.rivals
  if (!showing) return 0
  const kept = showing.pulls.filter((one) => one.kept).length
  return Math.min(showing.keep, showing.pulls.length) - kept
}

const roll = (game: Game): number => {
  const better = (game.has('shinybox') ? 2 : 1) * (friends.perk(game, 'guests') ? 2 : 1)
  const roll = Math.random()
  if (roll < ODDS.legendary * better) return 3
  if (roll < (ODDS.legendary + ODDS.epic) * better) return 2
  return roll < (ODDS.legendary + ODDS.epic) * better + ODDS.rare ? 1 : 0
}
/** As near as there is to what it was meant to be, out of whatever's left. */
const draw = (from: number[], rarity: number) => {
  for (const far of [0, 1, 2, 3])
    for (const near of [rarity - far, rarity + far]) {
      const some = from.filter((site) => rank(site) === near)
      if (some.length) return pick(some)
    }
  return -1
}
const fill = (game: Game): Pull[] => {
  const { rivals } = game.state
  const left = missing(game)
  const first = !rivals.boxes
  const ranks: number[] = Array.from({ length: size(game) }, () => roll(game))
  // There's always something decent at the bottom, and it's better if there hasn't been for a while.
  if (first) ranks.splice(0, ranks.length, 0, 0, 1, ...(ranks.length > 3 ? [0] : []))
  else {
    const at = ranks.length - 1
    ranks[at] = Math.max(ranks[at], 1)
    if (rivals.dry.legendary >= UNLUCKY.legendary) ranks[at] = 3
    else if (rivals.dry.epic >= UNLUCKY.epic) ranks[at] = Math.max(2, ranks[at])
  }
  return ranks.flatMap((rarity) => {
    const site = draw(left, rarity)
    if (site < 0) return []
    left.splice(left.indexOf(site), 1)
    return [{ id: newId(), site, turned: false, kept: false }]
  })
}

export const openBox = (game: Game) => {
  if (!canOpen(game)) return
  if (game.state.rivals.showing) finish(game)
  const { rivals } = game.state
  if (rivals.free) rivals.free -= 1
  else {
    game.spend(boxCost(game))
    rivals.nextBox = ROUND
    rivals.base *= DEARER
  }
  const keep = keeps(game)
  const pulls = fill(game)
  rivals.boxes += 1
  rivals.showing = { id: newId(), pulls, keep, looks: +game.has('secondlook') }
  dried(game, pulls)
}
const dried = (game: Game, pulls: Pull[]) => {
  const { rivals } = game.state
  const best = Math.max(...pulls.map(({ site }) => rank(site)))
  rivals.dry = {
    epic: best > 1 ? 0 : rivals.dry.epic + 1,
    legendary: best > 2 ? 0 : rivals.dry.legendary + 1,
  }
  game.emit({ type: 'box', best })
}
/** Puts them all back and has another go, once. */
export const lookAgain = (game: Game) => {
  const { showing } = game.state.rivals
  if (!showing?.looks || showing.pulls.some((one) => one.kept)) return
  const pulls = fill(game)
  game.state.rivals.showing = { ...showing, id: newId(), pulls, looks: 0 }
  dried(game, pulls)
}

const change = (game: Game, id: number, by: Partial<Pull>) => {
  const { rivals } = game.state
  if (rivals.showing)
    rivals.showing = {
      ...rivals.showing,
      pulls: rivals.showing.pulls.map((one) => (one.id === id ? { ...one, ...by } : one)),
    }
}
/** Turns one of them over. If they're all theirs then that's as good as keeping it. */
export const turn = (game: Game, id: number) => {
  const { showing } = game.state.rivals
  const one = showing?.pulls.find((other) => other.id === id)
  if (!showing || !one || one.turned) return
  change(game, id, { turned: true })
  game.emit({ type: 'turned', id, rank: rank(one.site), fresh: true })
  if (showing.keep >= showing.pulls.length) keep(game, id, true)
}
export const keep = (game: Game, id: number, quietly = false) => {
  const { showing } = game.state.rivals
  const one = showing?.pulls.find((other) => other.id === id)
  if (!showing || !one?.turned || one.kept || !toKeep(game)) return
  change(game, id, { kept: true })
  const made = take(game, one.site)
  if (!quietly) game.emit({ type: 'kept', id: made.id })
  const { says } = website(one.site)
  if (says && !quietly) game.say(says, undefined, true)
}

/** Puts the rest back in the box. If nobody's said which they want, it's the best of them. */
export const finish = (game: Game) => {
  const { rivals } = game.state
  if (!rivals.showing) return
  for (const { id } of rivals.showing.pulls) turn(game, id)
  const best = [...rivals.showing.pulls].sort((a, b) => rank(b.site) - rank(a.site))
  for (const { id } of best) keep(game, id)
  rivals.showing = null
  game.hint('battle', HINTS.battle)
}

/** It's ours. If there's room for it then it gets going straight away. */
export const take = (game: Game, site: number) => {
  const { rivals, playedFor } = game.state
  const made: Card = {
    id: newId(),
    site,
    live: live(game).length < room(game),
    at: playedFor,
  }
  rivals.cards = [...rivals.cards, made]
  game.work()
  return made
}

// ————————————————————————————————————————————————— which ones are running

/** Gets it going. If there isn't the room, `out` is the one that's having a rest. */
export const run = (game: Game, id: number, out?: number) => {
  const { rivals } = game.state
  const one = card(game, id)
  if (!one || one.live || (rivals.match && rivals.match.stage !== 'over')) return
  const full = live(game).length >= room(game)
  if (full && !rivals.cards.some((other) => other.id === out && other.live)) return
  rivals.cards = rivals.cards.map((other) =>
    other === one
      ? { ...one, live: true }
      : full && other.id === out
        ? { ...other, live: false }
        : other
  )
  game.work()
  game.emit({ type: 'kept', id })
}

// ————————————————————————————————————————————————— the last three minutes, again

/** Seconds between each time it's written down how it's going, and how many of those there are. */
const NOTES = 10
export const MINUTES = 3
const KEPT = (MINUTES * 60) / NOTES
export const todayComes = ({ state }: Game) =>
  state.rivals.past.reduce(
    (sum, one) => ({ visits: sum.visits + one.visits, cash: sum.cash + one.cash }),
    { visits: 0, cash: 0 }
  )
/** All of it happens again. That doesn't count towards the next time. */
export const today = (game: Game) => {
  const { rivals } = game.state
  if (!game.power('today') || rivals.again > 0) return
  const { visits, cash } = todayComes(game)
  rivals.again = MINUTES * 60
  game.earn('today', visits)
  game.bank('', cash)
  rivals.noted = null
}

/** Everything that's come in, however it did, and evened out so a good minute doesn't put prices up. */
export const tick = (game: Game, dt: number) => {
  const { rivals, stage, earned, lifetime } = game.state
  if (stage !== 'site' && stage !== 'world') return
  waits(dt)
  if (rivals.nextBox > 0) {
    rivals.nextBox -= dt
    // It's agreed when he turns up with it, and it never changes after that.
    if (rivals.nextBox <= 0) rivals.base = Math.max(rivals.base, rivals.takings * COSTS)
  }
  const came = (earned - (rivals.counted ?? earned)) / dt
  rivals.counted = earned
  rivals.takings += (came - rivals.takings) * Math.min(1, dt / 90)
  if (!game.power('today')) return
  rivals.again = Math.max(0, rivals.again - dt)
  const { noted } = rivals
  if (noted && noted.left > 0) {
    noted.left -= dt
    return
  }
  if (noted)
    rivals.past = [
      ...rivals.past.slice(1 - KEPT),
      { visits: lifetime - noted.visits, cash: earned - noted.cash },
    ]
  rivals.noted = { left: NOTES, visits: lifetime, cash: earned }
}

// ————————————————————————————————————————————————— what a few of them do for friends

/** How much each job adds for good, and how often anybody finds a crop. */
const TOLD = 0.0008
const FINDS = { odds: 0.15, apart: 10 }
const BUILDS = 0.06
/** Seconds between the times everybody gets caught up in it. */
const TOGETHER = 4
export const told = ({ state }: Game) => state.rivals.told * TOLD

let found = 0
let joined = 0
const waits = (dt: number) => {
  found -= dt
  joined -= dt
}
/** Somebody's finished something. Pressing the button doesn't count, or it'd never stop. */
export const finished = (game: Game) => {
  if (game.power('trombones')) game.warm(BUILDS)
  if (game.power('post')) game.state.rivals.told += 1
  if (game.power('nightbuses') && found <= 0 && chance(FINDS.odds)) {
    found = FINDS.apart
    game.find()
  }
  if (game.power('weddings') && joined <= 0) {
    joined = TOGETHER
    friends.together(game)
  }
}

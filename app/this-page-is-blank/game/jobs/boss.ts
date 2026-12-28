import { milestones, type Game } from '../engine'
import { ATTACKS, LAST_WORDS, MISSED, REALISES, RISING, SPOTTED, TAUNTS, UNDOING } from '../fight'
import { between, deal, newId, pick } from '../random'
import type { Attack, Fight, Sort } from '../types'
import { baseCost, MINE, UPGRADE, type Upgrade } from '../upgrades'

/**
 * Him, once he's got everything, and the player, who's stopped working for him. Every press is
 * theirs to keep now, and what they spend it on is what anybody's got who's sitting in front of a
 * screen: more things to press with, and ways to mute him, stop him and shut him. He goes after what
 * they've saved up, and he goes after it in a new way each time they've got the better of the last.
 */

export const RISES = 16
/** When he helps himself to the visits, and how long that takes. */
export const HELPS_HIMSELF = 11.4
/** When he stops being the raccoon in the photographs, and when he's finished stopping. */
export const TURNS = [3.6, 7.4] as const
/** How far through that he is, from 0 to 1. */
export const turned = ({ phase, time }: Pick<Fight, 'phase' | 'time'>) =>
  phase === 'rising' ? Math.max(0, Math.min(1, (time - TURNS[0]) / (TURNS[1] - TURNS[0]))) : 1
export const EMPTIES = 2.6

/** What he tries, what stops it, and what stops it for good. */
export const TRICKS: Record<Sort, { power: string; always: string; lasts: number }> = {
  rant: { power: 'p-mute', always: 'a-mute', lasts: 8 },
  swipe: { power: 'p-pause', always: 'a-pause', lasts: 4.6 },
  windows: { power: 'p-close', always: 'a-close', lasts: 12 },
  shove: { power: 'p-drag', always: 'a-drag', lasts: 10 },
  size: { power: 'p-size', always: 'a-size', lasts: 13 },
}
export const SORTS = Object.keys(TRICKS) as Sort[]

/** How much of what's been saved up he gets away with, if nobody stops him. */
const TAKES = 0.32
/** Between one and the next, to begin with and by the end. */
const REST = [17, 9] as const
/** How long before his first go, and how much there has to be to be worth having. */
const FIRST = 15
const WORTH = 15
/** How long he's reeling for, and what everything's worth while he is. */
const REELS = 6
const REELING = 2
const FREEZE = 2.2
const TAUNTS_EVERY = 19
/** Long enough to see what he was trying. It doesn't cost them anything while they look. */
const BY_ITSELF = 0.8
/** How often what he's taken is added up. */
const COUNTS = 0.7
/** Whatever it costs, they hear what the last thing's called once they've had this much of it. */
const NAMED = 0.12
/** From the last thing being bought to being able to use it. */
export const LEAVES = 13

export const fresh = (): Fight => ({
  phase: 'rising',
  time: 0,
  attack: null,
  last: null,
  met: [],
  used: [],
  rest: FIRST,
  reeling: 0,
  frozen: 0,
  quiet: TAUNTS_EVERY,
  taunts: 0,
  spotted: false,
})

const go = (game: Game, phase: Fight['phase']) => {
  game.state.planet = { ...game.state.planet, phase, time: 0, attack: null }
}

// ————————————————————————————————————————————————— what it's all worth

type Rates = { perSecond: number; perClick: number }

const value = (done: Record<string, number>, owned: Record<string, number>): Rates => {
  let times = 1
  let click = 1
  let share = 0
  const boosts: Record<string, number> = {}
  for (const one of MINE) {
    if (!(one.id in done)) continue
    times *= one.times ?? 1
    click *= one.clickTimes ?? 1
    share += one.clickShare ?? 0
    for (const other in one.boosts) boosts[other] = (boosts[other] ?? 1) * one.boosts[other]
  }
  let sum = 0
  for (const { id, clicks } of MINE) {
    const many = owned[id] ?? 0
    if (clicks) sum += many * clicks * 2 ** milestones(many) * (boosts[id] ?? 1)
  }
  return { perSecond: sum * times, perClick: click * times + share * sum * times }
}

export const rates = (game: Game) => value(game.state.done, game.state.owned)

/** What one more of something would do. */
export const gain = (game: Game, one: Upgrade, many = 1): Rates => {
  const { done, owned } = game.state
  const now = value(done, owned)
  const then = one.grows
    ? value(done, { ...owned, [one.id]: game.count(one.id) + many })
    : value({ ...done, [one.id]: 0 }, owned)
  return { perSecond: then.perSecond - now.perSecond, perClick: then.perClick - now.perClick }
}

/** What everything's multiplied by just now. */
export const swing = (game: Game) => (game.state.planet.reeling > 0 ? REELING : 1)

const keep = (game: Game, amount: number) => {
  game.state.mine += amount
  game.state.mineEver += amount
}

/** Whether there's anything to be had out of pressing yet. */
export const theirs = ({ state: { planet } }: Game) =>
  planet.phase === 'on' || (planet.phase === 'rising' && planet.time > HELPS_HIMSELF + EMPTIES)

export const press = (game: Game) => {
  if (!theirs(game)) return
  const amount = rates(game).perClick * swing(game)
  keep(game, amount)
  game.emit({ type: 'click', amount, crit: false, byHand: true, tenth: false })
}

/** Whether something's on the list yet. A thing to stop him with turns up once there's a use for it. */
export const seen = (game: Game, one: Upgrade) => {
  const { stage, planet } = game.state
  if (stage !== 'planet' || planet.phase !== 'on') return false
  if (!(one.needs ?? []).every((id) => game.owns(id))) return false
  if (Object.keys(one.boosts ?? {}).some((id) => !game.count(id))) return false
  const stops = SORTS.find((sort) => TRICKS[sort].power === one.id)
  return !stops || planet.met.includes(stops)
}

/** Whether they've come far enough to be told what the last one's called. */
export const named = (game: Game) =>
  game.state.mineEver >= baseCost(UPGRADE.everything) * NAMED || game.has('everything')

/** Whatever else happens when something's bought. */
export const bought = (game: Game, id: string) => {
  const { planet } = game.state
  if (UNDOING.includes(id)) {
    planet.attack = null
    planet.reeling = Math.max(planet.reeling, REELS)
    planet.rest = Math.max(planet.rest, REELS + 3)
    planet.quiet = TAUNTS_EVERY
    game.cryOut(UPGRADE[id].says!, 'cross')
    game.emit({ type: 'boss', what: 'undone' })
  } else if (id === 'everything') {
    go(game, 'beaten')
    game.emit({ type: 'boss', what: 'beaten' })
  } else if (planet.attack && TRICKS[planet.attack.sort].always === id) counter(game)
}

// ————————————————————————————————————————————————— what he does

const window_ = () => ({
  id: newId(),
  x: between(0.17, 0.68),
  y: between(0.13, 0.5),
  picture: deal('thrown', 24),
})

/** He only thinks of something new once the last new thing's stopped working on them. */
const knows = (game: Game) => {
  const stumped = SORTS.findIndex((sort) => !game.has(TRICKS[sort].power))
  return SORTS.slice(0, stumped < 0 ? SORTS.length : stumped + 1)
}

const attack = (game: Game) => {
  const { planet, mine } = game.state
  const all = knows(game)
  const unmet = all.find((sort) => !planet.met.includes(sort))
  const others = all.filter((one) => one !== planet.last || all.length === 1)
  const sort = unmet ?? pick(others)
  if (unmet) planet.met = [...planet.met, unmet]
  const { lasts } = TRICKS[sort]
  const lines = ATTACKS[sort]
  const made: Attack = {
    id: newId(),
    sort,
    left: lasts,
    lasts,
    had: mine,
    took: 0,
    counted: 0,
    at: sort === 'size' ? 0.35 : 0,
    to: -1,
    x: 0,
    y: 0,
    turn: 0,
    windows:
      sort === 'windows' ? Array.from({ length: 3 + Math.min(3, game.undone()) }, window_) : [],
  }
  if (sort === 'shove') {
    made.x = pick([-1, 1]) * between(0.3, 0.44)
    made.y = pick([-1, 1]) * between(0.12, 0.26)
    made.turn = Math.sign(made.x) * between(5, 10)
  }
  planet.attack = made
  planet.last = sort
  planet.time = 0
  // In order the first time round, so the best one's what they meet him with.
  const line = unmet ? 0 : 1 + deal(`fight-${sort}`, lines.length - 1)
  game.cryOut(lines[line], sort === 'rant' || sort === 'size' ? 'cross' : 'smile')
  game.emit({ type: 'boss', what: 'attack', sort })
}

const restFor = (game: Game) => {
  const part = game.undone() / UNDOING.length
  return (REST[0] + (REST[1] - REST[0]) * part) * between(0.85, 1.15)
}

/** That didn't work, and he doesn't know why. */
const counter = (game: Game) => {
  const { planet } = game.state
  const { attack: beaten } = planet
  if (!beaten) return
  planet.attack = null
  planet.reeling = REELS
  planet.rest = restFor(game)
  planet.quiet = TAUNTS_EVERY
  if (!planet.used.includes(beaten.sort)) {
    planet.used = [...planet.used, beaten.sort]
    game.cryOut(REALISES[beaten.sort], 'cross')
  }
  game.emit({ type: 'boss', what: 'countered', sort: beaten.sort })
}

const slip = (game: Game) => {
  const { planet } = game.state
  const { attack: landed } = planet
  if (!landed) return
  planet.attack = null
  planet.rest = restFor(game)
  planet.quiet = TAUNTS_EVERY
  if (landed.took > 0) game.cryOut(MISSED[deal('missed', MISSED.length)], 'smile')
  game.emit({ type: 'boss', what: 'slipped', sort: landed.sort })
}

const take = (game: Game, amount: number) => {
  const { state } = game
  const some = Math.min(state.mine, amount)
  state.mine -= some
  if (state.planet.attack) state.planet.attack.took += some
  return some
}

/** How much of a grip he's got just now, out of 1. */
const grip = ({ sort, windows, x, y, at }: Attack) => {
  if (sort === 'rant') return 1
  if (sort === 'windows') return windows.length / 4
  if (sort === 'shove') return Math.min(1.2, Math.hypot(x, y) / 0.35)
  if (sort === 'size') return at * 1.3
  return 0
}

const running = (game: Game, dt: number) => {
  const { attack: now } = game.state.planet
  if (!now) return
  now.left -= dt
  const gone = now.lasts - now.left
  if (game.has(TRICKS[now.sort].always)) {
    if (gone > BY_ITSELF) counter(game)
    return
  }
  if (now.sort === 'size') {
    // It's a tug of war. He's only pulling, and they're holding.
    if (now.to >= 0) {
      const step = dt * 0.42
      now.at += Math.max(-step, Math.min(step, now.to - now.at))
    } else now.at = Math.min(1, now.at + dt * 0.09)
    if (now.at <= 0.02) return counter(game)
  }
  take(game, (now.had * TAKES * grip(now) * dt) / now.lasts)
  // All in one go, for the one that's a hand.
  if (now.left <= 0 && now.sort === 'swipe') take(game, now.had * TAKES)
  if (now.left <= 0 || Math.floor(gone / COUNTS) > Math.floor((gone - dt) / COUNTS)) {
    const amount = now.took - now.counted
    now.counted = now.took
    if (amount >= 1) game.emit({ type: 'boss', what: 'took', amount })
  }
  if (now.left <= 0) slip(game)
}

// ————————————————————————————————————————————————— what they do about it

export const has = (game: Game, sort: Sort) => game.has(TRICKS[sort].power)

export const mute = (game: Game) => {
  if (game.state.planet.attack?.sort !== 'rant' || !has(game, 'rant')) return false
  counter(game)
  return true
}

export const pause = (game: Game) => {
  if (game.state.planet.attack?.sort !== 'swipe' || !has(game, 'swipe')) return false
  game.state.planet.frozen = FREEZE
  counter(game)
  return true
}

export const shut = (game: Game, id: number) => {
  const { attack: now } = game.state.planet
  if (!now || !has(game, 'windows')) return
  now.windows = now.windows.filter((one) => one.id !== id)
  game.emit({ type: 'boss', what: 'shut' })
  if (!now.windows.length) counter(game)
}

/** Whatever it says on the button, that isn't how you shut one. */
export const fooled = (game: Game) => {
  const { attack: now } = game.state.planet
  if (now && now.windows.length < 7) now.windows = [...now.windows, window_()]
  game.emit({ type: 'wrong' })
}

/** Where they've dragged it to, as a part of how big it is. */
export const drag = (game: Game, x: number, y: number) => {
  const { attack: now } = game.state.planet
  if (now?.sort !== 'shove' || !has(game, 'shove')) return
  const before = Math.hypot(now.x, now.y) || 1
  now.x = Math.max(-0.7, Math.min(0.7, x))
  now.y = Math.max(-0.6, Math.min(0.6, y))
  const far = Math.hypot(now.x, now.y)
  now.turn *= Math.min(1, far / before)
  if (far < 0.07) counter(game)
}

/** Where they're holding him, or -1 when they've let go. */
export const slide = (game: Game, to: number) => {
  const { attack: now } = game.state.planet
  if (now?.sort === 'size' && has(game, 'size')) now.to = to
}

// ————————————————————————————————————————————————— time

export const tick = (game: Game, dt: number) => {
  const { state } = game
  const { planet } = state
  if (state.stage !== 'planet') return
  // He's the one who's been stopped. They're not.
  if (planet.phase === 'on') keep(game, rates(game).perSecond * swing(game) * dt)
  if (planet.frozen > 0) {
    planet.frozen = Math.max(0, planet.frozen - dt)
    return
  }
  const before = planet.time
  planet.time += dt
  const passed = (at: number) => before < at && planet.time >= at
  if (planet.phase === 'rising') {
    for (const [at, line] of RISING) if (passed(at)) game.cryOut(line)
    if (passed(TURNS[1] + 0.1)) game.emit({ type: 'boss', what: 'landed' })
    if (planet.time > RISES) go(game, 'on')
    return
  }
  if (planet.phase === 'beaten') {
    for (const [at, line] of LAST_WORDS) if (passed(at)) game.cryOut(line, 'cross')
    return
  }
  planet.reeling = Math.max(0, planet.reeling - dt)
  if (planet.attack) return running(game, dt)
  if (!planet.spotted && named(game) && game.owns('u-ads')) {
    planet.spotted = true
    planet.quiet = TAUNTS_EVERY
    planet.rest = Math.max(planet.rest, 6)
    game.cryOut(SPOTTED, 'cross')
    return
  }
  planet.rest -= dt
  if (planet.rest <= 0) {
    if (state.mine >= WORTH) return attack(game)
    planet.rest = 1
  }
  planet.quiet -= dt
  if (planet.quiet > 0 || planet.taunts >= TAUNTS.length || planet.rest < 5) return
  planet.quiet = TAUNTS_EVERY
  game.cryOut(TAUNTS[planet.taunts])
  planet.taunts += 1
}

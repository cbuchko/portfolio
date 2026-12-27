import type { Game } from '../engine'
import { ATTACKS, FAKES, LAST_WORDS, MISSED, PUTS_BACK, REALISES, RISING, UNDOS } from '../fight'
import { between, deal, newId, pick, shuffle } from '../random'
import type { Attack, Control, Fight, Sort } from '../types'

/**
 * Him, once he's got everything. He can only reach what's on the page, and the player isn't. So
 * what they've got is what anybody's got who's sitting in front of a screen: they can mute him, pause
 * him, shut him, drag him about and turn him down, and he hasn't got any idea what's doing it.
 *
 * It goes round eight times. Get enough of his tricks right and he lets go for a moment, and that's
 * the moment to undo something.
 */

export const RISES = 12.5
/** How long before he tries something else, how long he's stunned for, and how long an undo takes. */
const REST = 1.7
const STUNNED = 7
const UNDOING = 4.4
/** How long everything stays stopped, once it's been paused at the right moment. */
const FREEZE = 1.5

/** What he tries, which control stops it, and how many things have been undone before he thinks of it. */
export const TRICKS: Record<Sort, { control: Control; from: number; lasts: number }> = {
  rant: { control: 'mute', from: 0, lasts: 7 },
  swipe: { control: 'pause', from: 1, lasts: 4.6 },
  windows: { control: 'close', from: 2, lasts: 13 },
  shove: { control: 'drag', from: 3, lasts: 9 },
  size: { control: 'settings', from: 4, lasts: 13 },
}
export const SORTS = Object.keys(TRICKS) as Sort[]
/** How many of his tricks have to go wrong before he lets go, each time round. */
const GUARD = [1, 1, 1, 2, 2, 2, 3, 3]
/** How many times in the whole fight he can put something back. */
const TAKES_BACK = 2
/** How long after it's all over before there's anything left to press. */
export const LEAVES = 14
/** By now he's been watching, and he's made some controls of his own. */
export const COPIES_FROM = 5
/** When a swipe can be stopped: between these, on its way from 0 to 1. */
export const CATCH = [0.66, 0.93] as const

export const fresh = (): Fight => ({
  phase: 'rising',
  time: 0,
  guard: 1,
  attack: null,
  last: null,
  met: [],
  slips: 0,
  lost: 0,
  frozen: 0,
  tries: 0,
})

const full = (game: Game) => GUARD[Math.min(game.undone(), GUARD.length - 1)]
export const guardOf = full
/** He gets quicker as he gets more frightened, and gives them longer if they're finding it hard. */
const pace = (game: Game) => {
  const { tries, met, attack, last } = game.state.planet
  const quick = 1 - game.undone() * 0.045
  const first = met.length && attack?.sort === met.at(-1) && last !== attack?.sort
  return (first ? 1.5 : 1) * quick * (1 + Math.min(tries, 6) * 0.2)
}

const go = (game: Game, phase: Fight['phase']) => {
  game.state.planet = { ...game.state.planet, phase, time: 0 }
}

const window_ = () => ({
  id: newId(),
  x: between(0.04, 0.62),
  y: between(0.12, 0.6),
  picture: deal('thrown', 24),
})

const attack = (game: Game) => {
  const { planet } = game.state
  const round = game.undone()
  const knows = SORTS.filter((sort) => TRICKS[sort].from <= round)
  const unmet = knows.find((sort) => !planet.met.includes(sort))
  const sort = unmet ?? pick(knows.filter((one) => one !== planet.last || knows.length === 1))
  if (unmet) planet.met = [...planet.met, unmet]
  const lines = ATTACKS[sort]
  const made: Attack = {
    id: newId(),
    sort,
    fresh: !!unmet,
    line: lines[deal(`fight-${sort}`, lines.length)],
    left: 1,
    lasts: 1,
    needs:
      sort === 'rant'
        ? 1 + Math.max(0, Math.min(3, Math.floor((round + 1) / 2)) - planet.tries)
        : 1,
    quiet: 0,
    at: sort === 'size' ? 0.55 : 0,
    to: -1,
    x: 0,
    y: 0,
    turn: 0,
    windows: [],
    fakes: [],
  }
  if (sort === 'windows')
    made.windows = Array.from({ length: 3 + Math.min(4, Math.floor(round / 1.6)) }, window_)
  if (sort === 'shove') {
    made.x = pick([-1, 1]) * between(0.34, 0.5)
    made.y = pick([-1, 1]) * between(0.16, 0.34)
    made.turn = Math.sign(made.x) * between(5, 11)
  }
  if (round >= COPIES_FROM && planet.tries < 3 && (sort === 'rant' || sort === 'swipe'))
    made.fakes = shuffle(FAKES[TRICKS[sort].control as 'mute']).slice(0, 2)
  planet.attack = made
  made.lasts = TRICKS[sort].lasts * pace(game)
  made.left = made.lasts
  planet.last = sort
  go(game, 'attack')
  game.cryOut(made.line, sort === 'rant' ? 'cross' : 'smile')
  game.emit({ type: 'boss', what: unmet ? 'power' : 'attack', sort })
}

/** That one didn't work, and he doesn't know why. */
const counter = (game: Game) => {
  const { planet } = game.state
  const { attack: beaten } = planet
  if (!beaten) return
  planet.slips = 0
  planet.guard -= 1
  planet.attack = null
  game.emit({ type: 'boss', what: 'countered', sort: beaten.sort })
  if (beaten.fresh) game.cryOut(REALISES[beaten.sort], 'rest')
  go(game, planet.guard > 0 ? 'between' : 'stunned')
}

const slip = (game: Game) => {
  const { planet } = game.state
  const { attack: landed } = planet
  if (!landed) return
  planet.attack = null
  planet.slips += 1
  planet.tries += 1
  // One mistake costs them something. After that he only ever gets easier, until they've got past him.
  if (planet.tries < 2) planet.guard = Math.min(full(game), planet.guard + 1)
  // He puts something back, but never twice running, and never while they're still finding their feet.
  const round = game.undone()
  const back = planet.slips === 2 && round > 2 && planet.lost < TAKES_BACK ? UNDOS[round - 1] : null
  if (back) {
    const { done } = game.state
    game.state.done = Object.fromEntries(Object.entries(done).filter(([id]) => id !== back.id))
    planet.lost += 1
    planet.guard = 1
    game.cryOut(PUTS_BACK.replace('%', back.what))
  } else game.cryOut(MISSED[deal('missed', MISSED.length)])
  game.emit({ type: 'boss', what: back ? 'putback' : 'slipped', sort: landed.sort })
  go(game, 'between')
}

// ————————————————————————————————————————————————— what the player's got

/** Which controls they've got so far. Undo comes with the first time he lets go. */
export const controls = (game: Game): Control[] => {
  const { met, phase } = game.state.planet
  const all = met.map((sort) => TRICKS[sort].control)
  return game.undone() || phase === 'stunned' ? [...all, 'undo'] : all
}

export const mute = (game: Game) => {
  const { attack: now } = game.state.planet
  if (now?.sort !== 'rant' || now.quiet > 0) return false
  now.needs -= 1
  if (now.needs <= 0) counter(game)
  else {
    // He's found the switch. He'll be back.
    now.quiet = between(0.7, 1.5)
    game.emit({ type: 'boss', what: 'hushed' })
  }
  return true
}

export const pause = (game: Game) => {
  const { attack: now } = game.state.planet
  if (now?.sort !== 'swipe' || now.quiet > 0) return false
  const at = 1 - now.left / now.lasts
  if (at < CATCH[0]) {
    // Too soon. It takes a moment before it can be pressed again.
    now.quiet = 0.7
    game.emit({ type: 'boss', what: 'early' })
    return false
  }
  if (at > CATCH[1]) return false
  game.state.planet.frozen = FREEZE
  counter(game)
  return true
}

export const shut = (game: Game, id: number) => {
  const { attack: now } = game.state.planet
  if (!now) return
  now.windows = now.windows.filter((one) => one.id !== id)
  game.emit({ type: 'boss', what: 'shut' })
  if (!now.windows.length) counter(game)
}

/** Whatever it says on the button, that isn't how you shut one. */
export const fooled = (game: Game) => {
  const { attack: now } = game.state.planet
  if (now && now.windows.length < 8) now.windows = [...now.windows, window_()]
  game.emit({ type: 'wrong' })
}

/** Where they've dragged it to, as a part of how big it is. */
export const drag = (game: Game, x: number, y: number) => {
  const { attack: now } = game.state.planet
  if (now?.sort !== 'shove') return
  const before = Math.hypot(now.x, now.y) || 1
  now.x = Math.max(-0.7, Math.min(0.7, x))
  now.y = Math.max(-0.6, Math.min(0.6, y))
  const far = Math.hypot(now.x, now.y)
  now.turn *= Math.min(1, far / before)
  if (far < 0.045) counter(game)
}

/** Where they're holding the slider, or -1 when they've let go of it. */
export const slide = (game: Game, to: number) => {
  const { attack: now } = game.state.planet
  if (now?.sort === 'size') now.to = to
}

/** One of the ones he made. */
export const copied = (game: Game) => {
  const { attack: now } = game.state.planet
  if (!now) return
  now.left -= now.lasts * 0.22
  now.fakes = now.fakes.slice(1)
  game.emit({ type: 'wrong' })
}

/** What goes next, if anything's ready to. */
export const next = (game: Game) => UNDOS[game.undone()]

export const undo = (game: Game) => {
  const { state } = game
  const one = next(game)
  if (state.planet.phase !== 'stunned' || !one) return false
  state.done = { ...state.done, [one.id]: state.playedFor }
  // Whoever's finding it hard keeps most of what they've been let off.
  state.planet.tries = Math.max(0, state.planet.tries - 1)
  go(game, 'undoing')
  game.cryOut(one.says, 'rest')
  game.emit({ type: 'boss', what: 'undone' })
  return true
}

// ————————————————————————————————————————————————— time

const running = (game: Game, dt: number) => {
  const { planet } = game.state
  const now = planet.attack!
  if (now.quiet > 0) {
    now.quiet -= dt
    if (now.quiet <= 0 && now.sort === 'rant')
      game.emit({ type: 'boss', what: 'attack', sort: 'rant' })
    // The clock's his, so it stops when he does.
    if (now.sort === 'rant') return
  }
  now.left -= dt
  if (now.sort === 'size') {
    // It's a tug of war, and he's stronger than he was, but he's only pulling and they're holding.
    if (now.to >= 0) {
      const step = dt * 0.36
      now.at += Math.max(-step, Math.min(step, now.to - now.at))
    } else now.at = Math.min(1, now.at + dt * 0.14)
    if (now.at <= 0.02) return counter(game)
  }
  if (now.left <= 0) slip(game)
}

export const tick = (game: Game, dt: number) => {
  const { state } = game
  const { planet } = state
  if (state.stage !== 'planet') return
  if (planet.frozen > 0) {
    planet.frozen = Math.max(0, planet.frozen - dt)
    return
  }
  const before = planet.time
  planet.time += dt
  const passed = (at: number) => before < at && planet.time >= at
  switch (planet.phase) {
    case 'rising':
      for (const [at, line] of RISING) if (passed(at)) game.cryOut(line)
      if (passed(5.4)) game.emit({ type: 'boss', what: 'landed' })
      if (planet.time > RISES) {
        planet.guard = full(game)
        go(game, 'between')
      }
      return
    case 'between':
      if (planet.time > REST * (planet.slips ? 1.6 : 1)) attack(game)
      return
    case 'attack':
      return running(game, dt)
    case 'stunned':
      // The first few times he'll wait, because they've only just found out they can do it.
      if (planet.time > STUNNED && game.undone() > 1) {
        planet.guard = 1
        game.cryOut(MISSED[deal('missed', MISSED.length)])
        go(game, 'between')
      }
      return
    case 'undoing':
      if (planet.time < UNDOING) return
      if (!next(game)) {
        go(game, 'beaten')
        game.emit({ type: 'boss', what: 'beaten' })
        return
      }
      planet.guard = full(game)
      go(game, 'between')
      return
    case 'beaten':
      for (const [at, line] of LAST_WORDS) if (passed(at)) game.cryOut(line, 'rest')
  }
}

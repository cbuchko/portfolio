import type { Game } from '../engine'
import { FED } from '../story'
import type { Eaten } from '../types'
import { chance, pick } from '../random'
import { UPGRADE } from '../upgrades'
import * as farm from './farm'
import * as friends from './friends'

/**
 * What happens when he eats things. It's one press and then it all goes off by itself, and anything
 * that's already going off carries on, so the fun of it's in what gets eaten with what.
 */

type Dish = {
  /** What it does, in as few words as will do. */
  does: string
  /** Seconds it goes on for. The ones without are over straight away. */
  lasts?: number
  /** What there is to buy that makes this one better, and by how much. */
  longer?: [id: string, by: number]
  stronger?: [id: string, by: number]
}
export const DISHES: Record<string, Dish> = {
  radish: { does: 'He hammers Refresh', lasts: 15, stronger: ['chilli', 2] },
  carrot: { does: 'Everything goes ×3 faster', lasts: 20, longer: ['shoes', 1.5] },
  berry: { does: 'Your streak’s full, for every click', lasts: 30, longer: ['syrup', 2] },
  corn: { does: 'Popcorn, all over the site', lasts: 9, stronger: ['butter', 2] },
  wheat: { does: 'A stampede in the shop', lasts: 12, stronger: ['crusts', 2] },
  tomato: { does: 'Every click throws one, ×10', lasts: 15, stronger: ['ketchup', 2] },
  sunflower: { does: 'Luck, straight away', lasts: 20, longer: ['sunhat', 2] },
  pumpkin: { does: '3 extra with your next Buy more', stronger: ['giants', 2] },
  bread: { does: 'Friends work ×2 faster', lasts: 60 },
  jam: { does: 'The next thing he eats lasts ×2' },
  soup: { does: 'Starts everything going on again' },
  cake: { does: 'Three crops at once' },
}

/** Presses a second, and the least that one of his is worth, in seconds of visits. */
const HAMMERS = 10
const HEAVY = 0.06
const MOST_PRESSES = 14
const THROWN = 10
const LANDS = 0.02
const FASTER = 2
/** Seconds of visits all the popcorn comes to, how many of them go off, and how much is in the last. */
const POPCORN = 28
export const POPS = 26
const FINALE = 0.4
const STAMPEDE = 10
const FREE = 3
const MOST_FREE = 10
/** However many of the same thing he's had, it only builds up so far. */
const MOST = 3

const by = (game: Game, one?: [id: string, by: number]) => (one && game.has(one[0]) ? one[1] : 1)
/** How long everything goes on for, and how strong it is, next to when they started. */
export const longer = (game: Game) =>
  (game.has('salt') ? 1.2 : 1) *
  (game.has('bib') ? 1.3 : 1) *
  (game.picked('compost') === 1 ? 1.2 : 1) *
  (friends.perk(game, 'fresh') ? 1.2 : 1) *
  (game.power('jam') ? 1.5 : 1)
export const stronger = (game: Game) =>
  (game.has('pepper') ? 1.2 : 1) *
  (game.has('show') ? 1.3 : 1) *
  (game.picked('compost') === 2 ? 1.2 : 1) *
  (friends.perk(game, 'rosette') ? 1.2 : 1) *
  (game.power('table') ? 2 : 1)
export const lasts = (game: Game, id: string) => {
  const { lasts: time = 0, longer: one } = DISHES[id]
  return time * longer(game) * by(game, one)
}
const strength = (game: Game, id: string) => stronger(game) * by(game, DISHES[id].stronger)
export const free = (game: Game) =>
  Math.min(MOST_FREE, Math.round(FREE * strength(game, 'pumpkin')))

/** How strong it is just now, or nothing if it isn't going on. */
export const on = ({ state }: Game, id: string) => state.farm.eaten[id]?.strong ?? 0

/** How much faster everything's going. */
export const pace = (game: Game) => 1 + FASTER * on(game, 'carrot')
export const thrown = (game: Game) => (on(game, 'tomato') ? THROWN * on(game, 'tomato') : 1)
export const stampede = (game: Game) => (on(game, 'wheat') ? STAMPEDE * on(game, 'wheat') : 1)
/** The least one of his presses is worth. */
export const heavy = (game: Game) => HEAVY * game.rates.perSecond
/** And the least a tomato is, before it's worth ten of anything. */
export const lands = (game: Game) => LANDS * game.rates.perSecond

const change = (game: Game, id: string, one: Eaten | null) => {
  const eaten = { ...game.state.farm.eaten }
  if (one) eaten[id] = one
  else delete eaten[id]
  game.state.farm.eaten = eaten
}

/** Sets one of them off, whoever it was that gave it to him. */
export const serve = (game: Game, id: string, again = false) => {
  const { farm: field } = game.state
  const { lasts: time } = DISHES[id]
  if (!time) {
    if (id === 'pumpkin') field.free += free(game)
    else if (id === 'jam') field.jam = true
    else if (id === 'soup')
      field.eaten = Object.fromEntries(
        Object.entries(field.eaten).map(([one, now]) => [one, { ...now, left: now.lasts, pops: 0 }])
      )
    else {
      const all = farm.known(game).map((one) => one.id)
      for (let many = 0; many < 3 && all.length; many++) {
        const one = pick(all)
        all.splice(all.indexOf(one), 1)
        serve(game, one)
      }
    }
  } else {
    const full = lasts(game, id) * (field.jam ? 2 : 1)
    if (!again) field.jam = false
    const strong = strength(game, id)
    const was = field.eaten[id]
    // Another one goes on for longer, unless they've got something that says otherwise.
    const piles = was && game.power('allotment')
    change(game, id, {
      left: was && !piles ? Math.min(full * MOST, was.left + full) : full,
      lasts: was && !piles ? Math.min(full * MOST, was.left + full) : full,
      strong: piles ? Math.min(strong * MOST, was.strong + strong) : strong,
      pops: 0,
    })
    if (id === 'bread') friends.wakeAll(game)
    if (id === 'sunflower') game.state.frenzy = Math.max(game.state.frenzy, full)
    if (id === 'sunflower' && game.power('weather')) any(game)
  }
  game.emit({ type: 'ate', what: id, again })
  if (again) return
  game.answered(UPGRADE.farm.says)
  game.hint(`fed-${id}`, FED[id], true)
}

const secs = (seconds: number) =>
  seconds < 90 ? `${Math.round(seconds)}s` : `${Math.round(seconds / 6) / 10}m`
const times = (by: number) => `×${by < 10 ? +by.toFixed(1) : Math.round(by)}`
/** What'd happen if he had one now, with everything counted. */
export const says = (game: Game, id: string) => {
  const strong = DISHES[id] ? strength(game, id) : 1
  const full = lasts(game, id) * (game.state.farm.jam ? 2 : 1)
  const time = secs(full)
  switch (id) {
    case 'radish':
      return `He hammers Refresh${strong > 1 ? ` ${times(strong)}` : ''} for ${time}`
    case 'carrot':
      return `Everything ${times(1 + FASTER * strong)} faster for ${time}`
    case 'berry':
      return `Your streak stays full for ${time}`
    case 'corn':
      return `Popcorn worth ${secs((POPCORN * strong * full) / DISHES.corn.lasts!)} of visits`
    case 'wheat':
      return `Shop stampede, cash ${times(STAMPEDE * strong)} for ${time}`
    case 'tomato':
      return `Clicks throw tomatoes, ${times(THROWN * strong)} for ${time}`
    case 'sunflower':
      return `Lucky for ${time}`
    case 'pumpkin':
      return `${free(game)} extra with your next Buy more`
    case 'bread':
      return `Friends work ${times(1 + strong)} faster for ${time}`
    default:
      return DISHES[id].does
  }
}

/** Gives him one out of the barn. */
export const feed = (game: Game, id: string) => {
  const { state } = game
  if (!state.farm.barn[id] || (state.stage !== 'site' && state.stage !== 'world')) return
  farm.keep(game, id, -1)
  state.farm.fed += 1
  serve(game, id)
}

/** Any one of them, for the things that set them off by themselves. */
export const any = (game: Game) => {
  const all = farm.known(game).filter(({ id }) => id !== 'sunflower' && id !== 'pumpkin')
  if (all.length) serve(game, pick(all).id, true)
}

let presses = 0
/** This goes by the real time, however fast anything else is going. */
export const tick = (game: Game, dt: number) => {
  const { state } = game
  if (state.stage !== 'site' && state.stage !== 'world') return
  for (const id in state.farm.eaten) {
    // Nobody's told about this. It's only the time going by, and it happens every frame.
    const one = state.farm.eaten[id]
    one.left -= dt
    if (id === 'corn') {
      const gone = Math.min(1, 1 - one.left / one.lasts)
      const pops = Math.floor(POPS * gone ** 1.8)
      const all = POPCORN * one.strong * (one.lasts / DISHES.corn.lasts!) * game.rates.perSecond
      for (; one.pops < pops; one.pops++) {
        const last = one.pops === POPS - 1
        const amount = last ? all * FINALE : (all * (1 - FINALE)) / (POPS - 1)
        game.earn('', amount)
        game.emit({ type: 'pop', amount, last })
      }
    }
    if (id === 'berry') state.heat = Math.max(1, state.heat)
    if (one.left > 0) continue
    change(game, id, null)
    if (game.power('gloves') && chance(0.25)) serve(game, id, true)
  }
  const him = on(game, 'radish')
  if (!him) return
  // There's only so fast anybody can press anything. After that he just presses it harder.
  const quick = Math.min(MOST_PRESSES, HAMMERS * him)
  for (presses += dt * quick; presses >= 1; presses--) game.press(false, (HAMMERS * him) / quick)
}

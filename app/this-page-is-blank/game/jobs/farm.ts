import type { Game } from '../engine'
import { HINTS } from '../story'
import type { Bed } from '../types'
import { chance, newId } from '../random'
import * as friends from './friends'

/**
 * Growing things. Something's planted, it's watered for as long as it takes, and then it has to be
 * picked before it goes over. What's picked goes in the barn, and it's sold from there, or made into
 * something that's worth more. Nothing out here gets any older while nobody's playing.
 */

export type Crop = {
  id: string
  name: string
  /** What has to have been bought before there are any seeds. */
  needs?: string
  /** Seconds from being planted to being ready, as long as it's never thirsty. */
  time: number
  /**
   * Seconds of cash that one of them's worth. The slow ones pay better, because there's less to do.
   * With everything there is to buy for it, the whole farm comes to about half of the rest.
   */
  worth: number
  /** Seconds a watering lasts it. */
  drinks: number
  /** Seconds of visits that picking one brings. */
  visits?: number
}
export const CROPS: Crop[] = [
  { id: 'radish', name: 'Radish', time: 20, worth: 0.24, drinks: 24 },
  { id: 'carrot', name: 'Carrot', needs: 's-carrot', time: 40, worth: 0.42, drinks: 26 },
  { id: 'wheat', name: 'Wheat', needs: 's-wheat', time: 60, worth: 0.56, drinks: 40 },
  { id: 'berry', name: 'Strawberry', needs: 's-berry', time: 85, worth: 0.74, drinks: 36 },
  { id: 'tomato', name: 'Tomato', needs: 's-tomato', time: 120, worth: 0.98, drinks: 45 },
  { id: 'corn', name: 'Sweetcorn', needs: 's-corn', time: 160, worth: 1.24, drinks: 65 },
  {
    id: 'sunflower',
    name: 'Sunflower',
    needs: 's-sunflower',
    time: 200,
    worth: 1.2,
    drinks: 80,
    visits: 3,
  },
  { id: 'pumpkin', name: 'Pumpkin', needs: 's-pumpkin', time: 300, worth: 2.1, drinks: 90 },
]
export const CROP = Object.fromEntries(CROPS.map((one) => [one.id, one]))

export type Recipe = {
  id: string
  name: string
  /** What does it, and so what has to be bought. */
  needs: string
  from: Record<string, number>
  time: number
}
export const RECIPES: Recipe[] = [
  { id: 'flour', name: 'Flour', needs: 'mill', from: { wheat: 2 }, time: 12 },
  { id: 'jam', name: 'Jam', needs: 'jampan', from: { berry: 2 }, time: 16 },
  { id: 'cake', name: 'Cake', needs: 'oven', from: { flour: 1, jam: 1 }, time: 24 },
  { id: 'soup', name: 'Soup', needs: 'souppot', from: { pumpkin: 1, carrot: 2 }, time: 28 },
]
export const RECIPE = Object.fromEntries(RECIPES.map((one) => [one.id, one]))
/** How much more it's worth than what went into it. */
const MADE = 1.35
const worths: Record<string, number> = {}
for (const { id, worth } of CROPS) worths[id] = worth
for (const { id, from } of RECIPES)
  worths[id] = MADE * Object.entries(from).reduce((sum, [one, many]) => sum + worths[one] * many, 0)
/** Everything that can be in the barn, best last. */
export const GOODS = [...CROPS, ...RECIPES].map(({ id }) => id)
export const nameOf = (id: string) => (CROP[id] ?? RECIPE[id]).name

/** How many can be planted at once, to start with and at the most, and how many plots it takes. */
const BEDS = 4
export const MOST_BEDS = 12
export const PLOTS_EACH = 10
export const ACROSS = 4
/** Seconds something can go without water, or without being picked, before that's the end of it. */
export const DIES = 70
export const KEEPS = 150
/** What a seed costs, next to what comes of it. The first sort are always free. */
const SEED = 0.12
const ENORMOUS = 3
/** Seconds each bed takes her, when she's doing the lot. */
const EACH = 3.5
/** How many goes at each recipe she likes to have the makings of, before she grows anything else. */
const STOCK = 3
/** And how many she'll keep in the barn, however much there is. */
const MOST_KEPT = 8
/** Seconds between the times she takes it all to be sold, once it's her job. */
const MARKET = 8

export const beds = (game: Game) =>
  Math.min(MOST_BEDS, BEDS + Math.floor(game.count('plot') / PLOTS_EACH))
export const known = (game: Game) => CROPS.filter(({ needs }) => !needs || game.has(needs))
export const makes = (game: Game) => RECIPES.filter(({ needs }) => game.has(needs))
export const runs = (game: Game) => friends.solo(game, 'rabbit')

/**
 * What a second's worth of cash is. It goes up with everything else that pays, and never down, so
 * nothing in the barn's ever worth less than it was.
 */
const going = (game: Game) =>
  Math.max(game.state.farm.rate, game.takes(), game.shelves.sum ? 0 : game.cash())
export const price = (game: Game, id: string) => worths[id] * going(game) * game.pays('farm')
export const seedCost = (game: Game, id: string) =>
  id === 'radish' ? 0 : worths[id] * going(game) * SEED

const quicker = (game: Game) =>
  (game.has('lamps') ? 1.4 : 1) *
  (game.has('compost') && game.picked('compost') === 0 ? 1.3 : 1) *
  (friends.perk(game, 'chats') ? 1.25 : 1)
const wetter = (game: Game) =>
  (game.has('compost') && game.picked('compost') === 1 ? 2 : 1) *
  (friends.perk(game, 'puddles') ? 1.5 : 1)
export const keeps = (game: Game) => KEEPS * (game.has('scarecrow') ? 4 : 1)
/** How long something really takes, from when it's planted. */
export const takes = (game: Game, id: string) => CROP[id].time / quicker(game)
export const lasts = (game: Game, id: string) => CROP[id].drinks * wetter(game)
const odds = (game: Game) => (game.has('prize') ? 0.1 : 0) + (friends.perk(game, 'foot') ? 0.1 : 0)

export const ready = ({ grown, dead }: Bed) => grown >= 1 && !dead
export const thirsty = ({ wet, grown, dead }: Bed) => wet <= 0 && grown < 1 && !dead
/** How many of them somebody ought to go and see to. */
export const calls = (game: Game) =>
  runs(game) ? 0 : game.state.farm.beds.filter((bed) => bed && (ready(bed) || thirsty(bed))).length

const change = (game: Game, at: number, bed: Bed | null) => {
  const { farm } = game.state
  farm.beds = farm.beds.map((one, index) => (index === at ? bed : one))
}
const keep = (game: Game, id: string, many: number) => {
  const { farm } = game.state
  farm.barn = { ...farm.barn, [id]: (farm.barn[id] ?? 0) + many }
}

export type Doing = 'plant' | 'water' | 'pick' | 'clear'
/** What there is to do to one of them, if there's anything. */
export const wants = (bed: Bed | null): Doing | null => {
  if (!bed) return 'plant'
  if (bed.dead) return 'clear'
  if (bed.grown >= 1) return 'pick'
  return bed.wet < 0.6 ? 'water' : null
}

const plant = (game: Game, at: number, id: string, byHand: boolean) => {
  const { state } = game
  const cost = seedCost(game, id)
  if (state.money < cost) return false
  state.money -= cost
  // It goes in with a drink, so there's only ever the one thing to do to an empty one.
  change(game, at, { id: newId(), crop: id, grown: 0, wet: 1, dry: 0, over: 0, dead: false })
  game.emit({ type: 'farm', what: 'plant', bed: at, byHand })
  return true
}

const water = (game: Game, at: number, byHand: boolean) => {
  const { farm } = game.state
  const reaches = (one: number) => {
    if (one === at || game.has('sprinkler')) return true
    if (!game.has('can')) return false
    const [across, down] = [(one % ACROSS) - (at % ACROSS), ~~(one / ACROSS) - ~~(at / ACROSS)]
    return Math.abs(across) + Math.abs(down) === 1
  }
  farm.beds = farm.beds.map((bed, one) =>
    bed && !bed.dead && bed.grown < 1 && reaches(one) ? { ...bed, wet: 1, dry: 0 } : bed
  )
  game.emit({ type: 'farm', what: 'water', bed: at, byHand })
}

const pick = (game: Game, at: number, byHand: boolean) => {
  const { farm } = game.state
  const { crop } = farm.beds[at]!
  const big = chance(odds(game))
  keep(game, crop, big ? ENORMOUS : 1)
  farm.picked += 1
  change(game, at, null)
  game.emit({ type: 'farm', what: 'pick', bed: at, byHand, crop, big })
  const { visits } = CROP[crop]
  if (visits) game.earn('', visits * (big ? ENORMOUS : 1) * game.rates.perSecond)
  if (runs(game) || (!byHand && friends.perk(game, 'seeds'))) sow(game, at)
  else if (game.has('tractor')) plant(game, at, crop, false)
}

/** What the kitchen's short of, if anything that's switched on can't get going. Rarest first. */
export const short = (game: Game) => {
  const { barn, beds: all, making } = game.state.farm
  /** How many goes there'd be out of everything there is, and everything that's coming. */
  const lasts: Record<string, number> = {}
  const count = ({ id, from }: Recipe, many: number, seen = barn[id] ?? 0) => {
    for (const [one, each] of Object.entries(from)) {
      const recipe = RECIPE[one]
      if (recipe) {
        // It's got to be something that can be made, or there's no sense in growing it.
        if (game.has(recipe.needs)) count(recipe, many * each)
        continue
      }
      const coming = all.filter((bed) => bed && !bed.dead && bed.crop === one).length
      const there = ((barn[one] ?? 0) + coming) / (many * each) + seen + +(id in making)
      lasts[one] = Math.min(lasts[one] ?? Infinity, there)
    }
  }
  for (const one of makes(game)) if (isOn(game, one.id)) count(one, 1, 0)
  const [first] = known(game)
    .filter(({ id }) => id in lasts && lasts[id] < STOCK)
    .sort((a, b) => lasts[a.id] - lasts[b.id])
  return first?.id
}
/** The kitchen comes first, and then whatever's been asked for. */
const sow = (game: Game, at: number) =>
  plant(game, at, short(game) ?? game.state.farm.seed, false) || plant(game, at, 'radish', false)

/** Does whatever wants doing to one of them, or `only` that. Says what it was. */
export const tend = (game: Game, at: number, only?: Doing, byHand = true): Doing | null => {
  const { farm } = game.state
  if (!game.has('farm') || at < 0 || at >= beds(game)) return null
  const bed = farm.beds[at] ?? null
  const does = wants(bed)
  if (!does || (only && does !== only)) return null
  if (does === 'plant') return plant(game, at, farm.seed, byHand) ? does : null
  if (does === 'water') water(game, at, byHand)
  else if (does === 'pick') pick(game, at, byHand)
  else {
    change(game, at, null)
    game.emit({ type: 'farm', what: 'clear', bed: at, byHand })
  }
  return does
}
export const choose = (game: Game, id: string) => {
  if (known(game).some((one) => one.id === id)) game.state.farm.seed = id
}

// ————————————————————————————————————————————————— the barn

/** They're on until they're switched off. */
export const isOn = ({ state }: Game, id: string) => state.farm.on[id] !== false
/** Whether something that's switched on is going to want one of these. */
export const kept = (game: Game, id: string) =>
  makes(game).some((one) => isOn(game, one.id) && id in one.from)
export const canMake = ({ state }: Game, { from }: Recipe) =>
  Object.entries(from).every(([id, many]) => (state.farm.barn[id] ?? 0) >= many)
export const turn = (game: Game, id: string) => {
  const { farm } = game.state
  farm.on = { ...farm.on, [id]: !isOn(game, id) }
}

const sum = (game: Game, goods: [id: string, many: number][]) =>
  goods.reduce((all, [id, many]) => all + many * price(game, id), 0)
const part = (game: Game, goods: [id: string, many: number][], byHand: boolean) => {
  const amount = sum(game, goods)
  if (!amount) return 0
  const { farm } = game.state
  for (const [id, many] of goods) keep(game, id, -many)
  farm.sold += amount
  game.bank(byHand ? 'farm' : '', amount)
  return amount
}
/** Everything that isn't spoken for, or all of one thing. */
const forSale = (game: Game, only?: string) =>
  GOODS.filter((id) => (only ? id === only : !kept(game, id))).map((id): [string, number] => [
    id,
    game.state.farm.barn[id] ?? 0,
  ])
export const comesTo = (game: Game, only?: string) => sum(game, forSale(game, only))
export const sell = (game: Game, only?: string) => part(game, forSale(game, only), true)

// ————————————————————————————————————————————————— all of it going on

/** What she does with herself, one thing at a time, and all of it at once when it's her job. */
export const nextFor = ({ state }: Game) => {
  const { beds: all } = state.farm
  const dry = all.findIndex((bed) => bed && thirsty(bed))
  return dry >= 0 ? dry : all.findIndex((bed) => bed && (bed.dead || ready(bed)))
}

const cook = (game: Game, dt: number) => {
  const { farm } = game.state
  const slow = friends.perk(game, 'spoon') ? 0.5 : 1
  for (const one of makes(game)) {
    const { id, from } = one
    const time = one.time * slow
    const at = farm.making[id]
    if (at === undefined) {
      if (!isOn(game, id) || !canMake(game, one)) continue
      for (const part in from) keep(game, part, -from[part])
      farm.making = { ...farm.making, [id]: 0 }
    } else if (at + dt / time < 1) farm.making[id] = at + dt / time
    else {
      farm.making = Object.fromEntries(Object.entries(farm.making).filter(([one]) => one !== id))
      keep(game, id, 1)
      game.emit({ type: 'farm', what: 'made', bed: -1, byHand: false, crop: id })
    }
  }
}

let market = MARKET
let hands = 0
export const tick = (game: Game, dt: number) => {
  const { farm, stage } = game.state
  if (!game.has('farm') || (stage !== 'site' && stage !== 'world')) return
  farm.rate = going(game)
  const alone = runs(game)
  const [faster, longer] = [quicker(game), wetter(game)]
  const last = keeps(game)
  const many = beds(game)
  // She can only be in one place at once, however good at it she is.
  if (alone)
    hands = Math.max(0, hands - dt * friends.speed(game, 'rabbit', game.state.friends.rabbit!))
  const free = () => {
    if (!alone || hands > 0) return false
    hands = EACH
    return true
  }
  for (let at = 0; at < many; at++) {
    const bed = farm.beds[at]
    if (!bed) {
      if (free()) sow(game, at)
      continue
    }
    if (bed.dead) {
      if (free()) change(game, at, null)
      continue
    }
    // Nobody's told about this. It's only the time going by, and it happens every frame.
    const { time, drinks } = CROP[bed.crop]
    if (bed.grown >= 1) {
      if (alone) {
        if (free()) pick(game, at, false)
        continue
      }
      bed.over += dt
      if (bed.over < last) continue
    } else if (bed.wet > 0 || alone) {
      bed.grown = Math.min(1, bed.grown + (dt * faster) / time)
      bed.wet = Math.max(0, bed.wet - dt / (drinks * longer))
      if (bed.wet <= 0 && !alone) game.hint('thirsty', HINTS.thirsty)
      if (bed.grown >= 1) {
        game.hint('ripe', HINTS.ripe)
        if (!alone) game.emit({ type: 'farm', what: 'ripe', bed: at, byHand: false })
      }
      continue
    } else {
      bed.dry += dt
      if (bed.dry < DIES) continue
    }
    change(game, at, { ...bed, dead: true })
    game.hint('withered', HINTS.withered)
    game.emit({ type: 'farm', what: 'withered', bed: at, byHand: false })
  }
  cook(game, dt)
  if (!alone) return
  market -= dt
  if (market > 0) return
  market = MARKET
  // The kitchen gets first go at everything, up to as much as anybody could use.
  const goods = GOODS.map((id): [string, number] => {
    const needs = Math.max(
      0,
      ...makes(game).map(({ id: one, from }) => (isOn(game, one) && from[id]) || 0)
    )
    return [id, Math.max(0, (farm.barn[id] ?? 0) - needs * MOST_KEPT)]
  })
  const amount = part(game, goods, false)
  if (amount) friends.quietly(game, 'rabbit', amount, 'cash')
}

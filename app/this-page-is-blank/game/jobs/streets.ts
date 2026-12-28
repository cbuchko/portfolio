import type { Game } from '../engine'
import { between, deal, newId } from '../random'
import { HINTS } from '../story'
import { AREAS, FINDS, LEFT_AT, PLACED, STEPS, type Find } from '../streets'
import type { Upgrade } from '../upgrades'
import { crowded } from './queue'
import { votesComing } from './town'
import { upset } from './world'

/**
 * What there is to do out in the town itself: which neighbourhoods are his, where things get put, and
 * whatever's been left lying about.
 */

/** Seconds of votes, or of cash, for each bit of a neighbourhood. */
const COSTS = [
  { votes: 14, cash: 20 },
  { votes: 26, cash: 38 },
  { votes: 44, cash: 64 },
]
/** What every bit does for the visits, and what having all of one does for the votes. */
export const LIFTS = 0.1
export const SWINGS = 0.2
/** How much people mind being bought. */
const MINDS = 0.05

const FIND_EVERY = [55, 85] as const
const FIRST_FIND = 30
export const FIND_STAYS = 80
/** Seconds' worth of whatever it is. */
const FINDERS = { cash: 30, votes: 18, visits: 40 }

/** Whether anybody's thought of it yet. */
export const open = (game: Game) => game.has('techco') && game.state.stage === 'world'
export const stepsIn = (game: Game, area: number) => {
  const when = game.state.town.areas[area] ?? []
  // On the way back it's only the ones that had happened by then.
  return game.visiting < 0 ? when.length : when.filter((at) => at <= game.visiting).length
}
export const all = ({ state }: Game) =>
  AREAS.reduce((sum, _, area) => sum + (state.town.areas[area]?.length ?? 0), 0)

/** Who's out there looking after each of them. Anybody who's nodded off has gone home to do it. */
export const minders = (game: Game) =>
  AREAS.map(({ who }, area) => {
    const { friends, stage } = game.state
    const there = stage === 'world' && friends[who] && !friends[who].asleep
    return there && stepsIn(game, area) ? who : null
  })

/** What it all adds up to, for whoever's working out what everything's worth. */
export const adds = ({ state: { town } }: Game): Partial<Upgrade>[] => {
  const list: Partial<Upgrade>[] = []
  let steps = 0
  let whole = 0
  for (const when of Object.values(town.areas)) {
    steps += when.length
    if (when.length >= STEPS.length) whole += 1
  }
  if (steps) list.push({ times: (1 + LIFTS) ** steps, pays: { votes: 1 + SWINGS * whole } })
  for (const id in town.placed) list.push(PLACED[id].choices[town.placed[id]].gives)
  return list
}

/** Gets the next bit of a neighbourhood, by being liked or by being rich. */
export const win = (game: Game, area: number, bought: boolean) => {
  const { state } = game
  const { town } = state
  const step = town.areas[area]?.length ?? 0
  const asks = town.asks[area]
  if (!open(game) || !asks || step >= STEPS.length) return false
  if (bought ? state.money < asks.cash : state.votes < asks.votes) return false
  if (bought) {
    state.money -= asks.cash
    upset(game, 'bought', MINDS)
  } else state.votes -= asks.votes
  town.areas = { ...town.areas, [area]: [...(town.areas[area] ?? []), state.playedFor] }
  const left = { ...town.asks }
  delete left[area]
  town.asks = left
  price(game)
  game.work()
  game.emit({ type: 'won', area, step, bought })
  return true
}

const price = (game: Game) => {
  const { town } = game.state
  const votes = votesComing(game)
  const cash = game.takes()
  if (!votes || !cash) return
  AREAS.forEach((_, area) => {
    const cost = COSTS[town.areas[area]?.length ?? 0]
    if (!cost || town.asks[area]) return
    // Two of them shouldn't cost the same, or there's nothing to choose between.
    const by = 0.8 + 0.4 * ((area * 0.37 + 0.2) % 1)
    const now = { votes: Math.max(5, cost.votes * votes * by), cash: cost.cash * cash * by }
    town.asks = { ...town.asks, [area]: now }
  })
}

/** Something's been bought, and if it's the first one they'll be asked where it goes. */
export const arrives = (game: Game, id: string) => {
  const { town } = game.state
  if (!(id in PLACED) || id in town.placed || town.placing.includes(id)) return
  town.placing = [...town.placing, id]
}
export const put = (game: Game, choice: number) => {
  const { town } = game.state
  const [id, ...rest] = town.placing
  const picked = id && PLACED[id].choices[choice]
  if (!picked) return
  town.placing = rest
  town.placed = { ...town.placed, [id]: choice }
  if (picked.upsets) upset(game, 'placed', picked.upsets)
  game.work()
  game.emit({ type: 'placed', id, choice })
}

/** Picks up whatever's been left. */
export const pickUp = (game: Game) => {
  const { town } = game.state
  const { found } = town
  if (!found) return
  const { purse } = FINDS[found.sort]
  const { [purse]: seconds } = FINDERS
  town.found = null
  town.finds += 1
  town.nextFind = between(...FIND_EVERY)
  game.emit({ type: 'found', sort: found.sort, spot: found.spot })
  if (purse === 'cash') game.bank('found', game.takes() * seconds)
  else if (purse === 'visits') game.earn('found', game.rates.perSecond * seconds)
  else {
    const amount = Math.max(5, votesComing(game) * seconds)
    game.state.votes += amount
    game.emit({ type: 'gain', from: 'found', amount, purse })
  }
}

const SORTS = Object.keys(FINDS) as Find[]
export const tick = (game: Game, dt: number) => {
  const { town, stage } = game.state
  if (stage !== 'world') return
  if (game.far()) game.hint('look', HINTS.look)
  if (open(game)) {
    game.hint('areas', HINTS.areas)
    const lacks = (area: number) =>
      !town.asks[area] && (town.areas[area]?.length ?? 0) < STEPS.length
    if (AREAS.some((_, area) => lacks(area))) price(game)
  }
  // Nobody can find anything until there's somewhere to look.
  if (!game.far() || !game.has('mayor')) return
  const { found } = town
  if (found) {
    town.found = found.left > dt ? { ...found, left: found.left - dt } : null
    if (!town.found) town.nextFind = between(...FIND_EVERY)
    return
  }
  town.nextFind -= dt
  if (town.nextFind > 0 || crowded(game)) return
  const sort = SORTS[deal('finds', SORTS.length)]
  town.found = { id: newId(), sort, spot: deal('left', LEFT_AT.length), left: FIND_STAYS }
  game.hint('found', HINTS.found)
}
export const fresh = () => ({
  areas: {},
  asks: {},
  placed: {},
  placing: [],
  found: null,
  nextFind: FIRST_FIND,
  finds: 0,
})

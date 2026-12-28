import { useSyncExternalStore } from 'react'
import type { Game } from '../game/engine'
import * as friends from '../game/jobs/friends'
import * as rivals from '../game/jobs/rivals'
import * as shop from '../game/jobs/shop'
import * as world from '../game/jobs/world'
import { ENDED } from '../game/save'
import type { GameState, Purse, Who } from '../game/types'
import { UPGRADES } from '../game/upgrades'

// ————————————————————————————————————————————————— what's switched on

/** It's all kept out here, because skipping somewhere puts a whole new game on the page. */
type Now = {
  open: boolean
  /** What never runs out. */
  endless: Purse[]
  speed: number
  /** What to buy as soon as we've got where we're going. */
  buys: string | null
}
let now: Now = { open: false, endless: [], speed: 1, buys: null }
const listeners = new Set<() => void>()
export const cheating = () => now
export const change = (by: Partial<Now>) => {
  now = { ...now, ...by }
  for (const listener of listeners) listener()
}
const listen = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
export const useCheating = () => useSyncExternalStore(listen, cheating, cheating)

// ————————————————————————————————————————————————— money

/** Enough for the dearest thing there is many times over, and never so much that it breaks a number. */
const PLENTY = 1000

const dearest = (game: Game, purse: Purse) => {
  const { state } = game
  const costs = UPGRADES.filter((one) => one.purse === purse && game.seen(one)).map((one) =>
    game.cost(one)
  )
  if (purse === 'cash') {
    for (const who of Object.keys(state.friends) as Who[])
      costs.push(friends.levelCost(game, who, state.friends[who]!.level), friends.treatCost(game))
    for (const [id, one] of Object.entries(state.shop.products))
      costs.push(shop.levelCost(+id, one.level), shop.stockCost(game, +id, one))
    if (shop.nextProduct(game) >= 0) costs.push(shop.levelCost(shop.nextProduct(game), 0))
    costs.push(rivals.boxCost(game), ...state.rivals.cards.map((one) => rivals.careCost(game, one)))
    costs.push(...Object.keys(state.world.causes).map((id) => world.sorryCost(game, id)))
  }
  return Math.max(100, ...costs.filter(Number.isFinite))
}

const HELD = { visits: 'visits', cash: 'money', votes: 'votes', mine: 'mine' } as const
export const fill = (game: Game, purses: Purse[]) => {
  for (const purse of purses) {
    const held = HELD[purse]
    game.state[held] = Math.max(game.state[held], Math.min(1e290, dearest(game, purse) * PLENTY))
  }
}

/** New things ask for some of whatever's been saved up, and none of this has been. */
export const keepPrices = (game: Game) => {
  const settle = game['settle']
  game['settle'] = (dt: number) => {
    const { endless } = now
    if (!endless.length) return settle.call(game, dt)
    game.purse = (one) => (endless.includes(one.purse) ? 0 : purse.call(game, one))
    settle.call(game, dt)
    game.purse = purse
  }
  const { purse } = game
}

export const buyEverything = (game: Game) => {
  // Buying some of it is what puts the rest of it on the list, so it's only what's there now.
  const all = UPGRADES.filter((one) => {
    if (one.id === 'everything' || one.id === 'crown' || one.id === 'screen') return false
    if (one.id === 'table' && game.state.rivals.cards.length < 3) return false
    return (
      !one.grows && !game.has(one.id) && game.seen(one) && game.open(one.tab).once.includes(one)
    )
  })
  for (const { id, purse } of all) {
    fill(game, [purse])
    // Nobody buys it all in the same second, and the rewind goes by when each of them was.
    game.state.playedFor += 2
    game.buy(id)
  }
}

export const trainEverybody = (game: Game) => {
  for (const who of Object.keys(game.state.friends) as Who[])
    while (game.state.friends[who]!.level < 10) {
      fill(game, ['cash'])
      if (!friends.promote(game, who)) break
    }
}

// ————————————————————————————————————————————————— the game that was here before

/** Whatever was really being played goes in here before anything's done to it. */
const MINE = 'portfolio-clicker-before-cheating'
type Mine = { state: GameState | null; finished: boolean }

export const mine = (): Mine | null => {
  try {
    return JSON.parse(localStorage.getItem(MINE) ?? 'null') as Mine | null
  } catch {
    return null
  }
}
/** Only the first time, or it'd be a cheated one that got put back. */
export const putBy = ({ state }: Game) => {
  if (localStorage.getItem(MINE)) return
  const finished = localStorage.getItem(ENDED) !== null
  const kept: Mine = { state: state.stage === 'ending' ? null : state, finished }
  localStorage.setItem(MINE, JSON.stringify(kept))
}
export const letGo = () => localStorage.removeItem(MINE)

/** Whether the ending's been seen, which is what stops the word on the first page being smudged. */
export const setFinished = (yes: boolean) => {
  if (yes) localStorage.setItem(ENDED, '1')
  else localStorage.removeItem(ENDED)
}

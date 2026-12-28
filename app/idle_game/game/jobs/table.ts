import type { Game } from '../engine'
import { TABLE } from '../story'
import type { Table } from '../types'
import { combined } from '../websites'
import { between } from '../random'
import * as rivals from './rivals'

/**
 * The most visited website in the world, and what it takes to have that instead. It's a tug of war:
 * hers goes back every time she puts the kettle on, and it can't be lost, only taken longer over.
 */

const STARTS = 0.82
const MOST = 0.94
/** What drifts over by itself every second, and what each press brings. */
const DRIFTS = 0.004
const PRESS = 0.00035
/** How soon one thing has to come after another to add to it, and what each one in a row adds. */
export const CHAIN = 5
const LINKS = 0.35
/** Seconds between her doing something nice, and how many of them it brings back. */
const KIND = [13, 19] as const
const BACK = [0.045, 0.075] as const
/** Nobody can hear her over the kettle, so whatever's done while it's on goes twice as far. */
export const KETTLE = 4.5
const NOISE = 2
/** How long everybody looks at an empty kitchen for. */
export const EMPTY = 7

export type Move = {
  id: string
  title: string
  does: string
  pulls: number
  waits: number
  cost?: number
}

/** What there is to throw at her. Everything that's been stuck together counts as one more. */
export const moves = (game: Game): Move[] => [
  { id: 'sign', title: 'Put a sign up', does: 'This way to Rummage', pulls: 0.02, waits: 9 },
  {
    id: 'mugs',
    title: 'Give away mugs',
    does: 'They’re nearly free',
    pulls: 0.032,
    waits: 16,
    cost: game.state.rivals.table?.mugs ?? 0,
  },
  ...rivals
    .fused(game)
    .slice(-4)
    .map(({ id, site, with: other }) => ({
      id: String(id),
      title: combined(site, other!),
      does: 'Send them all over',
      pulls: 0.032,
      waits: 17,
    })),
]

export const start = (game: Game) => {
  game.state.rivals.table = {
    share: STARTS,
    waits: {},
    chain: 0,
    chainLeft: 0,
    next: 11,
    said: 0,
    pushed: 0,
    over: 0,
    half: false,
    mugs: game.takings() * 12,
  }
}

const change = (game: Game, by: Partial<Table>) => {
  const { rivals: all } = game.state
  if (all.table) all.table = { ...all.table, ...by }
}

export const boiling = ({ next, over }: Table) => !over && next < KETTLE
export const times = (chain: number) => 1 + LINKS * Math.max(0, chain - 1)

export const push = (game: Game, id: string) => {
  const { table } = game.state.rivals
  const move = moves(game).find((one) => one.id === id)
  if (!table || !move || table.over > 0 || (table.waits[id] ?? 0) > 0) return
  if (move.cost && game.state.money < move.cost) return
  game.state.money -= move.cost ?? 0
  const chain = table.chainLeft > 0 ? table.chain + 1 : 1
  const by = move.pulls * times(chain) * (boiling(table) ? NOISE : 1)
  change(game, {
    share: table.share - by,
    waits: { ...table.waits, [id]: move.waits },
    chain,
    chainLeft: CHAIN,
    pushed: table.pushed + 1,
  })
  game.emit({ type: 'table', what: 'pushed', chain, by })
}

/** Everybody who presses the button is somebody who isn't at hers. */
export const press = (game: Game) => {
  const { table } = game.state.rivals
  if (table && !table.over) change(game, { share: table.share - PRESS })
}

export const tick = (game: Game, dt: number) => {
  const { table } = game.state.rivals
  if (!table) return
  if (table.over > 0) {
    change(game, { over: table.over + dt })
    if (table.over + dt < EMPTY) return
    game.state.rivals.table = null
    game.state.done = { ...game.state.done, won: game.state.playedFor }
    game.work()
    game.say(TABLE.won, 'glad', true, true)
    rivals.prize(game)
    game.emit({ type: 'table', what: 'won' })
    return
  }
  const waits: Record<string, number> = {}
  for (const id in table.waits) if (table.waits[id] > dt) waits[id] = table.waits[id] - dt
  const chainLeft = Math.max(0, table.chainLeft - dt)
  const next = table.next - dt
  let { share } = table
  // The more of them there are over here, the more of them want to be over here.
  share -= DRIFTS * (1 + 0.12 * rivals.many(game)) * dt
  if (share <= 0) {
    change(game, { share: 0, waits: {}, chain: 0, chainLeft: 0, over: 0.01 })
    game.emit({ type: 'table', what: 'empty' })
    return
  }
  if (!table.half && share < 0.42) {
    game.say(TABLE.half, undefined, true, true)
    change(game, { half: true })
  }
  if (table.next >= KETTLE && next < KETTLE) game.emit({ type: 'table', what: 'kettle' })
  if (next > 0) return change(game, { share, waits, chainLeft, next })
  // She doesn't know she's in a fight. It works all the same, though less and less.
  const back = (between(...BACK) * (0.45 + 0.55 * share)) / (1 + 0.2 * table.said)
  change(game, {
    share: Math.min(MOST, share + back),
    waits,
    chainLeft,
    next: between(...KIND),
    said: table.said + 1,
  })
  game.emit({ type: 'table', what: 'kind' })
}

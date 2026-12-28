import type { Game } from '../engine'
import { HINTS } from '../story'
import type { Lot } from '../types'
import { HOLIDAYS, PUBLIC, TAXED, TOWNS } from '../words'
import { deal, newId } from '../random'
import { upset, votesFor, winning } from './world'

/**
 * What there is to do with a country once you've got one. Votes pass laws, and laws are how he gets
 * at everybody's money: a tax on whatever's left, and the parks and bridges sold to whoever asks.
 */

/** What each tax and each well adds to the cash from everything else. */
const TAX = 0.4
const WELL = 0.12
const EVERY = 30
const MOST = 3
/** How much there is of it: seconds of votes to push it through, and of cash that it goes for. */
const SIZES = [
  { votes: 6, cash: 40, upset: 0 },
  { votes: 14, cash: 95, upset: 0 },
  { votes: 30, cash: 210, upset: 0.03 },
]

export const wells = (game: Game, base: number, many = game.count('well')) => base * WELL * many
export const taxes = (game: Game, base: number, many = game.count('tax')) =>
  base * TAX * many * (game.has('judges') ? 3 : 1)

/** Votes a second, with the speeches evened out. */
export const votesComing = (game: Game) =>
  winning(game) + (game.has('election') ? 0 : votesFor(game, 1) / 30)

/** What the next one would be a tax on, or a day off for. */
export const nextTax = (game: Game) => TAXED[game.count('tax') % TAXED.length]
export const nextHoliday = (game: Game) => HOLIDAYS[game.count('holiday') % HOLIDAYS.length]

/** Once everything's gone from here, there's always the next town. */
export const nameOf = ({ thing }: Lot) => {
  const round = Math.floor(thing / PUBLIC.length)
  const name = PUBLIC[thing % PUBLIC.length]
  return round ? `${name} in ${TOWNS[(round - 1) % TOWNS.length]}` : name
}

const offer = (game: Game) => {
  const { town } = game.state
  const size = deal('lots', SIZES.length)
  // The votes are agreed when it's put up, and they stay agreed.
  const lot: Lot = {
    id: newId(),
    thing: town.listed,
    size,
    votes: Math.max(5, SIZES[size].votes * votesComing(game)),
  }
  town.listed += 1
  town.lots = [...town.lots, lot]
}

/** What somebody'll give for it. The more money there is about, the more that comes to. */
export const fetches = (game: Game, { size }: Lot) =>
  SIZES[size].cash * game.takes() * (game.has('weather') ? 2 : 1)

export const unsettles = ({ size }: Lot) => SIZES[size].upset > 0

export const sell = (game: Game, id: number) => {
  const { state } = game
  const { town } = state
  const lot = town.lots.find((one) => one.id === id)
  if (!lot || state.votes < lot.votes) return false
  state.votes -= lot.votes
  town.lots = town.lots.filter((one) => one !== lot)
  town.sold += 1
  if (unsettles(lot)) upset(game, 'sales', SIZES[lot.size].upset)
  game.bank(`lot-${id}`, fetches(game, lot))
  return true
}

export const tick = (game: Game, dt: number) => {
  const { town, stage } = game.state
  if (stage !== 'world' || !game.has('selloff')) return
  if (!town.listed) {
    while (town.lots.length < MOST) offer(game)
    game.hint('selloff', HINTS.selloff)
  }
  if (town.lots.length >= MOST) return
  town.next -= dt
  if (town.next > 0) return
  town.next = EVERY
  offer(game)
}

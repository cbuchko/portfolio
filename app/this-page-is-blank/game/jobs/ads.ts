import type { Game } from '../engine'
import { HINTS } from '../story'
import { getLucky } from './bugs'
import * as friends from './friends'
import * as shop from './shop'
import { ADS } from '../words'
import { between, deal, newId } from '../random'

/** Seconds until one's worth all it's going to be, and until it gives up and goes. */
export const RIPE = 5
export const GONE = 15
const EVERY = 30
/** Any quicker than this and nobody could keep up. Whatever's left over goes on the price. */
const QUICKEST = 2.2

/** Seconds of the shop's takings that one's worth, and how gently that grows with what they pay. */
const SHARE = 1.2
const GENTLY = 0.4

const often = (game: Game) =>
  EVERY / 1.15 ** game.count('admail') / (friends.perk(game, 'sticky') ? 2 : 1)

export const pays = (game: Game, age = RIPE) =>
  (game.cash() *
    4 *
    1.5 ** game.count('adsize') *
    Math.max(1, QUICKEST / often(game)) ** GENTLY *
    game.pays('ads') +
    shop.takes(game) * SHARE * game.pays('ads') ** GENTLY) *
    (0.25 + 0.75 * Math.min(1, age / RIPE)) +
  (friends.perk(game, 'chewer') ? game.takes() : 0)

export const tick = (game: Game, dt: number) => {
  const { ads, stage } = game.state
  // They only ever turn up on the page, so once there's a whole planet there's nowhere for them.
  if (!game.has('ads') || (stage !== 'site' && stage !== 'world')) return
  // Kevin's got it. They still come, but nobody else ever has to see one.
  const kevin = friends.solo(game, 'frog')
  if (kevin) for (const ad of ads.list) close(game, ad.id)
  if (ads.list.length) {
    for (const ad of ads.list) ad.age += dt
    const kept = ads.list.filter(({ age }) => age < GONE)
    if (kept.length < ads.list.length) {
      ads.missed += ads.list.length - kept.length
      ads.list = kept
      game.emit({ type: 'missed' })
    }
    // From this far back it's whoever's looking at the page that closes them.
    const done = game.far() && kept.find(({ age }) => age > RIPE + 2)
    if (done) close(game, done.id)
  }
  ads.next -= dt
  if (ads.next > 0) return
  const every = Math.max(QUICKEST, often(game))
  ads.next = every * between(0.8, 1.2)
  if (kevin) return eat(game)
  // You've got to be able to see past them.
  const most = game.small ? 2 : 5
  if (ads.list.length >= Math.min(most, 2 + Math.floor(20 / every))) return
  ads.list = [...ads.list, { id: newId(), ad: deal('ads', ADS.length), age: 0 }]
  game.emit({ type: 'popup' })
}

const eat = (game: Game) => {
  const { ads } = game.state
  ads.closed += 1
  const amount = pays(game)
  game.bank('', amount)
  leftovers(game, '')
  friends.quietly(game, 'frog', amount, 'cash')
}
/** A few of the people who sent it stop to look round. */
const leftovers = (game: Game, from: string) => {
  if (friends.perk(game, 'leftovers')) game.earn(from, 3 * game.rates.perSecond)
  if (friends.perk(game, 'burp') && game.state.ads.closed % 10 === 0) getLucky(game)
}

export const close = (game: Game, id: number) => {
  const { ads } = game.state
  const ad = ads.list.find((one) => one.id === id)
  if (!ad) return
  ads.list = ads.list.filter((one) => one !== ad)
  ads.closed += 1
  game.bank(`ad-${id}`, pays(game, ad.age))
  leftovers(game, '')
  game.hint('cash', HINTS.cash)
}

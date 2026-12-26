import type { Game } from '../engine'
import { HINTS } from '../story'
import { ADS } from '../words'
import { between, deal, newId } from '../random'

/** Seconds until one's worth all it's going to be, and until it gives up and goes. */
export const RIPE = 5
export const GONE = 15
const EVERY = 30
/** Any quicker than this and nobody could keep up. Whatever's left over goes on the price. */
const QUICKEST = 2.2

const often = (game: Game) => EVERY / 1.15 ** game.count('admail')

export const pays = (game: Game, age = RIPE) =>
  game.cash() *
  4 *
  1.5 ** game.count('adsize') *
  Math.max(1, QUICKEST / often(game)) *
  (0.25 + 0.75 * Math.min(1, age / RIPE)) *
  game.pays('ads')

export const tick = (game: Game, dt: number) => {
  const { ads, stage } = game.state
  if (!game.has('ads') || game.has('u-ads') || stage === 'ending') return
  if (ads.list.length) {
    const kept = ads.list.map((ad) => ({ ...ad, age: ad.age + dt })).filter(({ age }) => age < GONE)
    if (kept.length < ads.list.length) {
      ads.missed += ads.list.length - kept.length
      game.emit({ type: 'missed' })
    }
    ads.list = kept
  }
  ads.next -= dt
  if (ads.next > 0) return
  const every = Math.max(QUICKEST, often(game))
  ads.next = every * between(0.8, 1.2)
  // They're all over everything once it's his. Before that you've got to be able to see past them.
  const most = game.small ? 2 : stage === 'planet' ? 8 : stage === 'world' ? 3 : 5
  if (ads.list.length >= Math.min(most, 2 + Math.floor(20 / every))) return
  ads.list = [...ads.list, { id: newId(), ad: deal('ads', ADS.length), age: 0 }]
  game.emit({ type: 'popup' })
}

export const close = (game: Game, id: number) => {
  const { ads } = game.state
  const ad = ads.list.find((one) => one.id === id)
  if (!ad) return
  ads.list = ads.list.filter((one) => one !== ad)
  ads.closed += 1
  game.bank(`ad-${id}`, pays(game, ad.age))
  game.hint('cash', HINTS.cash)
}

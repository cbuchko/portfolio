import type { Game } from '../engine'
import { BRANDS } from '../brands'
import type { Call, Temper } from '../types'
import { FINALLY, TEMPERS } from '../words'
import * as friends from './friends'
import * as shop from './shop'
import { crowded, front } from './queue'
import { between, chance, deal, newId, pick } from '../random'

const EVERY = 55
const QUICKEST = 12
/** How gently it goes on the offer instead, once the phone can't ring any more than it does. */
const GENTLY = 0.4
/** What an offer's worth when nobody had to talk to anybody to get it. */
const ALONE = 0.25
const SORTS = Object.keys(TEMPERS) as Temper[]

type Move = 'ask' | 'flatter' | 'bluff'
/** How each sort takes it: how much patience asking costs, what flattery buys, and bluffing's risk. */
const TAKES: Record<Temper, { ask: number; flatter: number; bluff: number; stays: number }> = {
  rushed: { ask: 0.3, flatter: -0.1, bluff: 0.25, stays: 18 },
  vain: { ask: 0.28, flatter: 0.36, bluff: 0.45, stays: 34 },
  loaded: { ask: 0.2, flatter: 0.12, bluff: 0.12, stays: 30 },
  careful: { ask: 0.24, flatter: 0.04, bluff: 0.65, stays: 40 },
}

/** How long it's been ringing for. */
export const rung = ({ temper, left }: Call) => TAKES[temper].stays - left

const often = (game: Game) =>
  EVERY / 1.25 ** game.count('secondline') / (friends.perk(game, 'louder') ? 2 : 1)

/** How likely they are to hang up if you try it. */
export const risk = (game: Game, call: Call, move: Move) => {
  if (move === 'flatter') return 0
  const nerves = (1 - call.patience) ** 1.25
  return Math.min(0.95, move === 'ask' ? nerves : TAKES[call.temper].bluff + nerves * 0.6)
}

/**
 * What an offer comes to: something now, and something every second after. They've seen the shop, so
 * they know what they'd have to offer for it to be worth picking up.
 */
export const upfront = (game: Game, offer: number) =>
  offer *
  Math.max(game.cash() * 20, shop.takes(game) * 28) *
  game.pays('sponsors') *
  Math.max(1, QUICKEST / often(game)) ** GENTLY *
  (friends.perk(game, 'upfront') ? 3 : 1)
export const retainer = (game: Game, offer: number) =>
  offer *
  Math.max(game.cash() * 0.07, shop.takes(game) * 0.035) *
  game.pays('sponsors') *
  (friends.perk(game, 'contract') ? 2 : 1)

/** Nobody's ever rung before, so there's nothing to go on yet. */
export const first = ({ state: { sponsors } }: Game) => !sponsors.signed.length && !sponsors.lost

export const tick = (game: Game, dt: number) => {
  const { sponsors, stage } = game.state
  if (!game.has('phone') || (stage !== 'site' && stage !== 'world')) return
  const sal = friends.solo(game, 'parrot')
  if (sponsors.call && !sal) {
    // The first one to ring will hold for as long as it takes.
    if (first(game) || front(game) !== 'call') return
    sponsors.call = { ...sponsors.call, left: sponsors.call.left - dt }
    if (sponsors.call.left <= 0) hangUp(game)
    return
  }
  if (crowded(game) && !sal) return
  sponsors.next -= dt
  if (sponsors.next > 0 && !(sal && sponsors.call)) return
  const temper = pick(SORTS)
  sponsors.call = {
    id: newId(),
    brand: deal('brands', BRANDS.length),
    temper,
    offer: between(0.8, 1.3) * (temper === 'loaded' ? 1.4 : 1),
    patience: between(0.85, 1),
    flattered: 0,
    reply: pick(TEMPERS[temper].opens),
    left: TAKES[temper].stays,
  }
  if (sal) return takeIt(game, sponsors.call)
  game.emit({ type: 'ringing' })
}

const rest = (game: Game) => {
  const { sponsors } = game.state
  sponsors.call = null
  sponsors.next = Math.max(QUICKEST, often(game)) * between(0.8, 1.2)
}

export const hangUp = (game: Game) => {
  game.state.sponsors.lost += 1
  game.emit({ type: 'hungup' })
  rest(game)
}

export const haggle = (game: Game, move: Move) => {
  const { sponsors } = game.state
  const { call } = sponsors
  if (!call || (call.final && move !== 'flatter')) return
  if (chance(risk(game, call, move))) {
    if (!friends.perk(game, 'namedrop')) return hangUp(game)
    sponsors.call = { ...call, final: true, reply: pick(FINALLY), left: Math.max(call.left, 12) }
    return
  }
  const takes = TAKES[call.temper]
  const tone = TEMPERS[call.temper]
  const next = { ...call, left: Math.max(call.left, 12) }
  if (move === 'flatter') {
    // It works best the first time.
    next.patience = Math.max(
      0.1,
      Math.min(1, call.patience + takes.flatter * 0.55 ** call.flattered)
    )
    next.flattered += 1
    next.reply = pick(tone.flattered)
  } else {
    next.offer *= move === 'ask' ? 1.35 : 1.9
    next.patience = Math.max(0, call.patience - takes.ask * (move === 'ask' ? 1 : 1.3))
    next.reply = pick(move === 'ask' ? tone.more : tone.bluffed)
    game.emit({ type: 'raised' })
  }
  sponsors.call = next
}

/** Now and then there's somebody else on the line who'd like one as well. */
const join = (game: Game, brand: number, offer: number) => {
  const { sponsors } = game.state
  const both = friends.perk(game, 'twice') && chance(0.25)
  sponsors.signed = [...sponsors.signed, brand, ...(both ? [deal('brands', BRANDS.length)] : [])]
  sponsors.retainer += offer * (both ? 2 : 1)
}

/** Sal's picked up before it's finished ringing. */
const takeIt = (game: Game, call: Call) => {
  const { friends: here } = game.state
  const offer = call.offer * friends.haggles(here.parrot!.level)
  join(game, call.brand, offer)
  const amount = upfront(game, offer) * ALONE
  game.bank('', amount)
  rest(game)
  game.work()
  friends.quietly(game, 'parrot', amount, 'cash')
}

export const sign = (game: Game) => {
  const { sponsors } = game.state
  const { call } = sponsors
  if (!call) return
  game.emit({ type: 'signed' })
  join(game, call.brand, call.offer)
  game.bank('call', upfront(game, call.offer))
  rest(game)
  game.work()
}

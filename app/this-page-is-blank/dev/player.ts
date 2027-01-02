import { Game } from '../game/engine'
import * as ads from '../game/jobs/ads'
import * as battle from '../game/jobs/battle'
import * as blog from '../game/jobs/blog'
import * as boss from '../game/jobs/boss'
import * as bugs from '../game/jobs/bugs'
import * as eating from '../game/jobs/eating'
import * as farm from '../game/jobs/farm'
import * as friends from '../game/jobs/friends'
import * as rivals from '../game/jobs/rivals'
import * as shop from '../game/jobs/shop'
import * as sponsors from '../game/jobs/sponsors'
import * as world from '../game/jobs/world'
import { chance } from '../game/random'
import type { GameState, Nerve, Tab, Who } from '../game/types'
import { LOOKS, UPGRADES } from '../game/upgrades'
import { rank } from '../game/websites'

/**
 * Somebody who plays the whole thing very quickly, so there's a real game to land in wherever we skip
 * to: with the right prices, the right websites, and things bought in an order somebody might.
 */

const STEP = 0.25
/** Presses a second, and seconds between looking up to see what there is to do. */
const PRESSES = 3
const LOOKS_UP = 1
/** Milliseconds at a time, so the page doesn't lock up while it's going. */
const SLICE = 30
/** Seconds of the game. If it's taken this long then it isn't getting there. */
const GIVES_UP = 200 * 60

const REPEATS = UPGRADES.filter(({ grows }) => grows)

const jobs = (game: Game) => {
  const { state } = game
  for (const { id } of state.ads.list.slice(0, 1)) ads.close(game, id)
  for (const { id } of state.bugs.list.slice(0, 1)) bugs.fix(game, id)
  if (state.sponsors.call) {
    if (chance(0.3)) sponsors.haggle(game, 'ask')
    else sponsors.sign(game)
  }
  if (game.has('blog') && state.blog.rest <= 0) {
    if (state.blog.choosing) blog.choose(game, Number(chance(0.5)) as Nerve)
    else blog.type(game, 500)
  }
  if (state.world.speech) world.speak(game, 1)
  if (state.world.protest) world.settle(game, true)
  for (const who of Object.keys(state.friends) as Who[]) {
    const friend = state.friends[who]!
    if (friend.asleep) friends.wake(game, who)
    if (friend.level < 10) friends.promote(game, who)
    const [learns] = friends.owed(who, state.friends[who]!)
    if (learns) friends.teach(game, who, learns)
  }
}

const trade = (game: Game) => {
  const { state } = game
  if (game.has('giftshop')) {
    for (const [key, { stock, level }] of Object.entries(state.shop.products)) {
      if (stock < shop.holds(game) * 0.3) shop.restock(game, +key)
      if (state.money > shop.levelCost(+key, level) * 8) shop.buyLevel(game, +key)
    }
    const next = shop.nextProduct(game)
    if (next >= 0) shop.buyLevel(game, next)
  }
  if (game.has('farm')) {
    farm.choose(game, plants(game))
    for (let bed = 0; bed < farm.beds(game); bed++) farm.tend(game, bed)
    for (const { id } of farm.makes(game))
      if ((state.farm.barn[id] ?? 0) + (state.farm.making[id] ?? 0) < wanted(game, id) + 2)
        farm.make(game, id)
    eat(game)
  }
}

/** How many of something somebody's waiting for, to be hired or to learn anything. */
const wanted = (game: Game, id: string) => {
  let many = 0
  for (const one of UPGRADES)
    if (one.food?.[0] === id && !game.has(one.id) && game.priced(one)) many += one.food[1]
  for (const who of Object.keys(game.state.friends) as Who[]) {
    const { level } = game.state.friends[who]!
    if (friends.LIKES[who] === id && level < 10) many += friends.levelCost(who, level)
  }
  for (const { id: made, from } of farm.makes(game))
    if (from[id]) many += from[id] * Math.min(3, wanted(game, made) + 1)
  return many
}
/** Whatever there's least of, next to how many are wanted, and always enough to have one himself. */
const plants = (game: Game) => {
  const short = ({ id }: { id: string }) => wanted(game, id) + 2 - (game.state.farm.barn[id] ?? 0)
  const growing = (id: string) =>
    game.state.farm.beds.filter((bed) => bed?.crop === id && !bed.dead).length
  return farm
    .known(game)
    .map((one) => ({ id: one.id, by: short(one) - growing(one.id) }))
    .sort((a, b) => b.by - a.by)[0].id
}
/** He has one of something every so often, and more of whatever there's plenty of. */
const eat = (game: Game) => {
  const { barn } = game.state.farm
  for (const id of farm.GOODS) {
    if (!barn[id] || eating.on(game, id)) continue
    if (chance(barn[id] > wanted(game, id) + 1 ? 0.1 : 0.01)) return eating.feed(game, id)
  }
}

const match = (game: Game) => {
  const now = game.state.rivals.match
  if (!now) return
  if (now.stage === 'ready') battle.go(game)
  else if (now.stage === 'over') battle.close(game)
  else if (now.stage === 'clash') {
    if (now.agains && !now.rounds.at(-1)?.won) battle.again(game)
    else battle.onward(game)
  } else {
    const all = battle.ours(now, game.state.rivals.cards)
    const beats = all.find(({ card }) => battle.outcome(card, now.hand[now.leans]).won)
    battle.play(game, (beats ?? all[0]).card.id)
  }
}
const collect = (game: Game) => {
  const { rivals: sites, money } = game.state
  if (!game.has('rivals')) return
  if (sites.showing) return rivals.finish(game)
  if (sites.match) return match(game)
  const next = battle.next(game)
  // The bosses take a few goes, and there's something else to be getting on with in between.
  // The one that opens up the rest of the game is hard to miss, so nobody leaves it for long.
  const often = game.has('table') && !game.has('won') ? 0.4 : 0.05
  if (next && battle.canPlay(game) && chance(often)) return battle.face(game, next.id)
  if (sites.foe && battle.canPlay(game)) return battle.challenge(game)
  if (sites.again <= 0) rivals.today(game)
  // The best of what they've got, near enough.
  const best = [...rivals.spare(game)].sort((a, b) => rank(b.site) - rank(a.site))[0]
  const worst = [...rivals.live(game)].sort((a, b) => rank(a.site) - rank(b.site))[0]
  if (best && rivals.live(game).length < rivals.room(game)) rivals.run(game, best.id)
  else if (best && worst && rank(best.site) > rank(worst.site)) rivals.run(game, best.id, worst.id)
  if (money >= rivals.boxCost(game) * (rivals.boxCost(game) ? 2 : 1)) rivals.openBox(game)
}

const shopping = (game: Game, tab: Tab, leaves?: string) => {
  const coming = game.rates.perSecond + game.rates.perClick * PRESSES
  const { once } = game.open(tab)
  const one = once.find((other) => other.id !== leaves && game.canAfford(other))
  if (one && !(one.id === 'table' && game.state.rivals.cards.length < battle.LEAST)) {
    const looks = one.picks ? LOOKS[one.picks].length : 1
    game.buy(one.id, 1, Math.floor(Math.random() * looks))
  }
  const saving = once.find(({ purse }) => purse === 'visits')
  const spare = Math.max(saving ? game.cost(saving) * 0.12 : Infinity, coming * 8)
  for (const again of REPEATS) {
    if (again.tab !== tab || !game.seen(again)) continue
    for (let many = 0; many < 6 && game.canAfford(again); many++) {
      const most = again.purse === 'visits' ? spare : game.purse(again) * 0.3
      if (game.cost(again) >= most || !game.buy(again.id)) break
    }
  }
}

/** How each of the things he does gets stopped. */
const fight = (game: Game) => {
  const { attack } = game.state.planet
  if (attack && boss.has(game, attack.sort)) {
    if (attack.sort === 'rant') boss.mute(game)
    if (attack.sort === 'swipe') boss.pause(game)
    if (attack.sort === 'shove') boss.drag(game, 0, 0)
    if (attack.sort === 'size') boss.slide(game, 0)
    for (const { id } of [...attack.windows]) boss.shut(game, id)
  }
  for (const one of UPGRADES) {
    if (one.purse !== 'mine' || !game.seen(one) || (!one.grows && game.has(one.id))) continue
    if (game.canAfford(one) && (!one.grows || game.cost(one) < game.state.mine * 0.3))
      game.buy(one.id)
  }
}

/** What somebody does each time they look up, for anything that wants to play it a different way. */
export const actions = { jobs, trade, collect, shopping, fight }

const breathe = () => new Promise<void>((done) => setTimeout(done))

/**
 * Plays on from there until it's time to stop. Nothing's given back if that never comes. `leaves` is
 * something that isn't theirs to buy.
 */
export const playOn = async (
  from: GameState | undefined,
  until: (game: Game, seconds: number) => boolean,
  tell: (minutes: number) => void,
  leaves?: string
) => {
  const game = new Game(from && structuredClone(from))
  const { state } = game
  const started = state.playedFor
  let slice = performance.now()
  let presses = 0
  let looks = 0
  for (;;) {
    const seconds = state.playedFor - started
    if (until(game, seconds)) return state
    if (seconds > GIVES_UP) return null
    game.tick(STEP)
    for (presses += STEP * PRESSES; presses >= 1; presses--) game.press()
    looks += STEP
    if (looks < LOOKS_UP) continue
    looks = 0
    if (until(game, state.playedFor - started)) return state
    if (state.stage === 'planet') fight(game)
    else if (game.asked) {
      jobs(game)
      trade(game)
      collect(game)
      for (const tab of game.tabs()) shopping(game, tab, leaves)
    }
    if (performance.now() - slice < SLICE) continue
    tell(Math.floor(state.playedFor / 60))
    await breathe()
    slice = performance.now()
  }
}

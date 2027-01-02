import type { Game } from '../engine'
import { HINTS } from '../story'
import * as eating from './eating'
import * as friends from './friends'
import { between, chance, newId, pick } from '../random'

const EVERY = 55
const QUICKEST = 5
/** What each bit of tinkering adds to a fix. It adds up, and never on top of itself. */
const BETTER = 0.3
/** What one's worth when nobody had to look for it, because there's another one along in a moment. */
const ALONE = 0.25
const LUCKY_EVERY = 75
const LUCKY_STAYS = 14
const ROOM = 4
const FRENZY_LASTS = 20
/** What luck multiplies visits by. */
export const luck = (game: Game) => (friends.perk(game, 'double') ? 7 : 5)
/** What one broken thing leaves of the visits. */
export const leaves = (game: Game) => (friends.perk(game, 'tape') ? 0.95 : 0.9)

/** The bits of the page there are to go wrong. */
const PARTS: [id: string, needs: string][] = [
  ['hero', 'title'],
  ['photos', 'photo'],
  ['answers', 'answer'],
  ['blog', 'blog'],
  ['shop', 'giftshop'],
  ['sponsors', 'strip'],
  ['films', 'film'],
]

const often = (game: Game) =>
  (EVERY / 1.2 ** game.count('tinker')) * (friends.perk(game, 'pipes') ? 2 : 1)

/** Everybody's here at once, for a bit. */
export const getLucky = (game: Game) => {
  game.state.frenzy =
    (FRENZY_LASTS + (friends.perk(game, 'shiny') ? 10 : 0) + friends.levelsOver(game, 'magpie')) *
    (friends.perk(game, 'hoard') ? 2 : 1)
  if (friends.perk(game, 'jackpot') && chance(0.2)) game.earn('', game.rates.perSecond * 120)
  if (friends.perk(game, 'pockets')) game.bank('', game.cash() * 30 + game.takes() * 15)
  if (game.power('weather')) eating.any(game)
  game.work()
}

const breaks = (game: Game, lucky: boolean) => {
  const { bugs } = game.state
  // It's been dealt with before anybody could've noticed.
  if (!lucky && friends.solo(game, 'mole')) {
    bugs.fixed += 1
    const amount = fixPays(game) * ALONE
    game.earn('', amount)
    return friends.quietly(game, 'mole', amount, 'visits')
  }
  if (lucky && friends.solo(game, 'magpie')) {
    bugs.fixed += 1
    getLucky(game)
    return friends.quietly(game, 'magpie', 0, 'visits')
  }
  const free = PARTS.filter(
    ([id, needs]) => game.owns(needs) && !bugs.list.some(({ part }) => part === id)
  )
  if (!free.length) return
  const id = newId()
  bugs.list = [
    ...bugs.list,
    {
      id,
      lucky,
      left: lucky ? LUCKY_STAYS : 1e9,
      part: pick(free)[0],
      kind: Math.floor(Math.random() * 4),
    },
  ]
  if (!lucky) game.hint('broke', HINTS.broke)
  game.emit({ type: 'broke', id })
  game.work()
}

export const tick = (game: Game, dt: number) => {
  const { bugs, stage } = game.state
  if (!game.has('moving') || (stage !== 'site' && stage !== 'world')) return
  for (const bug of bugs.list) if (bug.lucky) bug.left -= dt
  if (bugs.list.some(({ left }) => left <= 0)) bugs.list = bugs.list.filter(({ left }) => left > 0)
  if (friends.solo(game, 'mole'))
    for (const bug of bugs.list) if (!bug.lucky) fix(game, bug.id, false)
  bugs.next -= dt
  if (bugs.next <= 0) {
    bugs.next = Math.max(QUICKEST, often(game)) * between(0.8, 1.2)
    if (bugs.list.filter(({ lucky }) => !lucky).length < ROOM) breaks(game, false)
  }
  if (!game.has('lucky')) return
  bugs.nextLucky -= dt
  if (bugs.nextLucky > 0) return
  bugs.nextLucky = (LUCKY_EVERY * between(0.8, 1.2)) / (friends.perk(game, 'sense') ? 2 : 1)
  breaks(game, true)
}

export const fixPays = (game: Game) =>
  game.worth('bugs', 8, 15) * (1 + BETTER * game.count('tinker'))

export const fix = (game: Game, id: number, byHand = true) => {
  const { state } = game
  const bug = state.bugs.list.find((one) => one.id === id)
  if (!bug) return
  state.bugs.list = state.bugs.list.filter((one) => one !== bug)
  state.bugs.fixed += 1
  if (bug.lucky) getLucky(game)
  game.work()
  game.emit({ type: 'fixed', id, lucky: bug.lucky, byHand })
  if (!bug.lucky) game.earn(`part-${bug.part}`, fixPays(game))
}

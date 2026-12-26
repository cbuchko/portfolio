import type { Game } from '../engine'
import { HINTS } from '../story'
import { between, newId, pick } from '../random'

const EVERY = 55
const QUICKEST = 5
const LUCKY_EVERY = 75
const LUCKY_STAYS = 14
const ROOM = 4
export const FRENZY_LASTS = 20
export const FRENZY_TIMES = 5
/** What one broken thing leaves of the visits. */
export const COSTS_YOU = 0.9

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

const often = (game: Game) => EVERY / 1.2 ** game.count('tinker')

const breaks = (game: Game, lucky: boolean) => {
  const { bugs } = game.state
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
  if (bugs.list.some(({ lucky }) => lucky))
    bugs.list = bugs.list
      .map((bug) => (bug.lucky ? { ...bug, left: bug.left - dt } : bug))
      .filter(({ left }) => left > 0)
  bugs.next -= dt
  if (bugs.next <= 0) {
    bugs.next = Math.max(QUICKEST, often(game)) * between(0.8, 1.2)
    if (bugs.list.filter(({ lucky }) => !lucky).length < ROOM) breaks(game, false)
  }
  if (!game.has('lucky')) return
  bugs.nextLucky -= dt
  if (bugs.nextLucky > 0) return
  bugs.nextLucky = LUCKY_EVERY * between(0.8, 1.2)
  breaks(game, true)
}

export const fixPays = (game: Game) =>
  game.worth('bugs', 8, 15) * 1.3 ** game.count('tinker') * Math.max(1, QUICKEST / often(game))

export const fix = (game: Game, id: number, byHand = true) => {
  const { state } = game
  const bug = state.bugs.list.find((one) => one.id === id)
  if (!bug) return
  state.bugs.list = state.bugs.list.filter((one) => one !== bug)
  state.bugs.fixed += 1
  if (bug.lucky) state.frenzy = FRENZY_LASTS
  game.work()
  game.emit({ type: 'fixed', id, lucky: bug.lucky, byHand })
  if (!bug.lucky) game.earn(`part-${bug.part}`, fixPays(game))
}

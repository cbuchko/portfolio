import type { Game } from '../engine'
import { HINTS } from '../story'
import type { Friend, Who } from '../types'
import { UPGRADE, baseCost } from '../upgrades'
import * as ads from './ads'
import * as blog from './blog'
import * as bugs from './bugs'
import * as shop from './shop'
import * as sponsors from './sponsors'

export const EVERYBODY: Who[] = ['pigeon', 'dog', 'frog', 'goose', 'mole', 'cat', 'parrot']
/** How long they last on their feet. */
const STAMINA = 110
const NAP = 25
const TREAT = 60
/** Seconds each job takes somebody who's only just started. */
const TAKES: Partial<Record<Who, number>> = { mole: 5, frog: 1.4, goose: 3.5, parrot: 5, cat: 3 }
const CAT_RESTS = 32
/** There's only so fast anybody can hold still. */
const CAT_QUICKEST = 7
const LETTERS = 4
/** How long Gus leaves a headline alone, in case anybody would rather choose it themselves. */
const GUS_WAITS = 30
const PRESSES = 2.5

export const speed = ({ level, treat }: Friend) => 1.25 ** (level - 1) * (treat > 0 ? 2 : 1)
export const levelCost = (who: Who, level: number) => baseCost(UPGRADE[who]) * 0.7 * 1.75 ** level
export const treatCost = (game: Game) => game.cash() * 12

/** Seconds until Gus picks the headline himself, or -1 if he won't. */
export const picksIn = ({ state }: Game) => {
  const gus = state.friends.pigeon
  return gus && !gus.asleep ? Math.max(0, Math.ceil(GUS_WAITS + gus.rest)) : -1
}

export const hire = (): Friend => ({
  level: 1,
  energy: 1,
  asleep: false,
  treat: 0,
  work: null,
  rest: 1,
  jobs: 0,
})

const change = (game: Game, who: Who, by: Partial<Friend>) => {
  const { friends } = game.state
  game.state.friends = { ...friends, [who]: { ...friends[who]!, ...by } }
}

export const wake = (game: Game, who: Who) => {
  if (!game.state.friends[who]?.asleep) return
  change(game, who, { asleep: false, energy: 1 })
  game.emit({ type: 'woke', who })
}

export const treat = (game: Game, who: Who) => {
  const cost = treatCost(game)
  if (!game.state.friends[who] || game.state.money < cost) return false
  game.state.money -= cost
  change(game, who, { treat: TREAT, energy: 1, asleep: false })
  game.emit({ type: 'woke', who })
  return true
}

export const promote = (game: Game, who: Who) => {
  const friend = game.state.friends[who]
  if (!friend) return false
  const cost = levelCost(who, friend.level)
  if (game.state.money < cost) return false
  game.state.money -= cost
  change(game, who, { level: friend.level + 1 })
  game.emit({ type: 'bought', id: `friend-${who}`, first: false })
  return true
}

/** What there is for each of them to be getting on with, and where. */
const jobFor = (game: Game, who: Who, friend: Friend): { target: string; id: number } | null => {
  const { state } = game
  switch (who) {
    case 'mole': {
      const bug = state.bugs.list.find(({ lucky }) => !lucky)
      return bug ? { target: `part-${bug.part}`, id: bug.id } : null
    }
    case 'frog': {
      const ad = state.ads.list.find(({ age }) => age >= ads.RIPE)
      return ad ? { target: `ad-${ad.id}`, id: ad.id } : null
    }
    case 'goose': {
      const least = shop.holds(game) * 0.25
      for (const id in state.shop.products)
        if (state.shop.products[id].stock < least) return { target: 'part-shop', id: +id }
      return null
    }
    case 'parrot':
      return state.sponsors.call ? { target: 'call', id: state.sponsors.call.id } : null
    case 'cat':
      return friend.rest <= 0 ? { target: 'part-photos', id: 0 } : null
    default:
      return null
  }
}

const finish = (game: Game, who: Who, id: number, friend: Friend) => {
  const { state } = game
  switch (who) {
    case 'mole':
      return bugs.fix(game, id, false)
    case 'frog':
      return ads.close(game, id)
    case 'goose':
      return void shop.restock(game, id)
    case 'parrot':
      // He gets better at it. He's never as good as somebody who's paying attention.
      if (state.sponsors.call && friend.level > 1)
        state.sponsors.call = {
          ...state.sponsors.call,
          offer: state.sponsors.call.offer * Math.min(2, 1 + friend.level * 0.08),
        }
      return sponsors.sign(game)
    case 'cat':
      state.gifts += 1
      game.work()
      return void game.emit({ type: 'bought', id: 'photo', first: false })
  }
}

export const tick = (game: Game, dt: number) => {
  const { state } = game
  if (state.stage === 'ending' || state.stage === 'blank') return
  if (state.stage === 'planet') return
  for (const who of EVERYBODY) {
    const friend = state.friends[who]
    if (!friend) continue
    if (friend.asleep) {
      const rested = friend.energy + dt / NAP
      change(game, who, { energy: rested })
      if (rested >= 1 && game.has('alarm')) wake(game, who)
      continue
    }
    const pace = speed(friend) * dt
    const next: Partial<Friend> = {
      treat: Math.max(0, friend.treat - dt),
      rest: friend.rest - pace,
      energy:
        friend.treat > 0
          ? friend.energy
          : friend.energy - dt / (STAMINA * (game.has('kettle') ? 2 : 1)),
    }
    if (next.energy! <= 0) {
      change(game, who, { ...next, energy: 0, asleep: true, work: null })
      game.hint('asleep', HINTS.asleep)
      game.emit({ type: 'asleep', who })
      continue
    }
    if (who === 'pigeon') {
      const { blog: now } = state
      if (now.choosing) {
        next.rest = friend.rest - dt
        if (next.rest < -GUS_WAITS) {
          blog.publish(game, 0)
          next.jobs = friend.jobs + 1
          next.rest = 0
        }
      } else {
        next.rest = 0
        blog.type(game, LETTERS * pace)
      }
      next.work = now.rest > 0 ? null : { target: 'part-blog', id: 0, done: 0.5 }
    } else if (who === 'dog') {
      if (next.rest! <= 0) {
        next.rest = 1 / PRESSES
        next.jobs = friend.jobs + 1
        game.press(false)
      }
      next.work = { target: 'button', id: 0, done: 0.5 }
    } else {
      const job = jobFor(game, who, friend)
      if (!job) next.work = null
      else {
        const same = friend.work?.id === job.id && friend.work.target === job.target
        const done = (same ? friend.work!.done : 0) + pace / TAKES[who]!
        if (done >= 1) {
          next.work = null
          next.jobs = friend.jobs + 1
          if (who === 'cat') next.rest = Math.max(CAT_RESTS, CAT_QUICKEST * speed(friend))
          change(game, who, next)
          finish(game, who, job.id, friend)
          continue
        }
        next.work = { ...job, done }
      }
    }
    change(game, who, next)
  }
}

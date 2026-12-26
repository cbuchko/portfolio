import type { Game } from '../engine'
import { HINTS } from '../story'
import { PERK_AT, PERKS, perksFor, TOP } from '../perks'
import type { Friend, Job, Purse, Who } from '../types'
import { UPGRADE, baseCost } from '../upgrades'
import * as ads from './ads'
import * as blog from './blog'
import * as bugs from './bugs'
import * as shop from './shop'
import * as sponsors from './sponsors'

export const EVERYBODY: Who[] = [
  'pigeon',
  'dog',
  'frog',
  'goose',
  'mole',
  'cat',
  'parrot',
  'magpie',
  'owl',
]
/** How long they last on their feet. */
const STAMINA = 110
const NAP = 25
export const TREAT = 60
/** Seconds each job takes somebody who's only just started. */
const TAKES: Partial<Record<Who, number>> = {
  mole: 5,
  frog: 1.4,
  goose: 3.5,
  parrot: 5,
  cat: 3,
  magpie: 4,
  owl: 3,
}
const CAT_RESTS = 32
/** There's only so fast anybody can hold still. */
const CAT_QUICKEST = 7
const OWL_RESTS = 30
const OWL_QUICKEST = 8
/** Seconds of visits she brings for each website that's ours. */
const OWL_BRINGS = 1.5
const LETTERS = 4
/** How long Gus leaves a headline alone, in case anybody would rather choose it themselves. */
const GUS_WAITS = 30
/** Seconds Sal lets the phone ring. */
const SAL_WAITS = 6
const PRESSES = 2.5

/** Levels only make them quicker until they're at the top. After that they make the job worth more. */
export const speed = ({ level, treat, perks = [] }: Friend) =>
  1.25 ** (Math.min(level, TOP) - 1) *
  (treat > 0 ? 2 : 1) *
  perks.reduce((times, id) => times * (PERKS[id].fast ?? 1), 1)
export const levelCost = (who: Who, level: number) =>
  baseCost(UPGRADE[who]) * 0.6 * 2 ** Math.min(level, TOP) * 4 ** Math.max(0, level - TOP)

export const perk = ({ state }: Game, id: string) =>
  !!state.friends[PERKS[id].who]?.perks?.includes(id)
/** The one they're owed, or -1. They can carry on without it, but it's always worth having. */
export const owed = ({ level, perks = [] }: Friend) =>
  PERK_AT.findIndex((at, tier) => level >= at && !perks.some((id) => PERKS[id].tier === tier))
export const teach = (game: Game, who: Who, id: string) => {
  const friend = game.state.friends[who]
  if (!friend || !perksFor(who, owed(friend)).includes(id)) return
  change(game, who, { perks: [...(friend.perks ?? []), id] })
  game.work()
  game.emit({ type: 'bought', id: `friend-${who}`, first: true })
}

/** Whether they've got the whole job to themselves, so none of it has to be on the screen. */
export const solo = ({ state }: Game, who: Who) => {
  const friend = state.friends[who]
  return !!friend && friend.level >= TOP && !friend.shared
}
/** The ones whose job we could be doing ourselves. */
export const HANDED: Who[] = ['frog', 'parrot', 'pigeon', 'mole', 'magpie', 'goose']
export const share = (game: Game, who: Who) => {
  const friend = game.state.friends[who]
  if (!friend || friend.level < TOP) return
  change(game, who, { shared: !friend.shared, asleep: false, energy: 1, work: null })
}
/** Another one done, with nobody looking. */
export const quietly = (game: Game, who: Who, amount: number, purse: Purse) => {
  const friend = game.state.friends[who]
  if (friend) change(game, who, { jobs: friend.jobs + 1 })
  game.emit({ type: 'solo', who, amount, purse })
}

const PAYS: Partial<Record<Who, Job>> = {
  frog: 'ads',
  goose: 'shop',
  pigeon: 'blog',
  mole: 'bugs',
  parrot: 'sponsors',
}
/** What every level past the top adds. */
export const extra = ({ state }: Game, who: Who) =>
  1.1 ** Math.max(0, (state.friends[who]?.level ?? 0) - TOP)
export const levelsOver = ({ state }: Game, who: Who) =>
  Math.max(0, (state.friends[who]?.level ?? 0) - TOP)
/** Everything they do for what the jobs pay, all worked out together. */
export const adds = (
  game: Game,
  paid: Partial<Record<Job, number>>,
  boosts: Record<string, number>
) => {
  for (const who of EVERYBODY) {
    const friend = game.state.friends[who]
    if (!friend) continue
    const job = PAYS[who]
    if (job)
      paid[job] = (friend.perks ?? []).reduce(
        (times, id) => times * (PERKS[id].pays ?? 1),
        (paid[job] ?? 1) * extra(game, who)
      )
  }
  if (game.state.friends.cat)
    boosts.photo =
      (boosts.photo ?? 1) *
      extra(game, 'cat') *
      (perk(game, 'light') ? 1.5 : 1) *
      (perk(game, 'famous') ? 2 : 1)
}
/** What one of Biscuit's clicks is worth, next to one of ours. */
export const paws = (game: Game) => extra(game, 'dog') * (perk(game, 'heavy') ? 3 : 1)
/** How low the streak can get with him about. */
export const warmth = (game: Game) =>
  solo(game, 'dog') ? 1 : perk(game, 'zoomies') && !game.state.friends.dog?.asleep ? 0.5 : 0

/** What they can do at a level, as something that can be counted. */
export const able = (friend: Friend, who: Who, level: number) => {
  const pace = speed({ ...friend, level, treat: 0 })
  const each = `${((TAKES[who] ?? 0) / pace).toFixed(1)}s`
  switch (who) {
    case 'dog':
      return `${(PRESSES * pace).toFixed(1)} clicks a second`
    case 'pigeon':
      return `Writes ${(LETTERS * pace).toFixed(0)} letters a second`
    case 'frog':
      return `Eats a pop-up in ${each}`
    case 'goose':
      return `Fills a shelf in ${each}`
    case 'mole':
      return `Fixes things in ${each}`
    case 'parrot':
      return `Gets ${Math.round((haggles(level) - 1) * 100)}% more from sponsors`
    case 'magpie':
      return `Grabs a lucky one in ${each}`
    case 'cat':
      return `A photo every ${(CAT_RESTS / pace > CAT_QUICKEST ? (CAT_RESTS + TAKES.cat!) / pace : CAT_QUICKEST + TAKES.cat! / pace).toFixed(0)}s`
    case 'owl':
      return `Back every ${(OWL_RESTS / pace > OWL_QUICKEST ? (OWL_RESTS + TAKES.owl!) / pace : OWL_QUICKEST + TAKES.owl! / pace).toFixed(0)}s`
  }
}
/** He gets better at it. He's never as good as somebody who's paying attention. */
export const haggles = (level: number) => (level > 1 ? Math.min(2, 1 + level * 0.08) : 1)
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
  const next = friend.level + 1
  if (next === PERK_AT[0]) game.hint('perk', HINTS.perk)
  if (next === TOP) {
    change(game, who, { asleep: false, energy: 1, work: null })
    game.hint('solo', HINTS.solo)
  }
  game.work()
  game.emit({ type: 'bought', id: `friend-${who}`, first: false })
  return true
}

/** What there is for each of them to be getting on with, and where. */
const jobFor = (game: Game, who: Who, friend: Friend): { target: string; id: number } | null => {
  const { state } = game
  // It's all being done where nobody can see, so there's nowhere to go and do it.
  if (solo(game, who) && who !== 'cat' && who !== 'owl') return null
  switch (who) {
    case 'mole': {
      const bug = state.bugs.list.find(({ lucky }) => !lucky)
      return bug ? { target: `part-${bug.part}`, id: bug.id } : null
    }
    case 'frog': {
      const ripe = friend.shared ? ads.GONE - 5 : ads.RIPE
      const ad = state.ads.list.find(({ age }) => age >= ripe)
      return ad ? { target: `ad-${ad.id}`, id: ad.id } : null
    }
    case 'goose': {
      const id = shop.lowest(game)
      return id < 0 ? null : { target: 'part-shop', id }
    }
    case 'parrot': {
      const { call } = state.sponsors
      if (!call) return null
      // He lets it ring for a bit, in case somebody else wants it, and longer if they've said so.
      const waits = friend.shared ? call.left > 5 : sponsors.rung(call) < SAL_WAITS
      return waits && !sponsors.first(game) ? null : { target: 'call', id: call.id }
    }
    case 'magpie': {
      const bug = state.bugs.list.find(({ lucky }) => lucky)
      return bug ? { target: `part-${bug.part}`, id: bug.id } : null
    }
    case 'owl':
      return friend.rest <= 0 && state.rivals.sites.length ? { target: 'part-family', id: 0 } : null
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
      if (perk(game, 'toolbox'))
        for (const bug of state.bugs.list)
          if (!bug.lucky && bug.id !== id) bugs.fix(game, bug.id, false)
      return bugs.fix(game, id, false)
    case 'magpie':
      return bugs.fix(game, id, false)
    case 'owl':
      return game.earn(
        'family',
        Math.min(24, state.rivals.sites.length) *
          OWL_BRINGS *
          game.rates.perSecond *
          extra(game, 'owl') *
          (perk(game, 'torch') ? 2 : 1) *
          (perk(game, 'trip') ? 3 : 1)
      )
    case 'frog':
      if (perk(game, 'mouth'))
        for (const ad of state.ads.list.filter((one) => one.id !== id).slice(0, 2))
          ads.close(game, ad.id)
      return ads.close(game, id)
    case 'goose':
      return void shop.restock(game, id)
    case 'parrot':
      if (state.sponsors.call)
        state.sponsors.call = {
          ...state.sponsors.call,
          offer: state.sponsors.call.offer * haggles(friend.level),
        }
      return sponsors.sign(game)
    case 'cat':
      state.gifts += perk(game, 'cameras') ? 2 : 1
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
    const alone = solo(game, who)
    // They take their time over it if we've asked to help.
    const usual = friend.shared ? 1 : speed(friend)
    const pace = usual * dt * (alone && (who === 'cat' || who === 'owl') ? 2 : 1)
    const next: Partial<Friend> = {
      treat: Math.max(0, friend.treat - dt),
      rest: friend.rest - pace,
      energy:
        friend.treat > 0 || alone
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
          blog.publish(game, perk(game, 'nose') ? 1 : 0)
          next.jobs = friend.jobs + 1
          next.rest = 0
        }
      } else {
        next.rest = 0
        blog.type(game, LETTERS * pace, false)
      }
      next.work = now.rest > 0 ? null : { target: 'part-blog', id: 0, done: 0.5 }
    } else if (who === 'goose' && alone) {
      const job = shop.lowest(game)
      if (job >= 0 && shop.restock(game, job)) next.jobs = friend.jobs + 1
      next.work = null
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
          if (who === 'owl') next.rest = Math.max(OWL_RESTS, OWL_QUICKEST * speed(friend))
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

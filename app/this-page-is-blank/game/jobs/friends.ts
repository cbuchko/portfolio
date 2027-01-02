import type { Game } from '../engine'
import { HINTS } from '../story'
import { KNOWS_ALL, nextPerks, PERKS, TOP } from '../perks'
import { between } from '../random'
import type { Friend, Job, Purse, Who } from '../types'
import * as ads from './ads'
import * as blog from './blog'
import * as bugs from './bugs'
import * as eating from './eating'
import * as farm from './farm'
import * as rivals from './rivals'
import * as shop from './shop'
import * as sponsors from './sponsors'

export const EVERYBODY: Who[] = [
  'pigeon',
  'dog',
  'frog',
  'goose',
  'rabbit',
  'mole',
  'cat',
  'parrot',
  'magpie',
  'owl',
]
/** How long they last on their feet, give or take, and how long they're out for. */
const STAMINA = 115
const NAP = 25
/** Nobody drops off until whoever went last is this far through it, or it looks arranged. */
const APART = 0.6
export const TREAT = 60
/** Seconds each job takes somebody who's only just started. */
const TAKES: Partial<Record<Who, number>> = {
  mole: 5,
  frog: 1.4,
  goose: 3.5,
  rabbit: 4,
  parrot: 5,
  cat: 3,
  magpie: 4,
  owl: 3,
}
/** How long the two who come and go are gone for. */
const RESTS: Partial<Record<Who, number>> = { cat: 32, owl: 30 }
/**
 * There's only so fast anybody can come and go before it's a blur. If they're any better than that
 * they come back with more instead, so nothing they learn is ever wasted.
 */
const QUICKEST = 7
/** How many trips it takes her to find a box, and seconds of visits everybody she meets comes to. */
const TRIPS = 7
const MEETS = 2
/** Seconds of visits somebody who's got the job to themselves gets done, when they all join in. */
const JOINS = 2
const LETTERS = 4
/** How long Gus leaves a headline alone, in case anybody would rather choose it themselves. */
const GUS_WAITS = 30
/** Seconds Sal lets the phone ring. */
const SAL_WAITS = 6
const PRESSES = 2.5

/** What a level does for how quick they are. Two of them have a long way to walk. */
const QUICKER: Partial<Record<Who, number>> = { cat: 1.15, owl: 1.2 }
/** Levels only make them quicker until they know it all. After that they make the job worth more. */
export const speed = (game: Game, who: Who, { level, treat, perks = [] }: Friend) =>
  (QUICKER[who] ?? 1.3) ** (Math.min(level, KNOWS_ALL) - 1) *
  (treat > 0 ? 2 : 1) *
  (1 + eating.on(game, 'bread')) *
  (who !== 'dog' && perk(game, 'pack') ? 1.2 : 1) *
  perks.reduce((times, id) => times * (PERKS[id]?.fast ?? 1), 1)

/** What everybody likes best. It's what they're paid in, and it's all they've ever asked for. */
export const LIKES: Record<Who, string> = {
  mole: 'radish',
  rabbit: 'carrot',
  frog: 'berry',
  pigeon: 'corn',
  goose: 'wheat',
  dog: 'tomato',
  cat: 'jam',
  parrot: 'sunflower',
  magpie: 'cake',
  owl: 'pumpkin',
}
/** How many of those each level is, and how much less it is for the ones that take some making. */
const LEVELS = [0, 2, 4, 7, 10, 14, 18, 23, 28]
const EACH_MORE = 6
const DEAR: Record<string, number> = { jam: 0.5, cake: 0.25, sunflower: 0.75, pumpkin: 0.6 }
export const levelCost = (who: Who, level: number) =>
  Math.max(
    1,
    Math.round((LEVELS[level] ?? LEVELS[8] + EACH_MORE * (level - 8)) * (DEAR[LIKES[who]] ?? 1))
  )
export const has = ({ state }: Game, who: Who) => state.farm.barn[LIKES[who]] ?? 0

export const perk = ({ state }: Game, id: string) =>
  state.friends[PERKS[id].who]?.perks?.includes(id) ?? false
/** What they could learn now, if they're owed anything. They can carry on without, but it's worth it. */
export const owed = (who: Who, { level, perks = [] }: Friend) =>
  perks.length < Math.min(level, KNOWS_ALL) - 1 ? nextPerks(who, perks) : []
export const teach = (game: Game, who: Who, id: string) => {
  const friend = game.state.friends[who]
  if (!friend || !owed(who, friend).includes(id)) return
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
export const HANDED: Who[] = ['frog', 'parrot', 'pigeon', 'mole', 'magpie', 'goose', 'rabbit']
export const share = (game: Game, who: Who) => {
  const friend = game.state.friends[who]
  if (!friend || friend.level < TOP) return
  change(game, who, { shared: !friend.shared, asleep: false, energy: rested(), work: null })
}
/** Another one done, with nobody looking. */
export const quietly = (game: Game, who: Who, amount: number, purse: Purse) => {
  const friend = game.state.friends[who]
  if (friend) change(game, who, { jobs: friend.jobs + 1 })
  game.emit({ type: 'solo', who, amount, purse })
  rivals.finished(game)
}

const PAYS: Partial<Record<Who, Job>> = {
  frog: 'ads',
  goose: 'shop',
  rabbit: 'farm',
  pigeon: 'blog',
  mole: 'bugs',
  parrot: 'sponsors',
}
/** What every level past the top adds. */
export const extra = ({ state }: Game, who: Who) =>
  1.1 ** Math.max(0, (state.friends[who]?.level ?? 0) - KNOWS_ALL)
export const levelsOver = ({ state }: Game, who: Who) =>
  Math.max(0, (state.friends[who]?.level ?? 0) - KNOWS_ALL)
/** Everything they do for what the jobs pay and what things bring. Gives back what's left over. */
export const adds = (
  game: Game,
  paid: Partial<Record<Job, number>>,
  boosts: Record<string, number>,
  per: [id: string, by: number][]
) => {
  let times = 1
  let clicks = 1
  for (const who of EVERYBODY) {
    const friend = game.state.friends[who]
    if (!friend) continue
    const own = PAYS[who]
    if (own) paid[own] = (paid[own] ?? 1) * extra(game, who)
    for (const id of friend.perks ?? []) {
      const one = PERKS[id]
      if (!one) continue
      times *= one.times ?? 1
      clicks *= one.clicks ?? 1
      for (const other in one.per) per.push([other, one.per[other]])
      for (const job in one.pays) {
        const name = job as Job
        paid[name] = (paid[name] ?? 1) * one.pays[name]!
      }
    }
  }
  if (game.state.friends.cat) boosts.photo = (boosts.photo ?? 1) * extra(game, 'cat')
  return { times, clicks }
}
/** The things they do for the visits that go by how everything's going just now. */
export const cheers = (game: Game) => {
  const { bugs: broken, sponsors: deals, rivals } = game.state
  let times = 1
  if (perk(game, 'spotless') && !broken.list.some(({ lucky }) => !lucky)) times *= 1.1
  if (perk(game, 'better')) times *= 1 + 0.002 * broken.fixed
  if (perk(game, 'megaphone')) times *= 1 + 0.01 * deals.signed.length
  if (perk(game, 'tour')) times *= 1 + 0.01 * rivals.cards.length
  return times
}
/** What one of Biscuit's clicks is worth, next to one of ours. */
export const paws = (game: Game) => extra(game, 'dog') * (perk(game, 'heavy') ? 3 : 1)
/** How low the streak can get with him about. */
export const warmth = (game: Game) =>
  solo(game, 'dog') ? 1 : perk(game, 'zoomies') && !game.state.friends.dog?.asleep ? 0.5 : 0

/** What they can do at a level, as something that can be counted. */
export const able = (game: Game, friend: Friend, who: Who, level: number) => {
  const pace = speed(game, who, { ...friend, level, treat: 0 })
  // How long there and back takes them. If it's quicker than they can walk, they bring more instead.
  const round = ((RESTS[who] ?? 0) + (TAKES[who] ?? 0)) / pace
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
    case 'rabbit':
      return `Sees to a bed in ${each}`
    case 'mole':
      return `Fixes things in ${each}`
    case 'parrot':
      return `Gets ${Math.round((haggles(level) - 1) * 100)}% more from sponsors`
    case 'magpie':
      return `Grabs a lucky one in ${each}`
    case 'cat':
      return `${((60 * shoots(game)) / round).toFixed(1)} photos a minute`
    case 'owl':
      return `A free box every ${((round * TRIPS) / 60 / finds(game)).toFixed(1)} min`
  }
}
const shoots = (game: Game) => 1 + +perk(game, 'cameras') + +perk(game, 'exposure')
/** How much sooner Olive comes by a box. */
const finds = (game: Game) =>
  extra(game, 'owl') *
  (perk(game, 'torch') ? 1.25 : 1) *
  (perk(game, 'trip') ? 1.5 : 1) *
  (perk(game, 'nightbus') ? 1.5 : 1)
/** He gets better at it. He's never as good as somebody who's paying attention. */
export const haggles = (level: number) => (level > 1 ? Math.min(2, 1 + level * 0.16) : 1)

/** Seconds until Gus picks the headline himself, or -1 if he won't. */
export const picksIn = ({ state }: Game) => {
  const gus = state.friends.pigeon
  return gus && !gus.asleep ? Math.max(0, Math.ceil(GUS_WAITS + gus.rest)) : -1
}

/** How rested they are when they start. It's never the same twice, so they never fall into step. */
const rested = () => between(0.55, 1.25)

export const hire = (): Friend => ({
  level: 1,
  energy: rested(),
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
  change(game, who, { asleep: false, energy: rested() })
  game.emit({ type: 'woke', who })
}

/** All of them, for when there's bread about. */
export const wakeAll = (game: Game) => {
  for (const who of EVERYBODY) wake(game, who)
}

/** One of whatever they like, just because. */
export const treat = (game: Game, who: Who) => {
  if (!game.state.friends[who] || !has(game, who)) return false
  farm.keep(game, LIKES[who], -1)
  change(game, who, { treat: TREAT, energy: rested(), asleep: false })
  game.emit({ type: 'woke', who })
  return true
}

export const promote = (game: Game, who: Who) => {
  const friend = game.state.friends[who]
  if (!friend) return false
  const cost = levelCost(who, friend.level)
  if (has(game, who) < cost) return false
  farm.keep(game, LIKES[who], -cost)
  change(game, who, { level: friend.level + 1 })
  const next = friend.level + 1
  if (next === 2) game.hint('perk', HINTS.perk)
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
    case 'rabbit': {
      const id = farm.nextFor(game)
      return id < 0 ? null : { target: 'part-farm', id }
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
      return friend.rest <= 0 ? { target: 'part-family', id: 0 } : null
    case 'cat':
      return friend.rest <= 0 ? { target: 'part-photos', id: 0 } : null
    default:
      return null
  }
}

const finish = (game: Game, who: Who, id: number, friend: Friend, load = 1) => {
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
      // She knows somebody who knows a man with a lorry.
      if (perk(game, 'lunchbox')) game.bank('', MEETS * load * game.takes())
      if (perk(game, 'map')) game.find()
      change(game, 'owl', { spare: (friend.spare ?? 0) + (load * finds(game)) / TRIPS })
      if (game.state.friends.owl!.spare! >= 1) {
        change(game, 'owl', { spare: game.state.friends.owl!.spare! - 1 })
        if (rivals.missing(game).length) {
          state.rivals.free += 1
          game.emit({ type: 'freebox' })
        } else {
          // There isn't a website left that she hasn't found, so it's cake.
          farm.keep(game, 'cake', 1)
          game.emit({ type: 'found', crop: 'cake' })
        }
      }
      return game.earn('family', MEETS * load * game.rates.perSecond)
    case 'frog':
      if (perk(game, 'mouth'))
        for (const ad of state.ads.list.filter((one) => one.id !== id).slice(0, 2))
          ads.close(game, ad.id)
      return ads.close(game, id)
    case 'goose':
      return void shop.restock(game, id)
    case 'rabbit':
      return void farm.tend(game, id, undefined, false)
    case 'parrot':
      if (state.sponsors.call)
        state.sponsors.call = {
          ...state.sponsors.call,
          offer: state.sponsors.call.offer * haggles(friend.level),
        }
      return sponsors.sign(game)
    case 'cat': {
      // Half a photo's no good to anybody, so it's kept for next time.
      const taken = shoots(game) * load + (friend.spare ?? 0)
      state.gifts += Math.floor(taken)
      change(game, 'cat', { spare: taken % 1 })
      game.work()
      return void game.emit({ type: 'bought', id: 'photo', first: false })
    }
  }
}

/** Everybody gets whatever they're doing done at once. */
export const together = (game: Game) => {
  for (const who of EVERYBODY) {
    const friend = game.state.friends[who]
    if (!friend || friend.asleep || who === 'dog') continue
    if (solo(game, who) && who !== 'cat' && who !== 'owl') {
      const amount = JOINS * game.rates.perSecond
      if (who === 'rabbit') farm.pickAll(game)
      else game.earn('', amount)
      game.emit({ type: 'solo', who, amount, purse: 'visits' })
      continue
    }
    const job = jobFor(game, who, { ...friend, rest: 0 })
    // The two who come and go haven't been gone very long.
    if (job) finish(game, who, job.id, friend, who in RESTS ? 0.3 : 1)
  }
}

export const tick = (game: Game, dt: number) => {
  const { state } = game
  if (state.stage === 'ending') return
  if (state.stage === 'planet') return
  for (const who of EVERYBODY) {
    const friend = state.friends[who]
    if (!friend) continue
    if (friend.asleep) {
      friend.energy += dt / NAP
      if (friend.energy >= 1 && game.has('alarm')) wake(game, who)
      continue
    }
    const alone = solo(game, who)
    // They take their time over it if we've asked to help.
    const usual = friend.shared ? 1 : speed(game, who, friend)
    const walks = who in RESTS ? Math.min(usual, (RESTS[who]! + TAKES[who]!) / QUICKEST) : usual
    const pace = walks * dt
    const next: Partial<Friend> = {
      treat: Math.max(0, friend.treat - dt),
      rest: friend.rest - pace,
      energy:
        friend.treat > 0 || alone
          ? friend.energy
          : friend.energy - dt / (STAMINA * (game.has('kettle') ? 2 : 1)),
    }
    if (next.energy! <= 0) {
      if (
        EVERYBODY.some(
          (one) => (state.friends[one]?.asleep ? state.friends[one].energy : 1) < APART
        )
      ) {
        friend.energy = between(0.12, 0.3)
        continue
      }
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
          rivals.finished(game)
        }
      } else {
        next.rest = 0
        blog.type(game, LETTERS * pace, false)
      }
      next.work = now.rest > 0 ? null : { target: 'part-blog', id: 0, done: 0.5 }
    } else if (who === 'goose' && alone) {
      const job = shop.lowest(game)
      if (job >= 0 && shop.restock(game, job)) {
        next.jobs = friend.jobs + 1
        rivals.finished(game)
      }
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
          if (who in RESTS) next.rest = RESTS[who]!
          change(game, who, next)
          finish(game, who, job.id, friend, usual / walks)
          rivals.finished(game)
          continue
        }
        next.work = { ...job, done }
      }
    }
    // Nobody's told about this. It's only the time going by, and it happens every frame.
    Object.assign(state.friends[who]!, next)
  }
}

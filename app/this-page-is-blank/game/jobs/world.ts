import type { Game } from '../engine'
import { CAUSES, HINTS, SPEECHES } from '../story'
import { crowded, front } from './queue'
import { between, deal, newId } from '../random'
import { areaAt, AREAS, GATHERS } from '../streets'
import type { Who } from '../types'
import * as friends from './friends'

const SPEECH_EVERY = 17
export const SPEECH_STAYS = 24
const PROMISES = [
  { votes: 1, unrest: 0 },
  { votes: 2.2, unrest: 0.03 },
  { votes: 4.5, unrest: 0.08 },
] as const
const PROTEST_EVERY = 38
export const PROTEST_STAYS = 45
/** How long somebody who knows what they're doing needs with them. */
const CALMS = 8
/** They don't come out for nothing. */
export const ANGRY = 0.25
/** Seconds until everybody's heard about something, so there's time to do something about it. */
const SPREADS = 150
/** What ignoring them does, and what's worse. */
const IGNORED = 0.05
const CRUSHED = 0.09
/** What everybody being furious takes off the visits. */
export const UNREST_COSTS = 0.45

/** Seconds of everybody else's votes that a speech is worth, so there's always a point in making one. */
const SPEECH_WORTH = 7
const wonAlready = (game: Game) => WINNERS.reduce((sum, [id]) => sum + game.votes(id), 0)
export const votesFor = (game: Game, option: number) => {
  const base = 10 * 1.16 ** game.state.world.speeches * game.winning()
  const more = game.has('election') ? 0 : wonAlready(game) * SPEECH_WORTH
  return (base + more) * PROMISES[option].votes
}

/** What wins votes by itself, and whether it's by being liked or by being rich. */
export const WINNERS = [
  ['rally', 'visits'],
  ['parade', 'visits'],
  ['envelope', 'cash'],
  ['ballots', 'cash'],
] as const
const sureThing = (game: Game) => (game.has('election') ? votesFor(game, 1) * 0.06 : 0)
/** Votes a second, from everything. */
export const winning = (game: Game) => wonAlready(game) + sureThing(game)

/** What it costs to put something right. Turning up to a protest about it is half the price. */
export const sorryCost = ({ state: { world } }: Game, id: string) =>
  world.sorry * (0.5 + 5 * CAUSES[id].size)
export const listenCost = (game: Game, id: string) => sorryCost(game, id) / 2
/** How much of the visits something's taking, from 0 to 1. */
export const takesOff = (game: Game, angry: number) =>
  angry * UNREST_COSTS * (game.has('papers') ? 0.5 : 1)

const SAID = ['promises', 'protests', 'bribes', 'taxes', 'sales', 'bought', 'placed']

/** Something for people to be cross about. A new thing starts from nothing and gets round. */
export const upset = (game: Game, id: string, by = 0) => {
  const { world } = game.state
  const now = Math.min(CAUSES[id].size, (world.causes[id] ?? 0) + by)
  world.causes = { ...world.causes, [id]: now }
  game.hint('unrest', HINTS.unrest)
}

/** It's been dealt with, so it comes off the list. */
const calm = ({ state: { world } }: Game, id: string) => {
  const causes = { ...world.causes }
  delete causes[id]
  world.causes = causes
  world.listened += 1
}

/** Puts something right before anybody has to march about it. */
export const makeUp = (game: Game, id: string) => {
  const { state } = game
  const cost = sorryCost(game, id)
  if (!(id in state.world.causes) || state.money < cost) return
  state.money -= cost
  calm(game, id)
  if (state.world.protest?.about === id) state.world.protest = null
  game.emit({ type: 'settled', listened: true })
}

const brew = (game: Game, dt: number) => {
  const { world } = game.state
  // It goes up with what he can afford, a bit at a time, so one good minute doesn't settle it.
  world.sorry += Math.max(0, game.takes() * 10 - world.sorry) * Math.min(1, dt / 40)
  let sum = 0
  const causes: Record<string, number> = {}
  for (const id in world.causes) {
    const { size } = CAUSES[id]
    // Things he's done get round by themselves. The rest only get worse when he does them again.
    const grows = !SAID.includes(id)
    causes[id] = grows ? Math.min(size, world.causes[id] + (size * dt) / SPREADS) : world.causes[id]
    sum += causes[id]
  }
  world.causes = causes
  world.unrest = Math.min(1, sum) * (game.has('papers') ? 0.5 : 1)
}

export const speak = (game: Game, option: number, byHand = true) => {
  const { state } = game
  const { world } = state
  if (!world.speech) return
  const votes = votesFor(game, option) * (byHand ? 1 : 0.5)
  state.votes += votes
  world.speeches += 1
  if (option) upset(game, 'promises', PROMISES[option].unrest)
  world.speech = null
  world.nextSpeech = SPEECH_EVERY * between(0.8, 1.2)
  game.emit({ type: 'gain', from: 'speech', amount: votes, purse: 'votes' })
  game.emit({ type: 'cheered', good: byHand, option })
}

/** Goes over there to hear them out. They'll wait for as long as somebody's listening. */
export const meet = ({ state: { world } }: Game, met: boolean) => {
  if (world.protest && !!world.protest.met !== met) world.protest = { ...world.protest, met }
}

const areaOf = (who: Who) => AREAS.findIndex((one) => one.who === who)
/** Whoever looks after wherever they've turned up, if they know the job well enough to sort it out. */
export const minder = (game: Game): Who | null => {
  const { world, town } = game.state
  if (!world.protest) return null
  const area = areaAt(GATHERS[world.protest.about].angle)
  const { who } = AREAS[area]
  return town.areas[area]?.length && friends.solo(game, who) ? who : null
}

export const settle = (game: Game, listen: boolean, by?: Who) => {
  const { state } = game
  const { world } = state
  if (!world.protest) return false
  if (listen) {
    const cost = listenCost(game, world.protest.about)
    if (state.money < cost) return false
    state.money -= cost
    calm(game, world.protest.about)
  } else {
    world.crushed += 1
    upset(game, 'protests', CRUSHED)
    game.earn('protest', game.worth('bugs', game.has('drones') ? 24 : 12, 0))
  }
  world.protest = null
  if (by) game.aside(by, AREAS[areaOf(by)].sorted)
  world.nextProtest = PROTEST_EVERY * between(0.8, 1.2) * (listen ? 1.6 : 0.9)
  game.emit({ type: 'settled', listened: listen, by })
  game.work()
  return true
}

const campaign = (game: Game, dt: number) => {
  const { world } = game.state
  if (game.has('mayor') && !game.has('election')) {
    if (world.speech) {
      if (front(game) === 'speech') world.speech = { ...world.speech, left: world.speech.left - dt }
      // Left to himself, he always says the same sort of thing.
      if (world.speech.left <= 0) speak(game, 1, false)
    } else if (!crowded(game)) {
      world.nextSpeech -= dt
      if (world.nextSpeech <= 0) {
        const crowd = deal('crowds', SPEECHES.length)
        const options = [0, 1, 2].sort(() => Math.random() - 0.5)
        world.speech = { id: newId(), crowd, options, left: SPEECH_STAYS }
        game.hint('speech', HINTS.speech)
        game.emit({ type: 'speech' })
      }
    }
  } else if (game.has('election')) {
    world.speech = null
    // Nobody has to be asked any more.
    game.state.votes += sureThing(game) * dt
  }
  for (const [id] of WINNERS) game.state.votes += game.votes(id) * dt
  brew(game, dt)
  if (world.protest) {
    // Nobody's looking at them if there's a match on, and nobody goes home in the middle of a chat.
    if (world.protest.met || game.state.rivals.match || game.state.rivals.showing) return
    world.protest = { ...world.protest, left: world.protest.left - dt }
    const who = world.protest.left < PROTEST_STAYS - CALMS && minder(game)
    if (who && settle(game, true, who)) return
    if (world.protest.left > 0) return
    world.protest = null
    world.nextProtest = PROTEST_EVERY * 0.7
    upset(game, 'protests', IGNORED)
    game.emit({ type: 'settled', listened: false })
    return
  }
  if (world.unrest < ANGRY || crowded(game)) return
  world.nextProtest -= dt
  if (world.nextProtest > 0) return
  // It's about whatever's bothering people the most.
  const about = Object.keys(world.causes).sort((a, b) => world.causes[b] - world.causes[a])[0]
  world.protest = { id: newId(), about, left: PROTEST_STAYS }
  game.hint('protest', HINTS.protest)
  game.emit({ type: 'protest' })
}

export const tick = (game: Game, dt: number) => {
  const { stage } = game.state
  if (stage === 'world') campaign(game, dt)
}

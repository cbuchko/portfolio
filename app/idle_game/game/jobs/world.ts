import type { Game } from '../engine'
import { CAUSES, HINTS, MEDDLES, SPEECHES } from '../story'
import { UNDOING } from '../upgrades'
import { crowded, front } from './queue'
import { between, deal, newId, pick } from '../random'

const SPEECH_EVERY = 17
export const SPEECH_STAYS = 24
const PROMISES = [
  { votes: 1, unrest: 0 },
  { votes: 2.2, unrest: 0.03 },
  { votes: 4.5, unrest: 0.08 },
] as const
const PROTEST_EVERY = 38
export const PROTEST_STAYS = 26
/** They don't come out for nothing. */
export const ANGRY = 0.25
/** Seconds until everybody's heard about something, so there's time to do something about it. */
const SPREADS = 150
/** What ignoring them does, and what's worse. */
const IGNORED = 0.05
const CRUSHED = 0.09
/** What everybody being furious takes off the visits. */
export const UNREST_COSTS = 0.45

export const MEDDLE_LASTS = 9
export const PUSHES = 6

export const votesFor = (game: Game, option: number) =>
  10 * 1.16 ** game.state.world.speeches * PROMISES[option].votes * (game.has('lunch') ? 2 : 1)

/** What wins votes by itself, and whether it's by being liked or by being rich. */
export const WINNERS = [
  ['rally', 'visits'],
  ['parade', 'visits'],
  ['envelope', 'cash'],
  ['ballots', 'cash'],
] as const
const sureThing = (game: Game) => (game.has('election') ? votesFor(game, 1) * 0.06 : 0)
/** Votes a second, from everything. */
export const winning = (game: Game) =>
  WINNERS.reduce((sum, [id]) => sum + game.votes(id), sureThing(game))

/** What it costs to put something right. Turning up to a protest about it is half the price. */
export const sorryCost = ({ state: { world } }: Game, id: string) =>
  world.sorry * (0.5 + 5 * CAUSES[id].size)
export const listenCost = (game: Game, id: string) => sorryCost(game, id) / 2
/** How much of the visits something's taking, from 0 to 1. */
export const takesOff = (game: Game, angry: number) =>
  angry * UNREST_COSTS * (game.has('papers') ? 0.5 : 1)

const SAID = ['promises', 'protests', 'bribes', 'taxes', 'sales']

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
  game.emit({ type: 'cheered', good: byHand })
}

export const settle = (game: Game, listen: boolean) => {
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
  world.nextProtest = PROTEST_EVERY * between(0.8, 1.2) * (listen ? 1.6 : 0.9)
  game.emit({ type: 'settled', listened: listen })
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
    if (front(game) !== 'protest') return
    world.protest = { ...world.protest, left: world.protest.left - dt }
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
  game.emit({ type: 'protest' })
}

/** Once it's him against everybody. */
const meddling = (game: Game, dt: number) => {
  const { state } = game
  const { planet } = state
  if (game.undone() >= UNDOING.length) {
    planet.meddle = null
    return
  }
  if (planet.meddle) {
    planet.meddle = { ...planet.meddle, left: planet.meddle.left - dt }
    if (planet.meddle.left > 0) return
    planet.meddle = null
    planet.nextMeddle = between(9, 14)
    state.allies *= 0.75
    game.emit({ type: 'wrong' })
    return
  }
  planet.nextMeddle -= dt
  if (planet.nextMeddle > 0) return
  const line = deal('meddles', MEDDLES.length)
  planet.meddle = {
    id: newId(),
    what: pick(['left', 'right', 'top']),
    line,
    left: MEDDLE_LASTS,
    pushes: PUSHES,
  }
  game.emit({ type: 'meddling' })
}

export const push = (game: Game) => {
  const { planet } = game.state
  if (!planet.meddle) return
  const pushes = planet.meddle.pushes - 1
  planet.meddle = pushes > 0 ? { ...planet.meddle, pushes } : null
  if (!pushes) {
    planet.pushed += 1
    planet.nextMeddle = between(9, 14)
    game.gather(20)
  }
  game.emit({ type: 'pushed', over: !pushes })
}

/** Presses a second from everybody who's already come over. Word gets about, slowly. */
export const joining = (game: Game) =>
  (game.has('u-friends') ? 7 : 1.5) + (game.has('u-sites') ? 4 : 0)

export const tick = (game: Game, dt: number) => {
  const { stage } = game.state
  if (stage === 'world') campaign(game, dt)
  else if (stage === 'planet') {
    meddling(game, dt)
    game.gather(dt * joining(game))
  }
}

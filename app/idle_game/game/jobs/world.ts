import type { Game } from '../engine'
import { HINTS, MEDDLES, PROTESTS, SPEECHES } from '../story'
import { between, deal, newId, pick } from '../random'

const SPEECH_EVERY = 17
const SPEECH_STAYS = 24
const PROMISES = [
  { votes: 1, unrest: 0 },
  { votes: 2.2, unrest: 0.05 },
  { votes: 4.5, unrest: 0.13 },
] as const
const PROTEST_EVERY = 38
const PROTEST_STAYS = 26
/** They don't come out for nothing. */
const ANGRY = 0.3
/** What everybody being furious takes off the visits. */
export const UNREST_COSTS = 0.45

export const MEDDLE_LASTS = 9
export const PUSHES = 6

export const votesFor = (game: Game, option: number) =>
  10 * 1.16 ** game.state.world.speeches * PROMISES[option].votes * (game.has('lunch') ? 2 : 1)
export const listenCost = (game: Game) => game.cash() * 160

const anger = (game: Game, by: number) => {
  const { world } = game.state
  world.unrest = Math.max(0, Math.min(1, world.unrest + by))
}

export const speak = (game: Game, option: number, byHand = true) => {
  const { state } = game
  const { world } = state
  if (!world.speech) return
  const votes = votesFor(game, option) * (byHand ? 1 : 0.5)
  state.votes += votes
  world.speeches += 1
  anger(game, PROMISES[option].unrest)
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
    const cost = listenCost(game)
    if (state.money < cost) return false
    state.money -= cost
    world.listened += 1
    anger(game, -0.4)
  } else {
    world.crushed += 1
    anger(game, -0.18)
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
      world.speech = { ...world.speech, left: world.speech.left - dt }
      // Left to himself, he always says the same sort of thing.
      if (world.speech.left <= 0) speak(game, 2, false)
    } else {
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
    game.state.votes += votesFor(game, 1) * 0.06 * dt
  }
  if (!game.has('techco')) return
  const steps = ['island', 'overseas', 'oil', 'compulsory', 'forest', 'drones', 'neighbours']
  const worse = steps.filter((id) => game.has(id)).length
  anger(game, dt * (0.0025 + worse * 0.0011) * (game.has('papers') ? 0.5 : 1))
  if (world.protest) {
    world.protest = { ...world.protest, left: world.protest.left - dt }
    if (world.protest.left > 0) return
    world.protest = null
    world.nextProtest = PROTEST_EVERY * 0.7
    anger(game, 0.12)
    game.emit({ type: 'settled', listened: false })
    return
  }
  if (world.unrest < ANGRY) return
  world.nextProtest -= dt
  if (world.nextProtest > 0) return
  const late = game.has('president')
  const fits = PROTESTS.flatMap((one, index) => (!!one.late === late ? [index] : []))
  world.protest = {
    id: newId(),
    about: fits[deal(`protests-${late}`, fits.length)],
    left: PROTEST_STAYS,
  }
  game.emit({ type: 'protest' })
}

/** Once it's him against everybody. */
const meddling = (game: Game, dt: number) => {
  const { state } = game
  const { planet } = state
  if (game.undone() >= 7) {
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
export const joining = (game: Game) => (game.has('u-friends') ? 7 : 1.5)

export const tick = (game: Game, dt: number) => {
  const { stage } = game.state
  if (stage === 'world') campaign(game, dt)
  else if (stage === 'planet') {
    meddling(game, dt)
    game.gather(dt * joining(game))
  }
}

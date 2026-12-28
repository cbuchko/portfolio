import type { Game } from '../game/engine'
import * as battle from '../game/jobs/battle'
import { UPGRADE } from '../game/upgrades'

/** Somewhere to skip to. `buys` is bought once we're there, so that we get to see it happen. */
export type Place = {
  title: string
  buys?: string
  there: (game: Game) => boolean
  /** Whether it's been and gone, and so there's no getting to it from here. */
  past: (game: Game) => boolean
}

/** Nobody wants to turn up in the middle of somebody else's battle. */
const quiet = ({ state }: Game) => !state.rivals.match && !state.rivals.showing
const about = (id: string) => (game: Game) =>
  quiet(game) &&
  !game.has(id) &&
  game.open(UPGRADE[id].tab).once.includes(UPGRADE[id]) &&
  game.canAfford(UPGRADE[id])
const buying = (title: string, id: string): Place => ({
  title,
  buys: id,
  there: about(id),
  past: (game) => game.has(id),
})
const fighting = ({ state }: Game) => state.stage === 'planet' && state.planet.phase === 'on'
const over = ({ state }: Game) => state.stage === 'ending'

export const PLACES: Place[] = [
  { title: 'The start', there: () => true, past: () => true },
  buying('The blog', 'blog'),
  buying('Pop-ups and cash', 'ads'),
  buying('The farm', 'farm'),
  buying('Friends', 'help'),
  buying('Rivals', 'rivals'),
  {
    ...buying('Nan’s battle', 'table'),
    there: (game) => about('table')(game) && battle.canPlay(game),
  },
  buying('World stage', 'screen'),
  buying('World stage, late', 'election'),
  buying('Rummage changes', 'crown'),
  {
    title: 'Boss fight',
    there: fighting,
    past: (game) => fighting(game) || game.has('everything') || over(game),
  },
  {
    title: 'Boss, nearly won',
    there: (game) =>
      fighting(game) && game.seen(UPGRADE.everything) && game.canAfford(UPGRADE.everything),
    past: (game) => game.has('everything') || over(game),
  },
  { title: 'Before the rewind', there: (game) => game.ready(), past: over },
]

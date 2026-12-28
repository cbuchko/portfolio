import type { Game } from '../engine'
import type { Wants } from '../types'
import * as friends from './friends'

/**
 * Whoever wants an answer waits in line for it. Nobody pushes in front of whatever's being dealt with,
 * and nobody who's waiting gives up, because their time only runs while they're being looked at.
 */

/** Longer than this without a letter and they've wandered off, so it's somebody else's turn. */
const WANDERED = 15

/** Somebody in the middle of writing something shouldn't be made to stop. */
const writing = ({ state: { blog } }: Game) => (blog.choosing || blog.out) && blog.pause < WANDERED

/** A breath in between, so the last press on one of them can't land on the next. */
const BREATH = 0.7

const wanting = (game: Game): Record<Wants, boolean> => {
  const { world, sponsors } = game.state
  return {
    // They're out in the town, so they don't stand in line for anybody.
    protest: false,
    speech: !!world.speech,
    call: !!sponsors.call && !friends.solo(game, 'parrot'),
  }
}

export const front = ({ state }: Game): Wants | null =>
  state.wants.breath > 0 || state.rivals.showing || state.rivals.match || state.world.protest?.met
    ? null
    : (state.wants.line[0] ?? null)

/** Whether the line's long enough that nobody else should join it. Nobody talks over the story
 * either, or turns up in the middle of a match. */
export const crowded = (game: Game) =>
  game.state.wants.line.length > 1 ||
  game.telling() ||
  !!game.state.rivals.match ||
  !!game.state.rivals.showing

/** Has somebody dealt with now, whoever they were behind. */
export const bring = ({ state }: Game, who: Wants) => {
  state.wants = { line: [who, ...state.wants.line.filter((one) => one !== who)], breath: 0 }
}

export const tick = (game: Game, dt: number) => {
  const { state } = game
  const { line, breath } = state.wants
  const now = wanting(game)
  // There's nobody, which is most of the time.
  if (!line.length && !breath && !now.speech && !now.call) return
  const kept = line.filter((one) => now[one])
  const next = [
    ...kept,
    ...(kept.length || !writing(game) ? (Object.keys(now) as Wants[]) : []).filter(
      (one) => now[one] && !kept.includes(one)
    ),
  ]
  const moved = line.length > 0 && next.length > 0 && next[0] !== line[0]
  const left = moved ? BREATH : Math.max(0, breath - dt)
  if (left !== breath || next.join() !== line.join()) state.wants = { line: next, breath: left }
}

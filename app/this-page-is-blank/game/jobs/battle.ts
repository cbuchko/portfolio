import type { Game } from '../engine'
import { between, chance, newId, pick, shuffle } from '../random'
import { BOSSES, HINTS, TABLE } from '../story'
import type { Card, Foe, Match, Played, Round } from '../types'
import { beatenBy, EVERY_KIND, rank, website, WEBSITES, type Kind } from '../websites'
import * as rivals from './rivals'

/**
 * Somebody else's websites against ours, one at a time, best of three. Every kind of website beats
 * one other kind, so it's all about working out which one's coming. Whoever wins keeps a website off
 * the other one.
 */

/** It isn't much of a match with fewer than this each. */
export const LEAST = 3
const BEST_OF = 3
const NEEDS = 2
/** How often what they look like they're about to do is what they do. */
const HONEST = 0.6
const HEARS = 0.14
/** Everybody gets a bit easier to read each time they're played again. */
const LEARNS = 0.09
/** Seconds between one of the small ones giving up and another one fancying their chances. */
const REST = [110, 150] as const
/** Seconds one of them hangs about before somebody else has a go. */
const STAYS = 240

// ————————————————————————————————————————————————— who there is

const at = (name: string) => WEBSITES.findIndex((one) => one.name === name)
const cards = (...names: string[]): Played[] => names.map((name) => ({ site: at(name) }))

export type Boss = {
  id: string
  /** What there is for beating them, besides the website. */
  gets?: string
  /** The last one's the one they're known for, and the one that's being played for. */
  hand: Played[]
  /** What has to be ours first. */
  needs: string[]
}
/**
 * The best there is at each kind. Each of them's got one in there that beats whatever beats the rest,
 * so there's always something to work out. Then there's her, and then the three biggest websites in the
 * world. What they put up is always something nobody'd want to go without.
 */
export const HEADS: Boss[] = [
  {
    id: 'pictures',
    needs: [],
    hand: cards('Old Tom’s Kites', 'Nadia’s Lost Gloves', 'The Moon, Nightly'),
  },
  {
    id: 'news',
    needs: ['pictures'],
    hand: cards('Weather by Colin', 'Mr. Finch’s Spare Buttons', 'The Vostrania Evening Post'),
  },
  {
    id: 'town',
    needs: ['news'],
    hand: cards('Allotment Answers', 'Clouds I Have Seen', 'The Town Hall'),
  },
  {
    id: 'shops',
    needs: ['town'],
    hand: cards('Second-hand Spoons', 'Weather by Colin', 'Half Price Sofas'),
  },
]
export const NAN: Boss = {
  id: 'nan',
  gets: 'All visits ×3',
  needs: ['table'],
  hand: cards('Second-hand Spoons', 'Olga’s Small Hours Radio', 'The Kitchen Table'),
}
export const GIANTS: Boss[] = [
  {
    id: 'weddings',
    needs: ['league'],
    hand: cards('Half Price Sofas', 'Clouds I Have Seen', 'Everybody’s Weddings'),
  },
  {
    id: 'today',
    needs: ['league', 'weddings'],
    hand: cards('The Moon, Nightly', 'The Town Hall', 'What Happened Today'),
  },
  {
    id: 'everything',
    needs: ['league', 'today'],
    hand: cards('The Town Hall', 'The Vostrania Evening Post', 'The Shop With Everything'),
  },
]
const EVERYBODY = [...HEADS, NAN, ...GIANTS]
export const boss = (id: string) => EVERYBODY.find((other) => other.id === id)
export const beaten = ({ state }: Game, id: string) => id in state.rivals.beaten

/** Whoever's next in line, for the ones that are worth talking about. */
export const next = (game: Game): Boss | undefined =>
  // She's the way on, so she never waits behind anybody.
  game.has('table') && !game.has('won')
    ? NAN
    : [...HEADS, ...GIANTS].find(
        ({ id, needs }) =>
          !beaten(game, id) && needs.every((need) => beaten(game, need) || game.has(need))
      )

// ————————————————————————————————————————————————— the small ones

/** How often what they've put up is any good. It's better the more of them there've been. */
const PRIZES = [
  [1, 0, 0, 0],
  [0.5, 0.5, 0, 0],
  [0.3, 0.45, 0.2, 0.05],
]
/** And how good the other two are, commonest first. */
const DRAWS = [
  [0, 0, 1],
  [0, 1, 1],
  [1, 1, 2],
]
const site = (kind: Kind, rarity: number, not: number[]) => {
  const all = WEBSITES.flatMap((other, index) =>
    other.kind === kind && rank(index) < 3 && !not.includes(index) ? [index] : []
  )
  const same = all.filter((index) => rank(index) === rarity)
  return pick(same.length ? same : all)
}
/** Something we haven't got, or nothing if we've got the lot. */
const prize = (game: Game, tier: number) => {
  const all = rivals.missing(game)
  let roll = Math.random()
  const rarity = PRIZES[tier].findIndex((odds) => (roll -= odds) < 0)
  for (let near = Math.max(0, rarity); near >= 0; near--) {
    const some = all.filter((index) => rank(index) === near)
    if (some.length) return pick(some)
  }
  return all.length ? pick(all) : -1
}
const made = (game: Game): Foe | null => {
  const { rivals: all } = game.state
  // Whoever took something off us is the first to want another go.
  const [lost] = all.taken
  // The first few are easy, so there's time to find out how it goes.
  const tier = Math.min(2, Math.floor(all.wins / 3))
  const main = lost ? lost.site : prize(game, tier)
  if (main < 0) return null
  const { kind } = website(main)
  const others = shuffle(EVERY_KIND.filter((other) => other !== kind)).slice(0, BEST_OF - 1)
  const hand = [...others.map((other) => ({ site: site(other, pick(DRAWS[tier]), [main]) }))]
  return { id: newId(), hand: [...hand, { site: main }], stays: STAYS, back: !!lost }
}

// ————————————————————————————————————————————————— what's put up

/** Any of ours that they'd call fair, commonest first. */
export const fair = (game: Game, { site }: Played) => {
  const all = [...game.state.rivals.cards].sort((a, b) => rank(a.site) - rank(b.site))
  const some = all.filter((card) => rank(card.site) >= rank(site) - 1)
  return some.length ? some : all.slice(-1)
}
export const prizeOf = ({ hand }: Pick<Match, 'hand'>) => hand[hand.length - 1]

export const canPlay = (game: Game) => {
  const { stage, rivals: all } = game.state
  return (
    (stage === 'site' || stage === 'world') &&
    !all.match &&
    !all.showing &&
    all.cards.length >= LEAST
  )
}

const begin = (game: Game, who: string, hand: Played[], honest: number) => {
  const { rivals: all } = game.state
  const tries = all.tries[who] ?? 0
  all.match = {
    id: newId(),
    who,
    hand,
    // She won't hear of it, and nor will anybody else once it's insured.
    stake: who === 'nan' || game.has('insured') ? null : fair(game, hand[hand.length - 1])[0].id,
    stage: 'ready',
    plays: 0,
    leans: 0,
    honest: honest + (game.has('hearing') ? HEARS : 0) + tries * LEARNS,
    seen: false,
    peeks: game.has('peek') ? 1 : 0,
    agains: game.has('again') ? 1 : 0,
    rounds: [],
    won: false,
    got: null,
    lost: null,
  }
  game.emit({ type: 'match', what: 'start', boss: who !== 'small' })
}
export const challenge = (game: Game) => {
  const { foe } = game.state.rivals
  if (foe && canPlay(game)) begin(game, 'small', foe.hand, HONEST)
}
export const face = (game: Game, id: string) => {
  const who = boss(id)
  if (who && canPlay(game) && next(game) === who) begin(game, id, who.hand, HONEST - 0.04)
}

const change = (game: Game, by: Partial<Match>) => {
  const { rivals: all } = game.state
  if (all.match) all.match = { ...all.match, ...by }
}
/** Puts up the next one along instead. */
export const restake = (game: Game) => {
  const { match } = game.state.rivals
  if (match?.stage !== 'ready' || match.stake === null) return
  const all = fair(game, prizeOf(match)).map(({ id }) => id)
  change(game, { stake: all[(all.indexOf(match.stake) + 1) % all.length] })
}
export const walkAway = (game: Game) => {
  if (game.state.rivals.match?.stage === 'ready') game.state.rivals.match = null
}

// ————————————————————————————————————————————————— playing it

/** Which of theirs haven't been played. */
export const left = ({ hand, rounds }: Match) =>
  hand.map((_, index) => index).filter((index) => !rounds.some(({ theirs }) => theirs === index))
/** And which of ours. Best first, by how they'd do against whatever's still to come. */
export const ours = (match: Match, cards: Card[]) => {
  const rest = left(match)
  const does = (card: Card) =>
    rest.reduce((sum, index) => sum + outcome(card, match.hand[index]).won, 0)
  return cards
    .filter(({ id }) => !match.rounds.some((round) => round.id === id))
    .map((card) => ({ card, wins: does(card) }))
    .sort((a, b) => b.wins - a.wins || rank(a.card.site) - rank(b.card.site))
}

/** Who'd win, and why. The rarer one when neither beats the other, and ours if it's dead even. */
export const outcome = (mine: Played, theirs: Played): { won: 0 | 1; why: Round['why'] } => {
  const we = beatenBy(mine.site) === website(theirs.site).kind
  const they = beatenBy(theirs.site) === website(mine.site).kind
  if (we !== they) return { won: we ? 1 : 0, why: 'kind' }
  const [a, b] = [rank(mine.site), rank(theirs.site)]
  if (a !== b) return { won: a > b ? 1 : 0, why: 'rarity' }
  return { won: 1, why: 'even' }
}
export const score = ({ rounds }: Match) => {
  const we = rounds.filter(({ won }) => won).length
  return [we, rounds.length - we] as const
}

/** They make their minds up, and then they try to look as though they haven't. */
const choose = (game: Game) => {
  const { match } = game.state.rivals
  if (!match) return
  const rest = left(match)
  const plays = pick(rest)
  const others = rest.filter((index) => index !== plays)
  const leans = others.length && !chance(match.honest) ? pick(others) : plays
  change(game, { stage: 'pick', plays, leans, seen: rest.length === 1 })
}
export const go = (game: Game) => {
  if (game.state.rivals.match?.stage === 'ready') choose(game)
}

export const peek = (game: Game) => {
  const { match } = game.state.rivals
  if (match?.stage !== 'pick' || !match.peeks || match.seen) return
  change(game, { peeks: match.peeks - 1, seen: true })
}

export const play = (game: Game, id: number) => {
  const { match } = game.state.rivals
  const card = rivals.card(game, id)
  if (match?.stage !== 'pick' || !card || match.rounds.some((round) => round.id === id)) return
  const { won, why } = outcome(card, match.hand[match.plays])
  const round: Round = { id, ours: card, theirs: match.plays, won: !!won, why }
  change(game, { stage: 'clash', rounds: [...match.rounds, round] })
  game.emit({ type: 'match', what: 'round', won: !!won })
}

/** Has the last one again, for anybody who's paid for that. */
export const again = (game: Game) => {
  const { match } = game.state.rivals
  if (match?.stage !== 'clash' || !match.agains || match.rounds.at(-1)?.won) return
  const last = match.rounds.at(-1)!
  change(game, { agains: 0, rounds: match.rounds.slice(0, -1), stage: 'pick' })
  // They've shown what they had, so they've got to stick with it.
  change(game, { plays: last.theirs, leans: last.theirs, seen: true })
}

export const onward = (game: Game) => {
  const { match } = game.state.rivals
  if (match?.stage !== 'clash') return
  const [we, they] = score(match)
  if (we >= NEEDS) win(game, match)
  else if (they >= NEEDS) lose(game, match)
  else choose(game)
}

const win = (game: Game, { who, hand }: Match) => {
  const { state } = game
  const { rivals: all } = state
  all.wins += 1
  const prize = hand[hand.length - 1]
  if (who === 'small') {
    if (all.foe?.back) all.taken = all.taken.slice(1)
    all.foe = null
    all.nextFoe = between(...REST) * (game.has('opendoor') ? 0.5 : 1)
  } else all.beaten = { ...all.beaten, [who]: state.playedFor }
  // If it's turned up in a box since, they'll make it up to us with another one.
  if (all.cards.some(({ site }) => site === prize.site)) {
    all.free += 1
    change(game, { stage: 'over', won: true, got: null })
  } else change(game, { stage: 'over', won: true, got: rivals.take(game, prize.site).id })
  if (game.has('trophies')) game.find()
  if (who === 'nan') {
    state.done = { ...state.done, won: state.playedFor }
    game.say(TABLE.won, 'glad', true, true)
  } else if (who !== 'small') game.say(BOSSES[who].won, undefined, true)
  game.work()
  game.emit({ type: 'match', what: 'won', boss: who !== 'small' })
}

const lose = (game: Game, { who, stake }: Match) => {
  const { rivals: all } = game.state
  all.losses += 1
  all.tries = { ...all.tries, [who]: (all.tries[who] ?? 0) + 1 }
  const gone = stake === null ? undefined : rivals.card(game, stake)
  if (gone) {
    all.cards = all.cards.filter((card) => card !== gone)
    all.taken = [...all.taken, { site: gone.site }]
  }
  if (who === 'small' || gone) {
    all.foe = null
    all.nextFoe = REST[0] / 2
  }
  change(game, { stage: 'over', lost: gone ? gone.site : null })
  if (gone) game.hint('lost', HINTS.lost)
  else if (who === 'nan') game.hint('nan', HINTS.nan)
  game.work()
  game.emit({ type: 'match', what: 'lost', boss: who !== 'small' })
}

export const close = (game: Game) => {
  const { rivals: all } = game.state
  if (all.match?.stage !== 'over') return
  all.match = null
}

export const tick = (game: Game, dt: number) => {
  const { rivals: all, stage } = game.state
  if (!game.has('rivals') || (stage !== 'site' && stage !== 'world') || all.match) return
  if (all.foe) {
    // Anybody with something of ours stays put until we've had it back.
    if (all.foe.back) return
    all.foe.stays -= dt
    if (all.foe.stays > 0) return
    all.foe = null
    all.nextFoe = 5
    return
  }
  if (all.cards.length < LEAST) return
  all.nextFoe -= dt
  if (all.nextFoe > 0) return
  all.foe = made(game)
  if (!all.foe) all.nextFoe = 30
}

/** What they'd call each other, in as few words as will do. */
export const nameOf = ({ who, hand }: Pick<Match, 'who' | 'hand'>) =>
  who === 'small' ? website(prizeOf({ hand }).site).name : BOSSES[who].name

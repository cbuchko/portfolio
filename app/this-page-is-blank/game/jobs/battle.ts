import type { Game } from '../engine'
import { between, chance, newId, pick, shuffle } from '../random'
import { BOSSES, HINTS, TABLE } from '../story'
import type { Card, Foe, Match, Played, Round } from '../types'
import { EVERY_KIND, KITCHEN, rank, trumps, website, WEBSITES, type Kind } from '../websites'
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
const REST = [40, 65] as const
/** Seconds one of them hangs about before somebody else has a go. */
const STAYS = 240
/** What each win's worth, once there's somewhere to put the cup. */
export const CUP = 0.02

// ————————————————————————————————————————————————— who there is

const at = (name: string) => WEBSITES.findIndex((one) => one.name === name)
const one = (name: string, level = 1): Played => ({ site: at(name), level })
const two = (a: string, b: string, level = 1): Played => ({ site: at(a), with: at(b), level })

export type Boss = {
  id: string
  /** What there is for beating them, besides the website. */
  gets: string
  /** The last one's the one they're known for, and the one that's being played for. */
  hand: Played[]
  /** What has to be ours first. */
  needs: string[]
}
/**
 * The best there is at each kind. Each of them's got one in there that beats whatever beats the rest,
 * so there's always something to work out. Then there's her, and then the three biggest websites in the world. */
export const HEADS: Boss[] = [
  {
    id: 'pictures',
    gets: 'Your Pictures bring ×1.5',
    needs: [],
    hand: [one('Old Tom’s Kites'), one('Nadia’s Lost Gloves'), one('The Moon, Nightly')],
  },
  {
    id: 'news',
    gets: 'Your News brings ×1.5',
    needs: ['pictures'],
    hand: [one('Weather by Colin'), one('Dennis’s Hats'), one('The Vostrania Evening Post')],
  },
  {
    id: 'town',
    gets: 'Your Town brings ×1.5',
    needs: ['news'],
    hand: [one('Allotment Answers'), one('Clouds I Have Seen', 2), one('The Town Hall', 2)],
  },
  {
    id: 'shops',
    gets: 'Your Shops bring ×1.5',
    needs: ['town'],
    hand: [one('Second-hand Spoons', 2), one('Weather by Colin', 2), one('Half Price Sofas', 2)],
  },
]
export const NAN: Boss = {
  id: 'nan',
  gets: 'All visits ×3',
  needs: ['table'],
  hand: [
    one('Priya’s Sunday Bakes', 2),
    two('Dock Street Noticeboard', 'The Little Brindle Duck Society'),
    { site: KITCHEN, level: 1 },
  ],
}
export const GIANTS: Boss[] = [
  {
    id: 'weddings',
    gets: 'All your websites bring ×1.5',
    needs: ['league'],
    hand: [
      one('Half Price Sofas', 3),
      two('Clouds I Have Seen', 'Priya’s Sunday Bakes', 2),
      one('Everybody’s Weddings', 3),
    ],
  },
  {
    id: 'today',
    gets: 'All your websites bring ×1.5',
    needs: ['league', 'weddings'],
    hand: [
      two('Harbour Times', 'Duck Crossing Times', 3),
      two('The Vostrania Evening Post', 'Weather by Colin', 3),
      one('What Happened Today', 4),
    ],
  },
  {
    id: 'everything',
    gets: 'All your websites bring ×1.5',
    needs: ['league', 'today'],
    hand: [
      two('The Town Hall', 'The Moon, Nightly', 4),
      two('Half Price Sofas', 'Allotment Answers', 4),
      one('The Shop With Everything', 5),
    ],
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

/** How good they all are by now, commonest first. They get better the more of them there've been. */
const DRAWS: number[][] = [
  [0, 0, 0, 1],
  [0, 0, 1, 1],
  [0, 1, 1, 2],
  [1, 2, 2, 2],
  [2, 2, 3, 3],
]
const site = (kind: Kind, rarity: number, not: number[]) => {
  const all = WEBSITES.flatMap((other, index) =>
    other.kind === kind && index !== KITCHEN && !not.includes(index) ? [index] : []
  )
  const same = all.filter((index) => rank(index) === rarity)
  return pick(same.length ? same : all.filter((index) => rank(index) <= rarity))
}
/** How good our best few are, so that whoever turns up has got something to turn up with. */
const ourBest = (game: Game) => {
  const best = [...game.state.rivals.cards]
    .sort((a, b) => rivals.power(b) - rivals.power(a))
    .slice(0, 4)
  const mean = (of: (one: Card) => number) =>
    best.reduce((sum, one) => sum + of(one), 0) / Math.max(1, best.length)
  return { grade: mean(rivals.grade), level: mean(({ level }) => level) }
}
const made = (game: Game): Foe => {
  const { rivals: all } = game.state
  // Whoever took something off us is the first to want another go.
  const [lost] = all.taken
  const league = game.has('league')
  const best = ourBest(game)
  // The first few are easy, so there's time to find out how it goes.
  const most = Math.floor(all.wins / 2)
  const tier = Math.min(DRAWS.length - 1, most, Math.ceil(best.grade * 1.4) + (league ? 1 : 0))
  // They're a bit ahead of ours, so it can't be won by only ever playing whatever's rarest.
  const level = Math.max(1, Math.min(rivals.TOP + 1, most, Math.ceil(best.level) + 1))
  const kinds = shuffle(EVERY_KIND)
  const used: number[] = lost ? [lost.site, lost.with ?? lost.site] : []
  const hand: Played[] = kinds.slice(0, BEST_OF).map((kind, index) => {
    const main = index === BEST_OF - 1
    const draws = DRAWS[tier]
    const index_ = site(kind, main ? Math.max(1, ...draws.slice(0, 3)) : pick(draws), used)
    used.push(index_)
    if (!main && tier > 1 && chance(0.35)) {
      const other = site(kinds[(index + 1) % kinds.length], pick(DRAWS[tier - 1]), used)
      used.push(other)
      return { site: index_, with: other, level }
    }
    return { site: index_, level }
  })
  if (lost) hand[BEST_OF - 1] = lost
  return { id: newId(), hand, stays: STAYS, back: !!lost }
}

// ————————————————————————————————————————————————— what's put up

/** Any of ours that they'd call fair, worst first. */
export const fair = (game: Game, prize: Played) => {
  const all = [...game.state.rivals.cards].sort((a, b) => rivals.power(a) - rivals.power(b))
  const some = all.filter((card) => rivals.grade(card) >= rivals.grade(prize) - 1)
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
    // She won't hear of it.
    stake: who === 'nan' ? null : fair(game, hand[hand.length - 1])[0].id,
    stage: 'ready',
    plays: 0,
    leans: 0,
    honest: honest + (game.has('hearing') ? HEARS : 0) + tries * LEARNS,
    seen: false,
    peeks: game.has('peek') ? 1 : 0,
    agains: game.has('again') ? 1 : 0,
    rounds: [],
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
    .sort((a, b) => b.wins - a.wins || rivals.power(b.card) - rivals.power(a.card))
}

/** Who'd win, and why. Whichever's worth more when neither beats the other, and ours if it's dead even. */
export const outcome = (
  mine: Pick<Card, 'site' | 'with' | 'level'>,
  theirs: Played
): { won: 0 | 1; why: Round['why'] } => {
  const [we, they] = [trumps(mine, theirs), trumps(theirs, mine)]
  if (we !== they) return { won: we ? 1 : 0, why: 'kind' }
  const [a, b] = [rivals.grade(mine), rivals.grade(theirs)]
  if (a !== b) return { won: a > b ? 1 : 0, why: 'rarity' }
  if (mine.level !== theirs.level) return { won: mine.level > theirs.level ? 1 : 0, why: 'level' }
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
  change(game, { stage: 'over', got: rivals.take(game, prize) })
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
    const { site: which, with: other, level, by } = gone
    all.cards = all.cards.filter((card) => card !== gone)
    all.taken = [...all.taken, { site: which, with: other, level, by }]
  }
  if (who === 'small' || gone) {
    all.foe = null
    all.nextFoe = REST[0] / 2
  }
  change(game, { stage: 'over', lost: gone ?? null })
  game.hint('lost', gone ? HINTS.lost : HINTS.nan)
  game.work()
  game.emit({ type: 'match', what: 'lost', boss: who !== 'small' })
}

export const close = (game: Game) => {
  const { rivals: all } = game.state
  if (all.match?.stage !== 'over') return
  const id = all.match.got?.card
  all.match = null
  // Anything nobody's decided about gets run, if there's room.
  if (id && rivals.live(game).length < rivals.room(game)) rivals.run(game, id)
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
  if (all.nextFoe <= 0) all.foe = made(game)
}

/** What they'd call each other, in as few words as will do. */
export const nameOf = ({ who, hand }: Pick<Match, 'who' | 'hand'>) =>
  who === 'small' ? website(prizeOf({ hand }).site).name : BOSSES[who].name

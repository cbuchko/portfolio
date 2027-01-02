import type { Game } from './engine'
import * as town from './jobs/town'
import type { Purse } from './types'
import { isBig, UPGRADE, UPGRADES, type Upgrade } from './upgrades'

/**
 * Keeps the list full. There's always something nearly paid for, something to wait for, and something
 * big, on every tab and for everything there is to pay with. Whenever one of them's bought, the next
 * one along steps up, and what it costs is whatever fills the gap that left.
 *
 * Everything's priced in seconds of what's coming in, so there's nobody it can go wrong for: not
 * somebody who's a long way behind, or somebody with a machine doing their clicking.
 */

/** Seconds of what's coming in, from something small to something worth saving for. */
const STEPS: Record<Exclude<Purse, 'mine'>, number[]> = {
  visits: [15, 32, 60, 100],
  cash: [30, 75, 150],
  votes: [28, 65, 110],
  crops: [60, 120],
}
/** It all goes quicker to begin with, while there isn't much to look at in between. */
const EARLY = { least: 0.3, until: 12 }
/** Anything with another one after it gets dearer by itself, so it never starts off as the big one. */
const AGAIN = 45
/** What there's always another one of. The first is a treat, and there's a lot of them to come. */
const MORE = 45
const WINNERS = 26
/** What the first of them brings, next to everything that's there already. */
const BRINGS = 0.04
/** The way on is never what takes the longest. */
const LEADS = 40
/** The big ones are worth looking forward to for a bit longer. */
const BIG = 90
/** What's this many seconds off is loose change, so it doesn't count as something to save for. */
const LOOSE = 7
/** However many of those there are, there's only so much anybody wants to read. */
const MOST = 6
/**
 * Seconds between one thing turning up and the next, going by how many there are to choose from. A
 * short list fills up again straight away, and a full one takes its time.
 */
const APART = [0, 2, 6, 12, 18]
/** And how long it can go with nothing new before the way on turns up regardless. */
const STUCK = 40
/** When there's only this much left to buy, it's time there was something new. */
const SHORT = 3
/** How much of its turn each part of the game always gets at being the new one, before there's another. */
const TURN = 0.6
/** Minutes it takes to save up for one, so it turns up this much before it's meant to be bought. */
const SAVES = 0.7
const BIG_SAVES = 1.4
/** How many of one thing there are before the next one turns up. It's more, the further along it is. */
const enough = ({ tab, at }: Upgrade) => (tab === 'world' ? 14 : 8 + (at * at) / 28)
/** Everybody presses it about this often. */
const PRESSES = 3
/**
 * Whatever turns up before it was meant to takes this many seconds longer to save up for, for every
 * minute it's early by, up to this many. So somebody who's racing ahead has something left for later.
 */
const EARLIER = { each: 25, most: 200 }
/**
 * Nothing's ever further off than this many seconds when it turns up, whatever else is going on. It's
 * a good deal less to begin with, when everything's going up too fast to go by.
 */
const FARTHEST = 300
/**
 * And it's in less of a hurry to turn up, by this much more for every minute it's early by. It's only
 * ever once there's something else to choose from.
 */
const LINGERS = 0.25
/** It's at least this much of what they've saved up, so a big pile of it's worth having but doesn't buy the lot. */
const BITE = 0.3
/**
 * What's a good while early is kept for later, so long as there's this many other things to choose from
 * wherever they look. When there isn't, it's let out one at a time, with this many seconds in between.
 * That's what stops one busy stretch from using up everything after it.
 */
const KEEPS = { minutes: 2, choices: 4, apart: 30 }
/** How many minutes early there can be another thing to keep buying. */
const SOONER = 3
/** Things that are coming in quicker all the time are paid for quicker too, so that's allowed for. */
const QUICKENS = { over: 75, most: 4 }
/** Pressing it moves things along too. It's this many presses to the minute. */
const MINUTE = 900

export const leads = ({ main, opens }: Upgrade) => !!main || !!opens
/** The first few minutes are the same for everybody. */
export const fixed = ({ purse, at }: Upgrade) => purse === 'mine' || at < 1.5
/** Every part of the game, in the order they come. */
const WAYS = UPGRADES.filter(leads).sort((a, b) => a.at - b.at)
/** Crops to the second, give or take. What anybody's hired for never changes, so it's only for spacing. */
const GROWN = 0.05
/** How much of what's come in on top of the usual goes into prices, and seconds it's evened out over. */
const ALLOWS = 0.6
const EVENS_OUT = 90
const isMore = ({ brings, votes }: Upgrade) => !!brings || !!votes

/** Everything on one tab that's paid for the same way. Each of these is kept full by itself. */
type Lane = {
  key: string
  purse: Exclude<Purse, 'mine'>
  all: Upgrade[]
  since: number
  was?: number
  growing: number
}
const lanes = (): Lane[] => {
  const kept = new Map<string, Lane>()
  for (const one of [...UPGRADES].sort((a, b) => a.at - b.at)) {
    if (fixed(one) || one.purse === 'mine') continue
    const key = `${one.tab}/${one.purse}`
    if (!kept.has(key)) kept.set(key, { key, purse: one.purse, all: [], since: 60, growing: 0 })
    kept.get(key)!.all.push(one)
  }
  return [...kept.values()]
}

export class Flow {
  private lanes = lanes()
  /** The next part of the game, and how far along they were when it was the next one. */
  private way: Upgrade | undefined
  private from = 0
  private wait = 0
  /** Seconds since anything that was being kept for later was let out. */
  private let = 0
  /** What's really been coming in a second, evened out, and what there'd been altogether by then. */
  private came = 0
  private counted = -1

  constructor(private game: Game) {}

  /** What's coming in a second. It never counts on anybody pressing very fast. */
  coming(purse: Lane['purse']) {
    const { game } = this
    if (purse === 'votes') return town.votesComing(game)
    if (purse === 'crops') return GROWN
    // A lucky spell's over in a minute, so nothing's priced as if it'll last.
    if (purse === 'visits') {
      const usual = (game.rates.perSecond + game.rates.perClick * PRESSES) / game.lucky()
      // Everything he eats brings a lot more than that. Some of it's allowed for, and some's a treat.
      return usual * Math.max(1, this.came / usual) ** ALLOWS
    }
    const { takings } = game.state.rivals
    // There's nothing to go by when they've only just started, so it's a pop-up every so often.
    return Math.max(takings, game.takes(), game.cash() / 8)
  }

  /** How many minutes in they are, or as good as. */
  private along() {
    const { playedFor, clicks } = this.game.state
    return playedFor / 60 + clicks / MINUTE
  }

  /** How many more seconds something takes, for turning up before it was meant to. */
  private early({ at }: Upgrade) {
    return Math.min(EARLIER.most, Math.max(0, at - this.along()) * EARLIER.each)
  }

  /** How many different things there are to buy, wherever they are, not counting what there's more of. */
  private choices() {
    const { game } = this
    return UPGRADES.filter(
      (one) => !isMore(one) && one.id in game.state.asked && !game.owns(one.id) && game.seen(one)
    ).length
  }

  /** How fast it's going up, as a part of itself a second. */
  private quickens(lane: Lane, dt: number) {
    const now = Math.log(Math.max(1, this.coming(lane.purse)))
    const was = lane.was ?? now
    lane.was = was + (now - was) * Math.min(1, dt / QUICKENS.over)
    lane.growing = Math.max(0, now - was) / QUICKENS.over
  }

  tick(dt: number) {
    this.wait += dt
    if (this.wait < 0.5) return
    const passed = this.wait
    this.wait = 0
    this.let += passed
    const { game } = this
    const { lifetime } = game.state
    if (this.counted >= 0)
      this.came +=
        ((lifetime - this.counted) / passed - this.came) * Math.min(1, passed / EVENS_OUT)
    this.counted = lifetime
    if (!game.asked || (game.state.stage !== 'site' && game.state.stage !== 'world')) return
    const [way] = WAYS.filter(({ id }) => !game.has(id))
    if (way !== this.way) [this.way, this.from] = [way, this.along()]
    for (const lane of this.lanes) {
      lane.since += passed
      this.quickens(lane, passed)
      if (this.coming(lane.purse) > 0) this.fill(lane)
    }
  }

  private fill(lane: Lane) {
    const { game } = this
    const { asked } = game.state
    const rate = this.coming(lane.purse)
    const waits: number[] = []
    let open = 0
    let next: Upgrade | undefined
    for (const one of lane.all) {
      if (game.owns(one.id) || !game.seen(one)) continue
      if (one.id in asked) {
        if (isMore(one)) continue
        open += 1
        const seconds = asked[one.id] / rate
        if (seconds > LOOSE && !leads(one)) waits.push(seconds)
      } else if (leads(one)) {
        // There's always room for the way on, as soon as it's time for it.
        if (one === this.way && this.time(one, lane))
          return this.arrives(lane, one, isBig(one) ? BIG : LEADS)
      } else if (isMore(one)) {
        // These have their own place on the list, and turn up when there's plenty of the last one.
        if (this.due(one)) return this.arrives(lane, one, one.votes ? WINNERS : MORE)
      } else next ??= one
    }
    if (!next) return
    const ahead = Math.max(0, next.at - this.along())
    // The site's own list is the one they're looking at, so that's never left short.
    const short = lane.key === 'site/visits' && game.state.stage === 'site' && open < 3
    const kept = ahead > KEEPS.minutes && !short
    if (kept && (this.let < KEEPS.apart || (open > 0 && this.choices() >= KEEPS.choices))) return
    if (lane.since < (APART[open] ?? 0) * (short ? 1 : 1 + LINGERS * ahead)) return
    const steps = STEPS[lane.purse]
    if (waits.length >= steps.length || open >= MOST) return
    if (kept) this.let = 0
    const seconds = gap(steps, waits)
    this.arrives(lane, next, next.grows ? Math.min(seconds, AGAIN) : seconds)
  }

  /**
   * Whether it's time for the next part of the game. That's when it was always meant to be, so long as
   * they've had a while with the last one, or a bit sooner if they're running out of things to buy.
   */
  private time(one: Upgrade, lane: Lane) {
    const last = WAYS[WAYS.indexOf(one) - 1]
    const had = this.along() - this.from
    if (
      had >= (one.at - (last?.at ?? 0)) * TURN &&
      this.along() >= one.at - (isBig(one) ? BIG_SAVES : SAVES)
    )
      return true
    if (last?.tab === 'world') return this.choices() < 1 && lane.since > STUCK
    const site = this.lanes.find(({ key }) => key === 'site/visits')!
    const rest = site.all.filter(
      (other) =>
        !leads(other) && !isMore(other) && this.game.seen(other) && !this.game.owns(other.id)
    )
    const before = rest.some((other) => other.at < one.at && !this.game.priced(other))
    return !before && rest.length <= SHORT
  }

  /** Whether they've had enough of the thing before it. The first of them's always there. */
  private due(one: Upgrade) {
    if (one.votes) return true
    if (one.at - this.along() > SOONER) return false
    return (one.needs ?? []).some((id) => !UPGRADE[id].grows || this.game.count(id) >= enough(one))
  }

  /** Puts it on the list, for so many seconds of whatever it's paid for in. */
  private arrives(lane: Lane, one: Upgrade, seconds: number) {
    const { asked } = this.game.state
    if (one.food) {
      asked[one.id] = one.food[1]
      lane.since = 0
      return this.game.relist()
    }
    const early = Math.min(1, EARLY.least + ((1 - EARLY.least) * one.at) / EARLY.until)
    // Two of the same size shouldn't cost the same, or there's nothing to choose between.
    const time =
      early * (seconds * (0.88 + 0.24 * ((one.at * 7.37) % 1)) + (leads(one) ? 0 : this.early(one)))
    const up = Math.min(QUICKENS.most, lane.growing * time)
    const allows = up > 0.01 ? (Math.exp(up) - 1) / up : 1
    const price =
      this.coming(lane.purse) * (leads(one) ? time : Math.min(FARTHEST * early ** 2, time * allows))
    asked[one.id] = leads(one) ? price : Math.max(price, this.game.purse(one) * BITE)
    if (one.brings) this.game.size(one.id, BRINGS)
    lane.since = 0
    this.game.relist()
  }
}

/** Whichever size there's least like it on the list already. If it's a tie, it's the smaller one. */
const gap = (steps: number[], waits: number[]) => {
  let best = steps[0]
  let most = -1
  for (const step of steps) {
    const near = Math.min(9, ...waits.map((wait) => Math.abs(Math.log(wait / step))))
    if (near > most + 1e-6) [best, most] = [step, near]
  }
  return best
}

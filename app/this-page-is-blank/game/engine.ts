import { ASKING, ASKS_AT, BEATS, CAUSES, FRIEND_LINES, HINTS, MUSINGS, SIGN, WAKING } from './story'
import type {
  Aside,
  Care,
  GameEvent,
  GameState,
  Job,
  Line,
  Mood,
  Stage,
  Tab,
  Who,
  Purse,
} from './types'
import {
  LOOKS,
  baseCost,
  isBig,
  MINE_MORE,
  MORE,
  OUT,
  UPGRADE,
  UPGRADES,
  type Upgrade,
} from './upgrades'
import * as ads from './jobs/ads'
import * as blog from './jobs/blog'
import * as queue from './jobs/queue'
import * as boss from './jobs/boss'
import * as bugs from './jobs/bugs'
import { UNDOING } from './fight'
import { fixed, Flow } from './flow'
import * as eating from './jobs/eating'
import * as farm from './jobs/farm'
import * as friends from './jobs/friends'
import * as rivals from './jobs/rivals'
import * as shop from './jobs/shop'
import * as sponsors from './jobs/sponsors'
import * as battle from './jobs/battle'
import * as town from './jobs/town'
import * as world from './jobs/world'
import { between, chance, idsFrom, newId, pick } from './random'
import type { Power } from './websites'

export const SAVE_VERSION = 9

/** Owning this many of something doubles it, and so does every fifty after the last. */
const MILESTONES = [10, 25, 50, 100]
export const milestones = (count: number) =>
  MILESTONES.filter((mark) => count >= mark).length + Math.max(0, Math.floor((count - 100) / 50))
export const nextMilestone = (count: number) =>
  MILESTONES.find((mark) => count < mark) ?? (Math.floor(count / 50) + 1) * 50
/** And the one before that, so that how far along it is can be drawn. */
export const lastMilestone = (count: number) =>
  count < 100 ? (MILESTONES.findLast((mark) => count >= mark) ?? 0) : Math.floor(count / 50) * 50

const PURSES: Purse[] = ['visits', 'cash', 'crops', 'votes', 'mine']
/** Seconds it takes him to get the question out. */
const ASKS_FOR = 1.4
/** How much of what's theirs is on offer at the same time. */
const MOST_MINE = 3
/** What's next to keep buying is a mystery until they've had this much of what it costs. */
const KNOWN_FROM = 0.35
/** Having this many of anything is close enough to doubling to hear about it. */
const NEARLY = 6
/** What the button is worth when it's as warm as it goes. */
const HOTTEST = 3
const HOTTER = 5
const WARMS = 0.05
const COOLS = 0.22
/** Seconds since the last press that still count as pressing it. */
const STILL = 2
/** How much of what a click's worth in visits comes in as cash too, for whoever's got Ruth's clouds. */
const PENNIES = 0.35
/** Seconds of visits for every second of cash that's spent, with Mr. Finch's buttons. */
const CHANGE = 0.5
/** How much of each one that came free is left out of what the next one costs. */
const UNPAID = 0.25
/** What a full streak does for cash, with Old Tom's kites. */
const KITES = 0.25
const CONFETTI = { odds: 0.05, times: 15 }
/** What every tenth press is worth, and what it's worth with rockets in it. */
export const TENTH = 10
const TENTHS = { times: 5, rockets: 10 }
/** What the counter on the button adds for every press it's counted, and the most it can. */
const COUNTS = { each: 1 / 4000, most: 0.5 }
/** Seconds between thoughts. */
const MUSES = [26, 44] as const
const ASIDES = [24, 46] as const
const ASIDE_STAYS = 7
const LOG = 60
const AWAY_MOST = 8 * 3600

export const freshState = (): GameState => ({
  version: SAVE_VERSION,
  startedAt: Date.now(),
  playedFor: 0,
  finishedIn: 0,
  savedAt: Date.now(),
  visits: 0,
  lifetime: 0,
  money: 0,
  earned: 0,
  votes: 0,
  mine: 0,
  mineEver: 0,
  clicks: 0,
  stage: 'site',
  looks: {},
  done: {},
  owned: {},
  first: {},
  gifts: 0,
  line: { id: 0, text: '' },
  lineAge: 99,
  queue: [],
  log: [],
  asides: [],
  said: {},
  nextMusing: 20,
  nextAside: 15,
  noticed: {},
  heat: 0,
  frenzy: 0,
  wants: { line: [], breath: 0 },
  blog: {
    ideas: [0, 1, 2],
    topic: null,
    made: 3,
    hot: null,
    asked: -1,
    shown: -1,
    out: false,
    waits: 0,
    typed: 0,
    flowing: false,
    pause: 0,
    choosing: false,
    last: null,
    rest: 0,
    posts: [],
    trust: 0.8,
    chosen: 0,
  },
  bugs: { list: [], next: 6, nextLucky: 5, fixed: 0 },
  ads: { list: [], next: 1.5, closed: 0, missed: 0 },
  sponsors: { call: null, next: 2, signed: [], retainer: 0, lost: 0 },
  shop: { products: {}, sold: 0 },
  farm: {
    beds: Array(12).fill(null),
    seed: 'radish',
    barn: {},
    making: {},
    eaten: {},
    free: 0,
    jam: false,
    fed: 0,
    rate: 0,
    picked: 0,
    sold: 0,
  },
  rivals: {
    cards: [],
    boxes: 0,
    free: 0,
    nextBox: 0,
    told: 0,
    past: [],
    noted: null,
    again: 0,
    dry: { epic: 0, legendary: 0 },
    base: 0,
    showing: null,
    foe: null,
    nextFoe: 0,
    match: null,
    wins: 0,
    losses: 0,
    beaten: {},
    tries: {},
    taken: [],
    takings: 0,
  },
  friends: {},
  auto: false,
  books: false,
  world: {
    speech: null,
    nextSpeech: 2,
    speeches: 0,
    unrest: 0,
    causes: {},
    sorry: 0,
    protest: null,
    nextProtest: 6,
    listened: 0,
    crushed: 0,
  },
  town: { lots: [], next: 0, listed: 0, sold: 0 },
  extra: {},
  asked: {},
  brings: {},
  stuck: {},
  planet: boss.fresh(),
})

/** The camera's come this far back, and the page is under two thirds of the size it was. */
const FAR = 0.22

export type Rates = { perSecond: number; perClick: number }
export type Gain = Rates

/** What everything that's been bought comes to. It only changes when something's bought. */
type Worth = {
  click: number
  clickTimes: number
  clickShare: number
  times: number
  base: number
  /** What each kind of thing brings in of it. */
  each: Record<string, number>
  paid: Partial<Record<Job, number>>
  strip: boolean
  undone: number
}

/** The ones that change how it looks, kept apart so nobody has to go through all the rest. */
const SETS = UPGRADES.filter(({ sets }) => sets)
const ZOOMS = UPGRADES.filter(({ zoom }) => zoom)
/** What has to be there already before anybody's sold a better one. */
const BETTERS = new Map(UPGRADES.map((one) => [one, Object.keys({ ...one.boosts, ...one.per })]))
const GREEDY = [
  'headlines',
  'nights',
  'strip',
  'lucky',
  'dark',
  'fullscreen',
  'rivals',
  'lighting',
  'credits',
  'closeup',
  'sequence',
  'screen',
  'mayor',
  'treasury',
  'techco',
  'island',
  'selloff',
  'overseas',
  'oil',
  'president',
  'compulsory',
  'forest',
  'drones',
  'neighbours',
  'election',
  'crown',
]

/**
 * The whole game, with nothing in it about how it looks. Lists are replaced rather than changed, so
 * whoever draws them can tell by looking.
 */
export class Game {
  state: GameState
  rates: Rates = { perSecond: 0, perClick: 1 }
  /** An earlier moment being looked at again, while it's all being undone. -1 is not at all. */
  visiting = -1
  private passing = -1
  /** How many people have still been, once they've started leaving again. -1 is all of them. */
  visitors = -1
  private listeners = new Set<(event: GameEvent) => void>()

  private flow = new Flow(this)

  constructor(state: GameState = freshState()) {
    this.state = state
    for (const list of [
      state.blog.posts,
      state.bugs.list,
      state.ads.list,
      state.asides,
      state.rivals.cards,
      [state.line, ...state.queue],
      state.farm.beds.filter((one) => one !== null),
      [state.sponsors.call, state.world.speech, state.world.protest, state.planet.attack].filter(
        (one) => one !== null
      ),
    ])
      for (const { id } of list) idsFrom(id)
    this.work()
  }

  on(listener: (event: GameEvent) => void) {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  emit(event: GameEvent) {
    for (const listener of this.listeners) listener(event)
  }

  has(id: string) {
    return id in this.state.done
  }

  count(id: string) {
    return this.state.owned[id] ?? 0
  }

  owns(id: string) {
    return this.has(id) || this.count(id) > 0
  }

  // ————————————————————————————————————————————————— what everything is worth

  /** Works out what everything brings in, from the start. For whenever something has changed. */
  work() {
    const { done, owned, looks, gifts, rivals: sites } = this.state
    this.worked = {
      done,
      owned,
      looks,
      gifts,
      cards: sites.cards,
    }
    this.powers = rivals.powers(sites.cards)
    this.all = this.value(done, owned)
    this.tried.clear()
    this.shelves = shop.shelves(this)
    this.keepUp()
  }

  shelves!: shop.Shelves
  private all!: Worth
  /** What it was all worked out from. */
  private worked!: Pick<GameState, 'done' | 'owned' | 'looks' | 'gifts'> &
    Pick<GameState['rivals'], 'cards'>
  private powers!: Set<Power>
  /** What it'd all come to with one more of something, until something changes. */
  private tried = new Map<Upgrade, { many: number; worth: Worth }>()
  /** Everything that's always moving, and so has to be looked at every time. */
  private now = { times: 1, posts: 0, signed: 0, luck: 1, cash: 0 }

  /** Only the part of it that moves by itself. The rest's still what it was. */
  private keepUp() {
    const s = this.state
    const { worked } = this
    if (
      worked.done !== s.done ||
      worked.owned !== s.owned ||
      worked.looks !== s.looks ||
      worked.gifts !== s.gifts ||
      worked.cards !== s.rivals.cards
    )
      return this.work()
    let broken = 0
    for (const { lucky } of s.bugs.list) if (!lucky) broken += 1
    const { now } = this
    now.luck = this.lucky()
    now.posts = blog.believed(this)
    now.signed = s.sponsors.signed.length
    now.times =
      friends.cheers(this) *
      (broken ? bugs.leaves(this) ** broken : 1) *
      now.luck *
      (this.power('post') ? 1 + rivals.told(this) : 1) *
      (1 - world.UNREST_COSTS * s.world.unrest)
    const { all } = this
    const perSecond = all.base * this.times(all)
    this.rates.perSecond = perSecond
    this.rates.perClick = this.perClick(all, perSecond)
    now.cash = this.pricing(now.luck)
  }

  private pricing(luck: number) {
    return 1.6 * (this.rates.perSecond / luck + 5) ** 0.17
  }

  private times({ times, paid, strip, undone }: Worth) {
    const { now } = this
    return (
      times *
      now.times *
      (1 + now.posts * (paid.blog ?? 1)) *
      (strip ? 1 + 0.03 * now.signed : 1) *
      (1 - undone / UNDOING.length)
    )
  }

  private perClick({ click, clickTimes, clickShare }: Worth, perSecond: number) {
    return clickTimes * this.counted() * (click * this.now.luck + clickShare * perSecond)
  }

  /** How much more it's worth for having been pressed so often. */
  counted() {
    if (!this.has('odometer')) return 1
    return 1 + Math.min(COUNTS.most, this.state.clicks * COUNTS.each)
  }

  private value(done: Record<string, number>, owned: Record<string, number>): Worth {
    const s = this.state
    let click = 1
    let clickTimes = 1
    let clickShare = 0
    let times = 1
    let base = 0
    const boosts: Record<string, number> = {}
    // Each of these is worth what it says by itself, however many others count the same thing.
    const per: [id: string, by: number][] = []
    const paid: Partial<Record<Job, number>> = {}
    const add = (one: Partial<Upgrade>) => {
      click += one.click ?? 0
      clickTimes *= one.clickTimes ?? 1
      clickShare += one.clickShare ?? 0
      times *= one.times ?? 1
      base += one.steady ?? 0
      for (const other in one.boosts) boosts[other] = (boosts[other] ?? 1) * one.boosts[other]
      for (const other in one.per) per.push([other, one.per[other]])
      for (const job in one.pays) {
        const name = job as Job
        paid[name] = (paid[name] ?? 1) * one.pays[name]!
      }
    }
    for (const id in done) {
      const one = UPGRADE[id]
      if (!one) continue
      add(one)
      if (one.picks) add(LOOKS[one.picks][s.looks[one.picks] ?? 0])
    }
    if ('island' in done)
      for (const job of ['ads', 'sponsors', 'shop'] as const) paid[job] = (paid[job] ?? 1) * 2
    const helped = friends.adds(this, paid, boosts, per)
    times *= helped.times
    clickTimes *= helped.clicks
    if (friends.perk(this, 'tricks')) clickShare += 0.005

    // Every duck's a photo and a sticker as well, for whoever's looking after the crossing.
    const ducks = this.powers.has('ducks') ? (owned.duck ?? 0) : 0
    const besides = (id: string) =>
      (id === 'photo' ? s.gifts : 0) + (id === 'photo' || id === 'sticker' ? ducks : 0)
    const each: Record<string, number> = {}
    for (const id in owned) {
      const { each: lifts, clickShare: lights = 0 } = UPGRADE[id]
      const brings = this.brings(id)
      clickShare += lights * owned[id]
      if (lifts) times *= lifts ** owned[id]
      if (!brings) continue
      const many = owned[id] + besides(id)
      each[id] = many * brings * 2 ** milestones(many) * (boosts[id] ?? 1)
      base += each[id]
    }
    for (const [id, by] of per) times *= 1 + by * ((owned[id] ?? 0) + besides(id))
    return {
      click,
      clickTimes,
      clickShare,
      times,
      base,
      each,
      paid,
      strip: 'strip' in done,
      undone: this.undone(done),
    }
  }

  /** What one of something brings in a second, before anything multiplies it. */
  private brings(id: string) {
    return this.state.brings[id] ?? UPGRADE[id].brings ?? 0
  }

  /** Settles that, the first time it comes up, as a part of what's coming in already. */
  size(id: string, part: number) {
    this.state.brings[id] = Math.max(1, this.all.base * part)
    this.tried.clear()
  }

  /** What everything that wins votes is multiplied by. */
  winning() {
    return this.pays('votes') * (this.has('lunch') ? 2 : 1)
  }

  /** Votes a second that one more, or however many there are, would win. */
  votes(id: string, many = this.count(id)) {
    const { votes = 0 } = UPGRADE[id]
    return many * votes * 2 ** milestones(many) * this.winning()
  }

  pays(job: Job) {
    return this.all.paid[job] ?? 1
  }

  /** What money there is about. The busier the site, the more anybody will pay for a piece of it. */
  cash() {
    const { now } = this
    return this.lucky() === now.luck ? now.cash : this.pricing(this.lucky())
  }

  /** What everything's multiplied by, for as long as a lucky spell lasts. */
  lucky() {
    return this.state.frenzy > 0 ? bugs.luck(this) : 1
  }

  /** Cash a second, from everything that pays by the second. */
  takes() {
    if (this.state.stage !== 'site' && this.state.stage !== 'world') return 0
    return shop.takes(this) + this.steady()
  }

  /** All the cash that's really coming in, evened out, so nothing's priced off one good moment. */
  takings() {
    return Math.max(this.state.rivals.takings, this.takes() * 0.5)
  }

  private retainers() {
    return sponsors.retainer(this, this.state.sponsors.retainer)
  }

  /** Everything that pays by the second and isn't a mug. */
  private steady() {
    const base = shop.takes(this) + this.retainers()
    const drilled = town.wells(this, base)
    return this.retainers() + drilled + town.taxes(this, base + drilled)
  }

  /** What the treasury brings in a second. */
  taxed() {
    const base = shop.takes(this) + this.retainers()
    return town.taxes(this, base + town.wells(this, base))
  }

  /** What one more well or one more tax would make, or however many. */
  makes(id: string, many: number) {
    const base = shop.takes(this) + this.retainers()
    const now = this.count(id)
    if (id === 'well') return town.wells(this, base, now + many) - town.wells(this, base)
    const all = base + town.wells(this, base)
    return town.taxes(this, all, now + many) - town.taxes(this, all)
  }

  /** What one more of something would do, so that it can be weighed against the rest. */
  /** Visits a click for somebody who gets this much of every second with each one. */
  clicksFrom(share: number) {
    return this.all.clickTimes * this.counted() * share * this.rates.perSecond
  }
  gain(one: Upgrade, many = 1): Gain {
    if (one.purse === 'mine') return boss.gain(this, one, many)
    const { all, rates } = this
    const next = this.trying(one, many)
    const times = this.times(next)
    const perSecond = next.base * times
    const more = perSecond - rates.perSecond
    return {
      // Past a certain size the total can't show it at all, so go by the thing itself.
      perSecond:
        more > rates.perSecond * 1e-9
          ? more
          : (next.each[one.id] ?? 0) * times - (all.each[one.id] ?? 0) * this.times(all),
      perClick: this.perClick(next, perSecond) - rates.perClick,
    }
  }

  private trying(one: Upgrade, many: number) {
    const kept = this.tried.get(one)
    if (kept?.many === many) return kept.worth
    const { done, owned } = this.state
    const worth = one.grows
      ? this.value(done, { ...owned, [one.id]: this.count(one.id) + many })
      : this.value({ ...done, [one.id]: 0 }, owned)
    this.tried.set(one, { many, worth })
    return worth
  }

  /** What something done by hand is worth: so many seconds of visits, and so many clicks. */
  worth(job: Job, seconds: number, clicks: number) {
    const by = job === 'blog' ? 1 : this.pays(job)
    return (seconds * this.rates.perSecond + clicks * this.rates.perClick) * by
  }

  earn(from: string, amount: number) {
    if (amount <= 0) return
    this.state.visits += amount
    this.state.lifetime += amount
    if (from) this.emit({ type: 'gain', from, amount, purse: 'visits' })
  }

  bank(from: string, amount: number) {
    this.state.money += amount
    this.state.earned += amount
    if (from) this.emit({ type: 'gain', from, amount, purse: 'cash' })
  }

  /** Cash that's gone on something. */
  spend(amount: number) {
    const s = this.state
    s.money = Math.max(0, s.money - amount)
    if (amount <= 0 || !this.power('buttons')) return
    this.earn('', (amount / Math.max(1, this.takings())) * CHANGE * this.rates.perSecond)
  }

  /** Somebody's come back with something for the barn. */
  find() {
    if (!this.has('farm')) return
    const { id } = pick(farm.known(this))
    farm.keep(this, id, 1)
    this.emit({ type: 'found', crop: id })
  }

  /** Whether one of the websites that does this is running. */
  power(one: Power) {
    return this.powers.has(one)
  }

  /** What cash is multiplied by for as long as there's a streak on. */
  brisk() {
    return this.power('kites') ? 1 + (this.hotness() - 1) * KITES : 1
  }

  // ————————————————————————————————————————————————— what gets said

  /** Something Rummage says. What matters goes to the front, and nothing gets cut off. */
  say(text: string, mood?: Mood, soon = false, beat = false) {
    const s = this.state
    const line: Line = { id: newId(), text, mood, ...(beat && { beat }) }
    // The story's never dropped to make room for anything else.
    const told = s.queue.filter((one) => one.beat)
    const chat = s.queue.filter((one) => !one.beat)
    if (beat) s.queue = [...told, line, ...chat.slice(0, 1)]
    else if (soon) s.queue = [...told, line, ...chat.slice(0, 1)]
    else s.queue = [...told, ...chat.slice(-2), line]
  }

  private speak() {
    const s = this.state
    const [line, ...rest] = s.queue
    if (!line) return
    s.queue = rest
    s.line = line
    s.lineAge = 0
    s.log = [...s.log.slice(1 - LOG), { who: 'rummage', text: line.text }]
    s.nextMusing = between(...MUSES)
    this.emit({ type: 'said', beat: !!line.beat })
  }

  aside(who: Who, text: string) {
    const s = this.state
    const one: Aside = { id: newId(), who, text, age: 0 }
    s.asides = [...s.asides.slice(-1), one]
    s.log = [...s.log.slice(1 - LOG), { who, text }]
    s.nextAside = between(...ASIDES)
    this.emit({ type: 'aside' })
  }

  /** Something worth knowing, the first time it comes up. */
  hint(id: string, text: string, soon = false) {
    if (this.state.said[id]) return
    this.state.said[id] = true
    this.say(text, undefined, soon)
  }
  /** He was asking for something, and now he's got it, so there's no need to go on asking. */
  answered(text?: string) {
    const s = this.state
    if (s.line.text === text) s.lineAge = Math.max(s.lineAge, this.reads(s.line.text, true))
  }

  /** How long a line needs before the next one can have the box. */
  private reads(text: string, beat = false) {
    return beat ? Math.max(6, 2.5 + text.length / 17) : Math.max(2.6, 1.2 + text.length / 24)
  }

  /** Whether he's in the middle of something that everybody ought to hear. */
  telling() {
    const { line, lineAge, queue: next } = this.state
    return (!!line.beat && lineAge < this.reads(line.text, true)) || !!next[0]?.beat
  }

  private mood() {
    if (this.has('oil')) return 'smoke'
    if (this.has('screen')) return 'town'
    if (this.has('dark')) return 'gleaming'
    if (this.has('headlines')) return 'earning'
    if (this.has('ads')) return 'helping'
    if (this.has('answer') || this.count('answer')) return 'growing'
    return 'start'
  }

  private talk(dt: number) {
    const s = this.state
    s.lineAge += dt
    if (s.asides.length) {
      const stays = ({ age, text }: Aside) => age < Math.max(ASIDE_STAYS, this.reads(text) + 1)
      for (const one of s.asides) one.age += dt
      if (!s.asides.every(stays)) s.asides = s.asides.filter(stays)
    }
    // What matters doesn't wait for the end of a chat about spoons.
    // Neither does asking for help. By then they're only pressing it to hear what he wants.
    const asking = s.queue.at(-1)?.text === ASKING
    const done =
      s.queue[0]?.beat && !s.line.beat
        ? 0.5
        : this.reads(s.line.text, s.line.beat) * (asking ? 0.55 : 1)
    if (s.queue.length && s.lineAge > done) return this.speak()
    // Once he's king, everything he says is about whatever's happening.
    if (!this.asked || s.queue.length || s.stage === 'planet') return
    s.nextMusing -= dt
    if (s.nextMusing <= 0) {
      s.nextMusing = between(...MUSES)
      const left = MUSINGS[this.mood()].filter((text) => !s.said[text])
      if (left.length) {
        const text = left[0]
        s.said[text] = true
        this.say(text)
      }
    }
    if (this.telling()) return
    s.nextAside -= dt
    if (s.nextAside > 0) return
    s.nextAside = between(...ASIDES)
    const awake = friends.EVERYBODY.filter((who) => s.friends[who] && !s.friends[who].asleep)
    if (!awake.length) return
    const said = (who: Who) => {
      const lines = FRIEND_LINES[who]
      const from = this.has('techco') ? lines.world : lines.site
      return from.filter((text) => !s.said[text])
    }
    const talkers = awake.filter((who) => said(who).length)
    if (!talkers.length) return
    // Gus has something people need to hear, so he gets to go first.
    const who = this.has('papers') && talkers.includes('pigeon') ? 'pigeon' : pick(talkers)
    const [text] = said(who)
    s.said[text] = true
    this.aside(who, text)
  }

  // ————————————————————————————————————————————————— the list

  /** On a small screen, where there isn't room for as much at once. */
  small = false

  cost(one: Upgrade, many = 1) {
    const { grows } = one
    if (!grows) return this.asks(one)
    const paid = this.count(one.id) - (this.state.extra[one.id] ?? 0)
    const first = this.asks(one) * grows ** paid
    return many === 1 ? first : (first * (grows ** many - 1)) / (grows - 1)
  }

  private asks(one: Upgrade) {
    return this.state.asked[one.id] ?? (fixed(one) ? baseCost(one) : Infinity)
  }

  private listed: ReturnType<Game['makeList']> | null = null
  /** What's on offer. It's kept until something happens that could put something else on it. */
  private list() {
    const s = this.state
    const { listed } = this
    if (
      listed &&
      listed.done === s.done &&
      listed.owned === s.owned &&
      listed.awake === this.asked &&
      listed.stage === s.stage &&
      listed.phase === s.planet.phase &&
      listed.met === s.planet.met
    )
      return listed
    return (this.listed = this.makeList())
  }

  private makeList() {
    const s = this.state
    const { done, owned, stage } = s
    const seen = new Set(UPGRADES.filter((one) => this.offers(one)))
    return {
      done,
      owned,
      stage,
      awake: this.asked,
      phase: s.planet.phase,
      met: s.planet.met,
      seen,
      open: new Map<Tab, { once: Upgrade[]; again: Upgrade[] }>(),
      more: new Map<Tab, { owned: Upgrade[]; next?: Upgrade }>(),
    }
  }

  /** Something's just been given a price, so it can go on the list. */
  relist() {
    this.listed?.open.clear()
  }

  /** Whether he's asked us for any help yet. */
  get asked() {
    const { clicks, line, lineAge, queue: next } = this.state
    if (clicks < ASKS_AT || next.some(({ text }) => text === ASKING)) return false
    return line.text !== ASKING || lineAge > ASKS_FOR
  }

  purse({ purse, food }: Upgrade) {
    const s = this.state
    if (food) return s.farm.barn[food[0]] ?? 0
    return { visits: s.visits, cash: s.money, votes: s.votes, mine: s.mine, crops: 0 }[purse]
  }

  /** How many can be bought at once, and at least one so there's a price to show. */
  most(one: Upgrade) {
    if (!one.grows) return 1
    const first = this.cost(one)
    const many = Math.log(1 + (this.purse(one) * (one.grows - 1)) / first) / Math.log(one.grows)
    return Math.max(1, Math.floor(many + 1e-9))
  }

  canAfford(one: Upgrade, many = 1) {
    return this.purse(one) >= this.cost(one, many) * (1 - 1e-9)
  }

  seen(one: Upgrade) {
    return this.list().seen.has(one)
  }

  private offers(one: Upgrade) {
    const s = this.state
    if (one.purse === 'mine') return boss.seen(this, one)
    if (one.needs && !one.needs.every((id) => this.owns(id))) return false
    // Nobody wants to be sold a better one of something they haven't got.
    if (BETTERS.get(one)!.some((id) => !this.count(id))) return false
    if (one.tab === 'site' && !this.asked) return false
    return s.stage !== 'planet'
  }

  /** About how many seconds it'll be before there's enough for it, going by what's coming in now. */
  until(one: Upgrade) {
    if (one.purse === 'mine' || one.purse === 'crops') return Infinity
    return Math.max(0, this.cost(one) - this.purse(one)) / this.flow.coming(one.purse)
  }

  /** Whether it's got a price yet. Until it has, there's no saying what it'll be. */
  priced(one: Upgrade) {
    return fixed(one) || one.id in this.state.asked
  }

  /**
   * What's on a tab right now: what's new, then the things to keep doing. The first of anything is
   * always with what's new, because there's more that comes after it.
   */
  open(tab: Tab) {
    const list = this.list()
    let all = list.open.get(tab)
    if (!all) {
      all = { once: [], again: [] }
      for (const one of this.state.stage === 'ending' ? [] : list.seen) {
        if (one.tab !== tab || one.brings || one.clicks) continue
        // That one isn't in with the rest. It's what they're all for.
        if (one.id === 'everything') continue
        if (!this.priced(one) || this.has(one.id)) continue
        if (one.votes || this.count(one.id)) all.again.push(one)
        else all.once.push(one)
      }
      // They've got their hands full by then, so it's only ever the next few.
      if (tab === 'mine') all.once = all.once.sort((a, b) => a.at - b.at).slice(0, MOST_MINE)
      // The ones that change everything go at the top, and then it's cheapest first. There's no telling which of two is cheaper when they're paid for differently.
      all.once.sort(
        (a, b) =>
          +isBig(b) - +isBig(a) ||
          PURSES.indexOf(a.purse) - PURSES.indexOf(b.purse) ||
          this.cost(a) - this.cost(b)
      )
      list.open.set(tab, all)
    }
    return all
  }

  /**
   * What there's always another one of, newest first, and the next one to save up for. That one's
   * always there, but nobody knows what it is until they're nearly able to pay for it.
   */
  more(tab: Tab) {
    const kept = this.list().more
    const before = kept.get(tab)
    if (before) return before
    const all =
      tab === 'mine'
        ? MINE_MORE.filter((one) => this.count(one.id) || this.seen(one))
        : this.seenMore().filter((one) => one.tab === tab)
    const next = all.find((one) => !this.count(one.id))
    const more = { owned: all.filter((one) => this.count(one.id)).reverse(), next }
    kept.set(tab, more)
    return more
  }

  private seenMore() {
    if (this.state.stage !== 'site' && this.state.stage !== 'world') return []
    return MORE.filter((one) => this.count(one.id) || this.seen(one))
  }

  /** Whether they've come far enough to be told what the next one is. */
  known(one: Upgrade) {
    const ever = one.purse === 'mine' ? this.state.mineEver : this.state.lifetime
    return this.count(one.id) > 0 || ever >= this.asks(one) * KNOWN_FROM
  }

  tabs(): Tab[] {
    const tabs: Tab[] = ['site']
    if (this.has('ads')) tabs.push('shop')
    if (this.has('farm')) tabs.push('farm')
    if (this.has('help')) tabs.push('friends')
    if (this.has('rivals')) tabs.push('rivals')
    if (this.has('screen')) tabs.push('world')
    return tabs
  }

  /** Somebody's moved a sticker. It's kept as how far across and down the page it is. */
  stick(slot: number, x: number, y: number) {
    this.state.stuck = { ...this.state.stuck, [slot]: [x, y] }
  }

  /** Which one they picked, or -1 if they haven't been asked yet. */
  picked(id: string) {
    return this.shows(id) ? (this.state.looks[UPGRADE[id].picks!] ?? 0) : -1
  }

  /** They've had a look at it, so it isn't new any more. */
  notice(id: string) {
    const s = this.state
    if (!s.noticed[id]) s.noticed = { ...s.noticed, [id]: true }
  }

  /** How many more come with however many of something, for nothing. */
  besides(one: Upgrade, many: number, byHand = true) {
    if (!one.grows || one.upsets || one.purse === 'mine') return 0
    const pumpkins = byHand && one.brings ? this.state.farm.free : 0
    return (this.power('sofas') ? many : 0) + pumpkins
  }

  /** `look` is which colours, for the ones that ask. */
  buy(id: string, many = 1, look = 0, byHand = true) {
    const s = this.state
    const one = UPGRADE[id]
    if (!one || !this.priced(one) || !this.canAfford(one, many) || !this.seen(one)) return false
    if (!one.grows && this.has(id)) return false
    const lucky = one.purse !== 'mine' && this.power('everything') && chance(0.2)
    const cost = lucky ? 0 : this.cost(one, many)
    if (one.food) farm.keep(this, one.food[0], -cost)
    else if (one.purse === 'visits') s.visits = Math.max(0, s.visits - cost)
    else if (one.purse === 'cash') this.spend(cost)
    else if (one.purse === 'votes') s.votes = Math.max(0, s.votes - cost)
    else s.mine = Math.max(0, s.mine - cost)

    const before = this.count(id)
    const first = !one.grows || !before
    if (first) s.first[id] = s.playedFor
    if (one.grows) {
      const free = this.besides(one, many, byHand)
      const now = before + many + free
      if (free) s.extra = { ...s.extra, [id]: (s.extra[id] ?? 0) + free * UNPAID }
      if (byHand && one.brings) s.farm.free = 0
      s.owned = { ...s.owned, [id]: now }
      if ((one.brings || one.votes || one.clicks) && milestones(now) > milestones(before))
        this.emit({ type: 'milestone', id })
      else if (now >= NEARLY) this.hint('double', HINTS.double)
    } else s.done = { ...s.done, [id]: s.playedFor }
    if (one.picks) s.looks = { ...s.looks, [one.picks]: look }
    // Out there he says it there and then, because there's a lot going on.
    if (one.says && first && one.purse !== 'mine')
      this.say(one.says, undefined, true, BEATS.has(id))
    if (one.upsets) world.upset(this, one.upsets[0], one.upsets[1] * many)
    if (one.purse === 'mine') boss.bought(this, id)
    else this.arrive(id)
    this.work()
    this.emit({ type: 'bought', id, first })
    if (lucky) this.emit({ type: 'free', id })
    return true
  }

  /** Whatever else happens when something's bought. */
  private arrive(id: string) {
    const s = this.state
    if (id in FRIEND_LINES) {
      const who = id as Who
      s.friends = { ...s.friends, [who]: friends.hire() }
      this.aside(who, FRIEND_LINES[who].hello)
    } else if (id === 'farm') farm.open(this)
    else if (id === 'giftshop')
      s.shop.products = { 0: { level: 1, stock: shop.holds(this), sold: 0 } }
    else if (id === 'blog') blog.takeOut(this)
    else if (id === 'autobuy') s.auto = true
    else if (id === 'bookkeeper') s.books = true
    else if (id === 'rivals') rivals.open(this)
    else if (id === 'table') battle.face(this, 'nan')
    else if (id === 'screen') this.go('world')
    else if (id === 'crown') {
      s.ads.list = []
      s.bugs.list = []
      s.sponsors.call = null
      s.rivals.match = null
      s.rivals.showing = null
      s.world.speech = null
      s.world.protest = null
      s.asides = []
      s.planet = boss.fresh()
      s.mine = 0
      s.mineEver = 0
      this.go('planet')
    }
    if (id in CAUSES) world.upset(this, id)
    else if (id === 'mayor') this.hint('votes', HINTS.votes)
    else if (id === 'treasury') this.hint('tax', HINTS.tax)
  }

  private go(stage: Stage) {
    this.state.stage = stage
    this.emit({ type: 'stage', stage })
  }

  // ————————————————————————————————————————————————— the note at the bottom

  /** How far he'd got with it, at whichever moment's being looked at. It all goes back the way it came. */
  fight(): Pick<GameState['planet'], 'phase' | 'time'> {
    const { stage, planet, done } = this.state
    if (stage !== 'ending') return planet
    const time = Math.max(0, this.visiting - (done.crown ?? 0))
    return { phase: time < boss.RISES ? 'rising' : 'on', time }
  }

  /** Whether he's the sort of raccoon that nobody wants to find outside. Losing doesn't change that. */
  get night() {
    const { stage } = this.state
    if (stage !== 'planet' && !(stage === 'ending' && this.shows('crown'))) return false
    // It shows through a few times before it's there for good.
    const at = boss.turned(this.fight())
    return at >= 0.8 || [0.2, 0.42, 0.62].some((one) => at > one && at < one + 0.035)
  }

  undone(done = this.state.done) {
    let sum = 0
    for (const id of UNDOING) if (id in done) sum += 1
    return sum
  }

  /** Whether there's nothing left of it but him, and everybody's had a moment. */
  ready() {
    return (
      this.state.stage === 'planet' &&
      this.state.planet.phase === 'beaten' &&
      this.state.planet.time > boss.LEAVES
    )
  }

  /** The very last thing anybody does. */
  refreshAll() {
    const s = this.state
    if (!this.ready()) return
    s.asides = []
    s.queue = []
    s.finishedIn = s.playedFor
    this.visiting = this.passing = s.playedFor
    this.go('ending')
  }

  /** Looks at how it all was at an earlier moment. Nothing's changed by looking. */
  lookBack(at: number) {
    this.visiting = this.passing = at
  }
  /** The numbers can get there before everything else does. */
  countBack(at: number) {
    this.passing = at
  }

  /** People leaving again, until there are only this many who've ever been. */
  goHome(left: number) {
    this.visitors = left
  }

  /** Something he says while it's all going. There's no queue for it any more. */
  cryOut(text: string, mood?: Mood) {
    const s = this.state
    s.queue = []
    s.line = { id: newId(), text, mood }
    s.lineAge = 0
  }

  /** What a number was, at whichever moment is being looked at. They grew by multiplying, mostly. */
  then(value: number, from = 0) {
    if (this.visiting < 0) return value
    const part = Math.max(0, Math.min(1, this.passing / Math.max(1, this.state.finishedIn)))
    return from + Math.max(0, (Math.max(0, value - from) + 1) ** (part ** 0.6) - 1)
  }

  // ————————————————————————————————————————————————— what the page looks like

  /** Whether something's there to be seen, at whichever moment is being looked at. */
  shows(id: string) {
    const at = this.visiting < 0 ? Infinity : this.visiting
    const done = this.state.done[id] ?? this.state.first[id]
    return done !== undefined && done <= at
  }

  /** How many of something there were. */
  many(id: string) {
    const all = id === 'photo' ? this.count(id) + this.state.gifts : this.count(id)
    if (this.visiting < 0) return all
    return this.shows(id) ? Math.ceil(all * this.since(this.state.first[id])) : 0
  }

  /** How far along something was, for the things nobody kept a diary of. */
  since(first = 0) {
    if (this.visiting < 0) return 1
    const { finishedIn } = this.state
    const part = (this.visiting - first) / Math.max(1, finishedIn - first)
    return Math.max(0, Math.min(1, part)) ** 1.6
  }

  private looked: {
    done: GameState['done']
    owned: GameState['owned']
    visiting: number
    care: Care
    greed: number
    zoom: number
    out: number
  } | null = null
  /** How it all looks. That only changes when something's bought, or when it's all being undone. */
  private look() {
    const { done, owned } = this.state
    const { looked, visiting } = this
    if (looked && looked.done === done && looked.owned === owned && looked.visiting === visiting)
      return looked
    let zoom = 0
    for (const one of ZOOMS) if (one.zoom! > zoom && this.shows(one.id)) zoom = one.zoom!
    let out = 0
    for (const id in OUT) if (OUT[id] > out && this.shows(id)) out = OUT[id]
    const gone = GREEDY.filter((id) => this.shows(id)).length / GREEDY.length
    const greed = Math.round(gone ** 1.5 * 40) / 40
    return (this.looked = { done, owned, visiting, care: this.cares(), greed, zoom, out })
  }

  care() {
    return this.look().care
  }

  private cares(): Care {
    const care: Care = {
      page: 0,
      type: 0,
      hero: 0,
      button: 0,
      me: 0,
      photos: 0,
      blog: 0,
      shop: 0,
      sponsors: 0,
      answers: 0,
      films: 0,
      places: 0,
      family: 0,
      motion: 0,
      stickers: 0,
      pond: 0,
      farm: 0,
      games: 0,
      cameras: 0,
    }
    for (const { id, sets } of SETS)
      if (this.shows(id))
        for (const part in sets) {
          const name = part as keyof Care
          care[name] = Math.max(care[name], sets[name]!)
        }
    return care
  }

  /** How far gone Rummage is, from 0 to 1. It never jumps, and for the first third he isn't at all. */
  greed() {
    return this.look().greed
  }

  /** How far the camera has pulled back. */
  zoom() {
    return this.look().zoom
  }

  /**
   * How far back the player is from the game itself, from 0 to 1. It's all one long way back, and
   * what they've got for themselves is what takes them there.
   */
  out() {
    return this.look().out
  }

  /** Whether the website's too far off by now for anybody to press things on it. */
  far() {
    return this.zoom() > FAR
  }

  // ————————————————————————————————————————————————— things done by hand

  hotness() {
    if (!this.has('warm')) return 1
    return 1 + this.state.heat * ((this.has('hotter') ? HOTTER : HOTTEST) - 1)
  }

  /** Seconds since anybody last pressed it. */
  private idle = 99
  /** Adds to the streak. There's a top to it, unless they've got the keys to the Town Hall. */
  warm(by: number) {
    const s = this.state
    if (!this.has('warm')) return
    if (!this.power('hall')) s.heat = Math.min(1, s.heat + by)
    // It gets harder and harder to add to, and it never stops.
    else s.heat += by / Math.max(1, s.heat) ** 2
  }
  private cools(dt: number) {
    const s = this.state
    if (!this.has('warm')) return
    const least = friends.warmth(this)
    if (this.power('hall') && this.idle < STILL) return
    if (s.heat > 1 && !this.power('hall')) s.heat = 1
    s.heat = Math.max(least, s.heat - COOLS * Math.max(1, s.heat) * dt)
  }

  /** One press of the button. `him` is how hard it is, when it's Rummage that's doing it. */
  press(byHand = true, him = 0) {
    const s = this.state
    if (s.stage === 'planet') return byHand ? boss.press(this) : undefined
    if (s.stage !== 'site' && s.stage !== 'world') return
    if (byHand) {
      s.clicks += 1
      this.idle = 0
    }
    if (byHand || him) this.warm(WARMS)
    const thrown = byHand ? eating.thrown(this) : 1
    const party = byHand || friends.perk(this, 'party')
    const crit =
      party && this.has('confetti') && chance(CONFETTI.odds * (this.has('cannon') ? 2 : 1))
    const tenth = byHand && this.has('tenth') && s.clicks % TENTH === 0
    const amount =
      (him
        ? Math.max(this.rates.perClick * this.hotness(), eating.heavy(this)) * him
        : byHand
          ? Math.max(this.rates.perClick * this.hotness(), thrown > 1 ? eating.lands(this) : 0)
          : this.rates.perClick * friends.paws(this)) *
      thrown *
      (crit ? CONFETTI.times : 1) *
      (tenth ? (this.has('rockets') ? TENTHS.rockets : TENTHS.times) : 1)
    s.visits += amount
    s.lifetime += amount
    if (this.power('clouds') && this.rates.perSecond > 0)
      this.bank('', (amount / this.rates.perSecond) * this.takes() * PENNIES)
    this.emit({
      type: 'click',
      amount,
      crit,
      byHand,
      tenth,
      him: him > 0,
      thrown: thrown > 1,
    })
    const line = WAKING[s.clicks]
    if (byHand && line) {
      const [text, mood] = typeof line === 'string' ? [line] : line
      this.say(text, mood)
    }
  }

  // ————————————————————————————————————————————————— time

  tick(dt: number) {
    const s = this.state
    if (s.stage === 'ending') {
      s.lineAge += dt
      s.heat = Math.max(0, s.heat - dt * 0.2)
      return
    }
    s.playedFor += dt
    this.idle += dt
    this.cools(dt)
    // The moon stays out for as long as there's somebody up.
    if (s.frenzy > 0 && !(this.power('moon') && this.idle < STILL))
      s.frenzy = Math.max(0, s.frenzy - dt)
    this.keepUp()
    eating.tick(this, dt)
    // Only the good things go any faster. Nobody wants the phone to stop ringing sooner.
    const quick = dt * eating.pace(this)
    const made = this.rates.perSecond * quick
    s.visits += made
    s.lifetime += made
    if (s.stage !== 'planet') this.bank('', this.steady() * quick * this.brisk())
    queue.tick(this, dt)
    blog.tick(this, quick)
    ads.tick(this, dt)
    bugs.tick(this, dt)
    sponsors.tick(this, dt)
    shop.tick(this, quick)
    farm.tick(this, quick, dt)
    rivals.tick(this, dt)
    battle.tick(this, dt)
    friends.tick(this, quick)
    world.tick(this, dt)
    boss.tick(this, dt)
    town.tick(this, dt)
    this.flow.tick(dt)
    this.shopping(dt)
    this.talk(dt)
  }

  private wait = 0
  /** The list buying things by itself. It never spends more than it can spare. */
  private shopping(dt: number) {
    const { auto, books, stage } = this.state
    if (stage === 'planet' || !(auto || books)) return
    this.wait -= dt
    if (this.wait > 0) return
    this.wait = 0.4
    if (books && this.has('bookkeeper')) shop.keepBooks(this)
    if (!auto || !this.has('autobuy')) return
    // The first of anything is theirs to buy.
    const choices = MORE.filter((one) => this.count(one.id))
      .map((one) => ({ one, cost: this.cost(one) }))
      .filter(({ cost }) => cost < this.state.visits * 0.12)
      .sort((a, b) => a.cost - b.cost)
    if (choices[0]) this.buy(choices[0].one.id, 1, 0, false)
  }

  /** What came in while nobody was looking. */
  away(seconds: number) {
    const s = this.state
    if (s.stage !== 'site' && s.stage !== 'world') return 0
    const time = Math.min(seconds, AWAY_MOST)
    const twice = this.power('radio') ? 2 : 1
    const made = this.rates.perSecond * time * (this.has('nights') ? 1 : 0.25) * twice
    s.visits += made
    s.lifetime += made
    this.bank('', this.steady() * time * 0.25 * twice)
    return made
  }

  /** Refreshing the actual page. It's a visitor. */
  reloaded() {
    const s = this.state
    if (s.stage !== 'site' && s.stage !== 'world') return 0
    s.visits += this.rates.perClick
    s.lifetime += this.rates.perClick
    this.hint('reload', HINTS.reload)
    return this.rates.perClick
  }
}

export { SIGN }

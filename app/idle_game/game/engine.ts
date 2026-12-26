import { FRIEND_LINES, HINTS, LAST_WORDS, MUSINGS, PRESSED_NOTE, SIGN, WAKING } from './story'
import type { Aside, Care, GameEvent, GameState, Job, Mood, Stage, Tab, Who } from './types'
import { baseCost, UPGRADE, UPGRADES, type Upgrade } from './upgrades'
import * as ads from './jobs/ads'
import * as blog from './jobs/blog'
import * as bugs from './jobs/bugs'
import * as friends from './jobs/friends'
import * as shop from './jobs/shop'
import * as sponsors from './jobs/sponsors'
import * as world from './jobs/world'
import { between, chance, idsFrom, newId, pick } from './random'

export const SAVE_VERSION = 6

/** Owning this many of something doubles it, and so does every fifty after the last. */
const MILESTONES = [10, 25, 50, 100]
export const milestones = (count: number) =>
  MILESTONES.filter((mark) => count >= mark).length + Math.max(0, Math.floor((count - 100) / 50))
export const nextMilestone = (count: number) =>
  MILESTONES.find((mark) => count < mark) ?? (Math.floor(count / 50) + 1) * 50

/** How many things to do once are on offer at the same time. More than this is a wall of text. */
/** Seconds without anything new before the prices start coming down. */
const EASES_AFTER = 110
const MOST_ONCE = 4
/** And never fewer than this, however far off they are, so there's something to save up for. */
const LEAST_ONCE = 2
/** Something is on the list once this many times what has ever come in would pay for it. */
const SEEN_FROM = 9
/** What the button is worth when it's as warm as it goes. */
const HOTTEST = 3
const WARMS = 0.05
const COOLS = 0.22
const CONFETTI = { odds: 0.05, times: 15 }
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
  allies: 0,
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
  heat: 0,
  frenzy: 0,
  blog: { draft: 0, typed: 0, choosing: false, rest: 0, posts: [], trust: 0.8 },
  bugs: { list: [], next: 6, nextLucky: 5, fixed: 0 },
  ads: { list: [], next: 1.5, closed: 0, missed: 0 },
  sponsors: { call: null, next: 2, signed: [], retainer: 0, lost: 0 },
  shop: { products: {}, trend: -1, trendLeft: 40, sold: 0 },
  friends: {},
  auto: false,
  world: {
    speech: null,
    nextSpeech: 2,
    speeches: 0,
    unrest: 0,
    protest: null,
    nextProtest: 6,
    listened: 0,
    crushed: 0,
  },
  planet: { meddle: null, nextMeddle: 14, pushed: 0, since: 0 },
})

export type Rates = {
  perSecond: number
  perClick: number
  /** Cash a second. */
  takes: number
  /** What each kind of thing brings in of it. */
  each: Record<string, number>
}
export type Gain = { perSecond: number; perClick: number }

const UNDOING = UPGRADES.filter(({ purse }) => purse === 'allies').map(({ id }) => id)

/**
 * The whole game, with nothing in it about how it looks. Lists are replaced rather than changed, so
 * whoever draws them can tell by looking.
 */
export class Game {
  state: GameState
  rates: Rates = { perSecond: 0, perClick: 1, takes: 0, each: {} }
  private paid: Partial<Record<Job, number>> = {}
  /** An earlier moment being looked at again, while it's all being undone. -1 is not at all. */
  visiting = -1
  private listeners = new Set<(event: GameEvent) => void>()

  constructor(state: GameState = freshState()) {
    this.state = state
    for (const list of [
      state.blog.posts,
      state.bugs.list,
      state.ads.list,
      state.asides,
      [state.line, ...state.queue],
      [state.sponsors.call, state.world.speech, state.world.protest, state.planet.meddle].filter(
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

  /** Works out what everything brings in. For whenever something has changed. */
  work() {
    this.rates = this.value(this.state.done, this.state.owned)
  }

  private value(done: Record<string, number>, owned: Record<string, number>): Rates {
    const s = this.state
    let click = 1
    let clickTimes = 1
    let clickShare = 0
    let times = 1
    let base = 0
    const boosts: Record<string, number> = {}
    const paid: Partial<Record<Job, number>> = {}
    for (const id in done) {
      const one = UPGRADE[id]
      if (!one) continue
      click += one.click ?? 0
      clickTimes *= one.clickTimes ?? 1
      clickShare += one.clickShare ?? 0
      times *= one.times ?? 1
      base += one.steady ?? 0
      for (const other in one.boosts) boosts[other] = (boosts[other] ?? 1) * one.boosts[other]
      for (const job in one.pays) {
        const name = job as Job
        paid[name] = (paid[name] ?? 1) * one.pays[name]!
      }
    }
    if ('island' in done)
      for (const job of ['ads', 'sponsors', 'shop'] as const) paid[job] = (paid[job] ?? 1) * 2
    const { 3: first, 4: second } = s.looks
    if (first === 0) boosts.photo = (boosts.photo ?? 1) * 2
    if (first === 1) clickTimes *= 3
    if (first === 2) paid.blog = (paid.blog ?? 1) * 2
    if (second === 0) boosts.film = (boosts.film ?? 1) * 2
    if (second === 1) paid.shop = (paid.shop ?? 1) * 2
    if (second === 2) clickTimes *= 3
    this.paid = paid

    const each: Record<string, number> = {}
    for (const id in owned) {
      const { brings = 0, each: lifts } = UPGRADE[id]
      if (lifts) times *= lifts ** owned[id]
      if (!brings) continue
      const many = owned[id] + (id === 'photo' ? s.gifts : 0)
      each[id] = many * brings * 2 ** milestones(many) * (boosts[id] ?? 1)
      base += each[id]
    }
    const broken = s.bugs.list.filter(({ lucky }) => !lucky).length
    const all =
      times *
      (1 + blog.lift(this)) *
      ('strip' in done ? 1 + 0.03 * s.sponsors.signed.length : 1) *
      bugs.COSTS_YOU ** broken *
      (s.frenzy > 0 ? bugs.FRENZY_TIMES : 1) *
      (1 - world.UNREST_COSTS * s.world.unrest) *
      (1 - this.undone(done) / UNDOING.length)
    for (const id in each) each[id] *= all
    const perSecond = base * all
    return {
      perSecond,
      perClick:
        click * clickTimes * (s.frenzy > 0 ? bugs.FRENZY_TIMES : 1) + clickShare * perSecond,
      takes: 0,
      each,
    }
  }

  pays(job: Job) {
    return this.paid[job] ?? 1
  }

  /** What money there is about. The busier the site, the more anybody will pay for a piece of it. */
  cash() {
    return 1.6 * (this.rates.perSecond / this.lucky() + 5) ** 0.17
  }

  private lucky() {
    return this.state.frenzy > 0 ? bugs.FRENZY_TIMES : 1
  }

  /** Cash a second, from everything that pays by the second. */
  takes() {
    if (this.state.stage !== 'site' && this.state.stage !== 'world') return 0
    return shop.takes(this) + this.retainers() + this.wells()
  }

  private retainers() {
    return sponsors.retainer(this, this.state.sponsors.retainer)
  }

  private wells() {
    return this.count('well') * this.cash() * 3
  }

  /** What one more of something would do, so that it can be weighed against the rest. */
  gain(one: Upgrade): Gain {
    const { done, owned } = this.state
    const before = this.paid
    const next = one.grows
      ? this.value(done, { ...owned, [one.id]: this.count(one.id) + 1 })
      : this.value({ ...done, [one.id]: 0 }, owned)
    this.paid = before
    return {
      perSecond: next.perSecond - this.rates.perSecond,
      perClick: next.perClick - this.rates.perClick,
    }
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
    this.emit({ type: 'gain', from, amount, purse: 'visits' })
  }

  bank(from: string, amount: number) {
    this.state.money += amount
    this.state.earned += amount
    if (from) this.emit({ type: 'gain', from, amount, purse: 'cash' })
  }

  /** People coming over to our side, by how many presses' worth. */
  gather(presses: number) {
    this.state.allies += presses * this.allyClick()
  }

  allyClick() {
    const { listened } = this.state.world
    const doubled = (this.has('u-ads') ? 2 : 1) * (this.has('u-posts') ? 2 : 1)
    return (1 + Math.min(listened, 10) * 0.15) * doubled * 1.35 ** this.undone()
  }

  // ————————————————————————————————————————————————— what gets said

  /** Something Rummage says. What matters goes to the front, and nothing gets cut off. */
  say(text: string, mood?: Mood, soon = false) {
    const s = this.state
    const line = { id: newId(), text, mood }
    s.queue = soon ? [line, ...s.queue.slice(0, 1)] : [...s.queue.slice(-2), line]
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
    this.emit({ type: 'said' })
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
  hint(id: string, text: string) {
    if (this.state.said[id]) return
    this.state.said[id] = true
    this.say(text)
  }

  /** How long a line needs before the next one can have the box. */
  private reads(text: string) {
    return Math.max(2.6, 1.2 + text.length / 24)
  }

  private mood() {
    if (this.state.stage === 'planet') return this.has('u-ads') ? 'over' : 'crown'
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
      const kept = s.asides
        .map((one) => ({ ...one, age: one.age + dt }))
        .filter(({ age, text }) => age < Math.max(ASIDE_STAYS, this.reads(text) + 1))
      s.asides = kept
    }
    if (s.queue.length && s.lineAge > this.reads(s.line.text)) return this.speak()
    if (s.clicks < 13 || s.queue.length) return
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
    s.nextAside -= dt
    if (s.nextAside > 0) return
    s.nextAside = between(...ASIDES)
    const awake = friends.EVERYBODY.filter(
      (who) => s.friends[who] && (!s.friends[who].asleep || s.stage === 'planet')
    )
    if (!awake.length) return
    const said = (who: Who) => {
      const lines = FRIEND_LINES[who]
      const from =
        s.stage === 'planet'
          ? this.has('u-ads')
            ? lines.over
            : []
          : this.has('techco')
            ? lines.world
            : lines.site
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

  /**
   * What new things have come down to. If nothing's been bought for a good while they get cheaper
   * until something is, so nobody can ever get stuck, however they'd rather play.
   */
  ease = 1
  /** On a small screen, where there isn't room for as much at once. */
  small = false
  private easing() {
    const newest = Math.max(0, ...Object.values(this.state.done))
    this.ease = 0.5 ** Math.max(0, (this.state.playedFor - newest - EASES_AFTER) / 30)
  }

  cost(one: Upgrade, many = 1) {
    const { grows } = one
    if (!grows) return baseCost(one) * this.ease
    const owned = this.count(one.id)
    const first = baseCost(one) * (owned ? grows ** owned : this.ease)
    return many === 1 ? first : (first * (grows ** many - 1)) / (grows - 1)
  }

  purse({ purse }: Upgrade) {
    const s = this.state
    return { visits: s.visits, cash: s.money, votes: s.votes, allies: s.allies }[purse]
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

  private seen(one: Upgrade) {
    const s = this.state
    if (!(one.needs ?? []).every((id) => this.owns(id))) return false
    if (one.tab === 'site' && s.clicks < 13) return false
    if (s.stage === 'planet') return one.purse === 'allies'
    return one.purse !== 'visits' || !one.grows || this.owns(one.id) || this.near(one)
  }

  private near(one: Upgrade) {
    return one.purse !== 'visits' || this.state.lifetime * SEEN_FROM >= baseCost(one)
  }

  /** What's on a tab right now: the things to do once, then the things to keep doing. */
  open(tab: Tab) {
    const once: Upgrade[] = []
    const again: Upgrade[] = []
    if (this.state.stage === 'ending' || this.state.stage === 'blank') return { once, again }
    for (const one of UPGRADES) {
      if (one.tab !== tab || !this.seen(one)) continue
      if (one.grows) again.push(one)
      else if (!this.has(one.id)) once.push(one)
    }
    once.sort((a, b) => a.at - b.at)
    if (tab === 'friends') return { once, again }
    const near = once.filter((one, index) => index < LEAST_ONCE || this.near(one))
    return { once: near.slice(0, tab === 'shop' ? once.length : MOST_ONCE), again }
  }

  tabs(): Tab[] {
    if (this.state.stage === 'planet') return ['world']
    const tabs: Tab[] = ['site']
    if (this.has('ads')) tabs.push('shop')
    if (this.has('help')) tabs.push('friends')
    if (this.has('screen')) tabs.push('world')
    return tabs
  }

  /** `look` is which colours, for the ones that ask. */
  buy(id: string, many = 1, look = 0) {
    const s = this.state
    const one = UPGRADE[id]
    if (!one || !this.canAfford(one, many) || !this.seen(one)) return false
    if (!one.grows && this.has(id)) return false
    const cost = this.cost(one, many)
    if (one.purse === 'visits') s.visits = Math.max(0, s.visits - cost)
    else if (one.purse === 'cash') s.money = Math.max(0, s.money - cost)
    else if (one.purse === 'votes') s.votes = Math.max(0, s.votes - cost)
    else s.allies = Math.max(0, s.allies - cost)

    const before = this.count(id)
    const first = !one.grows || !before
    if (first) s.first[id] = s.playedFor
    if (one.grows) {
      s.owned = { ...s.owned, [id]: before + many }
      if (one.brings && milestones(before + many) > milestones(before))
        this.emit({ type: 'milestone', id })
    } else s.done = { ...s.done, [id]: s.playedFor }
    if (one.picks) s.looks = { ...s.looks, [one.picks]: look }
    if (one.says && first) this.say(one.says, undefined, true)
    this.arrive(id)
    this.easing()
    this.work()
    this.emit({ type: 'bought', id, first })
    return true
  }

  /** Whatever else happens when something's bought. */
  private arrive(id: string) {
    const s = this.state
    if (id in FRIEND_LINES) {
      const who = id as Who
      s.friends = { ...s.friends, [who]: friends.hire() }
      this.aside(who, FRIEND_LINES[who].hello)
    } else if (id === 'giftshop')
      s.shop.products = { 0: { level: 1, stock: shop.holds(this), price: 1, sold: 0 } }
    else if (id === 'screen') this.go('world')
    else if (id === 'overseas') this.world(0.15)
    else if (id === 'neighbours' || id === 'election') this.world(0.12)
    else if (id === 'crown') {
      s.ads.list = []
      s.bugs.list = []
      s.sponsors.call = null
      s.world.speech = null
      s.world.protest = null
      s.allies = 0
      s.planet.since = s.playedFor
      this.go('planet')
    } else if (id === 'u-photos') this.say(LAST_WORDS, 'rest', true)
  }

  private world(unrest: number) {
    const { world: now } = this.state
    now.unrest = Math.min(1, now.unrest + unrest)
  }

  private go(stage: Stage) {
    this.state.stage = stage
    this.emit({ type: 'stage', stage })
  }

  // ————————————————————————————————————————————————— the note at the bottom

  undone(done = this.state.done) {
    let sum = 0
    for (const id of UNDOING) if (id in done) sum += 1
    return sum
  }

  /** Whether the last thing on the list is one that can be done. */
  ready() {
    return this.state.stage === 'planet' && this.has('u-photos')
  }

  pressNote() {
    const s = this.state
    if (this.ready()) return this.leaveBlank()
    if (s.stage === 'ending' || s.stage === 'blank') return
    const lines = PRESSED_NOTE[s.stage]
    const text = lines.find((one) => !s.said[one]) ?? lines[lines.length - 1]
    s.said[text] = true
    this.say(text, undefined, true)
  }

  private leaveBlank() {
    const s = this.state
    s.planet.meddle = null
    s.asides = []
    s.queue = []
    s.finishedIn = s.playedFor
    this.visiting = s.playedFor
    this.go('ending')
  }

  /** Looks at how it all was at an earlier moment. Nothing's changed by looking. */
  lookBack(at: number) {
    this.visiting = at
  }

  /** Something he says while it's all going. There's no queue for it any more. */
  cryOut(text: string, mood?: Mood) {
    const s = this.state
    s.queue = []
    s.line = { id: newId(), text, mood }
    s.lineAge = 0
  }

  finish() {
    this.visiting = 0
    this.go('blank')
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

  care(): Care {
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
      motion: 0,
    }
    for (const { id, sets } of UPGRADES)
      if (sets && this.shows(id))
        for (const part in sets) {
          const name = part as keyof Care
          care[name] = Math.max(care[name], sets[name]!)
        }
    return care
  }

  /** How far gone Rummage is, from 0 to 1. It never jumps, and for the first third he isn't at all. */
  greed() {
    const steps = [
      'headlines',
      'nights',
      'strip',
      'lucky',
      'dark',
      'fullscreen',
      'lighting',
      'credits',
      'closeup',
      'sequence',
      'screen',
      'mayor',
      'techco',
      'island',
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
    const done = steps.filter((id) => this.shows(id)).length / steps.length
    return Math.round(done ** 1.5 * 40) / 40
  }

  /** How far the camera has pulled back. */
  zoom() {
    let far = 0
    for (const { id, zoom } of UPGRADES) if (zoom && zoom > far && this.shows(id)) far = zoom
    return far
  }

  // ————————————————————————————————————————————————— things done by hand

  hotness() {
    return this.has('warm') ? 1 + this.state.heat * (HOTTEST - 1) : 1
  }

  /** One press of the button. */
  press(byHand = true) {
    const s = this.state
    if (s.stage === 'ending' || s.stage === 'blank') return
    if (byHand) s.clicks += 1
    if (s.stage === 'planet') {
      this.gather(1)
      this.emit({ type: 'click', amount: this.allyClick(), crit: false, byHand })
      return
    }
    if (byHand && this.has('warm')) s.heat = Math.min(1, s.heat + WARMS)
    const crit = byHand && this.has('confetti') && chance(CONFETTI.odds)
    const amount = this.rates.perClick * (byHand ? this.hotness() : 1) * (crit ? CONFETTI.times : 1)
    s.visits += amount
    s.lifetime += amount
    this.emit({ type: 'click', amount, crit, byHand })
    const line = WAKING[s.clicks]
    if (byHand && line) {
      const [text, mood] = typeof line === 'string' ? [line] : line
      this.say(text, mood)
    }
  }

  // ————————————————————————————————————————————————— time

  tick(dt: number) {
    const s = this.state
    if (s.stage === 'ending' || s.stage === 'blank') return void (s.lineAge += dt)
    s.playedFor += dt
    this.easing()
    if (s.heat > 0) s.heat = Math.max(0, s.heat - COOLS * dt)
    if (s.frenzy > 0) {
      s.frenzy = Math.max(0, s.frenzy - dt)
    }
    this.work()
    const made = this.rates.perSecond * dt
    s.visits += made
    s.lifetime += made
    if (s.stage !== 'planet') this.bank('', (this.retainers() + this.wells()) * dt)
    blog.tick(this, dt)
    ads.tick(this, dt)
    bugs.tick(this, dt)
    sponsors.tick(this, dt)
    shop.tick(this, dt)
    friends.tick(this, dt)
    world.tick(this, dt)
    this.shopping(dt)
    this.talk(dt)
  }

  private wait = 0
  /** The list buying things by itself. It never spends more than it can spare. */
  private shopping(dt: number) {
    if (!this.state.auto || !this.has('autobuy') || this.state.stage === 'planet') return
    this.wait -= dt
    if (this.wait > 0) return
    this.wait = 0.4
    const choices = UPGRADES.filter((one) => one.brings && one.purse === 'visits' && this.seen(one))
      .map((one) => ({ one, cost: this.cost(one) }))
      .filter(({ cost }) => cost < this.state.visits * 0.12)
      .sort((a, b) => a.cost - b.cost)
    if (choices[0]) this.buy(choices[0].one.id)
  }

  /** What came in while nobody was looking. */
  away(seconds: number) {
    const s = this.state
    if (s.stage !== 'site' && s.stage !== 'world') return 0
    const time = Math.min(seconds, AWAY_MOST)
    const made = this.rates.perSecond * time * (this.has('nights') ? 1 : 0.25)
    s.visits += made
    s.lifetime += made
    this.bank('', (this.retainers() + this.wells()) * time * 0.25)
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

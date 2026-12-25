import { BRANDS } from './brands'
import { TODO, TODOS, type Todo } from './todos'
import {
  BEFORE_LAST,
  CONFESSION,
  ENDING,
  HESITATING,
  LAST_ONE,
  LATER,
  MUSING,
  OPENING,
  TEMPTATION,
  WAKING,
} from './story'
import type { Call, Care, Era, GameEvent, GameState, Job, Nerve, Test, Trend } from './types'
import { ADS, BUTTONS, DRAFTS, PUZZLES, QUESTIONS, WEBSITES } from './words'
import { SHOTS } from './shots'

export const SAVE_VERSION = 5

/** How many of something there have to be before it doubles. */
const MILESTONES = [10, 25, 50, 75, 100, 125, 150, 175, 200]
export const milestones = (count: number) => MILESTONES.filter((mark) => count >= mark).length
export const nextMilestone = (count: number) => MILESTONES.find((mark) => count < mark)

/** Something is on the list once this many times what has ever been earned would pay for it. */
const SEEN_FROM = 30
/** The dearest things wait their turn. More than this is a wall of text. */
const MOST_ONCE = 5

const FRENZY_LASTS = 20
export const FRENZY_TIMES = 5
const VIRAL_LASTS = 20
export const VIRAL_TIMES = 3
/** Right answers in a row before it all goes off. */
export const VIRAL_AT = 10
const VERIFIED_TIMES = 3
const BUG_ROOM = 6
/** What one broken thing leaves of the visits. */
export const BUG_COSTS = 0.93
export const AD_RIPE = 7
/** Left any longer than this, one brings a friend. */
const AD_BREEDS = 24
const TEST_SETTLES = 13
const TEST_FIZZLES = 26
export const RING_LASTS = 16
/** How likely they are to stay on the phone, each time they are asked for more. */
const STAYS = [0.88, 0.72, 0.55, 0.38, 0.22]
/** What each nerve pays, and how often it works. */
export const NERVE_PAYS = [1, 2.2, 5] as const
const CHAT_LASTS = 17
const CHAT_ROOM = 3
export const LAST_PULLS = 24
/** Powers of ten of other websites there are to pull in. */
export const START_LEFT = 9.05
/** Where they can come from, going round from the right. Not from under the counter. */
const SKY = [-3.45, 0.3] as const

const chance = (odds: number) => Math.random() < odds
const between = (low: number, high: number) => low + Math.random() * (high - low)
const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]
const shuffle = <T>(list: T[]) => {
  for (let at = list.length - 1; at > 0; at -= 1) {
    const other = Math.floor(Math.random() * (at + 1))
    ;[list[at], list[other]] = [list[other], list[at]]
  }
  return list
}
export const adRipeness = (age: number) => Math.min(age / AD_RIPE, 1)

const seen = new Map<string, number[]>()
/** Goes through all of them in a random order before any comes up again. */
const deal = (name: string, size: number) => {
  let left = seen.get(name)
  if (!left?.length) {
    left = Array.from({ length: size }, (_, index) => index)
    seen.set(name, left)
  }
  return left.splice(Math.floor(Math.random() * left.length), 1)[0]
}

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
  clicks: 0,
  era: 1,
  looks: {},
  done: {},
  owned: {},
  first: {},
  waits: {},
  line: OPENING,
  lineAge: 0,
  lineQueue: [],
  said: {},
  excuses: 0,
  tempted: 0,
  blog: {
    draft: 0,
    text: 0,
    choosing: false,
    rest: 0,
    posts: [],
    written: 0,
    echoes: [],
    helper: 0,
  },
  bugs: { list: [], next: 3, nextFeature: 12, helper: 0, fixed: 0 },
  frenzy: 0,
  viral: 0,
  tests: { now: null, next: 0.5, label: 0, right: 0, wrong: 0 },
  ads: { list: [], next: 1.5, helper: 0, closed: 0 },
  sponsors: { call: null, next: 2, signed: [], lost: 0 },
  feed: { trend: null, rest: 2, streak: 0, hits: 0, best: 0 },
  chat: { list: [], next: 1.5, helped: 0 },
  captcha: { next: 4, puzzle: 0, open: false, waiting: 0, verified: 0, solved: 0 },
  walk: { next: 5, out: 0, caught: 0 },
  space: {
    list: [],
    next: 2,
    nextBreak: 25,
    agent: 0,
    left: START_LEFT,
    swallowed: 0,
    last: -1,
  },
  ending: -CONFESSION.length,
  back: -1,
})

let ids = 1
const newId = () => ids++

export type Rates = {
  perSecond: number
  perClick: number
  /** Money a second. */
  takes: number
  parts: Record<string, number>
  /** What each kind of thing brings in of it. */
  each: Record<string, number>
}
/** What buying something would do, there and then. */
export type Gain = { perSecond: number; perClick: number; takes: number }

/**
 * The whole game, with nothing in it about how it looks. Lists are replaced rather than changed, so
 * whoever draws them can tell by looking.
 */
export class Game {
  state: GameState
  rates: Rates = { perSecond: 0, perClick: 1, takes: 0, parts: {}, each: {} }
  /** What each kind of thing done by hand pays, against what it did at first. */
  private pays: Partial<Record<Job, number>> = {}
  /** An earlier moment of the site being looked at again, once it is all over. -1 is not at all. */
  visiting = -1
  private peel = 0
  private listeners = new Set<(event: GameEvent) => void>()

  constructor(state: GameState = freshState()) {
    this.state = state
    for (const list of [
      state.blog.posts,
      state.bugs.list,
      state.ads.list,
      state.chat.list,
      state.space.list,
      [state.tests.now, state.sponsors.call, state.feed.trend].filter((one) => one !== null),
    ])
      for (const { id } of list) ids = Math.max(ids, id + 1)
    this.work()
  }

  on(listener: (event: GameEvent) => void) {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  private emit(event: GameEvent) {
    for (const listener of this.listeners) listener(event)
  }

  has(id: string) {
    return id in this.state.done
  }

  private look(paint: number, which: number) {
    return this.state.looks[paint] === which
  }

  // ————————————————————————————————————————————————— what everything is worth

  private work() {
    const { rates, pays } = this.value(this.state.done, this.state.owned)
    this.rates = rates
    this.pays = pays
  }

  /** What the site brings in with these things on it. */
  private value(done: Record<string, number>, owned: Record<string, number>) {
    const s = this.state
    let click = 1
    let clickTimes = 1
    let clickShare = 0
    let clickAll = 1
    let times = 1
    let base = 0
    const boosts: Record<string, number> = {}
    const pays: Partial<Record<Job, number>> = {}
    const pay = (job: Job, by: number) => (pays[job] = (pays[job] ?? 1) * by)
    for (const id in done) {
      const todo = TODO[id]
      if (!todo) continue
      click += todo.click ?? 0
      // The first of these is small enough that every press gets it as well.
      clickTimes *= (todo.clickTimes ?? 1) * (todo.era === 1 ? (todo.times ?? 1) : 1)
      clickShare += todo.clickShare ?? 0
      clickAll *= todo.clickAll ?? 1
      times *= todo.times ?? 1
      base += todo.steady ?? 0
      for (const other in todo.boosts) boosts[other] = (boosts[other] ?? 1) * todo.boosts[other]
      for (const job in todo.pays) pay(job as Job, todo.pays[job as Job]!)
    }
    const boost = (id: string, by: number) => (boosts[id] = (boosts[id] ?? 1) * by)
    if (this.look(2, 0)) boost('photo', 2)
    if (this.look(2, 1)) clickTimes *= 3
    if (this.look(2, 2)) pay('blog', 2)
    if (this.look(3, 0)) boost('page', 2)
    if (this.look(3, 1)) pay('shop', 2)
    if (this.look(3, 2)) clickTimes *= 3
    if (this.look(4, 0)) pay('ads', 2)
    if (this.look(4, 1)) pay('sponsors', 1.5)
    if (this.look(4, 2)) boost('language', 2)
    if (this.look(5, 0)) boost('team', 2)
    if (this.look(5, 1)) pay('feed', 2)
    if (this.look(5, 2)) pay('chat', 2)
    if (this.look(6, 0)) boost('huge', 2)
    const byHand = ('boxes6' in done ? 1.5 : 1) * (this.look(6, 2) ? 1.5 : 1)
    for (const job of ['blog', 'ads', 'sponsors', 'tests', 'feed', 'chat', 'bugs'] as const)
      pay(job, byHand)

    const each: Record<string, number> = {}
    for (const id in owned) {
      const { brings = 0 } = TODO[id]
      if (!brings) continue
      each[id] = owned[id] * brings * 2 ** milestones(owned[id]) * (boosts[id] ?? 1)
      base += each[id]
    }
    const parts: Record<string, number> = {
      list: times,
      bars: 1.2 ** (owned.bar ?? 0),
      bought: 1.2 ** (owned.acquire ?? 0),
      sponsors: 1 + s.sponsors.signed.length * ('wall' in done ? 0.05 : 0.01),
      weight: 'scales' in done ? 1 + 0.03 * (owned.huge ?? 0) : 1,
      bugs: BUG_COSTS ** s.bugs.list.filter(({ feature }) => !feature).length,
      frenzy: s.frenzy > 0 ? FRENZY_TIMES : 1,
      viral: s.viral > 0 ? VIRAL_TIMES : 1,
      human: s.captcha.verified > 0 ? VERIFIED_TIMES : 1,
    }
    let all = 1
    for (const name in parts) all *= parts[name]
    const over = s.era >= 8
    for (const id in each) each[id] = over ? 0 : each[id] * all
    const perSecond = over ? 0 : base * all
    const rates: Rates = {
      perSecond,
      perClick: over
        ? 0
        : clickAll *
          (click * clickTimes * (s.frenzy > 0 ? FRENZY_TIMES : 1) + clickShare * perSecond),
      takes: over ? 0 : (owned.shop ?? 0) * 0.02 * this.cash(done) * (pays.shop ?? 1),
      parts,
      each,
    }
    return { rates, pays }
  }

  /** What one more of something would do, so that it can be weighed against the rest. */
  gain(todo: Todo): Gain {
    const { done, owned } = this.state
    const { rates } = todo.grows
      ? this.value(done, { ...owned, [todo.id]: (owned[todo.id] ?? 0) + 1 })
      : this.value({ ...done, [todo.id]: 0 }, owned)
    return {
      perSecond: rates.perSecond - this.rates.perSecond,
      perClick: rates.perClick - this.rates.perClick,
      takes: rates.takes - this.rates.takes,
    }
  }

  /** What all of one kind of thing brings in a second. */
  part(id: string) {
    return this.rates.each[id] ?? 0
  }

  /** What money there is about. The better the site, the more of it. */
  private cash(done = this.state.done) {
    return 4 * 1.065 ** Math.max(0, Object.keys(done).length - 18)
  }

  /** What something done by hand is worth just now: so many seconds of visits, and so many clicks. */
  private worth(job: Job, seconds: number, clicks: number) {
    return (seconds * this.rates.perSecond + clicks * this.rates.perClick) * (this.pays[job] ?? 1)
  }

  private earn(from: string, amount: number) {
    if (amount <= 0) return
    this.state.visits += amount
    this.state.lifetime += amount
    this.emit({ type: 'gain', from, amount })
  }

  private bank(from: string, amount: number) {
    this.state.money += amount
    this.state.earned += amount
    if (from) this.emit({ type: 'gain', from, amount, money: true })
  }

  // ————————————————————————————————————————————————— what it says

  say(line: string, now = false) {
    const s = this.state
    if (now) {
      s.lineQueue = []
      this.speak(line)
    } else {
      s.lineQueue = [...s.lineQueue.slice(-1), line]
    }
  }

  private speak(line: string) {
    this.state.line = line
    this.state.lineAge = 0
    this.emit({ type: 'said' })
  }

  /** What it thinks of the one thing on the list it didn't write. */
  note() {
    const { excuses } = this.state
    const { note } = this.later()
    return note[excuses % note.length]
  }

  /** Somebody has pressed it. */
  excuse() {
    const s = this.state
    const { says } = this.later()
    this.say(says[s.excuses % says.length], true)
    s.excuses += 1
  }

  private later() {
    return LATER.find(({ until }) => this.state.era <= until)!
  }

  /** Whether it is still after the rest of the world. */
  tempting() {
    return this.state.era === 8 && this.state.ending === 0
  }

  tempt() {
    const s = this.state
    this.say(TEMPTATION.says[s.tempted % TEMPTATION.says.length], true)
    s.tempted += 1
  }

  private talk(dt: number) {
    const s = this.state
    s.lineAge += dt
    if (s.lineQueue.length) {
      const dwell = Math.min(2 + s.line.length / 30, 6)
      if (s.lineAge > dwell) {
        const [line, ...rest] = s.lineQueue
        s.lineQueue = rest
        this.speak(line)
      }
      return
    }
    if (s.lineAge < 40 || s.clicks < 12) return
    const next = MUSING[this.face()]?.find((line) => !s.said[line])
    if (!next) return
    s.said[next] = true
    this.speak(next)
  }

  // ————————————————————————————————————————————————— the list

  cost(todo: Todo) {
    const owned = this.state.owned[todo.id] ?? 0
    return todo.grows ? todo.cost * todo.grows ** owned : todo.cost
  }

  /** What is on the list right now: the things to do once, then the things to keep doing. */
  open() {
    const s = this.state
    const once: Todo[] = []
    const again: Todo[] = []
    if (s.era > 7 || s.clicks < 11) return { once, again }
    for (const todo of TODOS) {
      if (todo.era === 7 ? s.era !== 7 : s.era === 7) continue
      if (!this.seen(todo)) continue
      if (todo.grows) {
        if ((s.owned[todo.id] ?? 0) < (todo.limit ?? Infinity)) again.push(todo)
      } else if (!this.has(todo.id)) once.push(todo)
    }
    const visits = once.filter(({ cash }) => !cash).sort((a, b) => a.cost - b.cost)
    const cash = once.filter(({ cash }) => cash).sort((a, b) => a.cost - b.cost)
    // Only the last three ways of bringing people in. The ones before stop being worth it.
    const crowds = again.filter(({ brings }) => brings).slice(-3)
    return {
      once: [...visits.slice(0, MOST_ONCE), ...cash.slice(0, 3)],
      again: again.filter((todo) => !todo.brings || crowds.includes(todo)),
    }
  }

  /** Whether everything it goes on top of is there. */
  private ready(todo: Todo) {
    if (!(todo.needs ?? []).every((id) => this.owns(id))) return false
    return todo.id !== 'last' || this.everythingElse()
  }

  /** Whether the raccoon has thought of it yet. */
  private seen(todo: Todo) {
    const s = this.state
    if (!this.ready(todo)) return false
    if (this.owns(todo.id)) return true
    if (HESITATING[todo.id] && s.playedFor < (s.waits[todo.id] ?? Infinity)) return false
    if (todo.cash) return s.earned * 6 >= todo.cost
    return s.lifetime * SEEN_FROM >= todo.cost || todo.era === 7
  }

  private everythingElse() {
    return TODOS.every(
      (todo) => todo.era > 6 || todo.grows || todo.cash || todo.id === 'last' || this.has(todo.id)
    )
  }

  private owns(id: string) {
    return this.has(id) || (this.state.owned[id] ?? 0) > 0
  }

  /** How finished the site is, out of 100. It goes down whenever the raccoon thinks of something else. */
  finished() {
    const s = this.state
    if (s.era === 9) return 0
    if (s.era === 8) return Math.round(99 * (1 - Math.max(0, s.ending) / ENDING.length))
    if (s.era === 7) return Math.min(99, Math.round(60 + 39 * (1 - s.space.left / START_LEFT)))
    if (s.clicks < 11) return 0
    const done = Object.keys(s.done).length
    const left = this.open().once.length
    return left ? Math.min(99, Math.round((100 * done) / (done + left * 1.5))) : 99
  }

  canAfford(todo: Todo) {
    return (todo.cash ? this.state.money : this.state.visits) >= this.cost(todo)
  }

  /** `look` is which colours, for the ones that ask. */
  buy(id: string, look = 0) {
    const s = this.state
    const todo = TODO[id]
    if (!todo || s.era > 7 || !this.canAfford(todo) || !this.seen(todo)) return false
    const owned = s.owned[id] ?? 0
    if (todo.grows ? owned >= (todo.limit ?? Infinity) : this.has(id)) return false
    const cost = this.cost(todo)
    if (todo.cash) s.money -= cost
    else s.visits -= cost

    const first = !owned
    if (todo.grows) {
      s.owned = { ...s.owned, [id]: owned + 1 }
      if (first) s.first = { ...s.first, [id]: this.stamp() }
      if (todo.brings && milestones(owned + 1) > milestones(owned))
        this.emit({ type: 'milestone', id })
    } else {
      s.done = { ...s.done, [id]: this.stamp() }
    }
    if (first && todo.says) this.say(todo.says, id === 'last')
    if (todo.sets?.paint) s.looks = { ...s.looks, [todo.sets.paint]: look }
    for (const later in HESITATING) {
      if (s.waits[later] || !this.ready(TODO[later])) continue
      const { line, lasts } = HESITATING[later]
      this.say(line)
      s.waits = { ...s.waits, [later]: s.playedFor + lasts }
    }
    this.work()
    // It always lands on a day when there was something to report.
    if (id === 'press') this.earn('press', 120 * this.rates.perSecond)
    this.emit({ type: 'bought', id, first, cost })

    if (id === 'last') this.enter(7)
    else if (todo.era > s.era) s.era = todo.era
    return true
  }

  /** Later than anything before it, so that it can all be put back in order. */
  private stamp() {
    const { done, first, playedFor } = this.state
    return Math.max(playedFor, ...Object.values(done), ...Object.values(first)) + 0.01
  }

  private enter(era: Era) {
    const s = this.state
    s.era = era
    if (era === 7) {
      s.ads.list = []
      s.bugs.list = []
      s.captcha.open = false
      s.walk.out = 0
      s.chat.list = []
      s.sponsors.call = null
    }
    this.work()
    this.emit({ type: 'era', era })
  }

  // ————————————————————————————————————————————————— things to do by hand

  refresh() {
    const s = this.state
    s.clicks += 1
    if (WAKING[s.clicks]) this.say(WAKING[s.clicks], true)
    if (s.era === 9) {
      // Only in the old versions, where it is what the button always really did.
      s.visits += 1
      this.emit({ type: 'click', amount: 1, crit: false })
      return
    }
    if (s.era === 8) {
      if (s.ending < 0) {
        s.ending += 1
        this.say(CONFESSION[CONFESSION.length + s.ending - 1], true)
        this.emit({ type: 'ending', step: s.ending })
      }
      this.emit({ type: 'click', amount: 0, crit: false })
      return
    }
    const more = this.has('hero5')
    const crit = this.has('confetti') && chance(more ? 0.08 : 0.04)
    const counts = this.has('glow') ? 100 : more ? 40 : 15
    const amount = this.rates.perClick * (crit ? counts : 1)
    s.visits += amount
    s.lifetime += amount
    if (s.era === 7) this.pulse()
    this.emit({ type: 'click', amount, crit })
  }

  /** Fetches the button back from wherever it has got to. */
  catchButton() {
    const { walk } = this.state
    if (walk.out <= 0) return
    walk.out = 0
    walk.caught += 1
    this.earn('button', 10 * this.rates.perSecond + 10 * this.rates.perClick)
    this.emit({ type: 'caught' })
  }

  // ————————————————————————————————————————————————— the blog

  /** Any key will do. */
  type(letters = 6) {
    const { blog, era } = this.state
    if (!this.has('blog') || blog.choosing || blog.rest > 0 || era > 6) return
    blog.draft += letters
    this.emit({ type: 'typed' })
    if (blog.draft >= DRAFTS[blog.text].text.length) this.finishDraft()
  }

  private finishDraft() {
    const { blog } = this.state
    if (this.has('headline')) {
      blog.choosing = true
      blog.helper = 0
    } else this.publish(0)
  }

  /** What a post would pay with each kind of headline, and how likely it is to. */
  headline(nerve: Nerve) {
    const loud = this.has('type4')
    return {
      title: DRAFTS[this.state.blog.text].titles[nerve],
      pays: this.worth('blog', 13, 14) * NERVE_PAYS[nerve],
      odds: [1, loud ? 0.8 : 0.65, loud ? 0.5 : 0.32][nerve],
    }
  }

  publish(nerve: Nerve, byHand = true) {
    const s = this.state
    const { title, pays, odds } = this.headline(nerve)
    const worked = chance(odds)
    const paid = worked ? pays * (byHand ? 1 : 0.5) : 0
    s.blog = {
      ...s.blog,
      draft: 0,
      choosing: false,
      rest: this.has('boxes3') ? 6.5 : 13,
      helper: 0,
      text: (s.blog.text + 1) % DRAFTS.length,
      written: s.blog.written + 1,
      posts: [{ id: newId(), title, nerve, paid }, ...s.blog.posts],
      echoes:
        paid && this.has('newsletter')
          ? [...s.blog.echoes, { in: 9, amount: paid * 0.75 }]
          : s.blog.echoes,
    }
    this.earn('blog', paid)
    this.emit({ type: 'published', worked, nerve })
  }

  // ————————————————————————————————————————————————— things that break

  fix(id: number, byHand = true) {
    const s = this.state
    const bug = s.bugs.list.find((one) => one.id === id)
    if (!bug) return
    s.bugs = {
      ...s.bugs,
      list: s.bugs.list.filter((one) => one !== bug),
      fixed: s.bugs.fixed + (byHand ? 1 : 0),
    }
    if (bug.feature) s.frenzy = FRENZY_LASTS * (this.look(6, 1) ? 2 : 1)
    else if (byHand) this.earn('bug', this.worth('bugs', 3, 4))
    this.work()
    this.emit({ type: 'fixed', id, feature: bug.feature, byHand })
  }

  // ————————————————————————————————————————————————— two buttons

  private newTest(): Test {
    const { label } = this.state.tests
    const other = deal('button', BUTTONS.length)
    return {
      id: newId(),
      labels: [label, other === label ? (other + 1) % BUTTONS.length : other],
      better: chance(0.5) ? 1 : 0,
      gap: between(0.12, 0.26),
      age: 0,
      noise: [between(-0.2, 0.2), between(-0.2, 0.2)],
      picked: -1,
      rest: 0,
    }
  }

  /** What getting it right would pay this second. */
  testPays(test: Test) {
    return this.worth('tests', 3 + 13 * this.early(test), 6)
  }

  /** Goes with one of the two. The earlier it is called, the more it is worth. */
  call(side: 0 | 1, byHand = true) {
    const s = this.state
    const test = s.tests.now
    if (!test || test.picked >= 0) return
    const right = side === test.better
    const early = this.early(test)
    const pays = this.testPays(test) * (byHand ? 1 : 0.5)
    s.tests = {
      ...s.tests,
      now: { ...test, picked: side, rest: 1.8 },
      label: test.labels[side],
      right: s.tests.right + (right ? 1 : 0),
      wrong: s.tests.wrong + (right ? 0 : 1),
    }
    if (right) this.earn('tests', pays)
    this.emit({ type: 'called', right, early: early > 0.5 })
  }

  /** 1 when a test has just started, 0 once it is sure. */
  early({ age }: Test) {
    return Math.max(0, 1 - age / TEST_SETTLES)
  }

  /** How each side of a test looks to be doing, from 0 to 1. */
  showing({ better, gap, noise }: Test, side: 0 | 1) {
    const lead = side === better ? gap / 2 : -gap / 2
    return Math.max(0.04, Math.min(0.98, 0.5 + lead + noise[side]))
  }

  // ————————————————————————————————————————————————— pop-ups

  adPays(age: number) {
    const ripe = adRipeness(age)
    const slots = 1.25 ** (this.state.owned.slot ?? 0)
    return (
      this.cash() * (0.25 + ripe * 0.45 + (ripe === 1 ? 0.3 : 0)) * slots * (this.pays.ads ?? 1)
    )
  }

  closeAd(id: number, byHand = true) {
    const s = this.state
    const ad = s.ads.list.find((one) => one.id === id)
    if (!ad) return
    const amount = this.adPays(ad.age) * (byHand ? 1 : 0.5)
    s.ads = { ...s.ads, list: s.ads.list.filter((one) => one !== ad), closed: s.ads.closed + 1 }
    this.bank(`ad-${id}`, amount)
  }

  // ————————————————————————————————————————————————— sponsors

  private ring() {
    const s = this.state
    const left = BRANDS.map((_, index) => index).filter((one) => !s.sponsors.signed.includes(one))
    if (!left.length) return
    s.sponsors = {
      ...s.sponsors,
      call: {
        id: newId(),
        brand: pick(left),
        offer: this.cash() * between(5, 9) * (this.pays.sponsors ?? 1),
        asks: 0,
        left: RING_LASTS * this.patience(),
      },
    }
    this.emit({ type: 'ringing' })
  }

  /** Asks for more. They might give it, and they might hang up. */
  haggle() {
    const s = this.state
    const { call } = s.sponsors
    if (!call) return
    if (!chance(STAYS[Math.min(call.asks, STAYS.length - 1)])) {
      this.hangUp(true)
      return
    }
    const next: Call = {
      ...call,
      asks: call.asks + 1,
      offer: call.offer * 1.55,
      // They're listening. There is time to think about it.
      left: Math.max(call.left, 9 * this.patience()),
    }
    s.sponsors = { ...s.sponsors, call: next }
    this.emit({ type: 'raised' })
  }

  private hangUp(theirs: boolean) {
    const s = this.state
    s.sponsors = {
      ...s.sponsors,
      call: null,
      next: between(11, 18),
      lost: s.sponsors.lost + 1,
    }
    if (theirs) this.emit({ type: 'hungup' })
  }

  sign(byHand = true) {
    const s = this.state
    const { call } = s.sponsors
    if (!call) return
    s.sponsors = {
      ...s.sponsors,
      call: null,
      next: between(14, 24),
      signed: [...s.sponsors.signed, call.brand],
    }
    this.bank('sponsors', call.offer * (byHand ? 1 : 0.6))
    this.work()
    this.emit({ type: 'signed' })
  }

  // ————————————————————————————————————————————————— the Feed

  private patience() {
    return this.has('boxes5') ? 1.5 : 1
  }

  /** How long a trend lasts. The longer the streak, the quicker everybody is. */
  trendLasts() {
    return Math.max(4.5, 8 - this.state.feed.streak * 0.3) * this.patience()
  }

  feedPays() {
    return this.worth('feed', 3 * (1 + 0.25 * this.state.feed.streak), 3)
  }

  private newTrend() {
    const s = this.state
    const shot = deal('trend', SHOTS.length)
    // One of each thing, or there would be two right answers.
    const others = shuffle(SHOTS.map((_, index) => index)).filter(
      (one, at, all) =>
        SHOTS[one].thing !== SHOTS[shot].thing &&
        all.findIndex((two) => SHOTS[two].thing === SHOTS[one].thing) === at
    )
    const trend: Trend = {
      id: newId(),
      shot,
      choices: shuffle([shot, ...others.slice(0, 3)]),
      left: this.trendLasts(),
      picked: -1,
    }
    s.feed = { ...s.feed, trend }
    this.emit({ type: 'trending' })
  }

  post(shot: number, byHand = true) {
    const s = this.state
    const { trend } = s.feed
    if (!trend || trend.picked >= 0) return
    const hit = shot === trend.shot
    const pays = this.feedPays() * (byHand ? 1 : 0.5)
    const streak = hit ? s.feed.streak + (byHand ? 1 : 0) : 0
    const viral = streak >= VIRAL_AT
    s.feed = {
      ...s.feed,
      trend: { ...trend, picked: shot, left: hit ? 0.7 : 1.4 },
      streak: viral ? 0 : streak,
      hits: s.feed.hits + (hit ? 1 : 0),
      best: Math.max(s.feed.best, streak),
    }
    if (hit) this.earn('feed', pays)
    if (viral) {
      s.viral = VIRAL_LASTS
      this.work()
      this.emit({ type: 'viral' })
    }
    this.emit({ type: 'posted', hit, streak })
  }

  // ————————————————————————————————————————————————— questions

  chatPays() {
    return this.worth('chat', 8, 6)
  }

  /** `which` is the answer as it was written, so 0 is the kind one. */
  answer(id: number, which: number, byHand = true) {
    const s = this.state
    const one = s.chat.list.find((chat) => chat.id === id)
    if (!one || one.said >= 0) return
    const right = which === 0
    s.chat = {
      ...s.chat,
      list: s.chat.list.map((chat) => (chat === one ? { ...chat, said: which, left: 1.7 } : chat)),
      helped: s.chat.helped + (right ? 1 : 0),
    }
    if (right) this.earn(`chat-${id}`, this.chatPays() * (byHand ? 1 : 0.5))
    this.emit({ type: 'answered', right, id })
  }

  // ————————————————————————————————————————————————— the form

  answerCaptcha(picked: number[]) {
    const s = this.state
    const { cells, right } = PUZZLES[s.captcha.puzzle]
    if (!cells.every((_, index) => right.includes(index) === picked.includes(index))) {
      this.nextPuzzle()
      this.emit({ type: 'wrong' })
      return
    }
    s.captcha = {
      ...s.captcha,
      open: false,
      waiting: 0,
      next: between(40, 60),
      verified: 25,
      solved: s.captcha.solved + 1,
    }
    this.work()
    this.emit({ type: 'verified' })
  }

  private nextPuzzle() {
    this.state.captcha = { ...this.state.captcha, puzzle: deal('puzzle', PUZZLES.length) }
  }

  // ————————————————————————————————————————————————— out in space

  cables() {
    return 1 + (this.state.owned.cable ?? 0)
  }

  link(id: number) {
    const { space } = this.state
    const site = space.list.find((one) => one.id === id)
    if (!site) return
    if (site.broken) {
      this.setDrifter(id, { broken: false })
      this.emit({ type: 'linked', id })
      return
    }
    if (site.linked) {
      this.tug(id, 0.05)
      return
    }
    if (space.list.filter(({ linked }) => linked).length >= this.cables()) {
      this.emit({ type: 'wrong' })
      return
    }
    this.setDrifter(id, { linked: true })
    this.emit({ type: 'linked', id })
  }

  private setDrifter(id: number, change: Partial<GameState['space']['list'][number]>) {
    const { space } = this.state
    space.list = space.list.map((one) => (one.id === id ? { ...one, ...change } : one))
  }

  private pull() {
    return 0.11 * (this.has('heavier') ? 2 : 1) * (this.has('gravity') ? 3 : 1)
  }

  private tug(id: number, by: number) {
    const site = this.state.space.list.find((one) => one.id === id)
    if (site) site.distance -= (by * (this.has('heavier') ? 1.5 : 1)) / Math.sqrt(site.weight)
  }

  /** Pressing the planet gives every cable a pull. */
  private pulse() {
    const { space } = this.state
    if (space.last >= 0) {
      space.last += 1
      return
    }
    const pull = this.has('orbit') ? 0.05 : 0.025
    for (const { id, linked, broken } of space.list) if (linked && !broken) this.tug(id, pull)
  }

  private swallow(id: number) {
    const s = this.state
    const site = s.space.list.find((one) => one.id === id)
    if (!site) return
    s.space.list = s.space.list.filter((one) => one !== site)
    s.space.swallowed += 1
    const worth = (this.has('ring') ? 2 : 1) * (this.has('gravity') ? 3 : 1)
    s.space.left = Math.max(0, s.space.left - 0.021 * site.weight * worth)
    this.earn('planet', 6 * site.weight * this.rates.perSecond + 10 * this.rates.perClick)
    this.emit({ type: 'swallowed', id, weight: site.weight })
    if (s.space.left <= 0) {
      s.space.list = []
      s.space.last = 0
      this.say(LAST_ONE, true)
    }
  }

  private drift(dt: number) {
    const { space } = this.state
    if (space.last >= 0) {
      if (space.last >= LAST_PULLS) this.end()
      return
    }
    space.next -= dt
    if (space.next <= 0 && space.list.length < 5 + this.cables() * 1.5) {
      space.next = between(0.9, 2)
      const size = this.has('reach') ? pick([0, 1, 1, 2, 2]) : pick([0, 0, 0, 1])
      space.list = [
        ...space.list,
        {
          id: newId(),
          name: size * 100 + deal(`site${size}`, WEBSITES[size].length),
          weight: [1, 2, 5][size],
          distance: between(0.75, 1.02),
          angle: this.clearSky(),
          turn: between(0.02, 0.07) * (chance(0.5) ? 1 : -1),
          linked: false,
          broken: false,
        },
      ]
    }
    space.nextBreak -= dt
    if (space.nextBreak <= 0) {
      space.nextBreak = between(9, 16)
      const whole = space.list.filter(({ linked, broken }) => linked && !broken)
      if (whole.length) {
        const { id } = pick(whole)
        this.setDrifter(id, { broken: true })
        this.emit({ type: 'broken', id })
      }
    }
    if (this.has('autolink')) {
      space.agent += dt
      if (space.agent > 1.6) {
        space.agent = 0
        const loose = space.list.filter(({ linked }) => !linked)
        const linked = space.list.length - loose.length
        if (loose.length && linked < this.cables())
          this.link(loose.sort((a, b) => b.weight - a.weight)[0].id)
      }
    }
    for (const site of space.list) {
      site.angle += site.turn * dt
      if (site.angle > SKY[1]) site.turn = -Math.abs(site.turn)
      else if (site.angle < SKY[0]) site.turn = Math.abs(site.turn)
      if (!site.linked) continue
      if (site.broken) site.distance = Math.min(1.02, site.distance + 0.03 * dt)
      else site.distance -= (this.pull() * dt) / site.weight
    }
    for (const { id, distance } of space.list) if (distance <= 0) this.swallow(id)
  }

  /** Somewhere to turn up, away from whoever is already there. */
  private clearSky() {
    const { list } = this.state.space
    const room = (angle: number) =>
      Math.min(10, ...list.map((site) => Math.abs(site.angle - angle)))
    return Array.from({ length: 5 }, () => between(...SKY)).sort((a, b) => room(b) - room(a))[0]
  }

  // ————————————————————————————————————————————————— taking it apart

  private end() {
    const s = this.state
    s.space.list = []
    s.space.swallowed += 1
    this.enter(8)
    s.line = ''
  }

  /** The next thing to take down, once it has everything. */
  nextGoodbye() {
    const { era, ending } = this.state
    return era === 8 && ending >= 0 ? (ENDING[ending] ?? null) : null
  }

  goodbye() {
    const s = this.state
    const step = this.nextGoodbye()
    if (!step) return
    s.ending += 1
    s.visits = Math.round(10 ** (Math.log10(Math.max(1, s.lifetime)) * step.leaves))
    if (!step.before) {
      s.finishedIn = s.playedFor
      s.era = 9
      this.emit({ type: 'era', era: 9 })
    } else {
      // The first one lets the page back out. After that it comes apart a piece at a time.
      if (s.back < 0) s.back = this.when('last') - 0.005
      this.say(step.says, true)
      if (s.ending === ENDING.length - 1) this.say(BEFORE_LAST)
    }
    this.emit({ type: 'ending', step: s.ending })
  }

  /** The very last thing on the list. */
  launch() {
    this.state.done = { ...this.state.done, publish: Math.round(this.state.finishedIn) }
  }

  /** The moment of the site that is on the screen. */
  private view() {
    if (this.visiting >= 0) return this.visiting
    return this.state.back >= 0 ? this.state.back : Infinity
  }

  /** When something was first done, or never. */
  when(id: string) {
    return this.state.done[id] ?? this.state.first[id] ?? Infinity
  }

  /** Every moment something changed, in order. */
  moments() {
    const { done, first } = this.state
    return [...Object.entries(done), ...Object.entries(first)]
      .filter(([id]) => TODO[id]?.era < 7 && id !== 'last')
      .map(([, at]) => at)
      .sort((a, b) => a - b)
  }

  /** The last thing that had been done at the moment on the screen. */
  latest() {
    const { done, first } = this.state
    const view = this.view()
    let latest: string | null = null
    let at = -1
    for (const [id, then] of [...Object.entries(done), ...Object.entries(first)])
      if (TODO[id] && then <= view && then > at) [latest, at] = [id, then]
    return latest === null ? null : TODO[latest]
  }

  /** How well each part of the page is looked after. */
  care(): Care {
    const care: Care = { paint: 1, type: 1, hero: 1, button: 1, boxes: 1, strips: 1, photo: 1 }
    const view = this.view()
    for (const id in this.state.done) {
      const sets = TODO[id]?.sets
      if (!sets || this.state.done[id] > view) continue
      for (const part in sets)
        care[part as keyof Care] = Math.max(care[part as keyof Care], sets[part as keyof Care]!)
    }
    return care
  }

  /** What there is to look at: a website and how far along it is, a planet, or a page of text. */
  face(): Era {
    const { era } = this.state
    if (this.view() === Infinity && era > 6) return era
    return this.care().hero as Era
  }

  /** How far gone the raccoon is, from 0 to 1. It's a little further with everything it gets. */
  greed() {
    if (this.face() === 7 || this.face() === 8) return 1
    const late = TODOS.filter(({ era, grows }) => !grows && era > 3 && era < 7)
    const got = late.filter(({ id }) => this.shows(id)).length / late.length
    return Math.round(0.85 * got ** 1.5 * 20) / 20
  }

  /** Whether something bought is on the page. */
  shows(id: string) {
    const at = this.when(id)
    return at < Infinity && at <= this.view()
  }

  /** How many of something there are to see. */
  count(id: string) {
    const owned = this.state.owned[id] ?? 0
    if (!this.shows(id)) return 0
    const since = this.view() - this.when(id)
    return Math.ceil(owned * Math.min(1, 0.05 + since / 300))
  }

  /** How far the page has started to bend under its own weight. */
  bend() {
    if (!this.shows('huge')) return 0
    const photos = Math.min(this.count('huge') / 50, 1)
    return (
      0.12 * photos +
      (this.shows('scroll') ? 0.08 : 0) +
      (this.shows('scales') ? 0.3 : 0) +
      (this.shows('unweigh') ? 0.5 : 0)
    )
  }

  /** Everything the page has, for the stylesheet to go by. */
  features() {
    const { done, owned } = this.state
    return [...Object.keys(done), ...Object.keys(owned)].filter((id) => this.shows(id)).join(' ')
  }

  // ————————————————————————————————————————————————— the passing of time

  tick(dt: number) {
    const s = this.state
    if (s.era === 9) return
    s.playedFor += dt
    this.talk(dt)
    if (s.era === 8) {
      this.unbuild(dt)
      return
    }

    const earned = this.rates.perSecond * dt
    s.visits += earned
    s.lifetime += earned
    if (this.rates.takes) this.bank('', this.rates.takes * dt)
    if (s.frenzy) s.frenzy = Math.max(0, s.frenzy - dt)
    if (s.viral) s.viral = Math.max(0, s.viral - dt)

    if (s.era === 7) this.drift(dt)
    else {
      if (this.has('blog')) this.tickBlog(dt)
      if (this.has('js')) this.tickBugs(dt)
      if (this.has('ads')) this.tickAds(dt)
      if (this.has('sponsors')) this.tickSponsors(dt)
      if (this.has('tests')) this.tickTests(dt)
      if (this.has('chat')) this.tickChat(dt)
      if (this.has('captcha')) this.tickCaptcha(dt)
      if (this.has('drift')) this.tickWalk(dt)
    }
    if (this.has('feed')) this.tickFeed(dt)
    this.work()
  }

  /** Takes the site back a job at a time, until whatever is leaving has never been there. */
  private unbuild(dt: number) {
    const s = this.state
    const step = ENDING[s.ending - 1]
    if (!step?.before || s.back < 0) return
    const until = this.when(step.before)
    if (s.back < until) return
    this.peel -= dt
    if (this.peel > 0) return
    const left = this.moments().filter((at) => at >= until && at <= s.back)
    s.back = (left.at(-1) ?? until) - 0.005
    this.peel = Math.min(0.42, 3.4 / Math.max(1, left.length))
    this.emit({ type: 'peeled' })
  }

  private tickBlog(dt: number) {
    const { blog } = this.state
    if (blog.echoes.length) {
      for (const echo of blog.echoes) echo.in -= dt
      for (const { amount } of blog.echoes.filter((echo) => echo.in <= 0))
        this.earn('newsletter', amount)
      if (blog.echoes.some((echo) => echo.in <= 0))
        blog.echoes = blog.echoes.filter((echo) => echo.in > 0)
    }
    if (blog.rest > 0) {
      blog.rest = Math.max(0, blog.rest - dt)
      if (!blog.rest) this.emit({ type: 'idea' })
      return
    }
    if (!this.has('pigeon')) return
    if (blog.choosing) {
      // It waits to see whether anybody has a view. It doesn't hold with lying.
      blog.helper += dt
      if (blog.helper > 8) this.publish(1, false)
    } else {
      blog.draft += dt * 8
      if (blog.draft >= DRAFTS[blog.text].text.length) this.finishDraft()
    }
  }

  private tickBugs(dt: number) {
    const { bugs } = this.state
    const add = (feature: boolean) => {
      const id = newId()
      bugs.list = [
        ...bugs.list,
        {
          id,
          feature,
          left: feature ? 15 : Infinity,
          spot: Math.random(),
          kind: Math.floor(Math.random() * 100),
        },
      ]
      this.emit({ type: 'broke', id })
    }
    bugs.next -= dt
    if (bugs.next <= 0) {
      bugs.next = between(9, 15)
      if (bugs.list.length < BUG_ROOM) add(false)
    }
    if (this.has('feature')) {
      bugs.nextFeature -= dt
      if (bugs.nextFeature <= 0) {
        bugs.nextFeature = between(50, 80)
        add(true)
      }
      for (const bug of bugs.list) if (bug.feature) bug.left -= dt
      if (bugs.list.some(({ left }) => left <= 0))
        bugs.list = bugs.list.filter(({ left }) => left > 0)
    }
    if (this.has('mole')) {
      bugs.helper += dt
      const oldest = bugs.list.find(({ feature }) => !feature)
      if (bugs.helper > 12 && oldest) {
        bugs.helper = 0
        this.fix(oldest.id, false)
      }
    }
  }

  private tickTests(dt: number) {
    const { tests } = this.state
    const test = tests.now
    if (!test) {
      tests.next -= dt
      if (tests.next <= 0) tests.now = this.newTest()
      return
    }
    if (test.picked >= 0) {
      test.rest -= dt
      if (test.rest <= 0) {
        tests.now = null
        tests.next = between(4, 8)
      }
      return
    }
    test.age += dt
    // All over the place to begin with. It wanders less the more people have seen it.
    const wild = 0.34 * this.early(test) + 0.012
    for (const side of [0, 1] as const)
      test.noise[side] +=
        (Math.random() - 0.5) * wild * 9 * Math.sqrt(dt) * 0.55 - test.noise[side] * dt * 1.6
    if (this.has('goose') && test.age > TEST_SETTLES * 1.2) this.call(test.better, false)
    else if (test.age > TEST_FIZZLES) {
      tests.now = null
      tests.next = between(4, 8)
    }
  }

  private tickAds(dt: number) {
    const s = this.state
    const { ads } = s
    const room = (this.has('boxes4') ? 3 : 2) + (s.owned.slot ?? 0)
    ads.next -= dt
    const open = () => {
      ads.list = [...ads.list, { id: newId(), ad: deal('ad', ADS.length), age: 0 }]
      this.emit({ type: 'popup' })
    }
    if (ads.next <= 0) {
      ads.next = between(4, 7)
      if (ads.list.length < room) open()
    }
    for (const ad of ads.list) {
      ad.age += dt
      if (ad.age < AD_BREEDS || ads.list.length > room) continue
      ad.age = AD_RIPE + 1
      open()
    }
    if (!this.has('frog')) return
    ads.helper += dt
    const late = ads.list.find(({ age }) => age > AD_RIPE + 4)
    if (ads.helper > 3 && late) {
      ads.helper = 0
      this.closeAd(late.id, false)
    }
  }

  private tickSponsors(dt: number) {
    const { sponsors } = this.state
    const { call } = sponsors
    if (!call) {
      sponsors.next -= dt
      if (sponsors.next <= 0) this.ring()
      return
    }
    call.left -= dt
    if (call.left > 0) return
    if (this.has('parrot')) this.sign(false)
    else this.hangUp(true)
  }

  private tickFeed(dt: number) {
    const s = this.state
    const { feed } = s
    const { trend } = feed
    if (!trend) {
      feed.rest -= dt
      if (feed.rest <= 0) this.newTrend()
      return
    }
    trend.left -= dt
    if (trend.left > 0) return
    if (trend.picked < 0 && this.has('cat')) {
      // It knows what it's doing, but it isn't the player's streak.
      this.post(trend.shot, false)
      return
    }
    const hit = trend.picked === trend.shot
    s.feed = {
      ...feed,
      trend: null,
      streak: trend.picked < 0 ? 0 : feed.streak,
      rest: hit ? between(1.4, 3) : between(5, 8),
    }
  }

  private tickChat(dt: number) {
    const s = this.state
    const { chat } = s
    chat.next -= dt
    if (chat.next <= 0) {
      chat.next = between(9, 16)
      if (chat.list.length < CHAT_ROOM) {
        chat.list = [
          ...chat.list,
          {
            id: newId(),
            question: deal('question', QUESTIONS.length),
            order: shuffle([0, 1, 2]),
            left: CHAT_LASTS * this.patience(),
            said: -1,
          },
        ]
        this.emit({ type: 'asked' })
      }
    }
    for (const one of chat.list) one.left -= dt
    const late = chat.list.find(({ left, said }) => left <= 0 && said < 0)
    if (late && this.has('dog')) this.answer(late.id, 0, false)
    if (s.chat.list.some(({ left }) => left <= 0))
      s.chat = { ...s.chat, list: s.chat.list.filter(({ left }) => left > 0) }
  }

  private tickCaptcha(dt: number) {
    const { captcha } = this.state
    if (captcha.verified) captcha.verified = Math.max(0, captcha.verified - dt)
    if (captcha.open) {
      captcha.waiting += dt
      return
    }
    captcha.next -= dt
    if (captcha.next > 0) return
    this.nextPuzzle()
    this.state.captcha.open = true
    this.state.captcha.waiting = 0
  }

  private tickWalk(dt: number) {
    const { walk } = this.state
    if (walk.out > 0) {
      walk.out = Math.max(0, walk.out - dt)
      return
    }
    walk.next -= dt
    if (walk.next > 0) return
    walk.next = between(24, 40)
    walk.out = 16
    this.emit({ type: 'walk' })
  }

  /** Someone was away. The visits kept coming, everything else waited. */
  away(seconds: number) {
    const s = this.state
    if (s.era > 7) return 0
    const counted = Math.min(seconds, 60 * 60)
    const amount = this.rates.perSecond * counted * 0.5
    s.visits += amount
    s.lifetime += amount
    this.bank('', this.rates.takes * counted * 0.5)
    return amount
  }
}

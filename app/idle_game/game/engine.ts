import {
  ENDING,
  CONFESSION,
  LAST_ONE,
  LATIN,
  MUSING,
  HESITATING,
  WAKING,
  BEFORE_LAST,
} from './story'
import { TODO, TODOS, type Todo } from './todos'
import type { Care, Era, GameEvent, GameState, PostKind, Server, Test, Topic } from './types'
import {
  ADS,
  BUTTONS,
  DRAFTS,
  HEADLINES,
  NICE_MESSAGES,
  PUZZLES,
  SPAM_MESSAGES,
  WEBSITES,
} from './words'

export const SAVE_VERSION = 2

const between = (low: number, high: number) => low + Math.random() * (high - low)
const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]
const chance = (odds: number) => Math.random() < odds

// The numbers that make up the feel of each job.
export const GUESTBOOK_ROOM = 6
export const POST_ROOM = 5
const POST_LIFE: Record<PostKind, number> = { plain: 80, evergreen: 170, take: 45, list: 70 }
const POST_POWER: Record<PostKind, number> = { plain: 0.3, evergreen: 0.25, take: 0.75, list: 0.25 }
export const BUG_ROOM = 6
export const FRENZY_TIMES = 5
const FRENZY_LASTS = 13
/** How long before a test can't get any surer, and how long before nobody remembers it. */
export const TEST_SETTLES = 13
const TEST_FIZZLES = 30
export const LIFT_TIMES = 1.6
const LIFT_ROOM = 120
/** Where a server starts to need somebody. */
export const SERVER_BUSY = 0.68
const RESTART_TAKES = 1.3
const CRASH_TAKES = 8
export const SPIKE_TIMES = 1.5
const SPIKE_LASTS = 12
export const SCALE_LASTS = 25
const AD_RIPE = 8
export const FEED_FULL = 12
export const STOCK_ROOM = 9
const VERIFIED_TIMES = 3
/** The part of the sky other websites keep to. Straight down is where the number is. */
const SKY: [number, number] = [-Math.PI - 0.35, 0.35]
export const LAST_PULLS = 24
export const START_LEFT = 9.082

export const TOPICS: Topic[] = ['message', 'post', 'chart', 'bug', 'ad']
/** What each of them comes from. */
const MADE_BY: Record<Topic, string> = {
  message: 'guestbook',
  post: 'blog',
  chart: 'experiment',
  bug: 'js',
  ad: 'ads',
}
/** Something turns up on the list a while before it can be paid for, but not a long while. */
const SEEN_FROM = 14

const MILESTONES = [10, 25, 50, 75, 100, 125, 150]
export const milestones = (owned: number) => MILESTONES.filter((mark) => owned >= mark).length
export const nextMilestone = (owned: number) => MILESTONES.find((mark) => owned < mark)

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
  clicks: 0,
  era: 1,
  looks: {},
  done: {},
  owned: {},
  first: {},
  line: LATIN,
  lineAge: 0,
  lineQueue: [],
  said: {},
  stock: { message: 0, post: 0, chart: 0, bug: 0, ad: 0 },
  guestbook: { queue: [], next: 1, helper: 0, regulars: 0, binned: 0 },
  blog: { draft: 0, text: 0, options: [], waiting: 0, posts: [], written: 0 },
  bugs: { list: [], next: 3, nextFeature: 12, checks: 0, fixed: 0 },
  frenzy: 0,
  tests: { list: [], lift: 0, label: 0, right: 0, wrong: 0 },
  ads: { list: [], next: 2, agent: 0, closed: 0, earned: 0 },
  servers: { list: [], spike: 0, nextSpike: 40, scaled: 0, crashed: 0 },
  feed: {
    trend: null,
    next: 'post',
    patience: 0,
    rest: 3,
    hype: 0,
    helper: 0,
    posted: [],
    hits: 0,
  },
  captcha: { next: 6, puzzle: 0, open: false, waiting: 0, verified: 0, solved: 0 },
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

export type Rates = { perSecond: number; perClick: number; parts: Record<string, number> }

/**
 * The whole game, with nothing in it about how it looks. Lists are replaced rather than changed, so
 * whoever draws them can tell by looking.
 */
export class Game {
  state: GameState
  rates: Rates = { perSecond: 0, perClick: 1, parts: {} }
  /** An earlier moment of the site being looked at again, once it is all over. -1 is not at all. */
  visiting = -1
  private peel = 0
  private listeners = new Set<(event: GameEvent) => void>()

  constructor(state: GameState = freshState()) {
    this.state = state
    for (const list of [
      state.guestbook.queue,
      state.blog.posts,
      state.bugs.list,
      state.ads.list,
      state.servers.list,
      state.tests.list,
      state.feed.posted,
      state.space.list,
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
    const s = this.state
    let click = 1
    let clickTimes = 1
    let clickShare = 0
    let times = 1
    const boosts: Record<string, number> = {}
    for (const id in s.done) {
      const todo = TODO[id]
      if (!todo) continue
      click += todo.click ?? 0
      // The first few of these are small enough that every press gets them as well.
      clickTimes *= (todo.clickTimes ?? 1) * (todo.era === 1 ? (todo.times ?? 1) : 1)
      clickShare += todo.clickShare ?? 0
      times *= todo.times ?? 1
      for (const other in todo.boosts) boosts[other] = (boosts[other] ?? 1) * todo.boosts[other]
    }
    const boost = (id: string, by: number) => (boosts[id] = (boosts[id] ?? 1) * by)
    if (this.look(2, 0)) boost('sticker', 2)
    if (this.look(2, 1)) clickTimes *= 3
    if (this.look(3, 0)) boost('keyword', 2)
    if (this.look(3, 2)) clickTimes *= 3
    if (this.look(4, 2)) boost('backlink', 2)
    if (this.look(5, 0)) boost('intern', 2)
    if (this.look(6, 0)) boost('library', 2)

    let base = 0
    for (const id in s.owned) {
      const { brings = 0 } = TODO[id]
      base += s.owned[id] * brings * 2 ** milestones(s.owned[id]) * (boosts[id] ?? 1)
    }

    const up = s.servers.list.filter(({ down }) => !down).length
    const parts: Record<string, number> = {
      list: times,
      bars: 1.2 ** (s.owned.bar ?? 0),
      regulars: 1 + s.guestbook.regulars * 0.01,
      blog:
        1 +
        s.blog.posts.reduce(
          (sum, { kind, fresh }) => sum + POST_POWER[kind] * (0.4 + fresh * 0.6),
          0
        ) *
          (this.look(3, 1) ? 1.5 : 1),
      bugs: 0.95 ** s.bugs.list.filter(({ feature }) => !feature).length,
      tests: s.tests.lift > 0 ? LIFT_TIMES : 1,
      bought: 1.15 ** (s.owned.acquire ?? 0),
      ads: 0.97 ** s.ads.list.length,
      servers: 1 + 0.25 * (this.has('orbit') ? s.servers.list.length : up),
      spike: s.servers.spike > 0 ? SPIKE_TIMES : 1,
      feed: 1 + s.feed.hype * 0.12,
      frenzy: s.frenzy > 0 ? FRENZY_TIMES : 1,
      human: s.captcha.verified > 0 ? VERIFIED_TIMES : 1,
      robots: s.captcha.waiting > 25 ? 0.8 : 1,
    }
    let all = 1
    for (const name in parts) all *= parts[name]
    const perSecond = s.era >= 8 ? 0 : base * all
    this.rates = {
      perSecond,
      perClick:
        s.era >= 8
          ? 0
          : click * clickTimes * (s.frenzy > 0 ? FRENZY_TIMES : 1) + clickShare * perSecond,
      parts,
    }
  }

  /** So many seconds of visits, all at once. */
  private burst(from: string, seconds: number, clicks = 0) {
    this.earn(from, seconds * this.rates.perSecond + clicks * this.rates.perClick)
  }

  private earn(from: string, amount: number) {
    if (amount <= 0) return
    this.state.visits += amount
    this.state.lifetime += amount
    this.emit({ type: 'gain', from, amount })
  }

  /** Keeps one for the Feed. */
  private keep(topic: Topic) {
    const { state } = this
    state.stock = { ...state.stock, [topic]: Math.min(state.stock[topic] + 1, STOCK_ROOM) }
  }

  // ————————————————————————————————————————————————— what Lorem says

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
    once.sort((a, b) => Number(a.cash ?? 0) - Number(b.cash ?? 0) || a.cost - b.cost)
    // Only the last two ways of bringing people in. The ones before stop being worth it.
    const crowds = again.filter(({ brings }) => brings).slice(-2)
    return { once, again: again.filter((todo) => !todo.brings || crowds.includes(todo)) }
  }

  /** Whether he has thought of it yet. */
  private seen(todo: Todo) {
    const s = this.state
    if (!(todo.needs ?? []).every((id) => this.owns(id))) return false
    if (this.owns(todo.id)) return true
    if (todo.id === 'last' && !this.everythingElse()) return false
    const wait = HESITATING[todo.id]
    if (wait && s.playedFor < this.when(wait.after) + wait.lasts) return false
    if (todo.cash) return s.ads.earned * 4 >= todo.cost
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

  /** How finished the site is, out of 100. It goes down whenever he thinks of something else. */
  finished() {
    const s = this.state
    if (s.era === 9) return 100
    if (s.era === 8) return 99
    if (s.era === 7) return Math.min(99, Math.round(60 + 39 * (1 - s.space.left / START_LEFT)))
    if (s.clicks < 11) return 0
    const done = Object.keys(s.done).length
    const left = this.open().once.length
    return left ? Math.min(99, Math.round((100 * done) / (done + left * 1.5))) : 100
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
      if (milestones(owned + 1) > milestones(owned)) this.emit({ type: 'milestone', id })
    } else {
      s.done = { ...s.done, [id]: this.stamp() }
    }
    if (first && todo.says) this.say(todo.says, id === 'last')
    if (id === 'picture') this.say(HESITATING.paint2.line)
    if (id === HESITATING.last.after) this.say(HESITATING.last.line)
    if (todo.sets?.paint) s.looks = { ...s.looks, [todo.sets.paint]: look }

    if (id === 'experiment' || id === 'variant') this.addTest()
    if (id === 'servers') {
      this.addServer()
      this.addServer()
    }
    if (id === 'server') this.addServer()
    if (id === 'orbit') s.servers.list = s.servers.list.map((one) => ({ ...one, load: 0, down: 0 }))
    this.work()
    this.emit({ type: 'bought', id, first })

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
      s.captcha.waiting = 0
      s.walk.out = 0
      s.guestbook.queue = []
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
    const crit = this.has('paint2') && chance(0.03)
    const amount = this.rates.perClick * (crit ? 10 : 1)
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
    this.burst('button', 8, 12)
    this.emit({ type: 'caught' })
  }

  /** Keep it or bin it. */
  judge(id: number, keep: boolean, byHand = true) {
    const s = this.state
    const { queue } = s.guestbook
    const message = queue.find((one) => one.id === id)
    if (!message) return
    const pays = (this.look(2, 2) ? 3 : 1) * (byHand ? 1 : 0.4)
    s.guestbook = { ...s.guestbook, queue: queue.filter((one) => one !== message) }
    if (keep && !message.spam) {
      s.guestbook.regulars = Math.min(s.guestbook.regulars + 1, 100)
      this.keep('message')
      this.burst('guestbook', 5 * pays, 5 * pays)
    } else if (!keep && message.spam) {
      s.guestbook.binned += 1
      this.burst('guestbook', 3 * pays, 3 * pays)
    } else if (keep) {
      // It tells its friends.
      const more = Array.from({ length: 2 }, () => this.message(true))
      s.guestbook.queue = [...s.guestbook.queue, ...more].slice(0, GUESTBOOK_ROOM)
      this.emit({ type: 'wrong' })
    } else this.emit({ type: 'wrong' })
    this.work()
  }

  private message(spam = chance(0.38)) {
    const size = (spam ? SPAM_MESSAGES : NICE_MESSAGES).length
    return { id: newId(), text: deal(spam ? 'spam' : 'nice', size), spam }
  }

  /** Any key will do. */
  type(letters = 4) {
    const { blog, era } = this.state
    if (!this.has('blog') || blog.options.length || era > 6) return
    blog.draft += letters
    this.emit({ type: 'typed' })
    if (blog.draft >= DRAFTS[blog.text].text.length) this.finishDraft()
  }

  private finishDraft() {
    const { blog } = this.state
    if (this.has('headline')) {
      blog.waiting = 0
      blog.options = (['evergreen', 'take', 'list'] as const).map((kind) => ({
        kind,
        title: HEADLINES[kind][deal(kind, HEADLINES[kind].length)],
      }))
    } else this.publish(DRAFTS[blog.text].title, 'plain')
  }

  chooseHeadline(index: number) {
    const option = this.state.blog.options[index]
    if (option) this.publish(option.title, option.kind)
  }

  private publish(title: string, kind: PostKind) {
    const s = this.state
    s.blog = {
      ...s.blog,
      draft: 0,
      options: [],
      waiting: 0,
      text: (s.blog.text + 1) % DRAFTS.length,
      written: s.blog.written + 1,
      posts: [{ id: newId(), title, kind, fresh: 1 }, ...s.blog.posts].slice(0, POST_ROOM),
    }
    this.keep('post')
    this.work()
    this.burst('blog', kind === 'list' ? 25 : 6, 10)
    this.emit({ type: 'published' })
  }

  /** Puts right something that broke. */
  fix(id: number, byHand = true) {
    const s = this.state
    const bug = s.bugs.list.find((one) => one.id === id)
    if (!bug) return
    s.bugs = {
      ...s.bugs,
      list: s.bugs.list.filter((one) => one !== bug),
      fixed: s.bugs.fixed + (byHand ? 1 : 0),
    }
    if (bug.feature) s.frenzy = FRENZY_LASTS
    else {
      this.keep('bug')
      if (byHand) this.burst('bug', 4, 4)
    }
    this.work()
    this.emit({ type: 'fixed', id, feature: bug.feature, byHand })
  }

  private newTest(): Test {
    const { label } = this.state.tests
    const other = deal('button', BUTTONS.length)
    return {
      id: newId(),
      labels: [label, other === label ? (other + 1) % BUTTONS.length : other],
      better: chance(0.5) ? 1 : 0,
      gap: between(0.1, 0.24),
      age: 0,
      noise: [between(-0.2, 0.2), between(-0.2, 0.2)],
      picked: -1,
      rest: 0,
    }
  }

  private addTest() {
    const { tests } = this.state
    tests.list = [...tests.list, this.newTest()]
  }

  /** Goes with one of the two. The earlier it is called, the more it is worth. */
  call(id: number, side: 0 | 1, byHand = true) {
    const s = this.state
    const test = s.tests.list.find((one) => one.id === id)
    if (!test || test.picked >= 0) return
    const right = side === test.better
    const early = this.early(test)
    test.picked = side
    test.rest = 1.7
    s.tests.label = test.labels[side]
    if (right) {
      const lasts = (byHand ? 14 + 22 * early : 14) * (this.look(4, 1) ? 2 : 1)
      s.tests.lift = Math.min(s.tests.lift + lasts, LIFT_ROOM)
      s.tests.right += 1
      this.keep('chart')
      this.burst('tests', byHand ? 5 + 15 * early : 3, 5)
    } else s.tests.wrong += 1
    this.work()
    this.emit({ type: 'called', id, right, early: early > 0.5 })
  }

  /** 1 when a test has just started, 0 once it is sure. */
  early({ age }: Test) {
    return Math.max(0, 1 - age / this.settles())
  }

  private settles() {
    return TEST_SETTLES * (this.has('cookies') ? 0.75 : 1)
  }

  adPays(age: number) {
    const s = this.state
    const ripe = adRipeness(age)
    return (
      (1 + ripe * 3 + (ripe === 1 ? 2 : 0)) *
      1.17 ** Object.keys(s.done).filter((id) => TODO[id]?.era > 4 && TODO[id].sets).length *
      (1 + (s.owned.slot ?? 0) * 0.5) *
      (this.has('acme') ? 3 : 1) *
      (this.look(4, 0) ? 2 : 1) *
      4
    )
  }

  closeAd(id: number, byHand = true) {
    const s = this.state
    const ad = s.ads.list.find((one) => one.id === id)
    if (!ad) return
    const amount = this.adPays(ad.age) * (byHand ? 1 : 0.5)
    s.ads = { ...s.ads, list: s.ads.list.filter((one) => one !== ad), closed: s.ads.closed + 1 }
    s.money += amount
    s.ads.earned += amount
    if (ad.age > AD_RIPE) this.keep('ad')
    this.work()
    this.emit({ type: 'gain', from: `ad-${id}`, amount, money: true })
  }

  /** Off and on again. The others have to carry its people while it is gone. */
  restart(id: number) {
    const s = this.state
    const server = s.servers.list.find((one) => one.id === id)
    if (!server || server.down) return
    // Catching one just before it goes is worth something. Doing it for no reason isn't.
    if (server.load > SERVER_BUSY) this.burst('servers', 4, 2)
    this.setServer(id, { load: 0, down: RESTART_TAKES, restarting: true })
    this.emit({ type: 'restart', id })
  }

  private addServer() {
    const { servers } = this.state
    const load = servers.list.length ? 0.1 : 0.35
    servers.list = [...servers.list, { id: newId(), load, down: 0, restarting: false }]
  }

  private setServer(id: number, change: Partial<Server>) {
    const { servers } = this.state
    servers.list = servers.list.map((one) => (one.id === id ? { ...one, ...change } : one))
    this.work()
  }

  /** What the cloud asks for. */
  scaleCost() {
    return this.adPays(AD_RIPE) * 1.5
  }

  scaleUp() {
    const s = this.state
    const cost = this.scaleCost()
    if (!this.has('cloud') || s.servers.scaled > 0 || s.money < cost) return
    s.money -= cost
    s.servers.scaled = SCALE_LASTS
    s.servers.list = s.servers.list.map((one) => ({ ...one, load: one.load * 0.3, down: 0 }))
    this.work()
    this.emit({ type: 'scaled' })
  }

  /** A crowd, all at once. */
  private spike() {
    const { servers } = this.state
    servers.spike = SPIKE_LASTS * (this.look(6, 2) ? 2 : 1)
    this.work()
    this.emit({ type: 'spike' })
  }

  post(topic: Topic, byHand = true) {
    const s = this.state
    if (!s.stock[topic] || !s.feed.trend) return
    s.stock = { ...s.stock, [topic]: s.stock[topic] - 1 }
    const hit = topic === s.feed.trend
    s.feed = {
      ...s.feed,
      trend: null,
      rest: hit ? between(3, 6) : 2,
      helper: 0,
      hits: s.feed.hits + (hit ? 1 : 0),
      hype: Math.max(0, Math.min(FEED_FULL, s.feed.hype + (hit ? 1 : -1))),
      posted: [{ id: newId(), topic, hit, at: s.playedFor }, ...s.feed.posted].slice(0, 3),
    }
    this.work()
    if (hit) {
      this.burst('feed', byHand ? 10 : 4, 5)
      // Everybody comes round to have a look.
      if (byHand && this.state.servers.list.length) this.spike()
    }
    this.emit({ type: 'posted', hit })
  }

  answerCaptcha(picked: number[]) {
    const s = this.state
    const { cells, right } = PUZZLES[s.captcha.puzzle]
    const passed = cells.every((cell, index) => right.includes(cell) === picked.includes(index))
    if (!passed) {
      this.nextPuzzle()
      this.emit({ type: 'wrong' })
      return false
    }
    s.captcha = {
      ...s.captcha,
      open: false,
      waiting: 0,
      next: between(45, 70),
      verified: this.look(6, 1) ? 50 : 25,
      solved: s.captcha.solved + 1,
    }
    this.work()
    this.emit({ type: 'verified' })
    return true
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
    for (const { id, linked, broken } of space.list) if (linked && !broken) this.tug(id, 0.025)
  }

  private swallow(id: number) {
    const s = this.state
    const site = s.space.list.find((one) => one.id === id)
    if (!site) return
    s.space.list = s.space.list.filter((one) => one !== site)
    s.space.swallowed += 1
    const worth = (this.has('ring') ? 2 : 1) * (this.has('gravity') ? 3 : 1)
    s.space.left = Math.max(0, s.space.left - 0.021 * site.weight * worth)
    this.keep(pick(TOPICS))
    this.burst('planet', 6 * site.weight, 10)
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

  /** The next thing to take down, once he has said why. */
  nextGoodbye() {
    const { era, ending } = this.state
    return era === 8 && ending >= 0 ? (ENDING[ending] ?? null) : null
  }

  goodbye() {
    const s = this.state
    const step = this.nextGoodbye()
    if (!step) return
    s.ending += 1
    s.visits = step.visits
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
    const care: Care = { paint: 1, type: 1, hero: 1, button: 1, boxes: 1, strips: 1 }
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
    if (!this.shows('library')) return 0
    const libraries = Math.min(this.count('library') / 50, 1)
    return (
      0.12 * libraries +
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
    if (s.frenzy) s.frenzy = Math.max(0, s.frenzy - dt)

    if (s.era === 7) this.drift(dt)
    else {
      if (this.has('guestbook')) this.tickGuestbook(dt)
      if (this.has('blog')) this.tickBlog(dt)
      if (this.has('js')) this.tickBugs(dt)
      if (this.has('ads')) this.tickAds(dt)
      if (this.has('captcha')) this.tickCaptcha(dt)
      if (this.has('drift')) this.tickWalk(dt)
      if (s.tests.list.length) this.tickTests(dt)
    }
    if (s.servers.list.length && !this.has('orbit')) this.tickServers(dt)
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

  private tickGuestbook(dt: number) {
    const { guestbook } = this.state
    guestbook.next -= dt
    if (guestbook.next <= 0) {
      guestbook.next = between(4, 8)
      if (guestbook.queue.length < GUESTBOOK_ROOM)
        guestbook.queue = [...guestbook.queue, this.message()]
    }
    if (this.has('john') && guestbook.queue.length) {
      guestbook.helper += dt
      if (guestbook.helper > 9) {
        guestbook.helper = 0
        const [first] = guestbook.queue
        this.judge(first.id, !first.spam, false)
      }
    }
  }

  private tickBlog(dt: number) {
    const { blog } = this.state
    const slower = this.has('follow') ? 2 : 1
    for (const post of blog.posts) post.fresh -= dt / (POST_LIFE[post.kind] * slower)
    if (blog.posts.some(({ fresh }) => fresh <= 0))
      blog.posts = blog.posts.filter(({ fresh }) => fresh > 0)
    if (!this.has('tk')) return
    if (blog.options.length) {
      blog.waiting += dt
      if (blog.waiting > 7) this.chooseHeadline(Math.floor(Math.random() * 3))
    } else {
      blog.draft += dt * 5
      if (blog.draft >= DRAFTS[blog.text].text.length) this.finishDraft()
    }
  }

  private tickBugs(dt: number) {
    const { bugs } = this.state
    const add = (feature: boolean) => {
      bugs.list = [
        ...bugs.list,
        {
          id: newId(),
          feature,
          left: feature ? 15 : Infinity,
          spot: Math.random(),
          kind: Math.floor(Math.random() * 100),
        },
      ]
      this.emit({ type: 'broke', id: bugs.list[bugs.list.length - 1].id })
    }
    bugs.next -= dt
    if (bugs.next <= 0) {
      bugs.next = between(7, 12)
      if (bugs.list.length < BUG_ROOM) add(false)
    }
    if (this.has('feature')) {
      bugs.nextFeature -= dt
      if (bugs.nextFeature <= 0) {
        bugs.nextFeature = between(55, 85)
        add(true)
      }
      for (const bug of bugs.list) if (bug.feature) bug.left -= dt
      if (bugs.list.some(({ left }) => left <= 0))
        bugs.list = bugs.list.filter(({ left }) => left > 0)
    }
    if (this.has('checks')) {
      bugs.checks += dt
      const oldest = bugs.list.find(({ feature }) => !feature)
      if (bugs.checks > 11 && oldest) {
        bugs.checks = 0
        this.fix(oldest.id, false)
      }
    }
  }

  private tickTests(dt: number) {
    const { tests } = this.state
    if (tests.lift > 0) tests.lift = Math.max(0, tests.lift - dt)
    for (const test of tests.list) {
      if (test.picked >= 0) {
        test.rest -= dt
        if (test.rest <= 0)
          tests.list = tests.list.map((one) => (one === test ? this.newTest() : one))
        continue
      }
      test.age += dt
      // All over the place to begin with. It wanders less the more people have seen it.
      const wild = 0.34 * this.early(test) + 0.012
      for (const side of [0, 1] as const)
        test.noise[side] +=
          (Math.random() - 0.5) * wild * 9 * Math.sqrt(dt) * 0.55 - test.noise[side] * dt * 1.6
      if (this.has('jane') && test.age > this.settles() * 1.25)
        this.call(test.id, test.better, false)
      else if (test.age > TEST_FIZZLES)
        tests.list = tests.list.map((one) => (one === test ? this.newTest() : one))
    }
  }

  /** How each side of a test looks to be doing, from 0 to 1. */
  showing({ better, gap, noise }: Test, side: 0 | 1) {
    const lead = side === better ? gap / 2 : -gap / 2
    return Math.max(0.04, Math.min(0.98, 0.5 + lead + noise[side]))
  }

  private tickAds(dt: number) {
    const s = this.state
    const { ads } = s
    const room = 2 + (s.owned.slot ?? 0)
    ads.next -= dt
    const open = (parent?: number) => {
      ads.list = [...ads.list, { id: newId(), ad: deal('ad', ADS.length), age: 0 }]
      if (parent === undefined) ads.next = between(4, 8)
      this.emit({ type: 'popup' })
    }
    if (ads.next <= 0 && ads.list.length < room) open()
    for (const ad of ads.list) {
      ad.age += dt
      // Left alone too long, they have children.
      if (ad.age > 40 && ads.list.length < room + 3) {
        ad.age = AD_RIPE + 1
        open(ad.id)
      }
    }
    if (this.has('agents')) {
      ads.agent += dt
      const ripe = ads.list.find(({ age }) => age > AD_RIPE)
      if (ads.agent > 4 && ripe) {
        ads.agent = 0
        this.closeAd(ripe.id, false)
      }
    }
  }

  /** How long a server lasts by itself. */
  serverLasts() {
    return (
      26 *
      (this.has('admin') ? 1.5 : 1) *
      (this.has('motors') ? 2 : 1) *
      (this.look(5, 2) ? 1.4 : 1) *
      (this.state.servers.scaled > 0 ? 3 : 1)
    )
  }

  private tickServers(dt: number) {
    const { servers } = this.state
    if (servers.spike > 0) servers.spike = Math.max(0, servers.spike - dt)
    if (servers.scaled > 0) servers.scaled = Math.max(0, servers.scaled - dt)
    servers.nextSpike -= dt
    if (servers.nextSpike <= 0) {
      servers.nextSpike = between(50, 80)
      this.spike()
    }
    const up = servers.list.filter(({ down }) => !down).length
    // Everybody who was on the ones that are down has gone to the ones that aren't.
    const share = up ? Math.min(2.5, servers.list.length / up) : 1
    const rush = servers.spike > 0 ? 2 : 1
    for (const [index, server] of servers.list.entries()) {
      if (server.down) {
        server.down = Math.max(0, server.down - dt)
        if (!server.down) {
          server.restarting = false
          server.load = 0.08
        }
        continue
      }
      // Never quite the same pace, or they would all go at once.
      const pace = 0.8 + 0.4 * Math.abs(Math.sin(server.id * 2.3 + index))
      server.load += (dt / this.serverLasts()) * share * rush * pace
      if (server.load < 1) continue
      servers.crashed += 1
      server.load = 0
      server.down = CRASH_TAKES
      server.restarting = false
      this.emit({ type: 'crash', id: server.id })
    }
  }

  private nextTrend() {
    const s = this.state
    const possible = TOPICS.filter((topic) => s.era === 7 || this.has(MADE_BY[topic]))
    // Mostly things there are some of, so that it is a choice more often than a wait.
    const ready = possible.filter((topic) => s.stock[topic])
    return pick(ready.length && chance(0.65) ? ready : possible)
  }

  private tickFeed(dt: number) {
    const s = this.state
    const { feed } = s
    if (!feed.trend) {
      feed.rest -= dt
      if (feed.rest > 0) return
      feed.trend = feed.next
      feed.next = this.nextTrend()
      feed.patience = 1
      return
    }
    const lasts = 22 * (this.has('study') ? 1.6 : 1) * (this.look(5, 1) ? 1.4 : 1)
    feed.patience -= dt / lasts
    if (this.has('phone')) {
      feed.helper += dt
      if (feed.helper > 11 && s.stock[feed.trend]) {
        this.post(feed.trend, false)
        return
      }
    }
    if (feed.patience > 0) return
    s.feed = { ...feed, trend: null, rest: 3, helper: 0, hype: Math.max(0, feed.hype - 1) }
    this.emit({ type: 'missed' })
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
    return amount
  }
}

import type { Kind } from './websites'

/** What the player is looking at: the site, the world round it, the planet, or all of it going back. */
export type Stage = 'site' | 'world' | 'planet' | 'ending'

/** The parts of the page. Each gets better by itself, one upgrade at a time. */
export type Part =
  | 'page'
  | 'type'
  | 'hero'
  | 'button'
  | 'me'
  | 'photos'
  | 'blog'
  | 'shop'
  | 'sponsors'
  | 'answers'
  | 'films'
  | 'places'
  | 'family'
  | 'motion'
  | 'stickers'
  | 'pond'
  | 'records'
  | 'games'
  | 'cameras'
export type Care = Record<Part, number>

export type Job = 'blog' | 'ads' | 'bugs' | 'sponsors' | 'shop'
export type Purse = 'visits' | 'cash' | 'votes'
export type Tab = 'site' | 'shop' | 'friends' | 'rivals' | 'world'

export type Who = 'pigeon' | 'mole' | 'frog' | 'goose' | 'parrot' | 'cat' | 'dog' | 'magpie' | 'owl'
export type Mood = 'smile' | 'glad' | 'rest' | 'asleep' | 'cross'
export type Line = { id: number; text: string; mood?: Mood }
export type Aside = { id: number; who: Who; text: string; age: number }

/** 0 is the truth, 1 stretches it, 2 is a lie. */
export type Nerve = 0 | 1 | 2
export type Post = { id: number; draft: number; nerve: Nerve; worked: boolean; hot?: boolean }

/** Something on the page that has gone wrong. `part` is the section it's in. */
export type Bug = { id: number; lucky: boolean; left: number; part: string; kind: number }
export type PopUp = { id: number; ad: number; age: number }

export type Temper = 'rushed' | 'vain' | 'loaded' | 'careful'
/** A company on the phone. */
export type Call = {
  id: number
  brand: number
  temper: Temper
  offer: number
  /** From 1 down to 0, and at 0 they hang up. */
  patience: number
  flattered: number
  reply: string
  left: number
}

export type Price = 0 | 1 | 2
export type Product = { level: number; stock: number; price: Price; sold: number }

export type Friend = {
  level: number
  /** From 1 down to 0, and at 0 they fall asleep where they're standing. */
  energy: number
  asleep: boolean
  /** Seconds left of having had a treat. */
  treat: number
  /** What they're in the middle of, and how far through it they are. */
  work: { target: string; id: number; done: number } | null
  rest: number
  jobs: number
  /** What they've been taught, out of PERKS. */
  perks?: string[]
  /** They could do it all by themselves, but we'd rather have a hand in it. */
  shared?: boolean
}

/** Somebody else's website, going to whoever wants it most. It waits until we've made a bid. */
export type Auction = {
  id: number
  site: number
  stage: 'ready' | 'live' | 'won' | 'lost'
  price: number
  /** Whose bid it is. The others go by where they are in `buyers`. */
  leader: 'nobody' | 'us' | number
  buyers: { limit: number; out: boolean }[]
  /** Seconds since the last bid. */
  since: number
  /** How long until somebody else has a go. */
  next: number
  bids: number
}
/** One that's ours. It's either still running, or it's been closed and everybody's been sent here. */
export type Bought = { id: number; site: number; kept: boolean; at: number }

/** Everything that waits for an answer. */
export type Wants = 'call' | 'auction' | 'speech' | 'protest'

export type Speech = { id: number; crowd: number; options: number[]; left: number }
export type Protest = { id: number; about: string; left: number }
/** What he tries at the end, and what there is to stop him with. */
export type Sort = 'rant' | 'swipe' | 'windows' | 'shove' | 'size'
export type Control = 'mute' | 'pause' | 'close' | 'drag' | 'settings' | 'undo'
export type Attack = {
  id: number
  sort: Sort
  /** Whether it's the first time he's tried it. */
  fresh: boolean
  line: string
  left: number
  lasts: number
  /** How many more times he's got to be muted. */
  needs: number
  /** How long until he starts again, or until it can be pressed again. */
  quiet: number
  /** How far up the slider he's got, and where it's being held. */
  at: number
  to: number
  /** How far everything's been moved, as a part of how big it is, and how far it's been turned. */
  x: number
  y: number
  turn: number
  windows: { id: number; x: number; y: number; picture: number }[]
  /** Controls that he's made himself. */
  fakes: string[]
}
export type Fight = {
  phase: 'rising' | 'between' | 'attack' | 'stunned' | 'undoing' | 'beaten'
  time: number
  /** How many more tricks have to go wrong before he lets go. */
  guard: number
  attack: Attack | null
  last: Sort | null
  /** Everything he's tried so far, in order. */
  met: Sort[]
  /** How many have got through in a row, and whether he's had anything back. */
  slips: number
  lost: boolean
  frozen: number
  tries: number
}

export type GameState = {
  version: number
  startedAt: number
  playedFor: number
  finishedIn: number
  savedAt: number

  visits: number
  lifetime: number
  money: number
  earned: number
  votes: number
  clicks: number

  stage: Stage
  /** The colours picked, each time there was a choice. */
  looks: Partial<Record<number, number>>
  /** When each thing was bought, in seconds of play. */
  done: Record<string, number>
  owned: Record<string, number>
  first: Record<string, number>
  /** Photos the cat took for nothing. */
  gifts: number

  line: Line
  lineAge: number
  queue: Line[]
  log: { who: Who | 'rummage'; text: string }[]
  asides: Aside[]
  said: Record<string, boolean>
  nextMusing: number
  nextAside: number
  /** What's been on the list long enough to have been seen. */
  noticed: Record<string, boolean>

  /** How warm the button is, from 0 to 1. */
  heat: number
  frenzy: number
  /** Who's after an answer, in the order they turned up, and a pause before the next of them. */
  wants: { line: Wants[]; breath: number }
  blog: {
    /** What the next post could be about, and what it is about once somebody's said. */
    ideas: number[]
    topic: number | null
    /** The next idea nobody's had yet. */
    made: number
    /** What everybody wants to read about, for as long as they do. */
    hot: { draft: number } | null
    /** Which time round it's already been decided whether anything's popular. */
    asked: number
    /** Whether it's been got out to write on, and how long the last wait was. */
    out: boolean
    waits: number
    typed: number
    /** Whether it's been written without stopping, and how long since the last letter. */
    flowing: boolean
    pause: number
    choosing: boolean
    /** How the last one went. */
    last: { worked: boolean; brings: number; hot: boolean; flowing: boolean; lift: number } | null
    rest: number
    posts: Post[]
    trust: number
    /** How many headlines have been picked by hand. */
    chosen: number
  }
  bugs: { list: Bug[]; next: number; nextLucky: number; fixed: number }
  ads: { list: PopUp[]; next: number; closed: number; missed: number }
  sponsors: { call: Call | null; next: number; signed: number[]; retainer: number; lost: number }
  shop: { products: Record<number, Product>; trend: number; trendLeft: number; sold: number }
  rivals: {
    /** Everything that hasn't been bought yet. The first few are for sale. */
    queue: number[]
    /** The next one nobody's thought of yet. */
    made: number
    /** About what one goes for. It only ever goes up, and only when one's been bought. */
    base: number
    /** Cash a second, evened out over the last minute or so. */
    takings: number
    auction: Auction | null
    /** The one that's just been won, until something's been done with it. */
    deciding: number | null
    sites: Bought[]
    lost: number
  }
  friends: Partial<Record<Who, Friend>>
  auto: boolean
  world: {
    speech: Speech | null
    nextSpeech: number
    speeches: number
    /** All the causes added up, from nobody minding to everybody furious. */
    unrest: number
    /** How cross people are about each thing. Anything put right comes off the list. */
    causes: Record<string, number>
    /** What it costs to put right something ordinary. It never goes down. */
    sorry: number
    protest: Protest | null
    nextProtest: number
    listened: number
    crushed: number
  }
  town: { lots: Lot[]; next: number; listed: number; sold: number }
  /** What things were going for when they first came up, so the price never moves after that. */
  asked: Record<string, number>
  /** Where the stickers that have been moved were put. */
  stuck: Record<number, [x: number, y: number]>
  planet: Fight
}

/** Something that belongs to everybody, for the time being. */
export type Lot = { id: number; thing: number; size: number; votes: number; cash: number }

/** Things that happened, for whoever draws and plays them. */
export type GameEvent =
  | { type: 'click'; amount: number; crit: boolean; byHand: boolean }
  | { type: 'gain'; from: string; amount: number; purse: Purse }
  | { type: 'bought'; id: string; first: boolean }
  | { type: 'milestone'; id: string }
  | { type: 'said' }
  | { type: 'aside' }
  | { type: 'stage'; stage: Stage }
  | { type: 'broke'; id: number }
  | { type: 'fixed'; id: number; lucky: boolean; byHand: boolean }
  | { type: 'idea' }
  | { type: 'typed' }
  | { type: 'published'; worked: boolean; nerve: Nerve; hot: boolean }
  | { type: 'popup' }
  | { type: 'missed' }
  | { type: 'ringing' }
  | { type: 'raised' }
  | { type: 'signed' }
  | { type: 'hungup' }
  | { type: 'sold'; product: number; amount: number }
  | { type: 'soldout'; product: number }
  | { type: 'bid'; ours: boolean }
  | { type: 'dropped' }
  | { type: 'going' }
  | { type: 'hammer'; won: boolean }
  | { type: 'taken'; kept: boolean; whole: Kind | null }
  | { type: 'solo'; who: Who; amount: number; purse: Purse }
  | { type: 'asleep'; who: Who }
  | { type: 'woke'; who: Who }
  | { type: 'speech' }
  | { type: 'cheered'; good: boolean }
  | { type: 'protest' }
  | { type: 'settled'; listened: boolean }
  | {
      type: 'boss'
      what:
        | 'power'
        | 'attack'
        | 'countered'
        | 'hushed'
        | 'early'
        | 'shut'
        | 'slipped'
        | 'putback'
        | 'undone'
        | 'landed'
        | 'beaten'
      sort?: Sort
    }
  | { type: 'wrong' }

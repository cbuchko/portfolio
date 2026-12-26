/** What the player is looking at: the site, the world round it, the planet, the ending, nothing. */
export type Stage = 'site' | 'world' | 'planet' | 'ending' | 'blank'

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
  | 'motion'
export type Care = Record<Part, number>

export type Job = 'blog' | 'ads' | 'bugs' | 'sponsors' | 'shop'
export type Purse = 'visits' | 'cash' | 'votes' | 'allies'
export type Tab = 'site' | 'shop' | 'friends' | 'world'

export type Who = 'pigeon' | 'mole' | 'frog' | 'goose' | 'parrot' | 'cat' | 'dog'
export type Mood = 'smile' | 'glad' | 'rest' | 'asleep'
export type Line = { id: number; text: string; mood?: Mood }
export type Aside = { id: number; who: Who; text: string; age: number }

/** 0 is the truth, 1 stretches it, 2 is a lie. */
export type Nerve = 0 | 1 | 2
export type Post = { id: number; draft: number; nerve: Nerve; worked: boolean }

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
}

export type Speech = { id: number; crowd: number; options: number[]; left: number }
export type Protest = { id: number; about: number; left: number }
/** Rummage, putting something back. It takes a few presses to stop him. */
export type Meddle = { id: number; what: string; line: number; left: number; pushes: number }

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
  allies: number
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
  blog: {
    draft: number
    typed: number
    choosing: boolean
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
  friends: Partial<Record<Who, Friend>>
  auto: boolean
  world: {
    speech: Speech | null
    nextSpeech: number
    speeches: number
    unrest: number
    protest: Protest | null
    nextProtest: number
    listened: number
    crushed: number
  }
  planet: { meddle: Meddle | null; nextMeddle: number; pushed: number; since: number }
}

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
  | { type: 'published'; worked: boolean; nerve: Nerve }
  | { type: 'popup' }
  | { type: 'missed' }
  | { type: 'ringing' }
  | { type: 'raised' }
  | { type: 'signed' }
  | { type: 'hungup' }
  | { type: 'sold'; product: number; amount: number }
  | { type: 'soldout'; product: number }
  | { type: 'asleep'; who: Who }
  | { type: 'woke'; who: Who }
  | { type: 'speech' }
  | { type: 'cheered'; good: boolean }
  | { type: 'protest' }
  | { type: 'settled'; listened: boolean }
  | { type: 'meddling' }
  | { type: 'pushed'; over: boolean }
  | { type: 'wrong' }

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
  | 'farm'
  | 'games'
  | 'cameras'
export type Care = Record<Part, number>

export type Job = 'blog' | 'ads' | 'bugs' | 'sponsors' | 'shop' | 'farm' | 'votes'
/** `mine` is the player's own, once they've stopped working for him. */
export type Purse = 'visits' | 'cash' | 'votes' | 'mine' | 'crops'
export type Tab = 'site' | 'shop' | 'farm' | 'friends' | 'rivals' | 'world' | 'mine'

export type Who =
  | 'pigeon'
  | 'mole'
  | 'frog'
  | 'goose'
  | 'rabbit'
  | 'parrot'
  | 'cat'
  | 'dog'
  | 'magpie'
  | 'owl'
export type Mood = 'smile' | 'glad' | 'rest' | 'asleep' | 'cross' | 'grin'
/** `beat` is for the ones that tell the story, which nobody should be able to miss. */
export type Line = { id: number; text: string; mood?: Mood; beat?: boolean }
export type Aside = { id: number; who: Who; text: string; age: number }

/** 0 is the truth, 1 stretches it, 2 is a lie. */
export type Nerve = 0 | 1 | 2
export type Post = {
  id: number
  draft: number
  nerve: Nerve
  worked: boolean
  hot?: boolean
  /** Whether nobody else had got round to it, so Rummage wrote it. */
  his?: boolean
}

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
  /** They won't go any higher, however it's asked. */
  final?: boolean
  reply: string
  left: number
}

export type Product = { level: number; stock: number; sold: number }

/** Somewhere with something growing in it. */
export type Bed = {
  id: number
  crop: string
  /** From being planted, at 0, to being ready, at 1. */
  grown: number
  /** How much there is left of its last watering, from 1 down to 0. */
  wet: number
  /** How long it's been thirsty, and how long it's been waiting to be picked. */
  dry: number
  over: number
  dead: boolean
}

/** Something he's had, and how long there is to go of it. */
export type Eaten = { left: number; lasts: number; strong: number; pops: number }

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
  /** What's left over of a photo. */
  spare?: number
}

/** One of somebody else's websites that's ours now. */
export type Card = {
  id: number
  site: number
  live: boolean
  at: number
}
/** One that's come out of a box. */
export type Pull = { id: number; site: number; turned: boolean; kept: boolean }
/** Whatever's being looked at, how many can be kept, and how many goes there are at it. */
export type Showing = { id: number; pulls: Pull[]; keep: number; looks: number }
/** One that's being played, whoever's it is. */
export type Played = Pick<Card, 'site'>
/** Somebody small who'd like a go. */
export type Foe = {
  id: number
  hand: Played[]
  stays: number
  /** Whether what they've put up used to be ours. */
  back: boolean
}
export type Round = {
  /** Which of ours it was, and how it was at the time. */
  id: number
  ours: Played
  /** Which of theirs, by where it is in their hand. */
  theirs: number
  won: boolean
  why: 'kind' | 'rarity' | 'even'
}
/** Our websites against somebody else's, best of three. The last one in their hand's the prize. */
export type Match = {
  id: number
  /** `small`, or one of the ones with a name. */
  who: string
  hand: Played[]
  /** Which of ours goes if we lose. She doesn't want one. */
  stake: number | null
  stage: 'ready' | 'pick' | 'clash' | 'over'
  /** What they're about to play, what it looks like they're about to play, and how often that's it. */
  plays: number
  leans: number
  honest: number
  seen: boolean
  peeks: number
  agains: number
  rounds: Round[]
  won: boolean
  /** The one we've got, if we hadn't already, and whichever of ours they've gone off with. */
  got: number | null
  lost: number | null
}
/** Everything that waits for an answer. */
export type Wants = 'call' | 'speech' | 'protest'

export type Speech = { id: number; crowd: number; options: number[]; left: number }
export type Protest = { id: number; about: string; left: number }
/** The ways he goes after what they've saved up. */
export type Sort = 'rant' | 'swipe' | 'windows' | 'shove' | 'size'
export type Attack = {
  id: number
  sort: Sort
  left: number
  lasts: number
  /** What they had when he started, how much of it he's got, and how much of that's been shown. */
  had: number
  took: number
  counted: number
  /** How big he's got, and where he's being held. */
  at: number
  to: number
  /** How far everything's been moved, as a part of how big it is, and how far it's been turned. */
  x: number
  y: number
  turn: number
  windows: { id: number; x: number; y: number; picture: number }[]
}
export type Fight = {
  phase: 'rising' | 'on' | 'beaten'
  time: number
  attack: Attack | null
  last: Sort | null
  /** Everything he's tried so far, and everything that's been used on him. */
  met: Sort[]
  used: Sort[]
  /** How long until his next go, how long he's reeling for and how long he's been stopped for. */
  rest: number
  reeling: number
  frozen: number
  /** How long until he's something else to say, and how much of it he's said. */
  quiet: number
  taunts: number
  /** Whether he's noticed what's at the bottom of their list. */
  spotted: boolean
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
  /** What the player's saved up for themselves, and all there's ever been of it. */
  mine: number
  mineEver: number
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
    /** Which time round it last came out by itself. */
    shown: number
    /** Whether it's been got out to write on, and how long the last wait was. */
    out: boolean
    waits: number
    typed: number
    /** Whether it's been written without stopping, and how long since the last letter. */
    flowing: boolean
    pause: number
    choosing: boolean
    /** How the last one went. */
    last: {
      worked: boolean
      brings: number
      hot: boolean
      flowing: boolean
      lift: number
      his?: boolean
    } | null
    rest: number
    posts: Post[]
    trust: number
    /** How many headlines have been picked by hand. */
    chosen: number
  }
  bugs: { list: Bug[]; next: number; nextLucky: number; fixed: number }
  ads: { list: PopUp[]; next: number; closed: number; missed: number }
  sponsors: { call: Call | null; next: number; signed: number[]; retainer: number; lost: number }
  shop: { products: Record<number, Product>; sold: number }
  farm: {
    beds: (Bed | null)[]
    /** What goes in the next empty one. */
    seed: string
    barn: Record<string, number>
    /** How many of each there still are to cook, counting whatever's left of the one that's on. */
    making: Record<string, number>
    /** What he's had that's still going on, how many are coming free, and whether he's had his jam. */
    eaten: Record<string, Eaten>
    free: number
    jam: boolean
    fed: number
    /** What a second's worth of cash was, the most it's ever been. */
    rate: number
    picked: number
    sold: number
  }
  rivals: {
    cards: Card[]
    /** Boxes that've been paid for already, and seconds until there's another to buy. */
    free: number
    nextBox: number
    /** Jobs that've been in the paper. */
    told: number
    /** What each of the last few bits of time brought in, and how long until it happens again. */
    past: { visits: number; cash: number }[]
    noted: { left: number; visits: number; cash: number } | null
    again: number
    boxes: number
    /** How many boxes it's been since there was a good one. */
    dry: { epic: number; legendary: number }
    /** What a box costs. It only ever goes up, and only when one's been bought. */
    base: number
    showing: Showing | null
    /** Who's up for a match, and how long until somebody else is. */
    foe: Foe | null
    nextFoe: number
    match: Match | null
    wins: number
    losses: number
    /** The ones with names, and when each of them was beaten. */
    beaten: Record<string, number>
    tries: Record<string, number>
    /** Everything that's been lost, until it's been won back. */
    taken: Played[]
    /** Cash a second, evened out over the last minute or so. */
    takings: number
    /** How much cash there'd ever been, last time that was worked out. */
    counted?: number
  }
  friends: Partial<Record<Who, Friend>>
  auto: boolean
  /** The same for the shop. */
  books: boolean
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
  /** How many of each there are that nobody paid for, so they don't put the price up. */
  extra: Record<string, number>
  /** What things were going for when they first came up, so the price never moves after that. */
  asked: Record<string, number>
  /** What the first of each thing there's always another one of brings in, settled the same way. */
  brings: Record<string, number>
  /** Where the stickers that have been moved were put. */
  stuck: Record<number, [x: number, y: number]>
  planet: Fight
}

/** Something that belongs to everybody, for the time being. */
export type Lot = { id: number; thing: number; size: number; votes: number }

/** Things that happened, for whoever draws and plays them. */
export type GameEvent =
  | {
      type: 'click'
      amount: number
      crit: boolean
      byHand: boolean
      tenth: boolean
      /** Whether it was Rummage, and whether it was a tomato. */
      him?: boolean
      thrown?: boolean
    }
  /** `again` is when nobody gave it to him. */
  | { type: 'ate'; what: string; again: boolean }
  | { type: 'pop'; amount: number; last: boolean }
  | { type: 'gain'; from: string; amount: number; purse: Purse }
  | { type: 'bought'; id: string; first: boolean }
  | { type: 'milestone'; id: string }
  | { type: 'said'; beat: boolean }
  | { type: 'aside' }
  | { type: 'stage'; stage: Stage }
  | { type: 'broke'; id: number }
  | { type: 'fixed'; id: number; lucky: boolean; byHand: boolean }
  | { type: 'idea' }
  | { type: 'typed'; byHand: boolean }
  | { type: 'published'; worked: boolean; nerve: Nerve; hot: boolean }
  | { type: 'popup' }
  | { type: 'missed' }
  | { type: 'ringing' }
  | { type: 'raised' }
  | { type: 'signed' }
  | { type: 'hungup' }
  | { type: 'sold'; product: number; amount: number }
  | { type: 'soldout'; product: number }
  | {
      type: 'farm'
      what: 'plant' | 'water' | 'pick' | 'clear' | 'ripe' | 'withered' | 'cook' | 'made'
      bed: number
      byHand: boolean
      crop?: string
      big?: boolean
    }
  | { type: 'match'; what: 'start' | 'round' | 'won' | 'lost'; won?: boolean; boss?: boolean }
  | { type: 'box'; best: number }
  | { type: 'turned'; id: number; rank: number; fresh: boolean }
  | { type: 'kept'; id: number }
  /** Something that didn't cost anything after all, and something somebody came back with. */
  | { type: 'free'; id: string }
  | { type: 'found'; crop: string }
  | { type: 'freebox' }
  | { type: 'solo'; who: Who; amount: number; purse: Purse }
  | { type: 'asleep'; who: Who }
  | { type: 'woke'; who: Who }
  | { type: 'speech' }
  | { type: 'cheered'; good: boolean }
  | { type: 'protest' }
  | { type: 'settled'; listened: boolean }
  | {
      type: 'boss'
      what: 'attack' | 'countered' | 'took' | 'shut' | 'slipped' | 'undone' | 'landed' | 'beaten'
      amount?: number
      sort?: Sort
    }
  | { type: 'wrong' }

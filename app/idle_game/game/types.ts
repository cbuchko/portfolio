/**
 * Roughly how far along the site is. 1 to 6 is a website, 7 is a planet, 8 takes it all apart again
 * and 9 is the finished site.
 */
export type Era = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

/** The parts of the page. Each gets better by itself, one job at a time. */
export type Part = 'paint' | 'type' | 'hero' | 'button' | 'boxes' | 'strips'
export type Care = Record<Part, number>

/** Things to post on the Feed. */
export type Topic = 'message' | 'post' | 'chart' | 'bug' | 'ad'

export type GuestMessage = { id: number; text: number; spam: boolean }

export type PostKind = 'plain' | 'evergreen' | 'take' | 'list'
export type Post = { id: number; title: string; kind: PostKind; fresh: number }

/** Something on the page that has gone wrong. `spot` picks which thing, `kind` picks how. */
export type Bug = { id: number; feature: boolean; left: number; spot: number; kind: number }
export type PopUp = { id: number; ad: number; age: number }
/** One button against another. `better` is the one that is really ahead. */
export type Test = {
  id: number
  labels: [number, number]
  better: 0 | 1
  gap: number
  age: number
  /** How far off the truth each side is showing. It settles down. */
  noise: [number, number]
  /** The one that was picked, for a moment before the next test. */
  picked: -1 | 0 | 1
  rest: number
}
/** `load` runs from 0 up to 1, where it falls over. `down` counts until it is back. */
export type Server = { id: number; load: number; down: number; restarting: boolean }

/** A website adrift. `distance` is 1 at the edge of the screen and 0 on the ground. */
export type Drifter = {
  id: number
  name: number
  weight: number
  distance: number
  angle: number
  turn: number
  linked: boolean
  broken: boolean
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
  clicks: number

  era: Era
  /** The colours picked each time it was painted. */
  looks: Partial<Record<number, number>>

  /** When each thing was done, in seconds of play. */
  done: Record<string, number>
  owned: Record<string, number>
  /** When the first of each was bought. */
  first: Record<string, number>

  line: string
  lineAge: number
  lineQueue: string[]
  said: Record<string, boolean>

  stock: Record<Topic, number>

  guestbook: {
    queue: GuestMessage[]
    next: number
    helper: number
    regulars: number
    binned: number
  }
  blog: {
    draft: number
    text: number
    options: { title: string; kind: PostKind }[]
    waiting: number
    posts: Post[]
    written: number
  }
  bugs: { list: Bug[]; next: number; nextFeature: number; checks: number; fixed: number }
  frenzy: number
  /** `lift` is how many seconds the last winner is still good for, `label` what the button says. */
  tests: { list: Test[]; lift: number; label: number; right: number; wrong: number }
  ads: { list: PopUp[]; next: number; agent: number; closed: number; earned: number }
  servers: {
    list: Server[]
    /** Seconds left of a crowd turning up at once. */
    spike: number
    nextSpike: number
    /** Seconds left of having scaled up. */
    scaled: number
    crashed: number
  }
  feed: {
    trend: Topic | null
    next: Topic
    patience: number
    rest: number
    hype: number
    helper: number
    posted: { id: number; topic: Topic; hit: boolean; at: number }[]
    hits: number
  }
  captcha: {
    next: number
    puzzle: number
    open: boolean
    waiting: number
    verified: number
    solved: number
  }
  /** The button, once it follows people. `out` counts down until it comes back by itself. */
  walk: { next: number; out: number; caught: number }
  space: {
    list: Drifter[]
    next: number
    nextBreak: number
    agent: number
    /** The power of ten of the websites that are left. */
    left: number
    swallowed: number
    last: number
  }
  ending: number
  /** How far back the site has been taken apart, in seconds of play. -1 is not at all. */
  back: number
}

/** Things that happened, for whoever draws and plays them. */
export type GameEvent =
  | { type: 'click'; amount: number; crit: boolean }
  | { type: 'gain'; from: string; amount: number; money?: boolean }
  | { type: 'bought'; id: string; first: boolean }
  | { type: 'milestone'; id: string }
  | { type: 'said' }
  | { type: 'era'; era: Era }
  | { type: 'broke'; id: number }
  | { type: 'fixed'; id: number; feature: boolean; byHand: boolean }
  | { type: 'published' }
  | { type: 'typed' }
  | { type: 'called'; id: number; right: boolean; early: boolean }
  | { type: 'restart'; id: number }
  | { type: 'crash'; id: number }
  | { type: 'spike' }
  | { type: 'scaled' }
  | { type: 'posted'; hit: boolean }
  | { type: 'missed' }
  | { type: 'popup' }
  | { type: 'verified' }
  | { type: 'walk' }
  | { type: 'caught' }
  | { type: 'wrong' }
  | { type: 'linked'; id: number }
  | { type: 'broken'; id: number }
  | { type: 'swallowed'; id: number; weight: number }
  | { type: 'ending'; step: number }
  | { type: 'peeled' }

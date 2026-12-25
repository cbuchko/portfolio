/**
 * Roughly how far along the site is. 1 to 6 is a website, 7 is a planet, 8 takes it all apart again
 * and 9 is the finished site.
 */
export type Era = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

/** The parts of the page. Each gets better by itself, one job at a time. */
export type Part = 'paint' | 'type' | 'hero' | 'button' | 'boxes' | 'strips' | 'photo'
export type Care = Record<Part, number>

/** Everything there is to do by hand that pays. */
export type Job = 'blog' | 'ads' | 'bugs' | 'sponsors' | 'tests' | 'feed' | 'chat' | 'shop'

/** 0 is the truth, 1 stretches it, 2 is a lie. */
export type Nerve = 0 | 1 | 2
export type Post = { id: number; title: string; nerve: Nerve; paid: number }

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
/** A company on the phone. `asks` is how often it has been asked for more. */
export type Call = { id: number; brand: number; offer: number; asks: number; left: number }
/** What everybody wants to see, and the photos there are to show them. */
export type Trend = { id: number; shot: number; choices: number[]; left: number; picked: number }
/** Somebody with a question. `order` is where each answer went, and 0 is the right one. */
export type Chat = { id: number; question: number; order: number[]; left: number; said: number }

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
  earned: number
  clicks: number

  era: Era
  /** The colours picked each time it was painted. */
  looks: Partial<Record<number, number>>

  /** When each thing was done, in seconds of play. */
  done: Record<string, number>
  owned: Record<string, number>
  /** When the first of each was bought. */
  first: Record<string, number>
  /** When the raccoon gets round to the things it hesitates over. */
  waits: Record<string, number>

  line: string
  lineAge: number
  lineQueue: string[]
  said: Record<string, boolean>
  /** How often the old note has been pressed. */
  excuses: number
  /** And how often the last thing it wants has. */
  tempted: number

  blog: {
    draft: number
    text: number
    choosing: boolean
    /** Until there is something else to say. */
    rest: number
    posts: Post[]
    written: number
    /** The newsletter goes out a little after each post. */
    echoes: { in: number; amount: number }[]
    helper: number
  }
  bugs: { list: Bug[]; next: number; nextFeature: number; helper: number; fixed: number }
  frenzy: number
  viral: number
  tests: { now: Test | null; next: number; label: number; right: number; wrong: number }
  ads: { list: PopUp[]; next: number; helper: number; closed: number }
  sponsors: { call: Call | null; next: number; signed: number[]; lost: number }
  feed: { trend: Trend | null; rest: number; streak: number; hits: number; best: number }
  chat: { list: Chat[]; next: number; helped: number }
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
  | { type: 'bought'; id: string; first: boolean; cost: number }
  | { type: 'milestone'; id: string }
  | { type: 'said' }
  | { type: 'era'; era: Era }
  | { type: 'broke'; id: number }
  | { type: 'fixed'; id: number; feature: boolean; byHand: boolean }
  | { type: 'idea' }
  | { type: 'published'; worked: boolean; nerve: Nerve }
  | { type: 'typed' }
  | { type: 'called'; right: boolean; early: boolean }
  | { type: 'ringing' }
  | { type: 'raised' }
  | { type: 'signed' }
  | { type: 'hungup' }
  | { type: 'trending' }
  | { type: 'posted'; hit: boolean; streak: number }
  | { type: 'viral' }
  | { type: 'asked' }
  | { type: 'answered'; right: boolean; id: number }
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

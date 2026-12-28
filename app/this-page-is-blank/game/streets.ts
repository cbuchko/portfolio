import type { Who } from './types'
import type { Upgrade } from './upgrades'

/**
 * Where everything is in town. Angles are in degrees round the big screen, 0 being straight in front
 * of it, and `far` is how far out. It's all about places, so there's nothing in here about looks.
 */
export type Spot = { angle: number; far: number }

export type Area = {
  name: string
  /** The road that's in the middle of it. It goes this far each way from there. */
  angle: number
  /** Who looks after it, once it's his. */
  who: Who
  /** What they've got to say for themselves down there. */
  says: string[]
  /** And after they've had a word with some people who had signs. */
  sorted: string
}
export const HALF_AREA = 36
/** Five of them, and they go all the way round. */
export const AREAS: Area[] = [
  {
    name: 'Market Green',
    angle: 0,
    who: 'rabbit',
    says: ['I’ve got a stall now! It’s only turnips.', 'Three people said good morning.'],
    sorted: 'They’ve gone home! I gave them a turnip each. I don’t think they wanted one.',
  },
  {
    name: 'Dock Street',
    angle: 72,
    who: 'magpie',
    says: ['There’s all sorts down here. Shiny sorts.', 'I’m only looking after it for them.'],
    sorted:
      'All sorted on Dock Street. I listened to the lot of them, and I’ve got some very nice buttons.',
  },
  {
    name: 'Church Hill',
    angle: 144,
    who: 'mole',
    says: ['Lovely soil. Very deep.', 'Mind that bit. I haven’t filled it in yet.'],
    sorted:
      'I’ve had a word up the hill. They were shouting, so I waited underneath until they’d finished.',
  },
  {
    name: 'School Lane',
    angle: -144,
    who: 'owl',
    says: ['I’ve read them all a story. It was the long one.', 'They keep asking me why.'],
    sorted: 'I sat with them until they’d all said it. It took a while. They were right, you know.',
  },
  {
    name: 'Pondside',
    angle: -72,
    who: 'goose',
    says: ['I know most of them. The ducks, I mean.', 'I used to bring the children here.'],
    sorted: 'I’ve sorted that out for you. I used to know most of those people.',
  },
]
export const areaAt = (angle: number) =>
  Math.floor(((((angle + HALF_AREA) % 360) + 360) % 360) / (HALF_AREA * 2)) % AREAS.length

/** What each bit of a neighbourhood's worth of his looks like, and what it says on the button. */
export const STEPS = [
  { wins: 'Put up some flags', gets: 'Flags' },
  { wins: 'Paint the houses', gets: 'His colours' },
  { wins: 'Hang his picture up', gets: 'His face' },
] as const

/** Where everybody goes when they're cross about something. */
export const GATHERS: Record<string, Spot> = {
  promises: { angle: 26, far: 15.6 },
  protests: { angle: -22, far: 15.6 },
  bribes: { angle: 118, far: 15.4 },
  taxes: { angle: 92, far: 15.4 },
  sales: { angle: -62, far: 25 },
  bought: { angle: 50, far: 25 },
  placed: { angle: 44, far: 14.6 },
  island: { angle: 62, far: 28.5 },
  overseas: { angle: -84, far: 26 },
  oil: { angle: -40, far: 14.6 },
  compulsory: { angle: 4, far: 19 },
  forest: { angle: -12, far: 36 },
  drones: { angle: 40, far: 25 },
  neighbours: { angle: 10, far: 27 },
  election: { angle: 0, far: 25.5 },
}

/** Where he stands to tell everybody things, which is in front of himself. */
export const STAGE: Spot = { angle: 0, far: 9.4 }

export type Choice = Spot & {
  name: string
  does: string
  /** Whether anybody's going to mind, and by how much. */
  upsets?: number
  gives: Partial<Pick<Upgrade, 'times' | 'pays'>>
}
const visits = (by: number) => ({ does: `All visits +${by}%`, gives: { times: 1 + by / 100 } })
const votes = (by: number) => ({
  does: `Votes +${by}%`,
  gives: { pays: { votes: 1 + by / 100 } },
})
const cash = (by: number) => ({
  does: `Website cash +${by}%`,
  gives: {
    pays: { ads: 1 + by / 100, sponsors: 1 + by / 100, shop: 1 + by / 100 },
  },
})
/** What gets asked about the first of each, and whereabouts it could go. */
export const PLACED: Record<string, { asks: string; choices: Choice[] }> = {
  statue: {
    asks: 'Where should the statue go?',
    choices: [
      { name: 'In the pond', angle: -40, far: 21, ...votes(25) },
      { name: 'On the green', angle: 14, far: 20.5, ...visits(15) },
      { name: 'On somebody’s garden', angle: 52, far: 20.5, ...visits(40), upsets: 0.05 },
    ],
  },
  mast: {
    asks: 'Where should the mast go?',
    choices: [
      { name: 'Up in the hills', angle: -56, far: 40, ...cash(25) },
      { name: 'By the bus stop', angle: -14, far: 22, ...visits(15) },
      { name: 'Next to the bedrooms', angle: 44, far: 28, ...visits(40), upsets: 0.05 },
    ],
  },
  park: {
    asks: 'Where should the theme park go?',
    choices: [
      { name: 'Out past the fields', angle: -30, far: 46, ...votes(25) },
      { name: 'By the docks', angle: 50, far: 31.5, ...cash(25) },
      { name: 'Where the allotments are', angle: 12, far: 31.5, ...visits(40), upsets: 0.05 },
    ],
  },
  well: {
    asks: 'Where should the first well go?',
    choices: [
      { name: 'In the far field', angle: -20, far: 44, ...votes(25) },
      { name: 'Behind the shops', angle: 30, far: 28.6, ...cash(25) },
      { name: 'In the playground', angle: -16, far: 20, ...cash(60), upsets: 0.05 },
    ],
  },
}

/** Things that turn up. What they are, what's got for them, and what's said about it. */
export type Find = 'envelope' | 'tipper' | 'bin'
export const FINDS: Record<Find, { purse: 'cash' | 'votes' | 'visits'; says: string[] }> = {
  envelope: {
    purse: 'cash',
    says: ['Somebody dropped it. Finders keepers!', 'No name on it. How careless.'],
  },
  tipper: {
    purse: 'votes',
    says: ['Caught, dumping a sofa! The street’s delighted.', 'That’s their third mattress.'],
  },
  bin: {
    purse: 'visits',
    says: ['There was half a pie in it!', 'Someone threw out a perfectly good lamp.'],
  },
}
/** Wherever there's a bit of road. */
export const LEFT_AT: Spot[] = [
  { angle: 32, far: 14.6 },
  { angle: -28, far: 25.4 },
  { angle: 62, far: 24.6 },
  { angle: -96, far: 14.6 },
  { angle: 130, far: 25.4 },
  { angle: -150, far: 14.6 },
  { angle: 8, far: 36.4 },
  { angle: -66, far: 14.4 },
]

/**
 * What anybody says when they're prodded, before, during and after. It's never more than a few words,
 * because they're busy.
 */
type Lines = readonly [before: string[], during: string[], after: string[]]
export const SAID_BY: Record<string, Lines> = {
  people: [
    ['Morning!', 'I came on the bus.', 'Is that the website?', 'Lovely day for it.', 'Hello!'],
    ['Big fan. Is that right?', 'I’ve got my badge on.', 'Nice flags.', 'I did vote. Twice.'],
    ['I’m smiling.', 'Please don’t write that down.', 'I was just leaving.', 'It’s all lovely.'],
  ],
  homes: [
    ['It’s open!', 'Who is it?', 'Mind the cat.', 'The kettle’s on.'],
    ['We’ve already got a poster.', 'Is it about the bins?', 'We voted, thank you.'],
    ['Nobody’s in.', 'We’re watching it now!', 'The curtains are staying shut.'],
  ],
  towers: [
    ['Reception!', 'Third floor.'],
    ['He’s in a meeting.', 'All these desks are his.'],
    ['Everybody’s working.', 'The lift only goes up to him.'],
  ],
  cars: [
    ['Beep beep!', 'After you!'],
    ['Beep.', 'Is this the parade?'],
    ['Drive on.', 'Papers are in the glovebox.'],
  ],
  him: [
    ['It’s a good likeness.', 'It’s bigger than he said.'],
    ['It’s watching the bakery.', 'Somebody polishes it every day.'],
    ['It turned round. Did it turn round?', 'You have to bow.'],
  ],
  trees: [
    ['There’s a squirrel in it.', 'That’s a good tree.'],
    ['It’s got a number sprayed on it.', 'The squirrel’s moved out.'],
    ['This one’s plastic.', 'It’s the last one on the road.'],
  ],
  ducks: [
    ['Quack.', 'Quack!'],
    ['Quack?', 'Quack.'],
    ['Quack.', '…'],
  ],
  cross: [
    ['We want a word!', 'It says so on the sign.'],
    ['We’re not going home!', 'Read the sign!'],
    ['Tell him we came.', 'We’re still here.'],
  ],
}

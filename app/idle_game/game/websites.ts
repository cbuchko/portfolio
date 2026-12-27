/** The other websites. They're all somebody's, and somebody's been looking after every one of them. */

import type { Job } from './types'

export type Kind = 'pictures' | 'news' | 'shops' | 'town'
export type Motif =
  | 'duck'
  | 'cloud'
  | 'door'
  | 'cat'
  | 'sun'
  | 'boat'
  | 'hat'
  | 'jumper'
  | 'spoon'
  | 'bus'
  | 'plate'
  | 'leaf'

export type Website = {
  name: string
  about: string
  kind: Kind
  motif: Motif
  /** The page, the writing, and the bit they're proudest of. */
  colours: [page: string, ink: string, pop: string]
  /** How much people want it, next to the others. */
  size: number
  /** What he has to say once it's his. */
  says?: string
}

/** What you get for having all three of a kind. */
export const KINDS: Record<Kind, { name: string; does: string }> = {
  pictures: { name: 'Pictures', does: '+1% visits per photo' },
  news: { name: 'News', does: 'Posts ×2' },
  shops: { name: 'Shops', does: 'Shop cash ×2' },
  town: { name: 'Town', does: 'All visits ×1.5' },
}
export const EVERY_KIND = Object.keys(KINDS) as Kind[]

/** In the order they come up for sale. */
export const WEBSITES: Website[] = [
  {
    name: 'The Little Brindle Duck Society',
    about: 'Every duck on the pond, by name',
    kind: 'pictures',
    motif: 'duck',
    colours: ['#e4f1ea', '#1d4a3c', '#f0b429'],
    size: 0.8,
    says: 'They know every single duck by name, and there are over two hundred of them. I asked which one was the most valuable and it went very quiet.',
  },
  {
    name: 'Dennis’s Hats',
    about: 'Hats, and one man’s feelings about hats',
    kind: 'shops',
    motif: 'hat',
    colours: ['#fff3d6', '#5a2b12', '#d1482f'],
    size: 0.9,
    says: 'I’ve bought Dennis! Well, I’ve bought his hats. He’s welcome to visit them whenever we’re open.',
  },
  {
    name: 'Dock Street Noticeboard',
    about: 'Lost cats, found cats, and who left the gate open',
    kind: 'news',
    motif: 'cat',
    colours: ['#f3e2c4', '#3d2c1a', '#2b7a78'],
    size: 0.9,
    says: 'Somebody on there has been looking for the same cat since March. I scrolled down and he’s been found, but nobody’s told her.',
  },
  {
    name: 'Bus Times',
    about: 'Kept up to date by a man who used to drive one',
    kind: 'town',
    motif: 'bus',
    colours: ['#ffffff', '#12235a', '#d62839'],
    size: 1,
    says: 'He writes them all in by hand, every morning, and he’s never been wrong. I told him he could finally have a lie-in.',
  },
  {
    name: 'Clouds I Have Seen',
    about: 'Eleven thousand clouds, all by Ruth',
    kind: 'pictures',
    motif: 'cloud',
    colours: ['#dcebf7', '#2a4a66', '#ffffff'],
    size: 1,
    says: 'Ruth asked if I’d keep adding new ones, and I said of course. How different can they be? I’ll just turn some of the old ones round.',
  },
  {
    name: 'Jean’s Jumpers',
    about: 'She’ll knit you one if you send her your arms',
    kind: 'shops',
    motif: 'jumper',
    colours: ['#fbe3ea', '#6b1f3c', '#7a9e4b'],
    size: 1.1,
    says: 'Jean means the measurements of your arms, it turns out. That’s a much smaller parcel than the one I sent.',
  },
  {
    name: 'Weather by Colin',
    about: 'Colin looks out of the window and writes it down',
    kind: 'news',
    motif: 'sun',
    colours: ['#fdf3b8', '#4a3b00', '#3a8fd0'],
    size: 1.1,
    says: 'I’ve asked Colin if it could be sunny more often. He says that isn’t how it works, but he didn’t used to have a boss.',
  },
  {
    name: 'School Dinners',
    about: 'What’s for lunch, and what they thought of it',
    kind: 'town',
    motif: 'plate',
    colours: ['#e9f3d2', '#33491a', '#e07a2f'],
    size: 1.1,
    says: 'The children give every dinner a score out of ten. I love that. I’m going to have them do me next.',
  },
  {
    name: 'Doors of Vostrania',
    about: 'One man, one bicycle, four hundred front doors',
    kind: 'pictures',
    motif: 'door',
    colours: ['#efe6dc', '#3a2a4d', '#c0392b'],
    size: 1.2,
    says: 'He knocked on every one of these to ask if it was all right to take the picture. Four hundred times! You could just not ask, and be home by lunch.',
  },
  {
    name: 'Harbour Times',
    about: 'Tides, boats, and what the fish are up to',
    kind: 'news',
    motif: 'boat',
    colours: ['#d9e8ea', '#0f3440', '#e8833a'],
    size: 1.2,
    says: 'All the boats go by this one to know when it’s safe to come in. So that’s a lot of people who’ll need to look at my face first.',
  },
  {
    name: 'Second-hand Spoons',
    about: 'Good spoons that need a home',
    kind: 'shops',
    motif: 'spoon',
    colours: ['#e8e4f2', '#30264f', '#a88b4a'],
    size: 1.3,
    says: 'This is where I got my one with the boat on. She remembered me. She’d kept another one back in case I ever came in again.',
  },
  {
    name: 'Allotment Answers',
    about: 'Ask anything about marrows, somebody’s awake',
    kind: 'town',
    motif: 'leaf',
    colours: ['#e2efcf', '#27421a', '#8a4b2a'],
    size: 1.3,
    says: 'Somebody asked about their tomatoes at two in the morning and got nine replies. Imagine having that many people awake and not selling them anything.',
  },
]
const OWNERS = [
  'Pauline',
  'Graham',
  'Winnie',
  'Old Tom',
  'Beatrice',
  'Little Sam',
  'Olga',
  'Mr. Finch',
  'Nadia',
  'Uncle Bert',
  'Priya',
]
const THINGS: [name: string, about: string, kind: Kind, motif: Motif][] = [
  ['Trombones', 'One trombone, but a lot of pictures of it', 'pictures', 'spoon'],
  ['Puddle Reports', 'Where they are and how deep', 'news', 'cloud'],
  ['Spare Buttons', 'Send in your shirt and it’ll be matched', 'shops', 'jumper'],
  ['Bench Reviews', 'Every bench in town, sat on properly', 'town', 'leaf'],
  ['Kites', 'The ones that came back', 'pictures', 'sun'],
  ['Small Hours Radio', 'For anybody who can’t sleep', 'news', 'boat'],
  ['Jam', 'Eleven kinds, and an honest word about the twelfth', 'shops', 'plate'],
  ['Lost Gloves', 'Only the left ones so far', 'town', 'cat'],
  ['Letterboxes', 'All of them red, all of them different', 'pictures', 'door'],
  ['Duck Crossing Times', 'So that you can stop and wait', 'town', 'duck'],
  ['Sunday Bakes', 'With the ones that went wrong as well', 'shops', 'hat'],
  ['Night Buses', 'Who was on, and what they were singing', 'news', 'bus'],
]
/** Any of them. People never stop making them, so there's always another one. */
export const website = (index: number): Website => {
  if (WEBSITES[index]) return WEBSITES[index]
  const at = index - WEBSITES.length
  const [name, about, kind, motif] = THINGS[at % THINGS.length]
  const owner = OWNERS[at % OWNERS.length]
  const { colours } = WEBSITES[(at * 5 + 3) % WEBSITES.length]
  return { name: `${owner}’s ${name}`, about, kind, motif, colours, size: 1 + (at % 4) * 0.15 }
}

/** Who else is bidding, and what they do when they've had enough. */
export const BUYERS = [
  { name: 'The lady in the hat', out: 'puts her paddle in her bag' },
  { name: 'Fernwick Petroleum', out: 'goes to make a call' },
  { name: 'A man with two phones', out: 'shakes both of them' },
] as const

/** What each thing's called when it's stuck on to something else: in front of it, and behind it. */
const STUCK: Record<Motif, [before: string, after: string]> = {
  duck: ['Duck', 'Ducks'],
  cloud: ['Cloud', 'Clouds'],
  door: ['Door', 'Doors'],
  cat: ['Cat', 'Cats'],
  sun: ['Sunny', 'Weather'],
  boat: ['Boat', 'Boats'],
  hat: ['Hat', 'Hats'],
  jumper: ['Knitted', 'Jumpers'],
  spoon: ['Spoon', 'Spoons'],
  bus: ['Bus', 'Buses'],
  plate: ['Dinner', 'Dinners'],
  leaf: ['Marrow', 'Marrows'],
}
/** What two websites are called once they're one website. */
export const combined = (a: number, b: number) => {
  const [first, second] = [website(a).motif, website(b).motif]
  return first === second
    ? `Even More ${STUCK[first][1]}`
    : `${STUCK[first][0]} ${STUCK[second][1]}`
}

export type Combo = {
  name: string
  does: string
  says: string
  times?: number
  clicks?: number
  per?: Record<string, number>
  pays?: Partial<Record<Job, number>>
}
/** What comes of putting one kind with another. Nobody knows until they've tried it. */
export const COMBOS: Record<string, Combo> = {
  'pictures+pictures': {
    name: 'Double exposure',
    does: '+1% visits per photo',
    per: { photo: 0.01 },
    says: 'I laid one on top of the other and you can’t tell what either of them is now. People are staring at it for ages.',
  },
  'pictures+news': {
    name: 'Gossip page',
    does: 'Posts bring ×1.5',
    pays: { blog: 1.5 },
    says: 'If you put a picture next to some news, everybody thinks it’s a picture of the news. I didn’t know it was that easy.',
  },
  'pictures+shops': {
    name: 'Catalogue',
    does: 'Shop cash ×1.5',
    pays: { shop: 1.5 },
    says: 'They used to have a nice look at the pictures and then go home. Now all the pictures have got a price on.',
  },
  'pictures+town': {
    name: 'Postcards',
    does: '+1% visits per country',
    per: { place: 0.01 },
    says: 'It’s our town, but on a card, so you can send it to somebody and they’ll wonder what they did wrong.',
  },
  'news+news': {
    name: 'Breaking news',
    does: 'All clicks ×2',
    clicks: 2,
    says: 'It’s the same news twice, but the second one says “breaking”. People keep pressing refresh to see if it’s finished.',
  },
  'news+shops': {
    name: 'Advice column',
    does: 'Sponsors and pop-ups pay ×1.5',
    pays: { sponsors: 1.5, ads: 1.5 },
    says: 'People write in with their problems, and it turns out the answer to every one of them is something we sell.',
  },
  'news+town': {
    name: 'Town crier',
    does: 'All visits ×1.3',
    times: 1.3,
    says: 'If you want to know when your bus is, you’ve got to read about me first. It’s only four pages.',
  },
  'shops+shops': {
    name: 'Shopping centre',
    does: 'Shop cash ×2',
    pays: { shop: 2 },
    says: 'I put the two shops together and took the way out away. Everybody’s stayed so much longer.',
  },
  'shops+town': {
    name: 'High street',
    does: 'All cash ×1.25',
    pays: { shop: 1.25, ads: 1.25, sponsors: 1.25 },
    says: 'The noticeboard’s still up. You just have to go through the shop to get to it, and out again through the other shop.',
  },
  'town+town': {
    name: 'One-stop town',
    does: 'All visits ×1.4',
    times: 1.4,
    says: 'Everything anybody needs is in the one place now, and it’s my place. They used to have to go for a walk.',
  },
}
export const comboOf = (a: Kind, b: Kind) =>
  [a, b].sort((x, y) => EVERY_KIND.indexOf(x) - EVERY_KIND.indexOf(y)).join('+')

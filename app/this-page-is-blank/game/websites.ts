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
  | 'moon'
  | 'ring'
  | 'paper'
  | 'globe'
  | 'sofa'
  | 'parcel'
  | 'hall'
  | 'pot'

/** Commonest first. */
export const RARITIES = ['common', 'rare', 'epic', 'legendary'] as const
export type Rarity = (typeof RARITIES)[number]

/** Something one of them does besides bringing people, for as long as it's running. */
export type Trait = {
  does: string
  times?: number
  clicks?: number
  per?: Record<string, number>
  boosts?: Record<string, number>
  pays?: Partial<Record<Job, number>>
}

export type Website = {
  name: string
  about: string
  kind: Kind
  motif: Motif
  /** The page, the writing, and the bit they're proudest of. */
  colours: [page: string, ink: string, pop: string]
  rarity: Rarity
  trait?: Trait
  /** What he has to say once it's his. */
  says?: string
}

/** What you get for finding four of a kind, and what that turns into once you've found all eight. */
export const SOME = 4
export const ALL = 8
export const KINDS: Record<Kind, { name: string; does: string; more: string }> = {
  pictures: { name: 'Pictures', does: '+1% visits per photo', more: '+2% visits per photo' },
  news: { name: 'News', does: 'Posts ×2', more: 'Posts ×3' },
  shops: { name: 'Shops', does: 'Shop cash ×2', more: 'Shop cash ×3' },
  town: { name: 'Town', does: 'All visits ×1.5', more: 'All visits ×2' },
}
export const EVERY_KIND = Object.keys(KINDS) as Kind[]

/** Every one there is. Each kind's got four common ones, two rare, an epic and a legendary. */
export const WEBSITES: Website[] = [
  {
    name: 'The Little Brindle Duck Society',
    about: 'Every duck on the pond, by name',
    kind: 'pictures',
    motif: 'duck',
    colours: ['#e4f1ea', '#1d4a3c', '#f0b429'],
    rarity: 'common',
    says: 'They know every single duck by name, and there are over two hundred of them. I asked which one was the most valuable and it went very quiet.',
  },
  {
    name: 'Dennis’s Hats',
    about: 'Hats, and one man’s feelings about hats',
    kind: 'shops',
    motif: 'hat',
    colours: ['#fff3d6', '#5a2b12', '#d1482f'],
    rarity: 'common',
    says: 'I’ve bought Dennis! Well, I’ve bought his hats. He’s welcome to visit them whenever we’re open.',
  },
  {
    name: 'Dock Street Noticeboard',
    about: 'Lost cats, found cats, and who left the gate open',
    kind: 'news',
    motif: 'cat',
    colours: ['#f3e2c4', '#3d2c1a', '#2b7a78'],
    rarity: 'common',
    says: 'Somebody on there has been looking for the same cat since March. I scrolled down and he’s been found, but nobody’s told her.',
  },
  {
    name: 'Bus Times',
    about: 'Kept up to date by a man who used to drive one',
    kind: 'town',
    motif: 'bus',
    colours: ['#ffffff', '#12235a', '#d62839'],
    rarity: 'common',
    says: 'He writes them all in by hand, every morning, and he’s never been wrong. I told him he could finally have a lie-in.',
  },
  {
    name: 'Clouds I Have Seen',
    about: 'Eleven thousand clouds, all by Ruth',
    kind: 'pictures',
    motif: 'cloud',
    colours: ['#dcebf7', '#2a4a66', '#ffffff'],
    rarity: 'rare',
    says: 'Ruth asked if I’d keep adding new ones, and I said of course. How different can they be? I’ll just turn some of the old ones round.',
  },
  {
    name: 'Jean’s Jumpers',
    about: 'She’ll knit you one if you send her your arms',
    kind: 'shops',
    motif: 'jumper',
    colours: ['#fbe3ea', '#6b1f3c', '#7a9e4b'],
    rarity: 'common',
    says: 'Jean means the measurements of your arms, it turns out. That’s a much smaller parcel than the one I sent.',
  },
  {
    name: 'Weather by Colin',
    about: 'Colin looks out of the window and writes it down',
    kind: 'news',
    motif: 'sun',
    colours: ['#fdf3b8', '#4a3b00', '#3a8fd0'],
    rarity: 'rare',
    says: 'I’ve asked Colin if it could be sunny more often. He says that isn’t how it works, but he didn’t used to have a boss.',
  },
  {
    name: 'School Dinners',
    about: 'What’s for lunch, and what they thought of it',
    kind: 'town',
    motif: 'plate',
    colours: ['#e9f3d2', '#33491a', '#e07a2f'],
    rarity: 'common',
    says: 'The children give every dinner a score out of ten. I love that. I’m going to have them do me next.',
  },
  {
    name: 'Doors of Vostrania',
    about: 'One man, one bicycle, four hundred front doors',
    kind: 'pictures',
    motif: 'door',
    colours: ['#efe6dc', '#3a2a4d', '#c0392b'],
    rarity: 'rare',
    says: 'He knocked on every one of these to ask if it was all right to take the picture. Four hundred times! You could just not ask, and be home by lunch.',
  },
  {
    name: 'Harbour Times',
    about: 'Tides, boats, and what the fish are up to',
    kind: 'news',
    motif: 'boat',
    colours: ['#d9e8ea', '#0f3440', '#e8833a'],
    rarity: 'rare',
    says: 'All the boats go by this one to know when it’s safe to come in. So that’s a lot of people who’ll need to look at my face first.',
  },
  {
    name: 'Second-hand Spoons',
    about: 'Good spoons that need a home',
    kind: 'shops',
    motif: 'spoon',
    colours: ['#e8e4f2', '#30264f', '#a88b4a'],
    rarity: 'rare',
    says: 'This is where I got my one with the boat on. She remembered me. She’d kept another one back in case I ever came in again.',
  },
  {
    name: 'Allotment Answers',
    about: 'Ask anything about marrows, somebody’s awake',
    kind: 'town',
    motif: 'leaf',
    colours: ['#e2efcf', '#27421a', '#8a4b2a'],
    rarity: 'rare',
    says: 'Somebody asked about their tomatoes at two in the morning and got nine replies. Imagine having that many people awake and not selling them anything.',
  },
  {
    name: 'Graham’s Trombones',
    about: 'One trombone, but a lot of pictures of it',
    kind: 'pictures',
    motif: 'spoon',
    colours: ['#fdf0d2', '#4a2c0a', '#c98a1b'],
    rarity: 'common',
  },
  {
    name: 'Beatrice’s Puddle Reports',
    about: 'Where they are and how deep',
    kind: 'news',
    motif: 'cloud',
    colours: ['#dfe9ee', '#24414f', '#6fa3bd'],
    rarity: 'common',
  },
  {
    name: 'Mr. Finch’s Spare Buttons',
    about: 'Send in your shirt and it’ll be matched',
    kind: 'shops',
    motif: 'jumper',
    colours: ['#f2ece4', '#4b3b52', '#c2557a'],
    rarity: 'common',
  },
  {
    name: 'Uncle Bert’s Bench Reviews',
    about: 'Every bench in town, sat on properly',
    kind: 'town',
    motif: 'leaf',
    colours: ['#e6ecd8', '#2f3d1f', '#a5682a'],
    rarity: 'common',
  },
  {
    name: 'Old Tom’s Kites',
    about: 'The ones that came back',
    kind: 'pictures',
    motif: 'sun',
    colours: ['#d6ecf5', '#1f3f57', '#e2574c'],
    rarity: 'common',
  },
  {
    name: 'Olga’s Small Hours Radio',
    about: 'For anybody who can’t sleep',
    kind: 'news',
    motif: 'boat',
    colours: ['#22283f', '#e6e2f3', '#f0b45a'],
    rarity: 'common',
  },
  {
    name: 'Pauline’s Jam',
    about: 'Eleven kinds, and an honest word about the twelfth',
    kind: 'shops',
    motif: 'plate',
    colours: ['#ffe9e4', '#5e1a24', '#c4293f'],
    rarity: 'common',
  },
  {
    name: 'Nadia’s Lost Gloves',
    about: 'Only the left ones so far',
    kind: 'town',
    motif: 'cat',
    colours: ['#ebe6f5', '#352a57', '#7b5fc0'],
    rarity: 'common',
  },
  {
    name: 'Winnie’s Letterboxes',
    about: 'All of them red, all of them different',
    kind: 'pictures',
    motif: 'door',
    colours: ['#f7f1e6', '#38302a', '#cf2a26'],
    rarity: 'common',
  },
  {
    name: 'Duck Crossing Times',
    about: 'So that you can stop and wait',
    kind: 'town',
    motif: 'duck',
    colours: ['#e2f0e6', '#1e4631', '#f2b632'],
    rarity: 'rare',
    says: 'There’s somebody out there in the road with a flag, twice a day, for ducks. I’ve told them we can keep the flag.',
  },
  {
    name: 'Priya’s Sunday Bakes',
    about: 'With the ones that went wrong as well',
    kind: 'shops',
    motif: 'hat',
    colours: ['#fff1dc', '#5b3416', '#e39a3b'],
    rarity: 'rare',
    says: 'She puts up the ones that sank in the middle as well. I said we’d want to be careful about that, going forward.',
  },
  {
    name: 'Little Sam’s Night Buses',
    about: 'Who was on, and what they were singing',
    kind: 'news',
    motif: 'bus',
    colours: ['#1c2140', '#f3e9c8', '#e4b53c'],
    rarity: 'common',
  },
  {
    name: 'The Moon, Nightly',
    about: 'One photo of the moon every night, and no days off',
    kind: 'pictures',
    motif: 'moon',
    colours: ['#12162b', '#eee9d6', '#f3e6a8'],
    rarity: 'epic',
    trait: { does: '+0.3% visits per photo', per: { photo: 0.003 } },
    says: 'He’s photographed the moon every single night for eleven years, in case it does something. I admire that. I’ve told him it’s our moon now.',
  },
  {
    name: 'Everybody’s Weddings',
    about: 'Eleven million of them, looked after for free',
    kind: 'pictures',
    motif: 'ring',
    colours: ['#fff6f3', '#6b3a45', '#d9a441'],
    rarity: 'legendary',
    trait: { does: 'Photos ×3', boosts: { photo: 3 } },
    says: 'It’s the happiest day of everybody’s life, eleven million times, and they’ve all got to come through me to look at it. I’ve put a little door on.',
  },
  {
    name: 'The Vostrania Evening Post',
    about: 'A hundred and forty years without missing a night',
    kind: 'news',
    motif: 'paper',
    colours: ['#f4efe2', '#1b1b1b', '#8a1f1f'],
    rarity: 'epic',
    trait: { does: 'Posts ×1.5', pays: { blog: 1.5 } },
    says: 'They kept going through two floods and a goose. I said they looked tired, and that I could write tomorrow’s if they liked.',
  },
  {
    name: 'What Happened Today',
    about: 'Everything, everywhere, checked twice',
    kind: 'news',
    motif: 'globe',
    colours: ['#f7f8fa', '#10243f', '#2f7bd6'],
    rarity: 'legendary',
    trait: { does: 'All visits ×1.25', times: 1.25 },
    says: 'They check everything twice before they’ll say it happened. I’ve had a think about it, and I reckon once is plenty, and it could be me.',
  },
  {
    name: 'Half Price Sofas',
    about: 'The sale ends on Monday, and always has done',
    kind: 'shops',
    motif: 'sofa',
    colours: ['#fff04d', '#1c1c1c', '#e4002b'],
    rarity: 'epic',
    trait: { does: 'Shop cash ×1.5', pays: { shop: 1.5 } },
    says: 'I asked him what they cost when it isn’t the sale, and he had to sit down. On a sofa. Which was half price.',
  },
  {
    name: 'The Shop With Everything',
    about: 'Tomorrow, whatever it is, and don’t ask how',
    kind: 'shops',
    motif: 'parcel',
    colours: ['#ffffff', '#1d2733', '#f29a1f'],
    rarity: 'legendary',
    trait: { does: 'All cash ×1.5', pays: { shop: 1.5, ads: 1.5, sponsors: 1.5 } },
    says: 'They’ve got everything in there, partner. I looked myself up and there were four left.',
  },
  {
    name: 'The Town Hall',
    about: 'Bins, births, and who to ring about either',
    kind: 'town',
    motif: 'hall',
    colours: ['#eef1f4', '#22384a', '#3c7a5e'],
    rarity: 'epic',
    trait: { does: 'All clicks ×1.5', clicks: 1.5 },
    says: 'This is where everybody goes to say they’ve been born. From now on it’s me they’ll be telling.',
  },
  {
    name: 'The Kitchen Table',
    about: 'There’s always a chair',
    kind: 'town',
    motif: 'pot',
    colours: ['#fbeed3', '#5a3418', '#c2562f'],
    rarity: 'legendary',
    trait: { does: 'All visits ×1.5', times: 1.5 },
  },
]
/** Hers. It never comes in a box. */
export const KITCHEN = WEBSITES.length - 1
export const website = (index: number) => WEBSITES[index]
export const rank = (index: number) => RARITIES.indexOf(WEBSITES[index].rarity)

/** What each kind beats. It goes all the way round, so there isn't a best one. */
export const BEATS: Record<Kind, Kind> = {
  pictures: 'news',
  news: 'town',
  town: 'shops',
  shops: 'pictures',
}
type One = { site: number; with?: number }
export const kindsOf = ({ site, with: other }: One): Kind[] => [
  ...new Set([site, other ?? site].map((one) => website(one).kind)),
]
/** One website beats one kind. Two of them stuck together beat two, whatever they were. */
export const beatenBy = (one: One): Kind[] => {
  const beats = new Set(kindsOf(one).map((kind) => BEATS[kind]))
  if (one.with !== undefined && beats.size < 2) beats.add(BEATS[[...beats][0]])
  return EVERY_KIND.filter((kind) => beats.has(kind))
}
/** And there's only ever one kind that beats it. */
export const weakTo = (one: One): Kind => {
  const own = kindsOf(one)
  if (one.with === undefined) return EVERY_KIND.find((kind) => BEATS[kind] === own[0])!
  const beats = beatenBy(one)
  const rest = EVERY_KIND.filter((kind) => !beats.includes(kind))
  return rest.find((kind) => !own.includes(kind)) ?? rest[rest.length - 1]
}
/** Whether the first of them's the one the second doesn't want to see. */
export const trumps = (one: One, other: One) =>
  other.with === undefined
    ? beatenBy(one).includes(website(other.site).kind)
    : kindsOf(one).includes(weakTo(other))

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
  moon: ['Moon', 'Moons'],
  ring: ['Wedding', 'Weddings'],
  paper: ['Evening', 'Papers'],
  globe: ['Worldwide', 'of the World'],
  sofa: ['Sofa', 'Sofas'],
  parcel: ['Next-day', 'Parcels'],
  hall: ['Official', 'Town Hall'],
  pot: ['Kitchen', 'Kitchens'],
}
/** What two websites are called once they're one website. */
export const combined = (a: number, b: number) => {
  const [first, second] = [website(a).motif, website(b).motif]
  return first === second
    ? `Even More ${STUCK[first][1]}`
    : `${STUCK[first][0]} ${STUCK[second][1]}`
}

export type Combo = { name: string; says: string } & Trait
/** What comes of putting one kind with another. Nobody knows until they've tried it. */
export const COMBOS: Record<string, Combo> = {
  'pictures+pictures': {
    name: 'Double exposure',
    does: 'Photos ×2',
    boosts: { photo: 2 },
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
    does: 'Countries ×2',
    boosts: { place: 2 },
    says: 'It’s our town, but on a card, so you can send it to somebody and they’ll wonder what they did wrong.',
  },
  'news+news': {
    name: 'Breaking news',
    does: 'All clicks ×1.5',
    clicks: 1.5,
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

/** The other websites. They're all somebody's, and somebody's been looking after every one of them. */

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

/** What each of them does, for as long as it's running. Every one of them's different. */
export type Power =
  | 'kites'
  | 'trombones'
  | 'clouds'
  | 'moon'
  | 'weddings'
  | 'radio'
  | 'nightbuses'
  | 'weather'
  | 'post'
  | 'today'
  | 'buttons'
  | 'jam'
  | 'spoons'
  | 'sofas'
  | 'everything'
  | 'gloves'
  | 'allotment'
  | 'ducks'
  | 'hall'
  | 'table'

export type Website = {
  name: string
  about: string
  kind: Kind
  motif: Motif
  /** The page, the writing, and the bit they're proudest of. */
  colours: [page: string, ink: string, pop: string]
  rarity: Rarity
  power: Power
  /** What that is, in words. */
  does: string
  /** What he has to say once it's his. */
  says?: string
}

export const KINDS: Record<Kind, { name: string }> = {
  pictures: { name: 'Pictures' },
  news: { name: 'News' },
  shops: { name: 'Shops' },
  town: { name: 'Town' },
}
export const EVERY_KIND = Object.keys(KINDS) as Kind[]

/** Every one there is. There are five of each kind, and always an epic and a legendary. */
export const WEBSITES: Website[] = [
  {
    name: 'Clouds I Have Seen',
    about: 'Eleven thousand clouds, all by Ruth',
    kind: 'pictures',
    motif: 'cloud',
    colours: ['#dcebf7', '#2a4a66', '#ffffff'],
    rarity: 'rare',
    power: 'clouds',
    does: 'Clicks earn cash too',
    says: 'Ruth asked if I’d keep adding new ones, and I said of course. How different can they be? I’ll just turn some of the old ones round.',
  },
  {
    name: 'Weather by Colin',
    about: 'Colin looks out of the window and writes it down',
    kind: 'news',
    motif: 'sun',
    colours: ['#fdf3b8', '#4a3b00', '#3a8fd0'],
    rarity: 'rare',
    power: 'weather',
    does: 'Every lucky spell sets off a crop',
    says: 'I’ve asked Colin if it could be sunny more often. He says that isn’t how it works, but he didn’t used to have a boss.',
  },
  {
    name: 'Second-hand Spoons',
    about: 'Good spoons that need a home',
    kind: 'shops',
    motif: 'spoon',
    colours: ['#e8e4f2', '#30264f', '#a88b4a'],
    rarity: 'rare',
    power: 'spoons',
    does: 'Selling a crop sets it off too',
    says: 'This is where I got my one with the boat on. She remembered me. She’d kept another one back in case I ever came in again.',
  },
  {
    name: 'Allotment Answers',
    about: 'Ask anything about marrows, somebody’s awake',
    kind: 'town',
    motif: 'leaf',
    colours: ['#e2efcf', '#27421a', '#8a4b2a'],
    rarity: 'rare',
    power: 'allotment',
    does: 'Two of the same crop are stronger together',
    says: 'Somebody asked about their tomatoes at two in the morning and got nine replies. Imagine having that many people awake and not selling them anything.',
  },
  {
    name: 'Graham’s Trombones',
    about: 'One trombone, but a lot of pictures of it',
    kind: 'pictures',
    motif: 'spoon',
    colours: ['#fdf0d2', '#4a2c0a', '#c98a1b'],
    rarity: 'common',
    power: 'trombones',
    does: 'Friends finishing jobs builds your streak',
  },
  {
    name: 'Mr. Finch’s Spare Buttons',
    about: 'Send in your shirt and it’ll be matched',
    kind: 'shops',
    motif: 'jumper',
    colours: ['#f2ece4', '#4b3b52', '#c2557a'],
    rarity: 'common',
    power: 'buttons',
    does: 'Spending cash brings visits',
  },
  {
    name: 'Old Tom’s Kites',
    about: 'The ones that came back',
    kind: 'pictures',
    motif: 'sun',
    colours: ['#d6ecf5', '#1f3f57', '#e2574c'],
    rarity: 'common',
    power: 'kites',
    does: 'Your streak boosts cash too',
  },
  {
    name: 'Olga’s Small Hours Radio',
    about: 'For anybody who can’t sleep',
    kind: 'news',
    motif: 'boat',
    colours: ['#22283f', '#e6e2f3', '#f0b45a'],
    rarity: 'common',
    power: 'radio',
    does: 'You earn ×2 while you’re away',
  },
  {
    name: 'Pauline’s Jam',
    about: 'Eleven kinds, and an honest word about the twelfth',
    kind: 'shops',
    motif: 'plate',
    colours: ['#ffe9e4', '#5e1a24', '#c4293f'],
    rarity: 'common',
    power: 'jam',
    does: 'Whatever Rummage eats lasts ×1.5',
  },
  {
    name: 'Nadia’s Lost Gloves',
    about: 'Only the left ones so far',
    kind: 'town',
    motif: 'cat',
    colours: ['#ebe6f5', '#352a57', '#7b5fc0'],
    rarity: 'common',
    power: 'gloves',
    does: '1 in 4 things Rummage eats starts again',
  },
  {
    name: 'Duck Crossing Times',
    about: 'So that you can stop and wait',
    kind: 'town',
    motif: 'duck',
    colours: ['#e2f0e6', '#1e4631', '#f2b632'],
    rarity: 'rare',
    power: 'ducks',
    does: 'Every duck is also a photo and a sticker',
    says: 'There’s somebody out there in the road with a flag, twice a day, for ducks. I’ve told them we can keep the flag.',
  },
  {
    name: 'Little Sam’s Night Buses',
    about: 'Who was on, and what they were singing',
    kind: 'news',
    motif: 'bus',
    colours: ['#1c2140', '#f3e9c8', '#e4b53c'],
    rarity: 'common',
    power: 'nightbuses',
    does: 'Friends sometimes come back with a crop',
  },
  {
    name: 'The Moon, Nightly',
    about: 'One photo of the moon every night, and no days off',
    kind: 'pictures',
    motif: 'moon',
    colours: ['#12162b', '#eee9d6', '#f3e6a8'],
    rarity: 'epic',
    power: 'moon',
    does: 'Luck lasts until you stop clicking',
    says: 'He’s photographed the moon every single night for eleven years, in case it does something. I admire that. I’ve told him it’s our moon now.',
  },
  {
    name: 'Everybody’s Weddings',
    about: 'Eleven million of them, looked after for free',
    kind: 'pictures',
    motif: 'ring',
    colours: ['#fff6f3', '#6b3a45', '#d9a441'],
    rarity: 'legendary',
    power: 'weddings',
    does: 'When one friend finishes, they all do',
    says: 'It’s the happiest day of everybody’s life, eleven million times, and they’ve all got to come through me to look at it. I’ve put a little door on.',
  },
  {
    name: 'The Vostrania Evening Post',
    about: 'A hundred and forty years without missing a night',
    kind: 'news',
    motif: 'paper',
    colours: ['#f4efe2', '#1b1b1b', '#8a1f1f'],
    rarity: 'epic',
    power: 'post',
    does: 'Friends’ jobs add visits, for good',
    says: 'They kept going through two floods and a goose. I said they looked tired, and that I could write tomorrow’s if they liked.',
  },
  {
    name: 'What Happened Today',
    about: 'Everything, everywhere, checked twice',
    kind: 'news',
    motif: 'globe',
    colours: ['#f7f8fa', '#10243f', '#2f7bd6'],
    rarity: 'legendary',
    power: 'today',
    does: 'Every 3 minutes, earn the last 3 again',
    says: 'They check everything twice before they’ll say it happened. I’ve had a think about it, and I reckon once is plenty, and it could be me.',
  },
  {
    name: 'Half Price Sofas',
    about: 'The sale ends on Monday, and always has done',
    kind: 'shops',
    motif: 'sofa',
    colours: ['#fff04d', '#1c1c1c', '#e4002b'],
    rarity: 'epic',
    power: 'sofas',
    does: 'Every Buy more gives you two',
    says: 'I asked him what they cost when it isn’t the sale, and he had to sit down. On a sofa. Which was half price.',
  },
  {
    name: 'The Shop With Everything',
    about: 'Tomorrow, whatever it is, and don’t ask how',
    kind: 'shops',
    motif: 'parcel',
    colours: ['#ffffff', '#1d2733', '#f29a1f'],
    rarity: 'legendary',
    power: 'everything',
    does: 'One in five things you buy is free',
    says: 'They’ve got everything in there, partner. I looked myself up and there were four left.',
  },
  {
    name: 'The Town Hall',
    about: 'Bins, births, and who to ring about either',
    kind: 'town',
    motif: 'hall',
    colours: ['#eef1f4', '#22384a', '#3c7a5e'],
    rarity: 'epic',
    power: 'hall',
    does: 'Your streak has no limit',
    says: 'This is where everybody goes to say they’ve been born. From now on it’s me they’ll be telling.',
  },
  {
    name: 'The Kitchen Table',
    about: 'There’s always a chair',
    kind: 'town',
    motif: 'pot',
    colours: ['#fbeed3', '#5a3418', '#c2562f'],
    rarity: 'legendary',
    power: 'table',
    does: 'Everything Rummage eats is ×2 stronger',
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
/** Every website beats one kind, and there's one kind that beats it. */
export const beatenBy = (site: number) => BEATS[website(site).kind]
export const weakTo = (site: number) =>
  EVERY_KIND.find((kind) => BEATS[kind] === website(site).kind)!

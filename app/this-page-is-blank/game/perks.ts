import type { Job, Who } from './types'

/**
 * What everybody can learn. Every level comes with a choice of two, and whichever's passed up can be
 * gone back for once they're running the job by themselves.
 */
export type Perk = {
  who: Who
  /** Which time it's offered. The first is on reaching level 2. */
  tier: 0 | 1 | 2 | 3
  title: string
  does: string
  /** How many times quicker it makes them. */
  fast?: number
  /** What it multiplies what jobs pay by. */
  pays?: Partial<Record<Job, number>>
  /** What it multiplies all visits by, and all clicks. */
  times?: number
  clicks?: number
  /** What each of something adds to all visits. */
  per?: Record<string, number>
}
/** The level where they don't need us any more. */
export const TOP = 5
/** And the one where there's nothing left to teach them. */
export const KNOWS_ALL = 9

export const PERKS: Record<string, Perk> = {
  paws: { who: 'dog', tier: 0, title: 'Both paws', does: 'He clicks twice as fast', fast: 2 },
  zoomies: { who: 'dog', tier: 0, title: 'Zoomies', does: 'Keeps your streak half full' },
  fetch: { who: 'dog', tier: 1, title: 'Fetch', does: 'All clicks ×1.5', clicks: 1.5 },
  pack: { who: 'dog', tier: 1, title: 'Pack leader', does: 'Everybody else works 20% faster' },
  heavy: { who: 'dog', tier: 2, title: 'Heavy paws', does: 'His clicks are worth ×3' },
  party: { who: 'dog', tier: 2, title: 'Party dog', does: 'His clicks can set off confetti' },
  tricks: { who: 'dog', tier: 3, title: 'New trick', does: 'Clicks +1% of visits per second' },
  goodboy: { who: 'dog', tier: 3, title: 'Good boy', does: 'All visits ×1.25', times: 1.25 },

  mouth: { who: 'frog', tier: 0, title: 'Big mouth', does: 'Eats three at a time' },
  fussy: {
    who: 'frog',
    tier: 0,
    title: 'Fussy eater',
    does: 'Pop-ups pay ×1.5',
    pays: { ads: 1.5 },
  },
  sticky: { who: 'frog', tier: 1, title: 'Sticky tongue', does: 'Pop-ups come twice as often' },
  chewer: {
    who: 'frog',
    tier: 1,
    title: 'Slow chewer',
    does: 'Pop-ups pay 1s of your cash on top',
  },
  leftovers: { who: 'frog', tier: 2, title: 'Leftovers', does: 'Pop-ups bring visits too' },
  taste: {
    who: 'frog',
    tier: 2,
    title: 'Expensive taste',
    does: 'Pop-ups pay ×2',
    pays: { ads: 2 },
  },
  tadpoles: {
    who: 'frog',
    tier: 3,
    title: 'Tadpoles',
    does: 'Pop-ups pay ×3',
    pays: { ads: 3 },
  },
  burp: { who: 'frog', tier: 3, title: 'Lucky burp', does: 'Every 10th pop-up is a lucky one' },

  bargain: { who: 'goose', tier: 0, title: 'Hard bargain', does: 'Restocking is half price' },
  neck: { who: 'goose', tier: 0, title: 'Long neck', does: 'Shelves hold twice as much' },
  orderly: { who: 'goose', tier: 1, title: 'Orderly queue', does: 'Customers ×1.5' },
  gun: { who: 'goose', tier: 1, title: 'Price gun', does: 'Shop prices +40%' },
  trends: { who: 'goose', tier: 2, title: 'Trend spotter', does: 'Customers ×1.5' },
  stern: {
    who: 'goose',
    tier: 2,
    title: 'Stern look',
    does: 'Shop cash ×1.5',
    pays: { shop: 1.5 },
  },
  hiss: { who: 'goose', tier: 3, title: 'Word of beak', does: 'Customers ×2' },
  egg: { who: 'goose', tier: 3, title: 'Golden egg', does: 'Shop cash ×2', pays: { shop: 2 } },

  puddles: { who: 'rabbit', tier: 0, title: 'Good soak', does: 'Crops stay wet ×1.5 longer' },
  digger: { who: 'rabbit', tier: 0, title: 'Quick feet', does: 'Works twice as fast', fast: 2 },
  chats: { who: 'rabbit', tier: 1, title: 'Talks to them', does: 'Crops grow 25% faster' },
  seeds: { who: 'rabbit', tier: 1, title: 'Seed pockets', does: 'Replants what she picks' },
  foot: { who: 'rabbit', tier: 2, title: 'Lucky foot', does: '1 in 10 more grow enormous' },
  fresh: {
    who: 'rabbit',
    tier: 2,
    title: 'Fresh this morning',
    does: 'Crops sell for ×1.3',
    pays: { farm: 1.3 },
  },
  spoon: { who: 'rabbit', tier: 3, title: 'Second helping', does: 'Machines work twice as fast' },
  rosette: {
    who: 'rabbit',
    tier: 3,
    title: 'Best in show',
    does: 'Crops sell for ×1.5',
    pays: { farm: 1.5 },
  },

  typing: { who: 'pigeon', tier: 0, title: 'Both feet', does: 'Writes twice as fast', fast: 2 },
  trusted: {
    who: 'pigeon',
    tier: 0,
    title: 'Trusted bird',
    does: 'More people believe the blog',
  },
  tipoffs: { who: 'pigeon', tier: 1, title: 'Tip-offs', does: 'There’s always a hot topic' },
  column: {
    who: 'pigeon',
    tier: 1,
    title: 'Own column',
    does: 'Posts bring ×1.4',
    pays: { blog: 1.4 },
  },
  nose: { who: 'pigeon', tier: 2, title: 'Nose for a story', does: 'Picks bolder headlines' },
  reads: {
    who: 'pigeon',
    tier: 2,
    title: 'Long reads',
    does: 'Posts bring ×1.5',
    pays: { blog: 1.5 },
  },
  scoop: { who: 'pigeon', tier: 3, title: 'Scoop', does: 'Half the wait between posts' },
  frontpage: {
    who: 'pigeon',
    tier: 3,
    title: 'Front page',
    does: 'Posts bring ×2',
    pays: { blog: 2 },
  },

  spanner: {
    who: 'mole',
    tier: 0,
    title: 'Good spanner',
    does: 'Fixing pays ×2',
    pays: { bugs: 2 },
  },
  pipes: { who: 'mole', tier: 0, title: 'Regular checks', does: 'Things break half as often' },
  gloves: { who: 'mole', tier: 1, title: 'Thick gloves', does: 'Works twice as fast', fast: 2 },
  spotless: { who: 'mole', tier: 1, title: 'Spotless', does: 'Visits +10% while nothing’s broken' },
  toolbox: { who: 'mole', tier: 2, title: 'Whole toolbox', does: 'Fixes everything at once' },
  tape: { who: 'mole', tier: 2, title: 'Better tape', does: 'Broken things cost you half' },
  better: { who: 'mole', tier: 3, title: 'Good as new', does: 'Every fix adds +0.2% visits' },
  footings: { who: 'mole', tier: 3, title: 'Deep footings', does: 'All visits ×1.3', times: 1.3 },

  cameras: { who: 'cat', tier: 0, title: 'Two cameras', does: 'Takes one more photo each time' },
  light: {
    who: 'cat',
    tier: 0,
    title: 'Good light',
    does: '+0.3% visits per photo',
    per: { photo: 0.003 },
  },
  tripod: { who: 'cat', tier: 1, title: 'Tripod', does: 'Works 30% faster', fast: 1.3 },
  prints: {
    who: 'cat',
    tier: 1,
    title: 'Signed prints',
    does: 'Shop cash ×1.3',
    pays: { shop: 1.3 },
  },
  fashion: { who: 'cat', tier: 2, title: 'Fashion week', does: 'Works 50% faster', fast: 1.5 },
  famous: { who: 'cat', tier: 2, title: 'Famous friend', does: 'All visits ×1.2', times: 1.2 },
  exposure: { who: 'cat', tier: 3, title: 'Best angle', does: 'Takes one more photo each time' },
  gallery: {
    who: 'cat',
    tier: 3,
    title: 'Private view',
    does: '+1% visits per photo',
    per: { photo: 0.01 },
  },

  charm: {
    who: 'parrot',
    tier: 0,
    title: 'Charm',
    does: 'Sponsors pay ×1.4',
    pays: { sponsors: 1.4 },
  },
  louder: { who: 'parrot', tier: 0, title: 'Louder phone', does: 'Sponsors call twice as often' },
  namedrop: {
    who: 'parrot',
    tier: 1,
    title: 'Name drop',
    does: 'They make a final offer instead of hanging up',
  },
  twice: { who: 'parrot', tier: 1, title: 'Says it twice', does: 'One in four signs up twice' },
  contract: {
    who: 'parrot',
    tier: 2,
    title: 'Small print',
    does: 'Sponsor cash per second ×2',
  },
  upfront: { who: 'parrot', tier: 2, title: 'Cash first', does: 'Sponsor cash up front ×3' },
  megaphone: { who: 'parrot', tier: 3, title: 'Megaphone', does: '+1% visits per sponsor' },
  finaloffer: {
    who: 'parrot',
    tier: 3,
    title: 'Final offer',
    does: 'Sponsors pay ×2',
    pays: { sponsors: 2 },
  },

  sense: { who: 'magpie', tier: 0, title: 'Sixth sense', does: 'Twice as many lucky mistakes' },
  shiny: { who: 'magpie', tier: 0, title: 'Holds on tight', does: 'Luck lasts 10s longer' },
  nest: { who: 'magpie', tier: 1, title: 'Nest egg', does: 'All visits ×1.15', times: 1.15 },
  fingers: { who: 'magpie', tier: 1, title: 'Light fingers', does: 'Boxes cost 25% less' },
  pockets: { who: 'magpie', tier: 2, title: 'Deep pockets', does: 'Lucky mistakes pay cash too' },
  double: { who: 'magpie', tier: 2, title: 'Extra shiny', does: 'Luck is ×7 instead of ×5' },
  hoard: { who: 'magpie', tier: 3, title: 'Hoard', does: 'Luck lasts twice as long' },
  jackpot: { who: 'magpie', tier: 3, title: 'Jackpot', does: 'One in five brings 2m of visits' },

  torch: { who: 'owl', tier: 0, title: 'Bigger torch', does: 'Brings 25% more people' },
  shortcut: { who: 'owl', tier: 0, title: 'Short cuts', does: 'Works 50% faster', fast: 1.5 },
  lunchbox: { who: 'owl', tier: 1, title: 'Packed lunches', does: 'They all bring cash too' },
  map: { who: 'owl', tier: 1, title: 'Good map', does: 'Visits combined websites twice' },
  guests: { who: 'owl', tier: 2, title: 'Guest list', does: 'Sites you own bring ×1.5' },
  trip: { who: 'owl', tier: 2, title: 'School trip', does: 'Brings 50% more people' },
  nightbus: { who: 'owl', tier: 3, title: 'Night bus', does: 'Brings 50% more people' },
  tour: { who: 'owl', tier: 3, title: 'Grand tour', does: '+1% visits per website you own' },
}
const theirs = (who: Who) => Object.keys(PERKS).filter((id) => PERKS[id].who === who)
export const perksFor = (who: Who, tier: number) =>
  theirs(who).filter((id) => PERKS[id].tier === tier)

/** What there is to learn next for somebody who knows this much: two new things, or two old ones. */
export const nextPerks = (who: Who, knows: string[]) => {
  for (const tier of [0, 1, 2, 3]) {
    const pair = perksFor(who, tier)
    if (!pair.some((id) => knows.includes(id))) return pair
  }
  return theirs(who)
    .filter((id) => !knows.includes(id))
    .slice(0, 2)
}

/** What happens at the top, what they say they're up to after that, and what more levels are for. */
export const SOLO: Record<Who, { does: string; doing: string; more: string }> = {
  dog: {
    does: 'Never sleeps, and keeps your streak full',
    doing: 'Pressing the button all by himself',
    more: 'His clicks +10%',
  },
  frog: {
    does: 'Pop-ups stop appearing. You still get paid',
    doing: 'Eating pop-ups before you see them',
    more: 'Pop-up cash +10%',
  },
  goose: {
    does: 'The shelves never run out again',
    doing: 'Running the shelves herself',
    more: 'Shop cash +10%',
  },
  rabbit: {
    does: 'Runs the whole farm, and sells it all',
    doing: 'Running the whole farm herself',
    more: 'Farm cash +10%',
  },
  pigeon: {
    does: 'Picks every headline without asking',
    doing: 'Running the whole blog himself',
    more: 'What posts bring +10%',
  },
  mole: {
    does: 'Fixes things before you notice',
    doing: 'Fixing things before they show',
    more: 'What fixing pays +10%',
  },
  cat: {
    does: 'Never sleeps, whatever time it is',
    doing: 'Taking photos day and night',
    more: 'Photos +10%',
  },
  parrot: {
    does: 'Takes every call without you',
    doing: 'Taking all the calls himself',
    more: 'Sponsor cash +10%',
  },
  magpie: {
    does: 'Grabs lucky mistakes the second they show',
    doing: 'Grabbing every lucky one herself',
    more: 'Luck lasts 1s longer',
  },
  owl: {
    does: 'Never sleeps, whatever time it is',
    doing: 'Bringing people in day and night',
    more: 'People she brings +10%',
  },
}

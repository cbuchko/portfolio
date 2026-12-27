import { choose } from './captions'

/**
 * Everything else there can be another one of. There's no end to how many somebody will buy, so
 * they're all put together from parts, and no two come out the same for a very long time.
 */

// ————————————————————————————————————————————————— games

const PLAYED = [
  'Lid',
  'Bin',
  'Raccoon',
  'Trolley',
  'Pigeon',
  'Gravel',
  'Hedge',
  'Biscuit',
  'Ladder',
  'Pond',
  'Teapot',
  'Drainpipe',
  'Lamppost',
  'Sandwich',
  'Goose',
  'Umbrella',
]
const GENRES = [
  'Golf',
  'Panic',
  'Rally',
  'Quest',
  'Tycoon',
  'Stackers',
  'Patrol',
  'Dash',
  'Solitaire',
  'Kingdom',
  'Pinball',
  'Rescue',
  'Fishing',
  'Tower',
  'Chess',
]
const EDITIONS = ['', ' 2', ' at Night', ' Deluxe', ' Underwater', ' with Friends', ' Forever']
export const arcade = (index: number) => {
  // They've all got to have a first one before any of them has a second.
  const [played, genre] = choose(index, PLAYED.length, GENRES.length)
  const edition = Math.floor(index / (PLAYED.length * GENRES.length)) % EDITIONS.length
  return {
    title: `${PLAYED[played]} ${GENRES[genre]}${EDITIONS[edition]}`,
    hue: (index * 137) % 360,
  }
}

// ————————————————————————————————————————————————— records

const WHOSE = ['Lid', 'Puddle', 'Kettle', 'Gate', 'Moon', 'Skip', 'Biscuit', 'Lamppost', 'Tin']
const SORT = ['Waltz', 'Boogie', 'Lullaby', 'Shuffle', 'Tango', 'March', 'Blues', 'Polka'] as const
export type Dance = (typeof SORT)[number]
const WHEN = ['at Midnight', 'for Two', '(Slow)', 'in the Rain', '(Live)', 'on a Tuesday', 'Again']
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16]
/** A record, and the bit of it you end up humming. */
export const record = (index: number) => {
  const [whose, sort, when] = choose(index, WHOSE.length, SORT.length, WHEN.length)
  return {
    title: `${WHOSE[whose]} ${SORT[sort]} ${WHEN[when]}`,
    sort: SORT[sort],
    /** Some of them are lower than others, so two waltzes aren't the same waltz. */
    key: ((index * 5) % 9) - 4,
    hue: (index * 67 + 12) % 360,
    riff: Array.from({ length: 8 }, (_, at) => SCALE[(index * 5 + at * (3 + (index % 3))) % 8]),
  }
}

// ————————————————————————————————————————————————— things people type in

/** They're all the same few answers, once you've been asked enough questions. */
export const REPLIES = [
  'Yes.',
  'Only if nobody’s looking.',
  'I did, and I was fine.',
  'About four.',
  'Not since the incident with the gate.',
  'It depends how hungry you are.',
  'Ask me again when it’s dark.',
  'No, but I like how you think.',
  'Behind the bakery.',
  'Put a brick on it.',
  'Yes, and I’ve got two of them.',
]

/** And who typed them. */
export const ASKERS = [
  'a swan who writes in a lot',
  'somebody called Trevor',
  'a man on a boat',
  'a worried hedgehog',
  'two sisters',
  'a person at work',
  'a very small horse',
  'the bakery',
  'someone’s grandad',
  'a moth',
  'a lighthouse keeper',
  'a girl with a kite',
  'an owl who isn’t Olive',
]

/** What it says along the bottom of the films, whatever it is he's really saying. */
export const SUBTITLES = [
  '“I left it exactly where I found it.”',
  '[a lid, falling]',
  '“You’ve changed, Trevor.”',
  '[raccoon noises]',
  '“It was never about the bin.”',
  '[somebody eating soup]',
  '“Don’t open the shed.”',
  '[the gate, again]',
  '“I’d have shared it, if you’d asked.”',
  '[long silence]',
  '“My father was a skip.”',
  '[applause, added later]',
]

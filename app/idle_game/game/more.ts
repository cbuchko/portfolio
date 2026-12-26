import { choose } from './captions'

/**
 * Everything else there can be another one of. There's no end to how many somebody will buy, so
 * they're all put together from parts, and no two come out the same for a very long time.
 */

const capital = (text: string) => text[0].toUpperCase() + text.slice(1)

// ————————————————————————————————————————————————— links

const KEPT = [
  'gates',
  'ponds',
  'kettles',
  'lampposts',
  'hedges',
  'bridges',
  'biscuit tins',
  'car parks',
  'garden sheds',
  'bus shelters',
  'doorknobs',
  'weathervanes',
  'benches',
  'soup',
  'postboxes',
  'staircases',
  'puddles',
  'roundabouts',
  'chimneys',
  'jigsaws',
  'scarecrows',
  'teapots',
]
const SORT = ['old', 'small', 'missing', 'famous', 'local', 'unusual', 'abandoned', 'excellent']
const ABOUT = [
  (it: string) => `A photo of ${it}, every day since 2009`,
  (it: string) => `The forum for ${it}`,
  (it: string) => `${it} near you`,
  (it: string) => `${it}, ranked by a man called Keith`,
  (it: string) => `Frequently asked questions about ${it}`,
  (it: string) => `My husband photographs ${it}`,
  (it: string) => `A map of ${it}`,
  (it: string) => `The society for ${it}`,
]
export const link = (index: number) => {
  const [sort, it, about] = choose(index, SORT.length, KEPT.length, ABOUT.length)
  return capital(ABOUT[about](`${SORT[sort]} ${KEPT[it]}`))
}

// ————————————————————————————————————————————————— recipes

const HOWS = [
  'Cold',
  'Twice-found',
  'Rinsed',
  'Midnight',
  'Kerbside',
  'Leftover',
  'Slow',
  'Open-lid',
]
const DISHES = [
  'lasagne',
  'toast',
  'noodles',
  'pie crust',
  'fish fingers',
  'rice pudding',
  'chips',
  'corn on the cob',
  'birthday cake',
  'pizza ends',
  'soup',
  'grapes',
  'pancakes',
  'cheese rind',
  'dumplings',
  'coleslaw',
  'gravy',
  'waffles',
]
const WITH = [
  'on a lid',
  'in its own wrapper',
  'with half an olive',
  'for one, or for six cousins',
  'with rainwater',
  'the way my mother stole it',
  'on somebody’s step',
  'with a garnish I can’t identify',
  'under the good bridge',
  'eaten standing up',
]
export const recipe = (index: number) => {
  const [how, dish, served, minutes] = choose(index, HOWS.length, DISHES.length, WITH.length, 7)
  return {
    title: `${HOWS[how]} ${DISHES[dish]} ${WITH[served]}`,
    takes: [2, 4, 5, 9, 12, 20, 45][minutes],
  }
}

// ————————————————————————————————————————————————— reviews, out of five bins

const SEEN = [
  'The bench',
  'The fountain',
  'A very warm drain',
  'The skip',
  'The echo',
  'The carpet',
  'A door I wasn’t meant to open',
  'The free samples',
  'The lost property box',
  'The automatic doors',
  'The hedge',
  'The night porter',
  'The hand dryer',
  'The wedding buffet',
  'The lift music',
  'The view',
]
const SPOT = [
  'at the bank',
  'behind the library',
  'at the garden centre',
  'at the swimming pool',
  'at the bus station',
  'in the hotel on the front',
  'at the dentist’s',
  'outside the bakery',
  'at the cinema',
  'on platform two',
  'at my cousin’s',
  'in the museum',
  'at the vet’s, from outside',
  'by the canal',
]
const VERDICTS = [
  'I’d go back, and I have, four times.',
  'Lovely, but somebody was already in it.',
  'I was asked to leave, politely, which is rare.',
  'It hums at night. I found that comforting.',
  'Too clean. I didn’t know where to put myself.',
  'There’s nowhere to wash anything, which I think is an oversight.',
  'I cried a bit. I don’t want to say why.',
  'Smells of oranges. Nobody could tell me what of.',
  'They’ve moved it since last year and it’s lost something.',
  'You can fit nine raccoons in it if one of them’s Alan.',
  'I’ve had worse Christmases.',
]
export const review = (index: number) => {
  const [seen, spot, says, bins] = choose(index, SEEN.length, SPOT.length, VERDICTS.length, 9)
  return { title: `${SEEN[seen]} ${SPOT[spot]}`, says: VERDICTS[says], bins: 1 + bins / 2 }
}

// ————————————————————————————————————————————————— quizzes

const ARE_YOU = [
  'bin',
  'biscuit',
  'kitchen drawer',
  'kind of weather',
  'garden tool',
  'vegetable',
  'bus stop',
  'type of lid',
  'sandwich',
  'chair',
  'puddle',
  'cheese',
  'left shoe',
  'moon',
  'soup',
  'cousin of mine',
]
const GUESS = [
  'middle name',
  'favourite spoon',
  'garden',
  'last meal',
  'biggest regret',
  'shoe size',
  'bin day',
  'handwriting',
]
const FROM = [
  'fridge',
  'doormat',
  'walk',
  'taste in soup',
  'curtains',
  'choice of umbrella',
  'recycling',
  'laugh',
  'oldest sock',
]
const ANSWERS = [
  'A quiet lake',
  'Whichever’s nearest',
  'I’d rather not say',
  'Gravy',
  'Tuesday, probably',
  'The one with the handle',
  'Two of them',
  'Blue, but tired',
  'Under the stairs',
  'My aunt',
  'Only when it rains',
  'A firm handshake',
  'Slightly to the left',
  'Yes, with butter',
  'I’ve never owned one',
  'The big one',
  'A nice surprise',
]
const ASKS = ['Pick one', 'It’s 3am. What do you need?', 'Which of these is you?', 'Be honest']
const RESULTS = [
  'You’re the good one. The one people put a brick on.',
  'You’re dependable, a bit damp, and loved by more people than you’d think.',
  'I got chills. You’re exactly like my mother.',
  'Complicated. I’d sit next to you, but I’d keep hold of my sandwich.',
  'You’re a natural leader, or a ladder. It’s hard to tell from four questions.',
  'You’re the rare kind! I’ve only ever met one other, and he’s in prison.',
]
export const quiz = (index: number) => {
  const guess = index % 3 === 2
  const nth = guess ? Math.floor(index / 3) : index - Math.floor(index / 3)
  const [what, from] = guess
    ? choose(nth, GUESS.length, FROM.length)
    : [nth % ARE_YOU.length, Math.floor(nth / ARE_YOU.length)]
  const [a, b, c, asks] = choose(index * 7 + 3, 5, 6, 6, ASKS.length)
  const again = [
    '',
    ', on a good day',
    ', really',
    ' at work',
    ' in the dark',
    ' to your friends',
    ' at weddings',
    ', according to dogs',
  ]
  return {
    title: guess
      ? `I can guess your ${GUESS[what]} from your ${FROM[from]}`
      : `Which ${ARE_YOU[what]} are you${again[from % again.length]}?`,
    asks: ASKS[asks],
    options: [ANSWERS[a], ANSWERS[5 + b], ANSWERS[11 + c]],
    results: [0, 1, 2].map((at) => RESULTS[(index * 2 + at) % RESULTS.length]),
  }
}

// ————————————————————————————————————————————————— the podcast

const GUESTS = [
  'A retired lollipop man',
  'My cousin Alan',
  'The woman from the tea tent',
  'Somebody’s nan',
  'A locksmith',
  'The night bus driver',
  'A very quiet beekeeper',
  'Two plumbers',
  'The mayor’s gardener',
  'A man who was looking for his dog',
  'The bakery',
  'A champion yodeller',
  'My landlord',
  'A crossing guard',
  'The voice of the lift',
]
const TALKS = [
  'on letting go of a ladder',
  'on what’s under the bandstand',
  'on life after soup',
  'on the perfect lid',
  'on being woken up',
  'on the winter of the big bins',
  'on whether dogs know',
  'on fame',
  'on the smell in the library',
  'on second breakfasts',
  'on forgiving a goose',
  'on doors, mostly',
  'on the time it rained upwards',
  'on nothing for an hour, beautifully',
  'on keys',
]
export const episode = (index: number) => {
  const [guest, talks, long] = choose(index, GUESTS.length, TALKS.length, 11)
  return { title: `${GUESTS[guest]} ${TALKS[talks]}`, minutes: 34 + long * 7 }
}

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

// ————————————————————————————————————————————————— courses

const LEARN = [
  'latches',
  'looking confident in a hedge',
  'reading a bin',
  'carrying more than you can hold',
  'small talk with dogs',
  'crossing a road at your own pace',
  'dinner parties, from outside',
  'soup appreciation',
  'negotiating with a goose',
  'staying very still',
  'finding things before they’re lost',
  'getting along with torches',
  'other people’s gardens',
  'rinsing',
  'taking a compliment',
  'roofs',
]
const TAUGHT = [
  (it: string) => `An introduction to ${it}`,
  (it: string) => `${capital(it)}, for beginners`,
  (it: string) => `Advanced ${it}`,
  (it: string) => `The business of ${it}`,
  (it: string) => `A history of ${it}`,
  (it: string) => `${capital(it)}: a masterclass`,
  (it: string) => `Unlearning ${it}`,
  (it: string) => `Mindful ${it}`,
]
export const course = (index: number) => {
  const [it, taught, weeks] = choose(index, LEARN.length, TAUGHT.length, 5)
  return { title: TAUGHT[taught](LEARN[it]), weeks: 2 + weeks * 2 }
}

// ————————————————————————————————————————————————— live streams

const WATCHED = [
  'The good bin',
  'My shed',
  'A kettle',
  'The car park',
  'The pond',
  'The bakery’s back door',
  'My cousins, asleep',
  'A gate',
  'The mug',
  'The big puddle',
  'A lamppost',
  'The roof',
  'My tail',
  'The library steps',
]
const HAPPENS = [
  'all night',
  'in the rain',
  'with commentary',
  'without commentary',
  'from above',
  'from inside',
  'until something happens',
  'in slow motion',
  'for people who can’t sleep',
  'with an orchestra',
  'and nobody else',
  'one more time',
]
export const stream = (index: number) => {
  const [watched, happens] = choose(index, WATCHED.length, HAPPENS.length)
  const round = Math.floor(index / (WATCHED.length * HAPPENS.length))
  return `${WATCHED[watched]} ${HAPPENS[happens]}${round ? `, camera ${round + 1}` : ''}`
}

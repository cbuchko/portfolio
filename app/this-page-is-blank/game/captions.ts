import type { Place, Thing } from './shots'

/**
 * Names for things there's no end of. Every list of parts is dealt out in an order that visits each
 * combination once, so it's thousands of photos before anything is called the same thing twice.
 */
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

/** The `index`th way of choosing one from each list. Neighbours come out nothing alike. */
export const choose = (index: number, ...sizes: number[]) => {
  const all = sizes.reduce((total, size) => total * size, 1)
  let step = Math.floor(all * 0.618) | 1
  while (gcd(step, all) > 1) step += 2
  let at = ((index % all) * step) % all
  return sizes.map((size) => {
    const one = at % size
    at = Math.floor(at / size)
    return one
  })
}

// ————————————————————————————————————————————————— photos

const FOUND: [Thing, string][] = [
  ['mug', 'a mug'],
  ['phone', 'a phone'],
  ['salad', 'a salad'],
  ['umbrella', 'an umbrella'],
  ['laptop', 'a laptop'],
  ['cat', 'a cat'],
  ['balloon', 'a balloon'],
  ['guitar', 'a guitar'],
  ['fish', 'a fish'],
  ['cake', 'a cake'],
  ['plant', 'a plant'],
  ['trophy', 'a trophy'],
  ['ball', 'a ball'],
  ['book', 'a book'],
]
const PLACES: Place[] = ['studio', 'kitchen', 'beach', 'office', 'park', 'stage', 'snow', 'night']
const HOW = [
  (it: string) => `Me and ${it}`,
  (it: string) => `${it} I found`,
  (it: string) => `The day I met ${it}`,
  (it: string) => `Proof that I own ${it}`,
  (it: string) => `${it}, tastefully lit`,
]
const WHERE = [
  'behind the library',
  'on the night bus',
  'at a wedding I wasn’t invited to',
  'under the good bridge',
  'two minutes before it rained',
  'in somebody’s recycling',
  'at the dentist’s',
  'outside the swimming pool',
  'on bin day',
  'during a fire drill',
  'in the lost property box',
  'at a car boot sale',
  'round the back of the bakery',
  'in the wrong garden',
  'on my birthday, probably',
  'by the ice machine',
  'at the end of the pier',
  'in a lift that got stuck',
  'on the roof of the bank',
  'next to a much better one',
  'in a hotel I walked into',
  'the morning after the fair',
  'at the allotments',
  'in the long grass',
  'while its owner was talking',
  'in a skip, wearing a hat',
  'after the parade',
  'on the good side of the fence',
  'at my cousin’s house',
  'during the big match',
  'in the last patch of sun',
]

export const caption = (index: number) => {
  const [found, how, where, place] = choose(index, FOUND.length, HOW.length, WHERE.length, 8)
  const [thing, name] = FOUND[found]
  const title = `${HOW[how](name)} ${WHERE[where]}`
  return { thing, place: PLACES[place], title: title[0].toUpperCase() + title.slice(1) }
}

// ————————————————————————————————————————————————— blog posts

const TOPICS: [it: string, plural: string][] = [
  ['ladder', 'ladders'],
  ['bagel', 'bagels'],
  ['shopping trolley', 'shopping trolleys'],
  ['garden hose', 'garden hoses'],
  ['left shoe', 'left shoes'],
  ['traffic cone', 'traffic cones'],
  ['pizza box', 'pizza boxes'],
  ['doorbell', 'doorbells'],
  ['bird feeder', 'bird feeders'],
  ['picnic blanket', 'picnic blankets'],
  ['paddling pool', 'paddling pools'],
  ['bicycle bell', 'bicycle bells'],
  ['toaster', 'toasters'],
  ['wheelie bin', 'wheelie bins'],
  ['deckchair', 'deckchairs'],
  ['tin of paint', 'tins of paint'],
  ['porch light', 'porch lights'],
  ['rubber glove', 'rubber gloves'],
  ['jam jar', 'jam jars'],
  ['garden gnome', 'garden gnomes'],
]
const POSTS: ((it: string, many: string) => [string, string, string, string])[] = [
  (it, many) => [
    `I spent most of last night looking at a ${it}, and the more I looked the more I felt like nobody had ever really thanked it. So this post is me doing that, on behalf of everyone who owns ${many}.`,
    `In praise of the ${it}`,
    `Why experts are finally talking about ${many}`,
    `The ${it} spoke to me and it knows your name`,
  ],
  (it, many) => [
    `People keep asking me what I’d do with a million dollars and the honest answer is ${many}, which I realize says a lot about how my week has been going.`,
    `I would like some ${many}`,
    `How I built a fortune out of ${many}`,
    `I own every ${it} in the country`,
  ],
  (it) => [
    `There was a ${it} out on the kerb this morning with a note on it that said “free”. I have read a lot of beautiful writing in my life but I don’t think any of it comes close to that note.`,
    `A free ${it}`,
    `This one ${it} will change how you think about free`,
    `The government is giving everybody a ${it}`,
  ],
  (it, many) => [
    `I rank things out of five bins, as my regular readers will know, and I’ve been putting off ${many} for a long time because I knew it would upset people. Three bins. I’m sorry, but I have to be able to sleep during the day.`,
    `Reviewing ${many}, fairly`,
    `The ${it} industry does not want you to read this`,
    `Scientists confirm the ${it} is over`,
  ],
  (it) => [
    `My cousin has started carrying a ${it} around everywhere he goes, and nobody in the family will bring it up. I’m only telling you because he doesn’t have the internet.`,
    `My cousin and his ${it}`,
    `One family’s brave journey with a ${it}`,
    `My cousin has married a ${it}`,
  ],
  (it, many) => [
    `If I’m being completely honest with you I’ve never understood ${many}. I’ve carried one home, I’ve slept next to one, and I still couldn’t tell you which end is which.`,
    `I don’t understand ${many}`,
    `What nobody tells you about ${many}`,
    `I invented the ${it}, and here is my story`,
  ],
  (it) => [
    `Somebody shouted at me for standing next to a ${it} today, and I’d like to state for the record that I was only standing there. I hadn’t even decided what to do with it yet.`,
    `A misunderstanding over a ${it}`,
    `The night I was framed`,
    `I have been knighted for services to the ${it}`,
  ],
  (it, many) => [
    `I tried to give a ${it} back to the person who owned it, and it was so awkward for both of us that I’ve decided returning things is actually kind of rude. Anyway, I have two ${many} now.`,
    `On giving back a ${it}`,
    `The surprising manners of ${it} ownership`,
    `Everyone has asked me to keep their ${many}`,
  ],
]

export const madeUpDraft = (index: number) => {
  const [topic, post] = choose(index, TOPICS.length, POSTS.length)
  const [text, ...titles] = POSTS[post](...TOPICS[topic])
  return { text, titles: titles as [string, string, string] }
}

// ————————————————————————————————————————————————— things people look up

const DOING = [
  'fold',
  'clean',
  'fix',
  'hide',
  'carry',
  'return',
  'wrap',
  'open',
  'paint',
  'store',
  'move',
  'apologize for',
]
const SUBJECTS = [
  'a fitted sheet',
  'a trombone',
  'a wet dog',
  'somebody else’s lunch',
  'a beach umbrella',
  'a very small door',
  'the good scissors',
  'a cactus',
  'a grand piano',
  'an entire ham',
  'a birthday cake',
  'a stuck drawer',
  'a rug',
  'a borrowed ladder',
  'a tent',
  'a jigsaw',
  'an aquarium',
]
const EATERS = ['dogs', 'cats', 'geese', 'babies', 'pigeons', 'raccoons', 'frogs', 'grandparents']
const FOODS = [
  'grapes',
  'candles',
  'cheese',
  'popcorn',
  'olives',
  'soap',
  'pinecones',
  'cereal',
  'soup',
  'glitter',
  'toast',
  'mushrooms',
  'receipts',
]

export const answer = (index: number) => {
  if (index % 3 === 2) {
    const [eater, food] = choose(Math.floor(index / 3), EATERS.length, FOODS.length)
    return `Can ${EATERS[eater]} eat ${FOODS[food]}?`
  }
  const nth = index - Math.floor(index / 3)
  const [doing, subject] = choose(nth, DOING.length, SUBJECTS.length)
  return `How do you ${DOING[doing]} ${SUBJECTS[subject]}?`
}

// ————————————————————————————————————————————————— films

const LEADS = [
  'The Last',
  'A Quiet',
  'Beyond the',
  'The Widow’s',
  'Return of the',
  'My Father’s',
  'Goodnight,',
  'The Second',
  'An Honest',
  'Farewell to the',
  'Nobody’s',
  'Escape from the',
  'One Perfect',
  'The Weight of the',
  'Once Upon a',
  'The Trouble with',
]
const NOUNS = [
  'Lid',
  'Orchard',
  'Lantern',
  'Bakery',
  'Winter',
  'Harbour',
  'Sandwich',
  'Piano',
  'Garden',
  'Raccoon',
  'Lighthouse',
  'Tuesday',
  'Umbrella',
  'Kitchen',
  'Moon',
  'Tide',
  'Ladder',
  'Marmalade',
  'Ferry',
  'Telephone',
  'Snowfall',
  'Violin',
  'Wheelbarrow',
  'Island',
  'Sunday',
  'Chandelier',
  'Fishmonger',
]
export const TAGLINES = [
  'He came for the leftovers.',
  'Some lids should never be lifted.',
  'From the raccoon who brought you the photos.',
  'Based on something that nearly happened.',
  'In a world with only one good bin.',
  'You will believe a raccoon can whisper.',
  'He had until sunrise.',
]

export const film = (index: number) => {
  const [lead, noun] = choose(index, LEADS.length, NOUNS.length)
  return {
    title: `${LEADS[lead]} ${NOUNS[noun]}`,
    tagline: TAGLINES[index % TAGLINES.length],
    year: index + 1,
  }
}

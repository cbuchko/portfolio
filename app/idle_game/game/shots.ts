export type Place = 'studio' | 'beach' | 'office' | 'park' | 'snow' | 'night' | 'kitchen' | 'stage'
export type Thing =
  | 'mug'
  | 'phone'
  | 'salad'
  | 'umbrella'
  | 'laptop'
  | 'cat'
  | 'balloon'
  | 'guitar'
  | 'fish'
  | 'cake'
  | 'plant'
  | 'trophy'
  | 'ball'
  | 'book'

/** Everything it has ever found that would hold still for a photo. */
export const SHOTS: { thing: Thing; place: Place; title: string }[] = [
  { thing: 'mug', place: 'kitchen', title: 'A mug (still good)' },
  { thing: 'fish', place: 'beach', title: 'A fish (was on a plate)' },
  { thing: 'phone', place: 'office', title: 'Somebody’s phone' },
  { thing: 'balloon', place: 'park', title: 'A balloon' },
  { thing: 'salad', place: 'kitchen', title: 'Most of a salad' },
  { thing: 'umbrella', place: 'studio', title: 'An umbrella' },
  { thing: 'cat', place: 'studio', title: 'A cat (it left)' },
  { thing: 'laptop', place: 'office', title: 'A laptop (warm)' },
  { thing: 'guitar', place: 'stage', title: 'A guitar (one string)' },
  { thing: 'cake', place: 'studio', title: 'A birthday cake (not mine)' },
  { thing: 'plant', place: 'office', title: 'A plant' },
  { thing: 'ball', place: 'beach', title: 'A ball' },
  { thing: 'trophy', place: 'stage', title: 'A trophy (second place)' },
  { thing: 'book', place: 'night', title: 'A book about bins' },
  { thing: 'umbrella', place: 'snow', title: 'Some snow' },
  { thing: 'mug', place: 'night', title: 'Another mug' },
]

/** What it's called when everybody wants one. */
export const WANTED: Record<Thing, string> = {
  mug: 'Mugs',
  phone: 'Phones',
  salad: 'Salad',
  umbrella: 'Umbrellas',
  laptop: 'Laptops',
  cat: 'Cats',
  balloon: 'Balloons',
  guitar: 'Guitars',
  fish: 'Big fish',
  cake: 'Cake',
  plant: 'Plants',
  trophy: 'Winners',
  ball: 'Beach balls',
  book: 'Books',
}

const PLACES: Place[] = ['studio', 'kitchen', 'beach', 'office', 'park', 'stage', 'snow', 'night']

/**
 * Any photo, however many there are. After the first lot it has started finding the same things
 * again, somewhere else, and it's kept every one of them.
 */
export const shot = (index: number) => {
  const round = Math.floor(index / SHOTS.length)
  const one = SHOTS[index % SHOTS.length]
  if (!round) return one
  const noun = one.title
    .replace(/^(An?|Some|Somebody’s|Most of a|Another) /, '')
    .replace(/ \(.*| about.*/, '')
  const place = PLACES[(PLACES.indexOf(one.place) + round * 3) % PLACES.length]
  // There are two mugs in every lot.
  const twice = one.thing === 'mug' ? 2 : 1
  const number = round * twice + 1 + (one.title.startsWith('Another') ? 1 : 0)
  return { ...one, place, title: `${noun[0].toUpperCase()}${noun.slice(1)} no. ${number}` }
}

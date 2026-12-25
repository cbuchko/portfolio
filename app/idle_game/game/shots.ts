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

/** Everything it has ever counted that would hold still for a photo. */
export const SHOTS: { thing: Thing; place: Place; title: string }[] = [
  { thing: 'mug', place: 'kitchen', title: 'One mug' },
  { thing: 'fish', place: 'beach', title: 'One fish' },
  { thing: 'phone', place: 'office', title: 'One phone' },
  { thing: 'balloon', place: 'park', title: 'One balloon' },
  { thing: 'salad', place: 'kitchen', title: 'One salad' },
  { thing: 'umbrella', place: 'studio', title: 'One umbrella, indoors' },
  { thing: 'cat', place: 'studio', title: 'One cat (borrowed)' },
  { thing: 'laptop', place: 'office', title: 'One laptop' },
  { thing: 'guitar', place: 'stage', title: 'One guitar (can’t play)' },
  { thing: 'cake', place: 'studio', title: 'One cake (not mine)' },
  { thing: 'plant', place: 'office', title: 'One plant' },
  { thing: 'ball', place: 'beach', title: 'One ball' },
  { thing: 'trophy', place: 'stage', title: 'One trophy (hired)' },
  { thing: 'book', place: 'night', title: 'One book' },
  { thing: 'umbrella', place: 'snow', title: 'Snow (lost count)' },
  { thing: 'mug', place: 'night', title: 'One more mug' },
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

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

/** His whole career. What he is called in each is written on the back. */
export const SHOTS: { thing: Thing; place: Place; title: string }[] = [
  { thing: 'mug', place: 'kitchen', title: 'Man, Smiling, With Mug' },
  { thing: 'fish', place: 'beach', title: 'Man, Smiling, With Fish' },
  { thing: 'phone', place: 'office', title: 'Man, Smiling, On Phone' },
  { thing: 'balloon', place: 'park', title: 'Man, Smiling, With Balloon' },
  { thing: 'salad', place: 'kitchen', title: 'Man, Smiling, With Salad' },
  { thing: 'umbrella', place: 'studio', title: 'Man, Smiling, Indoors, With Umbrella' },
  { thing: 'cat', place: 'studio', title: 'Man, Smiling, With Cat (Borrowed)' },
  { thing: 'laptop', place: 'office', title: 'Man, Smiling, At Laptop' },
  { thing: 'guitar', place: 'stage', title: 'Man, Smiling, With Guitar (Can’t Play)' },
  { thing: 'cake', place: 'studio', title: 'Man, Smiling, With Cake (Not His)' },
  { thing: 'plant', place: 'office', title: 'Man, Smiling, With Plant' },
  { thing: 'ball', place: 'beach', title: 'Man, Smiling, With Ball' },
  { thing: 'trophy', place: 'stage', title: 'Man, Smiling, With Trophy (Hired)' },
  { thing: 'book', place: 'night', title: 'Man, Smiling, With Book, At Night' },
  { thing: 'umbrella', place: 'snow', title: 'Man, Smiling, In Snow, In Jumper' },
  { thing: 'mug', place: 'night', title: 'Man, Smiling, Up Late' },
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

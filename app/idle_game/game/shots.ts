import { caption } from './captions'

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
  { thing: 'mug', place: 'kitchen', title: 'A mug, still good' },
  { thing: 'fish', place: 'beach', title: 'A fish that was on a plate' },
  { thing: 'phone', place: 'office', title: 'Somebody’s phone' },
  { thing: 'balloon', place: 'park', title: 'Me at the park with a balloon' },
  { thing: 'salad', place: 'kitchen', title: 'Most of a salad' },
  { thing: 'umbrella', place: 'studio', title: 'An umbrella I’m minding' },
  { thing: 'cat', place: 'studio', title: 'A cat, shortly before it left' },
  { thing: 'laptop', place: 'office', title: 'A laptop (still warm)' },
  { thing: 'guitar', place: 'stage', title: 'A guitar with one string' },
  { thing: 'cake', place: 'studio', title: 'A birthday cake, not mine' },
  { thing: 'plant', place: 'office', title: 'A plant that needs somebody' },
  { thing: 'ball', place: 'beach', title: 'A ball I rescued' },
  { thing: 'trophy', place: 'stage', title: 'A trophy for second place' },
  { thing: 'book', place: 'night', title: 'A book about bins' },
  { thing: 'umbrella', place: 'snow', title: 'Some snow, and me' },
  { thing: 'mug', place: 'night', title: 'My other mug' },
]

/** Any photo, however many there are. After the first few it has a method for naming them. */
export const shot = (index: number) => SHOTS[index] ?? caption(index - SHOTS.length)

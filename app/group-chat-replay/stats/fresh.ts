import { MemeHit, WrappedStats } from './types'

// How many of a reaction's examples are on screen before anybody scrolls.
const REACTION_EXAMPLES = 8

type Shown = Pick<
  WrappedStats,
  | 'featuredPhotoPaths'
  | 'photosByPersonStandouts'
  | 'reactionExamples'
  | 'peakHour'
  | 'hourSamples'
  | 'busiestDays'
  | 'emojiExamplesByPerson'
>

// Pictures nobody has seen on an earlier slide come first, then the ones that were only behind a
// filter. The rest are there for a chat with too few to fill the slide.
export const freshFirst = <T extends Pick<MemeHit, 'path'>>(items: T[], stats: Shown): T[] => {
  const seen = new Set<string>()
  const glimpsed = new Set<string>()
  const add = (to: Set<string>, messages?: Array<{ photoPath?: string }>) =>
    messages?.forEach(({ photoPath }) => photoPath && to.add(photoPath))

  stats.featuredPhotoPaths.forEach((photo) => seen.add(photo.path))
  stats.photosByPersonStandouts.forEach((person) => person.photos.forEach((photo) => seen.add(photo.path)))
  add(seen, stats.peakHour?.sampleMessages)
  add(seen, stats.busiestDays[0]?.sampleMessages)
  Object.values(stats.reactionExamples).forEach((examples) => {
    add(seen, examples.slice(0, REACTION_EXAMPLES))
    add(glimpsed, examples.slice(REACTION_EXAMPLES))
  })
  stats.hourSamples.forEach((samples) => add(glimpsed, samples))
  stats.busiestDays.slice(1).forEach((day) => add(glimpsed, day.sampleMessages))
  Object.values(stats.emojiExamplesByPerson).forEach((byEmoji) =>
    Object.values(byEmoji).forEach((examples) => add(glimpsed, examples))
  )

  const staleness = ({ path }: T) => (seen.has(path) ? 2 : glimpsed.has(path) ? 1 : 0)
  return [...items].sort((a, b) => staleness(a) - staleness(b))
}

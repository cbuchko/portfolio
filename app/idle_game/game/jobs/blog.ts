import type { Game } from '../engine'
import { HINTS } from '../story'
import type { Nerve } from '../types'
import { draft } from '../words'
import * as friends from './friends'
import { between, chance, newId, pick } from '../random'

/** How long a post is worth waiting for, and what each kind adds to all visits for good. */
const LIFTS = [0.02, 0.03, 0.05] as const
const BURSTS = [10, 20, 45] as const
/** What each does to how far people believe anything written here. */
const BELIEVED = [0.06, -0.04, -0.12] as const
const FOUND_OUT = [0, -0.1, -0.25] as const
const REST = 2.5

/** Every so often there's something everybody wants to read about, and it doesn't last. */
export const HOT = { brings: 3, lifts: 2, stays: 40 }
const HOT_EVERY = [35, 60] as const
/** Writing it without stopping makes it better, and this is how long counts as stopping. */
export const FLOWS = 1.5
export const PAUSE = 1.3

/** How likely it is that people go along with it. */
export const odds = (game: Game, nerve: Nerve) => {
  const { trust } = game.state.blog
  if (!nerve) return 1
  const believed = nerve === 1 ? 0.6 + 0.35 * trust : 0.3 + 0.5 * trust
  return Math.min(1, believed + (friends.perk(game, 'trusted') ? 0.15 : 0))
}

/** What one post adds to all visits, before anybody asks how far they trust it. */
export const adds = (game: Game, nerve: Nerve, hot = false) =>
  LIFTS[nerve] * (hot ? HOT.lifts : 1) * game.pays('blog')

/** What every post put together adds to all visits. */
export const lift = (game: Game) => {
  const { posts, trust } = game.state.blog
  let sum = 0
  for (const { nerve, worked, hot } of posts)
    if (worked) sum += LIFTS[nerve] * (hot ? HOT.lifts : 1)
  return sum * trust * game.pays('blog')
}

/** Whether there's a post to be getting on with, and it isn't all being done by Gus. */
export const open = (game: Game) =>
  game.has('blog') &&
  (game.state.stage === 'site' || game.state.stage === 'world') &&
  !friends.solo(game, 'pigeon')

export const isHot = ({ state: { blog } }: Game) => !!blog.hot && blog.hot.draft === blog.topic

/** What the next one's going to be about. */
export const about = (game: Game, topic: number) => {
  const { blog } = game.state
  if (blog.choosing || blog.typed > 0 || blog.rest > 0 || !blog.ideas.includes(topic)) return
  blog.topic = topic
}

export const type = (game: Game, letters: number, byHand = true) => {
  const { blog, stage } = game.state
  if (!game.has('blog') || blog.choosing || blog.rest > 0) return
  if (stage !== 'site' && stage !== 'world') return
  // If nobody's said what it's about, he goes with what people want. Gus doesn't follow the news.
  if (blog.topic === null) blog.topic = (byHand && blog.hot?.draft) || blog.ideas[0]
  const { text } = draft(blog.topic)
  if (!blog.typed) blog.flowing = byHand
  if (byHand) blog.pause = 0
  blog.typed = Math.min(text.length, blog.typed + letters)
  game.emit({ type: 'typed' })
  if (blog.typed < text.length) return
  if (!game.has('headlines')) return publish(game, 0)
  // Gus doesn't ask any more. He just puts it up.
  if (friends.solo(game, 'pigeon')) return publish(game, friends.perk(game, 'nose') ? 1 : 0, true)
  blog.choosing = true
  game.hint('draft', HINTS.draft)
  game.emit({ type: 'idea' })
}

/** Somebody picking the headline themselves, and not leaving it to Gus. */
export const choose = (game: Game, nerve: Nerve) => {
  if (!game.state.blog.choosing) return
  game.state.blog.chosen += 1
  publish(game, nerve)
}

export const publish = (game: Game, nerve: Nerve, quiet = false) => {
  const { blog } = game.state
  if (blog.topic === null) return
  const hot = isHot(game)
  const { topic, flowing } = blog
  const worked = chance(odds(game, nerve))
  blog.posts = [{ id: newId(), draft: topic, nerve, worked, ...(hot && { hot }) }, ...blog.posts]
  blog.trust = Math.max(
    0.2,
    Math.min(1, blog.trust + (worked ? BELIEVED[nerve] : FOUND_OUT[nerve]))
  )
  blog.ideas = [...blog.ideas.filter((one) => one !== topic), blog.made]
  blog.made += 1
  blog.topic = null
  if (hot) {
    blog.hot = null
    blog.nextHot = between(...HOT_EVERY)
  }
  blog.typed = 0
  blog.choosing = false
  blog.rest = REST
  game.work()
  const seconds = BURSTS[nerve] * (hot ? HOT.brings : 1) * (flowing ? FLOWS : 1)
  const brings = worked ? game.worth('blog', seconds, 12) : 0
  blog.last = { worked, brings, hot, flowing, lift: adds(game, nerve, hot) * blog.trust }
  if (brings) game.earn(quiet ? '' : 'blog', brings)
  if (quiet) return friends.quietly(game, 'pigeon', brings, 'visits')
  game.emit({ type: 'published', worked, nerve, hot })
}

export const tick = (game: Game, dt: number) => {
  const { blog } = game.state
  if (blog.choosing && friends.solo(game, 'pigeon'))
    publish(game, friends.perk(game, 'nose') ? 1 : 0, true)
  blog.rest = Math.max(0, blog.rest - dt)
  blog.trust = Math.min(1, blog.trust + dt * 0.0012)
  if (blog.typed > 0 && !blog.choosing && blog.flowing) {
    blog.pause += dt
    if (blog.pause > PAUSE) blog.flowing = false
  }
  // Nobody hears about any of that until they know how the rest of it goes.
  if (!open(game) || blog.posts.length < 2) return
  if (blog.hot) {
    // It keeps for as long as it's being written.
    if (isHot(game)) return
    const left = blog.hot.left - dt
    blog.hot = left > 0 ? { ...blog.hot, left } : null
    if (left <= 0) blog.nextHot = between(...HOT_EVERY)
    return
  }
  blog.nextHot -= dt
  if (blog.nextHot > 0) return
  blog.hot = { draft: pick(blog.ideas.filter((one) => one !== blog.topic)), left: HOT.stays }
  game.hint('hot', HINTS.hot)
  game.emit({ type: 'hot' })
}

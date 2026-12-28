import type { Game } from '../engine'
import { HINTS } from '../story'
import type { Nerve, Post } from '../types'
import { draft } from '../words'
import * as friends from './friends'
import { chance, newId, pick } from '../random'

/** How long a post is worth waiting for, and what each kind adds to all visits for good. */
const LIFTS = [0.07, 0.1, 0.17] as const
const BURSTS = [60, 110, 240] as const
/** What each does to how far people believe anything written here. */
const BELIEVED = [0.06, -0.04, -0.12] as const
const FOUND_OUT = [0, -0.1, -0.25] as const
/** Then everybody needs a while to read it. Nobody's asked to think about the blog until it's up. */
export const REST = 80
/**
 * Seconds one can be left before he stops waiting and writes it himself, and how much one of his is
 * worth next to one of theirs. Nobody should get stuck for having forgotten about it.
 */
const LEFT = 60
const HIS = 0.8
/** The first couple come round quicker, while it's all new. */
const EARLY = 25
/** How long it says how the last one did. */
export const TELLS = 6

/** Sometimes one of them's something everybody wants to read about. It keeps until it's written. */
export const HOT = { brings: 2, lifts: 1.5, odds: 0.45 }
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

/** Every post there is, added up once each time there's another. */
const written = { posts: null as Post[] | null, sum: 0 }
/** What every post put together adds to all visits, before anybody asks what the blog pays. */
export const believed = (game: Game) => {
  const { posts, trust } = game.state.blog
  if (written.posts !== posts) {
    written.posts = posts
    written.sum = 0
    for (const { nerve, worked, hot, his } of posts)
      if (worked) written.sum += LIFTS[nerve] * (hot ? HOT.lifts : 1) * (his ? HIS : 1)
  }
  return written.sum * trust
}
export const lift = (game: Game) => believed(game) * game.pays('blog')

/** Whether they're in the middle of something that this would only get in the way of. */
const busy = ({ state: { sponsors, rivals } }: Game) =>
  !!sponsors.call || !!rivals.match || !!rivals.showing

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
  blog.out = true
  blog.pause = 0
  blog.topic = topic
}

/** Getting it out, with something to write about already, and putting it away again. */
export const takeOut = (game: Game) => {
  const { blog } = game.state
  if (blog.rest > 0) return
  blog.out = true
  blog.shown = blog.made
  blog.topic ??= blog.hot?.draft ?? blog.ideas[0]
  blog.pause = 0
  if (blog.hot) game.hint('hot', HINTS.hot)
}
export const putAway = (game: Game) => {
  const { blog } = game.state
  if (blog.typed > 0 || blog.choosing) return
  blog.out = false
  blog.pause = 0
  blog.topic = null
}
/** Seconds of visits an ordinary one's worth, for anybody deciding whether to bother. */
export const worth = (game: Game, hot = false) =>
  game.worth('blog', BURSTS[0] * (hot ? HOT.brings : 1), 12)

export const type = (game: Game, letters: number, byHand = true) => {
  const { blog, stage } = game.state
  if (!game.has('blog') || blog.choosing || blog.rest > 0) return
  if (stage !== 'site' && stage !== 'world') return
  // The first key only gets it out, so that nothing's ever written by accident.
  if (byHand && !blog.out) return takeOut(game)
  // If nobody's said what it's about, he goes with what people want. Gus doesn't follow the news.
  if (blog.topic === null)
    blog.topic = ((byHand || friends.perk(game, 'tipoffs')) && blog.hot?.draft) || blog.ideas[0]
  const { text } = draft(blog.topic)
  if (!blog.typed) blog.flowing = byHand
  if (byHand) blog.pause = 0
  blog.typed = Math.min(text.length, blog.typed + letters)
  game.emit({ type: 'typed', byHand })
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

export const publish = (game: Game, nerve: Nerve, quiet = false, his = false) => {
  const { blog } = game.state
  if (blog.topic === null) return
  const hot = isHot(game)
  const { topic } = blog
  const flowing = blog.flowing && !his
  const worked = chance(odds(game, nerve))
  blog.posts = [
    { id: newId(), draft: topic, nerve, worked, ...(hot && { hot }), ...(his && { his }) },
    ...blog.posts,
  ]
  blog.trust = Math.max(
    0.2,
    Math.min(1, blog.trust + (worked ? BELIEVED[nerve] : FOUND_OUT[nerve]))
  )
  blog.ideas = [...blog.ideas.filter((one) => one !== topic), blog.made]
  blog.made += 1
  blog.topic = null
  if (hot) {
    blog.hot = null
  }
  blog.typed = 0
  blog.pause = 0
  blog.choosing = false
  blog.out = false
  blog.rest = (blog.posts.length < 4 ? EARLY : REST) / (friends.perk(game, 'scoop') ? 2 : 1)
  blog.waits = blog.rest
  game.work()
  const seconds = BURSTS[nerve] * (hot ? HOT.brings : 1) * (flowing ? FLOWS : 1) * (his ? HIS : 1)
  const brings = worked ? game.worth('blog', seconds, 12) : 0
  const lift = adds(game, nerve, hot) * blog.trust * (his ? HIS : 1)
  blog.last = { worked, brings, hot, flowing, his, lift }
  if (brings) game.earn(quiet ? '' : 'blog', brings)
  if (quiet) return friends.quietly(game, 'pigeon', brings, 'visits')
  if (his) return game.hint('his', HINTS.his)
  game.emit({ type: 'published', worked, nerve, hot })
}

export const tick = (game: Game, dt: number) => {
  const { blog } = game.state
  if (blog.choosing && friends.solo(game, 'pigeon'))
    publish(game, friends.perk(game, 'nose') ? 1 : 0, true)
  blog.rest = Math.max(0, blog.rest - dt)
  blog.trust = Math.min(1, blog.trust + dt * 0.0012)
  if (blog.rest <= 0) blog.pause += dt
  if (blog.typed > 0 && !blog.choosing && blog.pause > PAUSE) blog.flowing = false
  // The first one's always theirs, because writing it is how anybody finds out how it works.
  const started = blog.posts.length > 0
  if (open(game) && started && !game.state.friends.pigeon && blog.rest <= 0 && blog.pause > LEFT) {
    blog.topic ??= blog.ideas[0]
    publish(game, 0, false, true)
  }
  if (!open(game) || blog.rest > 0) return
  // It's decided once for each time round, as it comes up, and not until they know how it all goes.
  if (blog.posts.length > 1 && blog.asked !== blog.made) {
    blog.asked = blog.made
    if (!blog.hot && (friends.perk(game, 'tipoffs') || chance(HOT.odds)))
      blog.hot = { draft: pick(blog.ideas.filter((one) => one !== blog.topic)) }
  }
  // It comes out by itself, once each time. If Gus is doing it, or there's a planet in the way, it
  // waits to be asked.
  if (blog.shown === blog.made || game.state.friends.pigeon || game.state.stage !== 'site') return
  if (busy(game)) return
  takeOut(game)
  game.emit({ type: 'idea' })
}

import type { Game } from '../engine'
import { HINTS } from '../story'
import type { Nerve } from '../types'
import { draft } from '../words'
import { chance, newId } from '../random'

/** How long a post is worth waiting for, and what each kind adds to all visits for good. */
const LIFTS = [0.02, 0.03, 0.05] as const
const BURSTS = [10, 20, 45] as const
/** What each does to how far people believe anything written here. */
const BELIEVED = [0.06, -0.04, -0.12] as const
const FOUND_OUT = [0, -0.1, -0.25] as const
const REST = 2.5

/** How likely it is that people go along with it. */
export const odds = (game: Game, nerve: Nerve) => {
  const { trust } = game.state.blog
  return nerve === 0 ? 1 : nerve === 1 ? 0.6 + 0.35 * trust : 0.3 + 0.5 * trust
}

/** What every post put together adds to all visits. */
export const lift = (game: Game) => {
  const { posts, trust } = game.state.blog
  let sum = 0
  for (const { nerve, worked } of posts) if (worked) sum += LIFTS[nerve]
  return sum * trust * game.pays('blog')
}

export const type = (game: Game, letters: number) => {
  const { blog } = game.state
  if (!game.has('blog') || blog.choosing || blog.rest > 0 || game.state.stage === 'planet') return
  const { text } = draft(blog.draft)
  blog.typed = Math.min(text.length, blog.typed + letters)
  game.emit({ type: 'typed' })
  if (blog.typed < text.length) return
  if (!game.has('headlines')) return publish(game, 0)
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

export const publish = (game: Game, nerve: Nerve) => {
  const { blog } = game.state
  const worked = chance(odds(game, nerve))
  blog.posts = [{ id: newId(), draft: blog.draft, nerve, worked }, ...blog.posts]
  blog.trust = Math.max(
    0.2,
    Math.min(1, blog.trust + (worked ? BELIEVED[nerve] : FOUND_OUT[nerve]))
  )
  blog.draft += 1
  blog.typed = 0
  blog.choosing = false
  blog.rest = REST
  game.work()
  if (worked) game.earn('blog', game.worth('blog', BURSTS[nerve], 12))
  game.emit({ type: 'published', worked, nerve })
}

export const tick = (game: Game, dt: number) => {
  const { blog } = game.state
  blog.rest = Math.max(0, blog.rest - dt)
  blog.trust = Math.min(1, blog.trust + dt * 0.0012)
}

import { freshState, SAVE_VERSION } from './engine'
import { CAUSES } from './story'
import { power, single, TOP } from './jobs/rivals'
import type { Card, GameState, Shut } from './types'
import { comboOf, website } from './websites'

/** What the game used to be called. Changing it would lose everybody's save. */
export const KEY = 'portfolio-clicker'

/** What the old repeat items are now. */
const WAS = {
  link: 'sticker',
  recipe: 'duck',
  review: 'plot',
  quiz: 'plot',
  episode: 'plot',
  song: 'plot',
  sleeves: 'trays',
  speakers: 'glasshouse',
  scratch: 'bees',
  discolights: 'maze',
  course: 'camera',
  stream: 'camera',
  paddle: 'hearing',
  whispers: 'peek',
}

/** What the first of each used to cost, back when that never changed. */
const ONCE: Record<string, number> = {
  sticker: 4200,
  answer: 21000,
  duck: 130000,
  admail: 510,
  adsize: 1100,
  billboard: 1.9e7,
  tinker: 1.4e14,
}

/** What they used to be: a list of websites, and which of them had been taped together. */
type Owned = {
  sites: { id: number; site: number; kept: boolean; at: number }[]
  mashes: { id: number; a: number; b: number; at: number }[]
}
/** Turns those into cards. There never used to be a limit, so whatever doesn't fit is spare. */
const collected = ({ rivals }: GameState, { sites = [], mashes = [] }: Owned) => {
  const which = (site: number) => (site < 12 ? site : 12 + ((site - 12) % 12))
  const pairs = new Set(mashes.flatMap(({ a, b }) => [a, b]))
  const cards: Card[] = mashes.map(({ id, a, b, at }) => ({
    id,
    site: which(a),
    with: which(b),
    level: 1,
    by: (single(which(a)) + single(which(b))) * 1.5,
    live: true,
    at,
  }))
  const now = {
    ...rivals,
    cards,
    shut: [] as Shut[],
    seen: {} as Record<number, number>,
    combos: {} as Record<string, number>,
    boxes: Math.ceil(sites.length / 3),
    match: null,
    showing: null,
  }
  for (const { id, site, kept, at } of sites) {
    const one = which(site)
    now.seen[one] ??= at
    if (!kept) now.shut.push({ id, site: one, by: single(one) * 0.7, at })
    else if (!pairs.has(site)) {
      const same = cards.find((card) => card.site === one && card.with === undefined)
      if (same && same.level < TOP) same.level += 1
      else cards.push({ id, site: one, level: 1, live: true, at })
    }
  }
  cards.sort((a, b) => power(b) - power(a)).forEach((card, at) => (card.live = at < 6))
  for (const { a, b, at } of mashes)
    now.combos[comboOf(website(which(a)).kind, website(which(b)).kind)] ??= at
  return now
}

export const load = (): GameState | null => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as GameState | null
    if (!saved || saved.version < 6) return null
    // Closing it at the very end is as good as watching the rest of it.
    if (saved.stage === 'ending' || (saved.stage as string) === 'blank') return null

    // Anything added since the save was made starts out fresh.
    const state = { ...freshState(), ...saved }
    // The things that used to be lists turned into other things.
    for (const kept of [state.done, state.owned, state.first, state.asked] as Record<
      string,
      number
    >[])
      for (const [before, now] of Object.entries(WAS))
        if (before in kept) {
          kept[now] ??= kept[before]
          delete kept[before]
        }
    state.blog = { ...freshState().blog, ...saved.blog }
    if (!saved.blog.ideas) {
      // They used to come one after another, so carry on from wherever it had got to.
      const next = Math.max(-1, ...saved.blog.posts.map((post) => post.draft)) + 1
      state.blog = {
        ...state.blog,
        ideas: [next, next + 1, next + 2],
        made: next + 3,
        typed: 0,
        choosing: false,
      }
    }
    state.town = { ...freshState().town, ...saved.town }
    state.rivals = { ...freshState().rivals, ...saved.rivals }
    if (!saved.rivals.cards) state.rivals = collected(state, saved.rivals as unknown as Owned)
    // Unrest used to be one number that nobody could do much about. Now it's a list.
    if (!saved.world.causes) {
      const cross = Object.keys(CAUSES).filter((id) => id in state.done)
      state.world = {
        ...freshState().world,
        ...saved.world,
        protest: null,
        causes: Object.fromEntries(cross.map((id) => [id, CAUSES[id].size / 2])),
      }
    }
    // Whatever he was in the middle of, he's thought better of it.
    const { planet } = saved
    state.planet = freshState().planet
    if (state.stage === 'planet' && saved.mineEver > 0 && planet?.used)
      state.planet = {
        ...state.planet,
        ...planet,
        phase: planet.phase === 'rising' ? 'on' : planet.phase,
        time: 0,
        attack: null,
        frozen: 0,
        rest: Math.max(8, planet.rest),
      }
    // Before that it was a different sort of fight, so it starts from the beginning.
    else if (state.stage === 'planet')
      state.done = Object.fromEntries(
        Object.entries(state.done).filter(([id]) => !id.startsWith('u-'))
      )
    // The colours used to come all in one go.
    for (const [now, before] of [
      ['headings', 'pop'],
      ['borders', 'unpop'],
      ['dots', 'unpop'],
    ])
      if (before in state.done && !(now in state.done))
        state.done = { ...state.done, [now]: state.done[before] }
    // Friends used to go up to ten, and only learn something twice on the way.
    if (saved.version < 7) {
      const friends = Object.entries(state.friends).map(([who, friend]) => {
        const { level, perks = [] } = friend
        const now =
          level >= 10 ? 5 + Math.min(3, level - 10) : level >= 6 ? 4 : level >= 3 ? 3 : level
        return [who, { ...friend, level: Math.max(now, perks.length + 1) }]
      })
      state.friends = Object.fromEntries(friends)
      state.asked = {}
      // Nobody who's already out in the world has to go back and win it.
      if ('screen' in state.done)
        state.done = {
          ...state.done,
          mash: state.done.screen,
          table: state.done.screen,
          won: state.done.screen,
        }
    }
    // Things used to have the same price for everybody. Whatever's been bought keeps it, and whatever
    // hasn't gets one that goes by how they're doing.
    if (saved.version < SAVE_VERSION) {
      state.asked = Object.fromEntries([
        ...Object.keys(state.owned).flatMap((id) => (id in ONCE ? [[id, ONCE[id]]] : [])),
        ...Object.entries(state.asked).filter(([id]) => id in state.owned || id.includes('+')),
      ])
      state.version = SAVE_VERSION
    }
    // He used to come with his box, so nobody who's got this far has it taken off them.
    if ('hold' in state.done && !('box' in state.done))
      state.done = { ...state.done, box: state.done.hold }
    return state
  } catch {
    return null
  }
}

export const save = (state: GameState) => {
  try {
    state.savedAt = Date.now()
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Private windows can refuse. The game still plays, it just won't be here tomorrow.
  }
}

export const forget = () => {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Nothing was kept.
  }
}

/** Kept apart from the game, because it's still true after they've started another one. */
export const ENDED = 'portfolio-clicker-finished'
export const finished = () => {
  try {
    return localStorage.getItem(ENDED) !== null
  } catch {
    return false
  }
}
export const finish = () => {
  try {
    localStorage.setItem(ENDED, '1')
  } catch {
    // They'll just have to remember.
  }
}

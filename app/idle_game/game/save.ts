import { freshState, SAVE_VERSION } from './engine'
import { CAUSES } from './story'
import type { GameState } from './types'

const KEY = 'portfolio-clicker'

export const load = (): GameState | null => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as GameState | null
    if (saved?.version !== SAVE_VERSION) return null

    // Anything added since the save was made starts out fresh.
    const state = { ...freshState(), ...saved }
    state.blog = { ...freshState().blog, ...saved.blog }
    state.rivals = { ...freshState().rivals, ...saved.rivals }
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

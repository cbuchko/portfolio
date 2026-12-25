import { freshState, SAVE_VERSION } from './engine'
import type { GameState } from './types'

const KEY = 'portfolio-clicker'

export const load = (): GameState | null => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as GameState | null
    if (saved?.version !== SAVE_VERSION) return null
    // JSON has no Infinity, which is how long a bug stays.
    saved.bugs.list = saved.bugs.list.map((bug) => ({ ...bug, left: bug.left ?? Infinity }))
    // Anything added since the save was made starts out fresh.
    return { ...freshState(), ...saved }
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

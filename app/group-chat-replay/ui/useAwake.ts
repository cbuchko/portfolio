import { useEffect } from 'react'

// Long enough for any slide, without leaving a TV on all night.
const IDLE_MS = 30 * 60_000
const SIGNS = ['keydown', 'pointerdown', 'pointermove', 'wheel', 'touchmove']

// Keeps the screen from dimming while everyone talks over a slide. Not every browser can.
export const useAwake = (on: boolean) => {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let asking = false
    let over = false
    let idle = 0

    const letGo = () => {
      void lock?.release().catch(() => undefined)
      lock = null
    }
    const hold = async () => {
      window.clearTimeout(idle)
      idle = window.setTimeout(letGo, IDLE_MS)
      // The browser lets go by itself whenever the tab is hidden.
      if (asking || (lock && !lock.released) || document.visibilityState !== 'visible') return
      asking = true
      try {
        lock = await navigator.wakeLock.request('screen')
        if (over) letGo()
      } catch {
        // Turned down, such as on a low battery. The next key or click asks again.
      } finally {
        asking = false
      }
    }

    void hold()
    document.addEventListener('visibilitychange', hold)
    SIGNS.forEach((sign) => window.addEventListener(sign, hold, { passive: true }))
    return () => {
      over = true
      window.clearTimeout(idle)
      document.removeEventListener('visibilitychange', hold)
      SIGNS.forEach((sign) => window.removeEventListener(sign, hold))
      letGo()
    }
  }, [on])
}

import { useSyncExternalStore } from 'react'

const ASKS = '(prefers-reduced-motion: reduce)'
const listen = (tell: () => void) => {
  const query = matchMedia(ASKS)
  query.addEventListener('change', tell)
  return () => query.removeEventListener('change', tell)
}
/** Whether they've asked for things to stay still. */
export const useCalm = () =>
  useSyncExternalStore(
    listen,
    () => matchMedia(ASKS).matches,
    () => false
  )

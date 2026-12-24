/*
 * One shared line for work that gets a slide ready ahead of time.
 *
 * Only one piece is built at a time, the slide on screen goes first, and nothing is built in the
 * moment after a tap, so preparing the next filter never holds up the one being used.
 */

type Job = {
  host: HTMLElement
  build: () => void
}

const QUIET_MS = 250
const waiting = new Set<Job>()
let lastTouch = -QUIET_MS
let scheduled = false
let listening = false

const distance = (host: HTMLElement) => {
  const box = host.getBoundingClientRect()
  return Math.abs(box.top + box.height / 2 - window.innerHeight / 2)
}

const work = () => {
  scheduled = false
  if (!waiting.size) return
  if (performance.now() - lastTouch >= QUIET_MS) {
    const [next] = [...waiting].sort((a, b) => distance(a.host) - distance(b.host))
    waiting.delete(next)
    next.build()
  }
  schedule()
}

const schedule = () => {
  if (scheduled || !waiting.size) return
  scheduled = true
  // Safari has no requestIdleCallback.
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(work, { timeout: 600 })
  else window.setTimeout(work, 60)
}

const touched = () => {
  lastTouch = performance.now()
}

// Returns a function that takes the job back out of the line.
export const buildSoon = (host: HTMLElement, build: () => void) => {
  if (!listening) {
    listening = true
    ;['pointerdown', 'click', 'keydown', 'wheel', 'touchmove'].forEach((type) =>
      window.addEventListener(type, touched, { capture: true, passive: true })
    )
  }
  const job = { host, build }
  waiting.add(job)
  schedule()
  return () => {
    waiting.delete(job)
  }
}

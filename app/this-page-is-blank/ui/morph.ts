/**
 * Nothing on the page snaps into place. Whatever was there already goes from where it was to where it
 * is now, and whatever's new comes up out of nothing.
 */

const TAKES = 700
const EASE = 'cubic-bezier(.3, .85, .25, 1)'
/** Any more than this at once is a lot to look at, and a lot to move. */
const MOST = 70
const BITS = '[data-bit], .part h2, .part h3, .nav'
const going = new WeakMap<Element, Animation>()

const seen = (site: Element) => {
  const { top, bottom } = site.getBoundingClientRect()
  const all = new Map<Element, DOMRect>()
  for (const bit of site.querySelectorAll(BITS)) {
    if (all.size >= MOST) break
    // If it's inside something else that's going to move, it goes along with it.
    if (bit.parentElement?.closest('[data-bit]')) continue
    const box = bit.getBoundingClientRect()
    if (box.width && box.bottom > top - 60 && box.top < bottom + 60) all.set(bit, box)
  }
  return all
}

const play = (bit: Element, from: Keyframe, delay = 0) => {
  const move = bit.animate([from, {}], { duration: TAKES, easing: EASE, delay, fill: 'backwards' })
  going.set(bit, move)
}

/** Has a look at where everything is, and gives back what to do once it's all changed. */
export const morph = (site: Element) => {
  const was = seen(site)
  return () => {
    for (const bit of was.keys()) going.get(bit)?.cancel()
    let late = 0
    for (const [bit, now] of seen(site)) {
      const before = was.get(bit)
      if (!before) {
        play(bit, { opacity: 0, scale: '0.86', translate: '0 14px' }, Math.min(8, late++) * 45)
        continue
      }
      const x = before.left + before.width / 2 - now.left - now.width / 2
      const y = before.top + before.height / 2 - now.top - now.height / 2
      const [w, h] = [before.width / now.width, before.height / now.height]
      // Words that've got more room haven't got any bigger, so they don't get stretched.
      const drawn = bit.matches('canvas, figure, button, li, .me')
      if (Math.abs(x) + Math.abs(y) < 2 && Math.abs(w - 1) + Math.abs(h - 1) < 0.02) continue
      play(bit, {
        translate: drawn ? `${x}px ${y}px` : `${before.left - now.left}px ${y}px`,
        ...(drawn && { scale: `${w} ${h}` }),
      })
    }
  }
}

import { useLayoutEffect } from 'react'

// The slide size a TV gets, blown up to fill it. Short enough to make the messages readable from a
// couch, and tall enough that every slide keeps its usual laptop layout.
const TALL = 784
const WIDE = 1100

const isFullscreen = () => window.matchMedia('(display-mode: fullscreen)').matches

// A laptop showing its screen on a TV still says it's laptop sized, so full screen counts as well.
const sizeFor = (width: number, height: number) => {
  if (!isFullscreen() && (width < 1800 || height < 900)) return 1
  return Math.max(1, Math.floor(Math.min(height / TALL, width / WIDE) * 100) / 100)
}

// Draws the whole app bigger on a big screen.
export const useBigScreen = () => {
  useLayoutEffect(() => {
    const page = document.documentElement
    // Older browsers measure enlarged pages differently, which would put things in the wrong place.
    if (!('currentCSSZoom' in page)) return
    const fit = () => {
      // A video filling the screen isn't the app doing it.
      if (document.fullscreenElement && document.fullscreenElement !== page) return
      const size = String(sizeFor(window.innerWidth, window.innerHeight))
      if (size === (page.style.zoom || '1')) return
      page.style.zoom = size
      page.style.setProperty('--big', size)
      page.toggleAttribute('data-big', size !== '1')
    }
    fit()
    window.addEventListener('resize', fit)
    return () => {
      window.removeEventListener('resize', fit)
      page.style.zoom = ''
      page.style.removeProperty('--big')
      page.removeAttribute('data-big')
    }
  }, [])
}

export const bigness = () =>
  (document.documentElement as { currentCSSZoom?: number }).currentCSSZoom ?? 1

// Where something is on screen, in the same units as its styles and `offsetWidth`.
export const boxOf = (node: Element) => {
  const { x, y, width, height } = node.getBoundingClientRect()
  const size = bigness()
  return new DOMRect(x / size, y / size, width / size, height / size)
}

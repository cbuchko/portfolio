import { RefObject, useEffect, useEffectEvent } from 'react'

/*
 * Plays the replay from the couch. Right and left go through everything on a slide before moving
 * to the next one, and so do the buttons on a clicker, which count as page up and page down. Up and
 * down go straight to the next slide. Space plays and pauses.
 *
 * Whatever has more to show listens for these on its slide, and takes the press if it had
 * something to do with it.
 */
export type Direction = 1 | -1
const STEP = 'gcw-step'
const PLAY = 'gcw-play'
const TRAVEL_MS = 500

const DIRECTIONS: Record<string, Direction> = {
  ArrowRight: 1,
  PageDown: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  PageUp: -1,
  ArrowUp: -1,
}

const taken = (slide: Element, name: string, detail?: Direction) =>
  !slide.dispatchEvent(new CustomEvent(name, { detail, cancelable: true }))

// `host` is something on the slide, or the slide's id. Both say whether they did anything.
export const useRemote = (
  host: RefObject<Element | null> | string,
  { step, play }: { step?: (direction: Direction) => boolean; play?: () => boolean }
) => {
  const onStep = useEffectEvent((event: Event) => {
    if (!event.defaultPrevented && step?.((event as CustomEvent<Direction>).detail))
      event.preventDefault()
  })
  const onPlay = useEffectEvent((event: Event) => {
    if (!event.defaultPrevented && play?.()) event.preventDefault()
  })
  useEffect(() => {
    const slide =
      typeof host === 'string'
        ? document.getElementById(host)
        : host.current?.closest('.gcw-section')
    if (!slide) return
    const step = (event: Event) => onStep(event)
    const play = (event: Event) => onPlay(event)
    slide.addEventListener(STEP, step)
    slide.addEventListener(PLAY, play)
    return () => {
      slide.removeEventListener(STEP, step)
      slide.removeEventListener(PLAY, play)
    }
  }, [host])
}

// The choice next to this one, or nothing past either end.
export const beside = <Value>(choices: Value[], current: Value, direction: Direction) =>
  choices[choices.indexOf(current) + direction] as Value | undefined

export const startVideo = (box: Element) => {
  const video = box.querySelector('video')
  if (video) void video.play().catch(() => undefined)
  else box.querySelector<HTMLElement>('.gcw-video-play')?.click()
}

export const toggleVideo = (box: Element) => {
  const video = box.querySelector('video')
  if (video && !video.paused) video.pause()
  else startVideo(box)
}

const isInView = (node: Element) => {
  const { left, right, top, bottom, width } = node.getBoundingClientRect()
  return (
    width > 0 &&
    left >= -1 &&
    top >= -1 &&
    right <= window.innerWidth + 1 &&
    bottom <= window.innerHeight + 1 &&
    !node.closest('[inert]')
  )
}

// The one playing, or the first one that can be seen.
const videoToToggle = (slide: Element) => {
  const videos = [...slide.querySelectorAll('.gcw-video')].filter(isInView)
  const playing = videos.find((box) => box.querySelector('video')?.paused === false)
  return playing ?? videos[0]
}

const COVERED = ['.gcw-thread-focus', '.gcw-card-focus', '.gcw-cover']
  .map((name) => `${name}:not(.is-closing)`)
  .join()

export const useRemoteKeys = (pageRef: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    // Where the last press was headed, so pressing again on the way there goes one further.
    let heading = { index: 0, until: 0 }
    let waiting = 0

    const slides = () => [...(pageRef.current?.querySelectorAll<HTMLElement>('.gcw-section') ?? [])]
    const nearest = (all: HTMLElement[]) => {
      const top = pageRef.current?.getBoundingClientRect().top ?? 0
      const away = all.map((slide) => Math.abs(slide.getBoundingClientRect().top - top))
      return away.indexOf(Math.min(...away))
    }
    const move = (direction: Direction) => {
      const all = slides()
      const now = performance.now()
      const current = now < heading.until ? heading.index : nearest(all)
      const index = Math.max(0, Math.min(all.length - 1, current + direction))
      if (!all[index]) return
      heading = { index, until: now + TRAVEL_MS }
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      all[index].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    }
    const step = (direction: Direction) => {
      const all = slides()
      const slide = all[nearest(all)]
      if (slide && !taken(slide, STEP, direction)) move(direction)
    }

    const onKey = (event: KeyboardEvent) => {
      const direction = DIRECTIONS[event.key]
      if (!direction && event.key !== ' ') return
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input:not([type=search]), textarea, select, [contenteditable="true"]'))
        return
      if (document.querySelector(COVERED)) return

      if (!direction) {
        if (target?.closest('button, a, input, video, summary, [role=button]')) return
        const all = slides()
        const slide = all[nearest(all)]
        if (!slide) return
        const video = videoToToggle(slide)
        if (!taken(slide, PLAY)) {
          if (!video) return
          toggleVideo(video)
        }
        event.preventDefault()
        return
      }

      const sideways = event.key === 'ArrowLeft' || event.key === 'ArrowRight'
      // Sideways moves the cursor in the search box.
      if (sideways && target?.closest('input')) return
      event.preventDefault()
      window.clearTimeout(waiting)
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') return move(direction)
      // Held down, it would race past everything.
      if (event.repeat) return
      // Not before the slide is there to be seen.
      const left = heading.until - performance.now()
      if (left > 0) waiting = window.setTimeout(() => step(direction), left)
      else step(direction)
    }

    // One at a time.
    const onPlay = ({ target }: Event) =>
      document.querySelectorAll('video').forEach((video) => video !== target && video.pause())

    window.addEventListener('keydown', onKey)
    document.addEventListener('play', onPlay, true)
    return () => {
      window.clearTimeout(waiting)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('play', onPlay, true)
    }
  }, [pageRef])
}

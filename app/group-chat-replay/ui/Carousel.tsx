'use client'

import { Children, isValidElement, ReactNode, useEffect, useRef, useState } from 'react'
import { boxOf } from './bigScreen'
import { Direction, startVideo, toggleVideo, useRemote } from './remote'

// A slow computer on a big screen can take this long to slide across.
const SLOWEST_MS = 1500

type CarouselProps = {
  children: ReactNode
  label: string
  compact?: boolean
  resetKey?: string | number
  variant?: 'pair' | 'pack'
  // Positions of slides to keep loaded but out of sight, for a filter to bring back at once.
  out?: Set<number>
  // Videos are gone through one at a time, and play when they are reached.
  oneByOne?: boolean
}

export function Carousel({
  children,
  label,
  compact,
  resetKey,
  variant = 'pair',
  out,
  oneByOne = false,
}: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const items = Children.toArray(children).filter(Boolean)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  // Where the last move was headed, for a press that comes before it gets there.
  const headingRef = useRef({ left: 0, until: 0 })
  const snapRef = useRef(0)

  const slides = () =>
    [...(trackRef.current?.querySelectorAll<HTMLElement>('.gcw-carousel-slide:not([data-out])') ?? [])].filter(
      (slide) => slide.getBoundingClientRect().width > 8
    )

  const slideLeft = (slide: HTMLElement) => {
    const track = trackRef.current
    if (!track) return 0
    return track.scrollLeft + boxOf(slide).left - boxOf(track).left
  }

  const currentIndex = () => {
    const track = trackRef.current
    const items = slides()
    if (!track || !items.length) return 0
    const trackBox = track.getBoundingClientRect()
    let best = 0
    let bestDist = Number.POSITIVE_INFINITY
    items.forEach((slide, index) => {
      const dist = Math.abs(slide.getBoundingClientRect().left - trackBox.left)
      if (dist < bestDist) {
        bestDist = dist
        best = index
      }
    })
    return best
  }

  const sync = () => {
    const track = trackRef.current
    if (!track) return
    const itemsNow = slides()
    const max = Math.max(0, track.scrollWidth - track.clientWidth)
    const left = track.scrollLeft
    const trackBox = track.getBoundingClientRect()
    const first = itemsNow[0]
    const last = itemsNow[itemsNow.length - 1]
    const index = currentIndex()
    const firstBox = first?.getBoundingClientRect()
    const lastBox = last?.getBoundingClientRect()
    const atStart =
      index <= 0 ||
      left <= 1 ||
      Boolean(firstBox && firstBox.left >= trackBox.left - 8)
    const atEnd =
      max <= 6 ||
      left >= max - 6 ||
      Boolean(lastBox && lastBox.right <= trackBox.right + 8)
    setCanPrev(itemsNow.length > 1 && max > 6 && !atStart)
    setCanNext(itemsNow.length > 1 && max > 6 && !atEnd)

    itemsNow.forEach((slide) => {
      const box = slide.getBoundingClientRect()
      const visible = Math.min(box.right, trackBox.right) - Math.max(box.left, trackBox.left)
      const span = Math.min(box.width, trackBox.width)
      const center = (box.left + box.right) / 2
      const focused =
        visible >= span * 0.55 ||
        (visible > 24 && center >= trackBox.left && center <= trackBox.right)
      slide.classList.toggle('is-focused', focused)
      slide.classList.toggle('is-preview', !focused && visible > 8)
    })
  }

  const showSlide = (nextIndex: number) => {
    const track = trackRef.current
    const items = slides()
    const target = items[nextIndex]
    if (!track || !target) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const max = Math.max(0, track.scrollWidth - track.clientWidth)
    const left =
      nextIndex <= 0 ? 0 : nextIndex >= items.length - 1 ? max : Math.max(0, Math.min(max, slideLeft(target)))
    if (nextIndex <= 0) setCanPrev(false)
    if (nextIndex >= items.length - 1) setCanNext(false)
    headingRef.current = { left, until: performance.now() + SLOWEST_MS }
    track.style.scrollSnapType = 'none'
    track.scrollTo({
      left,
      behavior: reduce ? 'auto' : 'smooth',
    })
    window.clearTimeout(snapRef.current)
    snapRef.current = window.setTimeout(() => {
      track.style.scrollSnapType = ''
      sync()
    }, reduce ? 0 : 380)
  }

  const arrive = () => {
    headingRef.current.until = 0
  }

  // Everything in view makes way for as many as fit next.
  const turnPage = (direction: Direction) => {
    const track = trackRef.current
    const items = slides()
    if (!track || !items.length) return false
    const heading = headingRef.current
    const left = performance.now() < heading.until ? heading.left : track.scrollLeft
    const wide = track.clientWidth
    const max = Math.max(0, track.scrollWidth - wide)
    const starts = items.map(slideLeft)
    if (direction > 0) {
      if (left >= max - 6) return false
      const cut = items.findIndex((item, index) => starts[index] + item.offsetWidth > left + wide + 8)
      const first = starts.findIndex((start) => start >= left - 8)
      if (cut < 0) return false
      showSlide(Math.max(cut, first + 1))
      return true
    }
    if (left <= 6) return false
    const back = starts.findIndex((start) => start >= left - wide - 8)
    const first = starts.findIndex((start) => start >= left - 8)
    showSlide(Math.max(0, Math.min(back, first - 1)))
    return true
  }

  const pickVideo = (direction: Direction) => {
    const track = trackRef.current
    const items = slides()
    // One started with a click counts as well.
    const playing = items.findIndex((item) => item.querySelector('video')?.paused === false)
    const from = picked ?? (playing < 0 ? null : playing)
    if (!track || (from === null && direction < 0)) return false
    const next = from === null ? currentIndex() : from + direction
    track.querySelectorAll('video').forEach((video) => video.pause())
    if (!items[next]) {
      if (direction < 0) setPicked(null)
      return false
    }
    setPicked(next)
    const start = slideLeft(items[next])
    if (start < track.scrollLeft - 8 || start + items[next].offsetWidth > track.scrollLeft + track.clientWidth + 8)
      showSlide(next)
    startVideo(items[next])
    return true
  }

  // Filters keep the other carousels around, out of sight.
  const hidden = () => Boolean(trackRef.current?.closest('.gcw-filter-view[inert]'))
  useRemote(trackRef, {
    step: (direction) => !hidden() && (oneByOne ? pickVideo(direction) : turnPage(direction)),
    play: () => {
      if (!oneByOne || hidden()) return false
      const playing = slides().findIndex((item) => item.querySelector('video')?.paused === false)
      const index = picked ?? (playing < 0 ? currentIndex() : playing)
      const slide = slides()[index]
      if (!slide) return false
      setPicked(index)
      toggleVideo(slide)
      return true
    },
  })

  useEffect(() => {
    const track = trackRef.current
    if (track) track.scrollTo({ left: 0, behavior: 'instant' })
    const frame = window.requestAnimationFrame(sync)
    return () => window.cancelAnimationFrame(frame)
  }, [resetKey, items.length])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    sync()
    track.addEventListener('scroll', sync, { passive: true })
    const observer = new ResizeObserver(sync)
    observer.observe(track)
    slides().forEach((slide) => observer.observe(slide))
    const images = [...track.querySelectorAll('img')]
    images.forEach((image) => image.addEventListener('load', sync))
    return () => {
      track.removeEventListener('scroll', sync)
      observer.disconnect()
      images.forEach((image) => image.removeEventListener('load', sync))
    }
  }, [items.length, variant])

  if (!items.length) return null

  return (
    <div
      className={`gcw-carousel ${
        variant === 'pack' ? 'is-pack' : 'is-pair'
      } ${compact ? 'is-compact' : ''}`}
    >
      <button
        type="button"
        className="gcw-carousel-btn"
        aria-label={`Previous ${label}`}
        onClick={() => turnPage(-1)}
        disabled={!canPrev}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M14.5 5.5 8 12l6.5 6.5" />
        </svg>
      </button>
      <div
        ref={trackRef}
        className="gcw-carousel-track"
        onScrollEnd={arrive}
        onPointerDown={() => {
          arrive()
          setPicked(null)
        }}
        onWheel={(event) => {
          arrive()
          if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) event.stopPropagation()
        }}
      >
        {items.map((child, itemIndex) => (
          <div
            key={isValidElement(child) ? child.key : itemIndex}
            className="gcw-carousel-slide"
            data-out={out?.has(itemIndex) ? '' : undefined}
            data-picked={picked === itemIndex ? '' : undefined}
            inert={out?.has(itemIndex)}
          >
            {child}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="gcw-carousel-btn"
        aria-label={`Next ${label}`}
        onClick={() => turnPage(1)}
        disabled={!canNext}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9.5 5.5 16 12l-6.5 6.5" />
        </svg>
      </button>
    </div>
  )
}

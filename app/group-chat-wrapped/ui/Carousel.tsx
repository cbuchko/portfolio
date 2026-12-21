'use client'

import { Children, ReactNode, useEffect, useRef, useState } from 'react'

type CarouselProps = {
  children: ReactNode
  label: string
  compact?: boolean
  resetKey?: string | number
  variant?: 'pair' | 'pack' | 'thumbs'
}

export function Carousel({
  children,
  label,
  compact,
  resetKey,
  variant = 'pair',
}: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const items = Children.toArray(children).filter(Boolean)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)

  const slides = () =>
    [...(trackRef.current?.querySelectorAll<HTMLElement>('.gcw-carousel-slide') ?? [])].filter(
      (slide) => slide.getBoundingClientRect().width > 8
    )

  const slideLeft = (slide: HTMLElement) => {
    const track = trackRef.current
    if (!track) return 0
    return track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left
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

  const go = (direction: -1 | 1) => {
    const track = trackRef.current
    const items = slides()
    if (!track || !items.length) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const index = currentIndex()
    if (direction < 0 && index <= 0) {
      setCanPrev(false)
      return
    }
    if (direction > 0 && index >= items.length - 1) {
      setCanNext(false)
      return
    }
    const nextIndex = Math.max(0, Math.min(items.length - 1, index + direction))
    const target = items[nextIndex]
    if (!target) return
    const max = Math.max(0, track.scrollWidth - track.clientWidth)
    const left =
      nextIndex <= 0 ? 0 : nextIndex >= items.length - 1 ? max : Math.max(0, Math.min(max, slideLeft(target)))
    if (nextIndex <= 0) setCanPrev(false)
    if (nextIndex >= items.length - 1) setCanNext(false)
    track.style.scrollSnapType = 'none'
    track.scrollTo({
      left,
      behavior: reduce ? 'auto' : 'smooth',
    })
    window.setTimeout(() => {
      track.style.scrollSnapType = ''
      sync()
    }, reduce ? 0 : 380)
  }

  useEffect(() => {
    const track = trackRef.current
    if (track) track.scrollTo({ left: 0, behavior: 'auto' })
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
        variant === 'thumbs' ? 'is-thumbs' : variant === 'pack' ? 'is-pack' : 'is-pair'
      } ${compact ? 'is-compact' : ''}`}
    >
      <button
        type="button"
        className="gcw-carousel-btn"
        aria-label={`Previous ${label}`}
        onClick={() => go(-1)}
        disabled={!canPrev}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M14.5 5.5 8 12l6.5 6.5" />
        </svg>
      </button>
      <div
        ref={trackRef}
        className="gcw-carousel-track"
        onWheel={(event) => {
          if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) event.stopPropagation()
        }}
      >
        {items.map((child, itemIndex) => (
          <div key={itemIndex} className="gcw-carousel-slide">
            {child}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="gcw-carousel-btn"
        aria-label={`Next ${label}`}
        onClick={() => go(1)}
        disabled={!canNext}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9.5 5.5 16 12l-6.5 6.5" />
        </svg>
      </button>
    </div>
  )
}

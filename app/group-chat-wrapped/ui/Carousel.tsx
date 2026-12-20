'use client'

import { Children, ReactNode, useRef } from 'react'

type CarouselProps = {
  children: ReactNode
  label: string
  compact?: boolean
}

export function Carousel({ children, label, compact }: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const items = Children.toArray(children).filter(Boolean)

  const scrollBy = (direction: number) => {
    const track = trackRef.current
    if (!track) return
    const amount = Math.max(compact ? 220 : 280, track.clientWidth * 0.82)
    track.scrollBy({ left: direction * amount, behavior: 'smooth' })
  }

  if (!items.length) return null

  return (
    <div className="gcw-carousel">
      <button
        type="button"
        className="gcw-carousel-btn"
        aria-label={`Previous ${label}`}
        onClick={() => scrollBy(-1)}
      >
        ‹
      </button>
      <div
        ref={trackRef}
        className="gcw-carousel-track"
        onWheel={(event) => {
          if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) event.stopPropagation()
        }}
      >
        {items.map((child, index) => (
          <div key={index} className="gcw-carousel-slide">
            {child}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="gcw-carousel-btn"
        aria-label={`Next ${label}`}
        onClick={() => scrollBy(1)}
      >
        ›
      </button>
    </div>
  )
}

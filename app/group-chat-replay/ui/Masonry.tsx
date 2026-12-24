'use client'

import { Children, ReactNode, useLayoutEffect, useRef, useState } from 'react'

type MasonryProps = {
  children: ReactNode
  columns: number
  gap?: number
}

export function Masonry({ children, columns, gap = 18 }: MasonryProps) {
  const items = Children.toArray(children)
  const containerRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Array<HTMLDivElement | null>>([])
  const [layout, setLayout] = useState<{
    height: number
    positions: Array<{ x: number; y: number; width: number }>
  }>({ height: 0, positions: [] })

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container || columns <= 1) return

    const measure = () => {
      const width = container.clientWidth
      const colCount = Math.max(1, columns)
      const colWidth = (width - gap * (colCount - 1)) / colCount
      const colHeights = Array.from({ length: colCount }, () => 0)
      const positions = items.map((_, index) => {
        const node = itemRefs.current[index]
        const height = node?.offsetHeight ?? 0
        let col = 0
        for (let i = 1; i < colCount; i += 1) {
          if (colHeights[i] < colHeights[col]) col = i
        }
        const x = col * (colWidth + gap)
        const y = colHeights[col]
        colHeights[col] += height + gap
        return { x, y, width: colWidth }
      })
      const height = Math.max(0, ...colHeights) - (items.length ? gap : 0)
      setLayout({ height, positions })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    itemRefs.current.forEach((node) => {
      if (node) observer.observe(node)
    })
    const images = [...container.querySelectorAll('img')]
    images.forEach((image) => {
      if (!image.complete) image.addEventListener('load', measure)
    })
    return () => {
      observer.disconnect()
      images.forEach((image) => image.removeEventListener('load', measure))
    }
  }, [columns, gap, items.length])

  if (columns <= 1) {
    return <div className="gcw-masonry is-stack">{children}</div>
  }

  return (
    <div
      ref={containerRef}
      className="gcw-masonry"
      style={{ height: layout.height || undefined, position: 'relative' }}
    >
      {items.map((child, index) => {
        const pos = layout.positions[index]
        return (
          <div
            key={index}
            ref={(node) => {
              itemRefs.current[index] = node
            }}
            className="gcw-masonry-item"
            style={
              pos
                ? { position: 'absolute', top: pos.y, left: pos.x, width: pos.width }
                : { width: `calc((100% - ${gap}px) / ${columns})` }
            }
          >
            {child}
          </div>
        )
      })}
    </div>
  )
}

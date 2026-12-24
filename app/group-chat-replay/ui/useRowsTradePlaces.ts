import { useLayoutEffect, useRef } from 'react'
import { reducedMotion } from './moments/hooks'

// When a list is put in a new order, each row slides from its old place to its new one.
export const useRowsTradePlaces = (rows: Array<{ name: string }>) => {
  const listRef = useRef<HTMLOListElement>(null)
  const placesRef = useRef(new Map<string, number>())

  useLayoutEffect(() => {
    const items = [...(listRef.current?.children ?? [])] as HTMLElement[]
    const before = placesRef.current
    placesRef.current = new Map(rows.map((row, index) => [row.name, index]))
    if (!before.size || items.length < 2) return
    const pitch = items[1].offsetTop - items[0].offsetTop
    items.forEach((item, index) => {
      const place = before.get(rows[index].name)
      // Still on its way from last time: carry on from where it is on screen.
      const left = new DOMMatrixReadOnly(getComputedStyle(item).transform).m42
      item
        .getAnimations()
        .forEach((animation) => animation instanceof CSSTransition || animation.cancel())
      const from = place === undefined ? 0 : (place - index) * pitch + left
      if (place !== undefined && (Math.abs(from) < 1 || reducedMotion())) return
      item.animate(
        place === undefined
          ? { opacity: [0, 1] }
          : { transform: [`translateY(${from}px)`, 'none'] },
        { duration: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      )
    })
  }, [rows])

  return listRef
}

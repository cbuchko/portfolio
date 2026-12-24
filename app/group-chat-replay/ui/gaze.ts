import { useEffect } from 'react'
import { EYES } from './people'

const FAR = 5
const EDGE = 16.5

// How far a pair of eyes can move one way and still sit inside the head. Wide ones move less.
const reach = (eyes: number, ux: number, uy: number) => {
  for (let far = FAR; far > 0; far -= 0.25) {
    const inside = EYES[eyes].every(([x, y, width, height]) =>
      [-1, 1].every((side) => {
        const dx = x + (side * width) / 2 + ux * far - 20
        const dy = y + uy * far - 20
        return Math.hypot(dx, dy + (Math.sign(dy) * height) / 3) <= EDGE
      })
    )
    if (inside) return far
  }
  return 0
}

export const gaze = (eyes: number, dx: number, dy: number) => {
  const distance = Math.hypot(dx, dy)
  if (distance < 1) return { x: 0, y: 0 }
  const far = reach(eyes, dx / distance, dy / distance)
  return { x: (dx / distance) * far, y: (dy / distance) * far }
}

// Points every avatar inside `root` at one spot on the screen. Whoever is standing on that spot,
// anyone asleep, and everyone when there is no spot, looks straight ahead.
export const lookAt = (root: Element, spot: { x: number; y: number } | null) => {
  const avatars = [...root.querySelectorAll<SVGElement>('.gcw-avatar')]
  const boxes = avatars.map((avatar) => avatar.getBoundingClientRect())
  avatars.forEach((avatar, index) => {
    const box = boxes[index]
    const dx = spot ? spot.x - (box.left + box.width / 2) : 0
    const dy = spot ? spot.y - (box.top + box.height / 2) : 0
    const ahead =
      !spot || avatar.classList.contains('is-asleep') || Math.hypot(dx, dy) < box.width / 2
    const { x, y } = ahead ? { x: 0, y: 0 } : gaze(Number(avatar.dataset.eyes), dx, dy)
    avatar.style.setProperty('--gaze-x', `${x.toFixed(2)}px`)
    avatar.style.setProperty('--gaze-y', `${y.toFixed(2)}px`)
  })
}

export const middleOf = (node: Element | null | undefined) => {
  if (!node) return null
  const box = node.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}

const BLINK_EVERY = 2400
const BLINK_SIZE = 40

// Now and then one person blinks. Never two at once, and never the small ones.
export const useBlinking = () => {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      const awake = [...document.querySelectorAll('.gcw-avatar:not(.is-asleep, .is-tiny, .is-small)')].filter((node) => {
        const box = node.getBoundingClientRect()
        return box.width >= BLINK_SIZE && box.bottom > 0 && box.top < window.innerHeight
      })
      awake[Math.floor(Math.random() * awake.length)]
        ?.querySelectorAll('.gcw-eye')
        .forEach((eye) =>
          eye.animate([{ scale: '1 1' }, { scale: '1 0.18' }, { scale: '1 1' }], {
            duration: 190,
            easing: 'ease-out',
          })
        )
    }, BLINK_EVERY)
    return () => window.clearInterval(timer)
  }, [])
}

import { RefObject, useEffect, useState } from 'react'
import { ChatSnippet } from '../../stats/types'
import { useThreadOpen } from '../threadFocusContext'

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// True while the slide is the one being looked at.
export const useOnScreen = (ref: RefObject<HTMLElement | null>) => {
  const [onScreen, setOnScreen] = useState(false)
  useEffect(() => {
    const node = ref.current?.closest('.gcw-section') ?? ref.current
    if (!node) return
    const watcher = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.intersectionRatio >= 0.55),
      {
        threshold: [0, 0.55, 0.7],
      }
    )
    watcher.observe(node)
    return () => watcher.disconnect()
  }, [ref])
  return onScreen
}

export const useSize = (ref: RefObject<HTMLElement | null>) => {
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(() =>
      setSize({ width: node.clientWidth, height: node.clientHeight })
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref])
  return size
}

// Calls back every frame with the seconds since the last one, for as long as `running` is true.
// Holds still while a thread is open, and carries on from the same moment when it closes.
export const useFrames = (running: boolean, step: (seconds: number) => void) => {
  const threadOpen = useThreadOpen()
  useEffect(() => {
    if (!running || threadOpen) return
    let last = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      // The first frame can be stamped a moment before this effect ran.
      step(Math.max(0, Math.min(0.05, (now - last) / 1000)))
      last = now
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [running, step, threadOpen])
}

// How long a message stays the newest one, in seconds: enough to read it before the next lands.
export const readSeconds = (message: ChatSnippet) =>
  (message.hasPhoto || message.hasVideo ? 1.6 : 0.75) + Math.min(2.4, message.text.length * 0.022)

export type Beat = { at: number; seconds: number }

// Moves along a timeline one beat at a time, never skipping past one. A beat is a moment, and how
// long to take getting from it to the next.
export const nextOnTimeline = (
  current: number,
  seconds: number,
  beats: Beat[],
  end: number,
  lead: number
) => {
  const next = beats.findIndex((beat) => beat.at > current)
  const from = next < 0 ? beats[beats.length - 1] : beats[next - 1]
  const to = next < 0 ? end : beats[next].at
  const start = from?.at ?? 0
  return Math.min(to, current + ((to - start) / (from?.seconds ?? lead)) * seconds)
}

// Messages sent at the very same moment still arrive one after the other.
export const inOrder = (times: number[], apart: number) => {
  let last = -Infinity
  return times.map((time) => (last = Math.max(time, last + apart)))
}

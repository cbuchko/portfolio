'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useThreadOpen } from '../threadFocusContext'

const TICK = 100
const HURRY = 5

// Runs down while it can be seen, and waits when it can't or when a thread is open over it.
export function Countdown({ seconds, onEnd }: { seconds: number; onEnd: () => void }) {
  const rootRef = useRef<HTMLSpanElement>(null)
  const remainingRef = useRef(seconds * 1000)
  const [remaining, setRemaining] = useState(seconds * 1000)
  const [seen, setSeen] = useState(true)
  const threadOpen = useThreadOpen()
  const end = useEffectEvent(onEnd)
  const left = Math.ceil(remaining / 1000)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    // Several changes can arrive together. Only the newest one is still true.
    const watcher = new IntersectionObserver((entries) =>
      setSeen(entries[entries.length - 1].isIntersecting)
    )
    watcher.observe(root)
    return () => watcher.disconnect()
  }, [])

  useEffect(() => {
    if (!seen || threadOpen) return
    let last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      const passed = document.hidden ? 0 : now - last
      last = now
      remainingRef.current = Math.max(0, remainingRef.current - passed)
      setRemaining(remainingRef.current)
      if (remainingRef.current) return
      clearInterval(timer)
      end()
    }, TICK)
    return () => clearInterval(timer)
  }, [seen, threadOpen])

  return (
    <span
      className={`gcw-countdown ${left <= HURRY ? 'is-hurry' : ''}`}
      role="timer"
      aria-label={`${left} seconds left`}
      ref={rootRef}
    >
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="19" />
        <circle
          cx="22"
          cy="22"
          r="19"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - remaining / (seconds * 1000)}
        />
      </svg>
      <strong>{left}</strong>
    </span>
  )
}

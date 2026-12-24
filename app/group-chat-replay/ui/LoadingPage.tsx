import { useEffect, useRef, useState } from 'react'

const SETTLE_MS = 180

// Glides to where things are, and only ever forward. A wait with a limit is over when the work is
// done or the time is up, so it goes by whichever is closer.
const useProgress = (part: number, limitMs?: number) => {
  const [shown, setShown] = useState(part)
  const partRef = useRef(part)

  useEffect(() => {
    partRef.current = part
  }, [part])

  useEffect(() => {
    const started = performance.now()
    let last = started
    let frame = 0
    const move = (now: number) => {
      const time = limitMs ? (now - started) / limitMs : 0
      // The last of it is kept for the next page opening.
      const target = Math.min(0.99, Math.max(partRef.current, time))
      const step = 1 - Math.exp((last - now) / SETTLE_MS)
      last = now
      setShown((current) => current + Math.max(0, target - current) * step)
      frame = requestAnimationFrame(move)
    }
    frame = requestAnimationFrame(move)
    return () => cancelAnimationFrame(frame)
  }, [limitMs])

  return shown
}

// How far along something is, as a number and a bar.
export function Progress({
  label,
  part,
  limitMs,
}: {
  label: string
  part: number
  limitMs?: number
}) {
  const shown = useProgress(part, limitMs)
  const percent = Math.round(shown * 100)
  return (
    <span className="gcw-progress">
      <strong aria-hidden="true">{percent}%</strong>
      <span
        className="gcw-bar"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <i style={{ transform: `scaleX(${shown})` }} />
      </span>
      <span>{label}</span>
    </span>
  )
}

export const LoadingPage = (props: Parameters<typeof Progress>[0]) => (
  <main className="gcw-step gcw-loading">
    <Progress {...props} />
  </main>
)

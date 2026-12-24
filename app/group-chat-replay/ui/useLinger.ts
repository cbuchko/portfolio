import { useEffect, useState } from 'react'

// Holds on to something for a moment after it is closed, so it can fade out instead of vanishing.
export const useLinger = <T>(value: T | null, ms: number) => {
  const [last, setLast] = useState(value)
  if (value !== null && value !== last) setLast(value)
  const leaving = value === null && last !== null

  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(() => setLast(null), ms)
    return () => window.clearTimeout(timer)
  }, [leaving, ms])

  return { shown: value ?? last, leaving }
}

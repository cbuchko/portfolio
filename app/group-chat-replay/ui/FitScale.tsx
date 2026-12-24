'use client'

import { ReactNode, useLayoutEffect, useRef } from 'react'

// Shrinks its content as one piece until it fits the room left on the slide,
// so nothing has to be cut off or scrolled.
export function FitScale({ children }: { children: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const host = hostRef.current
    const body = bodyRef.current
    if (!host || !body) return

    const fit = () => {
      if (!host.clientHeight || !body.offsetHeight) return
      const scale = Math.min(1, host.clientHeight / body.offsetHeight)
      body.style.transform = scale < 1 ? `scale(${scale})` : ''
    }

    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(host)
    observer.observe(body)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="gcw-fit-scale" ref={hostRef}>
      <div className="gcw-fit-scale-body" ref={bodyRef}>
        {children}
      </div>
    </div>
  )
}

'use client'

import { memo, ReactNode, useEffect, useRef, useState } from 'react'
import { buildSoon } from './buildQueue'
import { useNear } from './useNear'

type PanelProps = {
  active: boolean
  children: ReactNode
}

const Panel = ({ active, children }: PanelProps) => (
  <div className="gcw-filter-view" data-out={active ? undefined : ''} inert={!active}>
    {children}
  </div>
)

// Everything a filter can show, built ahead of time and stacked in one place, so choosing one only
// changes which is visible. They are built one at a time, and only while the slide is on screen or
// one away, so scrolling stays smooth. One chosen before its turn is built on the spot.
function PanelStack<Key extends string | number>({
  options,
  active,
  render,
}: {
  options: Key[]
  active: Key
  // Must stay the same function between renders, or every panel is drawn again.
  render: (option: Key) => ReactNode
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const near = useNear(hostRef)
  const [built, setBuilt] = useState<Key[]>([active])
  if (!built.includes(active)) setBuilt([...built, active])
  const next = near ? options.find((option) => !built.includes(option)) : undefined

  useEffect(() => {
    const host = hostRef.current
    if (next === undefined || !host) return
    return buildSoon(host, () =>
      setBuilt((current) => (current.includes(next) ? current : [...current, next]))
    )
  }, [next])

  return (
    <div className="gcw-filter-views" ref={hostRef}>
      {options
        .filter((option) => built.includes(option) || option === active)
        .map((option) => (
          <Panel key={option} active={option === active}>
            <PanelBody option={option} render={render as (option: string | number) => ReactNode} />
          </Panel>
        ))}
    </div>
  )
}

const PanelBody = memo(function PanelBody({
  option,
  render,
}: {
  option: string | number
  render: (option: string | number) => ReactNode
}) {
  return render(option)
})

export const Panels = memo(PanelStack) as typeof PanelStack

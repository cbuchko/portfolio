'use client'

import { formatShortDate, formatTime } from '../stats/helpers'
import { Avatar } from './Avatar'
import { useLook } from './people'

/** Who sent a message, on top of it. */
export function MessageHead({ name }: { name: string }) {
  const look = useLook()(name)
  return (
    <div className="gcw-said-by">
      <Avatar look={look} size="tiny" />
      <span>{name}</span>
    </div>
  )
}

/** The full date and time. The time drops to its own line when there is no room beside the date. */
export function MessageTime({ ms }: { ms: number }) {
  if (!ms) return null
  return (
    <span className="gcw-when">
      <span>{formatShortDate(ms)}</span> <span>{formatTime(ms)}</span>
    </span>
  )
}

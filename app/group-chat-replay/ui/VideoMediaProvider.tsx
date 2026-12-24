'use client'

import { ReactNode, useCallback, useMemo, useState } from 'react'
import { LocalAttachmentMap } from '../attachments/localFiles'
import { VideoMediaContext } from './videoMediaContext'

export function VideoMediaProvider({
  attachments,
  children,
}: {
  attachments: LocalAttachmentMap
  children: ReactNode
}) {
  const [failed, setFailed] = useState(() => new Set<string>())
  const markFailed = useCallback((path: string) => {
    setFailed((current) => {
      if (current.has(path)) return current
      const next = new Set(current)
      next.add(path)
      return next
    })
  }, [])
  const value = useMemo(
    () => ({
      attachments,
      available: attachments.size > 0,
      failed,
      markFailed,
    }),
    [attachments, failed, markFailed]
  )
  return <VideoMediaContext.Provider value={value}>{children}</VideoMediaContext.Provider>
}

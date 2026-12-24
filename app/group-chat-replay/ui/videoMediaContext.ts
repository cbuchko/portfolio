'use client'

import { createContext, useContext } from 'react'
import { LocalAttachmentMap } from '../attachments/localFiles'

export type VideoMediaValue = {
  attachments: LocalAttachmentMap
  available: boolean
  failed: Set<string>
  markFailed: (path: string) => void
}

export const VideoMediaContext = createContext<VideoMediaValue>({
  attachments: new Map(),
  available: false,
  failed: new Set(),
  markFailed: () => undefined,
})

export const useVideoMedia = () => useContext(VideoMediaContext)

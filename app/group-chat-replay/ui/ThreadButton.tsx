'use client'

import { MouseEvent } from 'react'
import { ChatSnippet } from '../stats/types'
import { useThreadFocus } from './threadFocusContext'

export function ThreadDots({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      className="gcw-thread-btn"
      aria-label="Show thread"
      onClick={(event) => {
        event.stopPropagation()
        onOpen()
      }}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="3.2" cy="8" r="1.35" />
        <circle cx="8" cy="8" r="1.35" />
        <circle cx="12.8" cy="8" r="1.35" />
      </svg>
    </button>
  )
}

const hasThread = (message: ChatSnippet) => (message.thread?.length ?? 0) > 1

// What a tap already does something else on. Videos play, and the thread is behind their dots.
const OWN_TAPS = 'button, a, video, iframe, .gcw-video, .gcw-tapback-float'

/** Makes a whole message open its thread. The dots do the same for a keyboard. */
export function useThreadTap(message: ChatSnippet, off?: boolean) {
  const { openThread } = useThreadFocus()
  if (off || !hasThread(message)) return { className: '', onClick: undefined }
  return {
    className: 'is-tappable',
    onClick: (event: MouseEvent) => {
      if ((event.target as Element).closest(OWN_TAPS)) return
      openThread(message)
    },
  }
}

export function ThreadButton({ message }: { message: ChatSnippet }) {
  const { openThread } = useThreadFocus()
  if (!hasThread(message)) return null
  return <ThreadDots onOpen={() => openThread(message)} />
}

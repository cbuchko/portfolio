'use client'

import { ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { formatDay, formatShortDate, snippetCanRender, snippetShare } from '../stats/helpers'
import { ChatSnippet } from '../stats/types'
import { MessageBubble } from './MessageBubble'
import { MessageHead } from './MessageHead'
import { ShareCard } from './ShareCard'
import { SlideBoundary } from './SlideBoundary'
import { ThreadFocusContext, ThreadOpenContext } from './threadFocusContext'
import { useDialogFocus } from './useDialogFocus'
import { useLinger } from './useLinger'
import { useVideoMedia } from './videoMediaContext'

export { ThreadButton } from './ThreadButton'
export { useThreadFocus } from './threadFocusContext'

const LEAVE_MS = 160
// A reaction sticks out this far above its message, and is kept in view with it.
const REACTION_ROOM = 36

export function ThreadFocusProvider({
  photoUrls: pageUrls,
  photosExpected,
  photosReady,
  loadPhotos,
  compact,
  children,
}: {
  photoUrls: Record<string, string>
  photosExpected?: boolean
  photosReady?: boolean
  loadPhotos?: (paths: string[], onPhoto: (path: string, url: string) => void) => Promise<void>
  compact?: boolean
  children: ReactNode
}) {
  const [opened, setFocus] = useState<ChatSnippet | null>(null)
  const { shown: focus, leaving } = useLinger(opened, LEAVE_MS)
  // The same object every time, or opening a thread would redraw every message on the page.
  const opener = useMemo(() => ({ openThread: setFocus }), [])
  // Kept here and not on the page, so a photo arriving redraws the thread and nothing else.
  const [threadUrls, setThreadUrls] = useState<Record<string, string>>({})
  const photoUrls = useMemo(() => ({ ...threadUrls, ...pageUrls }), [threadUrls, pageUrls])
  const [loadedFor, setLoadedFor] = useState<string | null>(null)
  const threadReady = photosReady || (focus !== null && loadedFor === focus.id)
  const scrollerRef = useRef<HTMLDivElement>(null)
  // On the messages, so the arrow keys scroll them.
  useDialogFocus(scrollerRef, opened !== null)
  const { failed: failedVideos } = useVideoMedia()
  const thread = (focus?.thread?.length ? focus.thread : focus ? [focus] : []).filter((item) =>
    snippetCanRender(item, photoUrls, photosExpected, threadReady, failedVideos)
  )

  // Replies can reach back to another day, so show both ends when they differ.
  const times = thread.map((item) => item.timestampMs).filter(Boolean)
  const first = Math.min(...times)
  const last = Math.max(...times)
  const day = !times.length
    ? ''
    : formatDay(first) === formatDay(last)
      ? formatDay(first)
      : `${formatShortDate(first)} – ${formatShortDate(last)}`

  // An opened thread jumps the queue instead of waiting for the background to reach it.
  useEffect(() => {
    if (!focus || photosReady || !loadPhotos) return
    let open = true
    // The one that was tapped comes first.
    const paths = [focus, ...(focus.thread ?? [])].flatMap((item) => item.photoPath ?? [])
    const show = (path: string, url: string) => setThreadUrls((current) => ({ ...current, [path]: url }))
    void loadPhotos(paths, show).then(() => {
      if (open) setLoadedFor(focus.id)
    })
    return () => {
      open = false
    }
  }, [focus, loadPhotos, photosReady])

  useEffect(() => {
    if (!opened) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFocus(null)
    }
    window.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [opened])

  useLayoutEffect(() => {
    if (!focus) return
    const scroller = scrollerRef.current
    if (!scroller) return
    const center = () => {
      const node = scroller.querySelector<HTMLElement>(`[data-thread-id="${CSS.escape(focus.id)}"]`)
      if (!node) return
      if (node.offsetHeight > scroller.clientHeight - REACTION_ROOM) {
        scroller.scrollTop = Math.max(0, node.offsetTop - REACTION_ROOM)
        return
      }
      let top = node.offsetTop - (scroller.clientHeight - node.offsetHeight) / 2
      const next = node.nextElementSibling as HTMLElement | null
      if (next) {
        const nextPeek = next.offsetTop + Math.min(next.offsetHeight, 88)
        if (nextPeek > top + scroller.clientHeight - 12) {
          top = nextPeek - scroller.clientHeight + 16
        }
        top = Math.min(top, Math.max(0, node.offsetTop - REACTION_ROOM))
      }
      scroller.scrollTop = Math.max(0, top)
    }
    center()
    // Photos arriving change the heights, so stay on the message until someone scrolls.
    const watcher = new ResizeObserver(center)
    watcher.observe(scroller)
    ;[...scroller.children].forEach((item) => watcher.observe(item))
    const letGo = () => watcher.disconnect()
    const moves = ['wheel', 'touchmove', 'pointerdown', 'keydown']
    moves.forEach((move) => scroller.addEventListener(move, letGo, { passive: true }))
    return () => {
      letGo()
      moves.forEach((move) => scroller.removeEventListener(move, letGo))
    }
  }, [focus, thread.length])

  return (
    <ThreadFocusContext.Provider value={opener}>
      <ThreadOpenContext.Provider value={opened != null}>{children}</ThreadOpenContext.Provider>
      {focus
        ? createPortal(
            <div
              className={`gcw-thread-focus ${compact ? 'is-mobile' : ''} ${leaving ? 'is-closing' : ''}`}
              inert={leaving}
              role="dialog"
              aria-modal="true"
              aria-label="Conversation thread"
            >
              <button
                type="button"
                className="gcw-thread-focus-backdrop"
                aria-label="Close thread"
                onClick={() => setFocus(null)}
              />
              <div className="gcw-thread-focus-panel">
                <header className="gcw-thread-focus-bar">
                  <div>
                    <strong>Thread</strong>
                    {day && <p>{day}</p>}
                  </div>
                  <button type="button" className="gcw-thread-focus-close" onClick={() => setFocus(null)}>
                    Close
                  </button>
                </header>
                <div className="gcw-thread-focus-scroll" ref={scrollerRef} tabIndex={-1}>
                  <SlideBoundary key={focus.id} onBroken={() => setFocus(null)}>
                  {thread.map((item) => {
                    const share = snippetShare(item)
                    return (
                      <div
                        key={item.id}
                        data-thread-id={item.id}
                        className={`gcw-thread-focus-item ${item.id === focus.id ? 'is-focus' : ''}`}
                      >
                        {share && <MessageHead name={item.sender} />}
                        {share ? (
                          <ShareCard item={share} photoUrls={photoUrls} threadView />
                        ) : (
                          <MessageBubble
                            message={item}
                            photoUrls={photoUrls}
                            photosExpected={photosExpected}
                            photosReady={threadReady}
                            threadView
                          />
                        )}
                      </div>
                    )
                  })}
                  </SlideBoundary>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </ThreadFocusContext.Provider>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import { loadVideoThumb, loadVideoUrl, peekVideoMedia } from '../attachments/videoMedia'
import { useVideoMedia } from './videoMediaContext'

export function VideoMessage({
  path,
  sender,
}: {
  path: string
  sender: string
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const { attachments, available, markFailed } = useVideoMedia()
  const cached = peekVideoMedia(path)
  const [shown, setShown] = useState(false)
  const [thumbUrl, setThumbUrl] = useState(cached?.thumbUrl ?? null)
  const [videoUrl, setVideoUrl] = useState(cached?.videoUrl ?? null)
  const [failed, setFailed] = useState(Boolean(cached?.videoFailed))
  const [started, setStarted] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setShown(true)
        // Nobody wants to hear one they have gone past.
        else videoRef.current?.pause()
      },
      { rootMargin: '120px 0px' }
    )
    observer.observe(host)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!shown || !available) return
    let cancelled = false
    const inThread = Boolean(hostRef.current?.closest('.gcw-thread-focus'))
    void loadVideoThumb(attachments, path, inThread).then((thumb) => {
      if (!cancelled && thumb) setThumbUrl(thumb)
    })
    // Doesn't wait for the picture, so it can be played straight away.
    void loadVideoUrl(attachments, path).then((url) => {
      if (cancelled) return
      if (url) setVideoUrl(url)
      else {
        setFailed(true)
        markFailed(path)
      }
    })
    return () => {
      cancelled = true
    }
  }, [attachments, available, markFailed, path, shown])

  useEffect(() => {
    if (!started || !videoUrl) return
    const video = videoRef.current
    if (!video) return
    void video.play().catch(() => undefined)
  }, [started, videoUrl])

  const play = () => {
    setStarted(true)
  }

  if (failed) return null

  return (
    <div
      className={`gcw-video ${started ? 'is-started' : ''}`}
      ref={hostRef}
      onClick={started ? undefined : play}
    >
      {started && videoUrl ? (
        <video
          ref={videoRef}
          className="gcw-video-frame"
          src={videoUrl}
          poster={thumbUrl ?? undefined}
          controls
          playsInline
          preload="auto"
          onPlay={() => setStarted(true)}
          onError={() => {
            setFailed(true)
            markFailed(path)
          }}
        />
      ) : thumbUrl ? (
        // Local thumbnail from the user's video file.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="gcw-video-frame" src={thumbUrl} alt={`Video from ${sender}`} />
      ) : (
        <div className="gcw-video-pending gcw-photo-pending" />
      )}
      {!started && (
        <button type="button" className="gcw-video-play" aria-label={`Play video from ${sender}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5.5v13l11-6.5z" />
          </svg>
        </button>
      )}
    </div>
  )
}

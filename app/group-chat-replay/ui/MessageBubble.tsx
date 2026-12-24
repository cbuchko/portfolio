'use client'

import { snippetCanRender } from '../stats/helpers'
import { ChatSnippet, TypoPart } from '../stats/types'
import { MessageHead, MessageTime } from './MessageHead'
import { usePersonStyle } from './people'
import { TapbackCluster } from './TapbackCluster'
import { ThreadButton, useThreadTap } from './ThreadButton'
import { useVideoMedia } from './videoMediaContext'
import { VideoMessage } from './VideoMessage'

type MessageBubbleProps = {
  message: ChatSnippet
  // What it said before it was edited.
  before?: TypoPart[]
  photoUrls: Record<string, string>
  showSender?: boolean
  thread?: boolean
  compact?: boolean
  photosExpected?: boolean
  photosReady?: boolean
  context?: boolean
  threadView?: boolean
  showTapbacks?: boolean
}

export function MessageBubble({
  message,
  before,
  photoUrls,
  showSender = true,
  thread,
  compact,
  photosExpected,
  photosReady,
  context,
  threadView,
  showTapbacks = true,
}: MessageBubbleProps) {
  const { available: videosAvailable, failed: failedVideos } = useVideoMedia()
  const tap = useThreadTap(message, threadView)
  const personStyle = usePersonStyle()
  if (!snippetCanRender(message, photoUrls, photosExpected, photosReady, failedVideos)) return null
  const photoUrl = message.photoPath ? photoUrls[message.photoPath] : undefined
  const waitingForPhoto = Boolean(photosExpected && message.hasPhoto && message.photoPath && !photoUrl)
  const videoPath = message.videoPath
  const showVideo = Boolean(videoPath && videosAvailable && !failedVideos.has(videoPath))
  const photoOnly =
    (Boolean(photoUrl) || waitingForPhoto) && (!message.text || message.text === 'a photo')
  const videoOnly =
    showVideo && !photoUrl && !waitingForPhoto && (!message.text || message.text === 'a video')
  const showFallbackText =
    Boolean(message.text) &&
    !(photoUrl && message.text === 'a photo') &&
    !(showVideo && message.text === 'a video')
  const hasTapbacks = Boolean(message.reactionDetails?.length || message.reactions.length)
  const tapbacks = showTapbacks ? (
    <TapbackCluster
      reactions={message.reactions}
      details={message.reactionDetails}
    />
  ) : null
  const threadButton = threadView ? null : <ThreadButton message={message} />

  const head = showSender ? <MessageHead name={message.sender} /> : null
  const rowClass = [
    'gcw-bubble-row',
    thread && 'is-thread',
    compact && 'is-compact',
    context && 'is-context',
    head && 'has-head',
    head && hasTapbacks && 'has-taps',
  ]
    .filter(Boolean)
    .join(' ')

  if (photoOnly) {
    return (
      <div
        className={rowClass}
      >
        {head}
        <figure
          className={`gcw-photo-plain ${hasTapbacks ? 'has-tapbacks' : ''} ${tap.className}`}
          onClick={tap.onClick}
        >
          {tapbacks}
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt={`Photo from ${message.sender}`} />
          ) : (
            <div className="gcw-photo-pending" />
          )}
          <figcaption>
            <MessageTime ms={message.timestampMs} />
          </figcaption>
          {threadButton}
        </figure>
      </div>
    )
  }

  if (videoOnly && videoPath) {
    return (
      <div
        className={rowClass}
      >
        {head}
        <figure className={`gcw-photo-plain gcw-video-plain ${hasTapbacks ? 'has-tapbacks' : ''}`}>
          {tapbacks}
          <VideoMessage path={videoPath} sender={message.sender} />
          <figcaption>
            <MessageTime ms={message.timestampMs} />
          </figcaption>
          {threadButton}
        </figure>
      </div>
    )
  }

  return (
    <div
      className={rowClass}
      style={personStyle(message.sender)}
    >
      {head}
      <div
        className={`gcw-bubble ${compact ? 'is-compact' : ''} ${hasTapbacks ? 'has-tapbacks' : ''} ${tap.className}`}
        onClick={tap.onClick}
      >
        {tapbacks}
        {photoUrl && (
          // Local blob URLs from the user's machine; next/image is the wrong tool here.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="gcw-bubble-photo" src={photoUrl} alt={`Photo from ${message.sender}`} />
        )}
        {threadView && waitingForPhoto && !photosReady && (
          <div className="gcw-bubble-photo gcw-photo-pending" />
        )}
        {showVideo && videoPath && <VideoMessage path={videoPath} sender={message.sender} />}
        {before && (
          <p className="gcw-bubble-text gcw-bubble-before">
            <span className="gcw-sr">Before: </span>
            {before.map(({ text, wrong }, index) => (
              <span key={index}>
                {index > 0 && ' '}
                {wrong ? <u>{text}</u> : text}
              </span>
            ))}
          </p>
        )}
        {showFallbackText && <p className="gcw-bubble-text">{message.text}</p>}
        {!showFallbackText && !photoUrl && message.hasPhoto && !photosExpected && (
          <p className="gcw-bubble-text">a photo</p>
        )}
        {!showFallbackText && !showVideo && message.hasVideo && !videosAvailable && (
          <p className="gcw-bubble-text">a video</p>
        )}
        {message.linkTitle && !message.text && (
          <p className="gcw-bubble-text">{message.linkTitle}</p>
        )}
        <div className="gcw-bubble-meta">
          <MessageTime ms={message.timestampMs} />
          {threadButton}
        </div>
      </div>
    </div>
  )
}

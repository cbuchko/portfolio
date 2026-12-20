'use client'

import { formatTime } from '../stats/helpers'
import { ChatSnippet } from '../stats/types'
import { TapbackCluster } from './TapbackCluster'

type MessageBubbleProps = {
  message: ChatSnippet
  photoUrls: Record<string, string>
  showSender?: boolean
  thread?: boolean
  compact?: boolean
  photosExpected?: boolean
  context?: boolean
  result?: boolean
}

export function MessageBubble({
  message,
  photoUrls,
  showSender = true,
  thread,
  compact,
  photosExpected,
  context,
  result,
}: MessageBubbleProps) {
  const photoUrl = message.photoPath ? photoUrls[message.photoPath] : undefined
  const waitingForPhoto = Boolean(photosExpected && message.hasPhoto && message.photoPath && !photoUrl)
  const photoOnly =
    (Boolean(photoUrl) || waitingForPhoto) && (!message.text || message.text === 'a photo')
  const showFallbackText = Boolean(message.text) && !(photoUrl && message.text === 'a photo')
  const hasTapbacks = Boolean(message.reactionDetails?.length || message.reactions.length)
  const tapbacks = (
    <TapbackCluster
      reactions={message.reactions}
      details={message.reactionDetails}
      sentByMe={message.sentByMe}
    />
  )

  if (photoOnly) {
    return (
      <div
        className={`gcw-bubble-row ${message.sentByMe ? 'is-me' : ''} ${thread ? 'is-thread' : ''} ${compact ? 'is-compact' : ''} ${context ? 'is-context' : ''} ${result ? 'is-result' : ''}`}
      >
        <figure className={`gcw-photo-plain ${hasTapbacks ? 'has-tapbacks' : ''}`}>
          {tapbacks}
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt={`Photo from ${message.sender}`} />
          ) : (
            <div className="gcw-photo-pending" />
          )}
          <figcaption>
            {showSender && !message.sentByMe ? `${message.sender} · ` : ''}
            {message.timestampMs ? formatTime(message.timestampMs) : ''}
          </figcaption>
        </figure>
      </div>
    )
  }

  return (
    <div
      className={`gcw-bubble-row ${message.sentByMe ? 'is-me' : ''} ${thread ? 'is-thread' : ''} ${compact ? 'is-compact' : ''} ${context ? 'is-context' : ''} ${result ? 'is-result' : ''}`}
    >
      <div
        className={`gcw-bubble ${message.sentByMe ? 'is-me' : ''} ${compact ? 'is-compact' : ''} ${hasTapbacks ? 'has-tapbacks' : ''}`}
      >
        {tapbacks}
        {showSender && !message.sentByMe && <p className="gcw-bubble-sender">{message.sender}</p>}
        {photoUrl && (
          // Local blob URLs from the user's machine; next/image is the wrong tool here.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="gcw-bubble-photo" src={photoUrl} alt={`Photo from ${message.sender}`} />
        )}
        {showFallbackText && <p className="gcw-bubble-text">{message.text}</p>}
        {!showFallbackText && !photoUrl && message.hasPhoto && !photosExpected && (
          <p className="gcw-bubble-text">a photo</p>
        )}
        {message.linkTitle && !message.text && (
          <p className="gcw-bubble-text">{message.linkTitle}</p>
        )}
        <div className="gcw-bubble-meta">
          {message.timestampMs ? <span>{formatTime(message.timestampMs)}</span> : null}
        </div>
      </div>
    </div>
  )
}

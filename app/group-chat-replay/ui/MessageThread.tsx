'use client'

import { ChatSnippet, TypoPart } from '../stats/types'
import { MessageBubble } from './MessageBubble'

type MessageThreadProps = {
  message: ChatSnippet
  before?: TypoPart[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
  photosReady?: boolean
  compact?: boolean
}

export function MessageThread({
  message,
  before,
  photoUrls,
  photosExpected,
  photosReady,
  compact,
}: MessageThreadProps) {
  return (
    <div className="gcw-solo">
      <MessageBubble
        message={message}
        before={before}
        photoUrls={photoUrls}
        photosExpected={photosExpected}
        photosReady={photosReady}
        compact={compact}
      />
    </div>
  )
}

export function MessageRun({
  messages,
  photoUrls,
  photosExpected,
}: {
  messages: ChatSnippet[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
}) {
  if (messages.length === 1) {
    return (
      <MessageThread
        message={messages[0]}
        photoUrls={photoUrls}
        photosExpected={photosExpected}
      />
    )
  }

  return (
    <div className="gcw-convo" role="group" aria-label="Conversation thread">
      {messages.map((message, index) => (
        <MessageBubble
          key={message.id}
          message={message}
          photoUrls={photoUrls}
          photosExpected={photosExpected}
          thread={index > 0}
        />
      ))}
    </div>
  )
}

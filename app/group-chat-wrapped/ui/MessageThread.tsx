'use client'

import { ChatSnippet } from '../stats/types'
import { MessageBubble } from './MessageBubble'

type MessageThreadProps = {
  message: ChatSnippet
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}

export function MessageThread({
  message,
  photoUrls,
  photosExpected,
  compact,
}: MessageThreadProps) {
  const context = message.context ?? []
  if (!context.length) {
    return (
      <div className="gcw-solo">
        <MessageBubble
          message={message}
          photoUrls={photoUrls}
          photosExpected={photosExpected}
          compact={compact}
        />
      </div>
    )
  }

  return (
    <div className="gcw-convo" role="group" aria-label="Conversation thread">
      {context.map((item) => (
        <MessageBubble
          key={item.id}
          message={item}
          photoUrls={photoUrls}
          photosExpected={photosExpected}
          compact
          context
        />
      ))}
      <MessageBubble
        message={message}
        photoUrls={photoUrls}
        photosExpected={photosExpected}
        result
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

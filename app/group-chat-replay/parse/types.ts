export type AttachmentKind = 'photo' | 'video' | 'audio' | 'sticker' | 'other'

export type ShareSource = 'twitter' | 'instagram' | 'tiktok' | 'youtube' | 'reddit' | 'other'

export type ChatAttachment = {
  kind: AttachmentKind
  path: string
  filename: string
}

export type ChatLink = {
  url: string
  host: string
  source: ShareSource
  title: string
  caption: string
  previewUrl?: string
}

export type ReactionKind = 'tapback' | 'emoji' | 'sticker'

export type ChatReaction = {
  from: string
  kind: ReactionKind
  value: string
}

export type ChatMessage = {
  id: string
  sender: string
  sentByMe: boolean
  timestampMs: number
  text: string
  // Changed by its sender after it was sent.
  edited?: boolean
  // What it said when it was first sent, if the phone kept that.
  before?: string
  attachments: ChatAttachment[]
  reactions: ChatReaction[]
  replyToId?: string
  hasLink: boolean
  links: ChatLink[]
}

export type NormalizedChat = {
  titleHint: string
  participants: string[]
  messages: ChatMessage[]
  startMs: number
  endMs: number
  groupPhotoPath?: string
  faceTimeCount: number
}

export type ParseProgress = {
  stage: string
  pct: number
}

// Everything but the messages, which travel on their own.
export type ChatSummary = Omit<NormalizedChat, 'messages'>

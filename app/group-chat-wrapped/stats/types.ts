export type CountRow = {
  label: string
  count: number
}

export type PersonCount = {
  name: string
  count: number
}

export type HourBucket = {
  hour: number
  count: number
}

export type SnippetReaction = {
  value: string
  from: string
}

export type FeaturedPhoto = {
  path: string
  sender: string
  reactionCount: number
  replyCount?: number
  messageId?: string
  reactions?: SnippetReaction[]
}

export type CoverCandidate = {
  path: string
  captionScore: number
  reactionCount: number
  replyCount: number
  cameraScore: number
  burstScore: number
}

export type PersonPhotos = {
  name: string
  photos: FeaturedPhoto[]
}

export type PersonEmojis = {
  name: string
  emojis: CountRow[]
}

export type ChatSnippet = {
  id: string
  sender: string
  text: string
  timestampMs: number
  sentByMe: boolean
  photoPath?: string
  reactions: string[]
  reactionDetails?: SnippetReaction[]
  hasPhoto?: boolean
  linkTitle?: string
  linkSource?: string
  replyToId?: string
  replyCount?: number
  context?: ChatSnippet[]
}

export type ReactedMessage = {
  id: string
  sender: string
  text: string
  reactionCount: number
  reactions: string[]
  reactionDetails?: SnippetReaction[]
  photoPath?: string
  sentByMe: boolean
  timestampMs: number
  hasPhoto?: boolean
  linkTitle?: string
  linkSource?: string
  replyToId?: string
  replyCount?: number
  context?: ChatSnippet[]
}

export type PhraseHit = {
  label: string
  count: number
  examples: ChatSnippet[]
}

export type ReplyChain = {
  rootId: string
  rootSender: string
  rootText: string
  size: number
  participants: string[]
  messages: ChatSnippet[]
}

export type DayStory = {
  label: string
  count: number
  isoDate: string
  topTalker: PersonCount | null
  topPhrases: CountRow[]
  sampleMessages: ChatSnippet[]
}

export type DayActivity = {
  isoDate: string
  count: number
  samples: ChatSnippet[]
}

export type HourStory = {
  hour: number
  count: number
  topPhrases: CountRow[]
  sampleMessages: ChatSnippet[]
}

export type EmojiScene = {
  before: ChatSnippet | null
  message: ChatSnippet
}

export type EmojiStory = {
  emoji: string
  count: number
  examples: ChatSnippet[]
  scenes: EmojiScene[]
}

export type GameRecord = {
  game: string
  best?: { name: string; score: string }
  worst?: { name: string; score: string }
}

export type GameStats = {
  playCount: number
  games: CountRow[]
  players: PersonCount[]
  topGame: string
  highlights: ChatSnippet[]
  records: GameRecord[]
}

export type ShareHit = {
  snippet: ChatSnippet
  source: string
  title: string
  caption: string
  author: string
  handle?: string
  url?: string
  previewUrl?: string
  laughScore: number
  followup?: ChatSnippet
}

export type MemeHit = {
  snippet: ChatSnippet
  path: string
  kind: 'gif' | 'meme'
  laughScore: number
}

export type PreferredApp = {
  name: string
  source: string
  count: number
}

export type ShareStats = {
  shareCount: number
  sources: CountRow[]
  sharers: PersonCount[]
  topSource: string
  topSharer: PersonCount | null
  preferredByPerson: PreferredApp[]
  funniest: ShareHit[]
}

export type LoreHit = {
  id: string
  kicker: string
  title: string
  detail: string
  message?: ChatSnippet
  followup?: ChatSnippet
}

export type Award = {
  title: string
  winner: string
  detail: string
  evidence?: ChatSnippet | null
}

export type UserStats = {
  originalName: string
  name: string
  messageCount: number
  rank: number
  photoCount: number
  reactionsGiven: number
  topEmoji: CountRow | null
  peakHour: HourBucket | null
  mostReacted: ReactedMessage | null
  sampleMessages: ChatSnippet[]
}

export type WrappedStats = {
  generatorOriginalName: string
  messageCount: number
  socialMessageCount: number
  participantCount: number
  photoCount: number
  videoCount: number
  stickerCount: number
  audioCount: number
  linkCount: number
  reactionCount: number
  startMs: number
  endMs: number
  messagesByPerson: PersonCount[]
  photosByPerson: PersonCount[]
  reactionsGiven: PersonCount[]
  hours: HourBucket[]
  peakHour: HourStory | null
  hourSamples: ChatSnippet[][]
  busiestDay: DayStory | null
  busiestDays: DayStory[]
  dayActivity: DayActivity[]
  topEmojis: CountRow[]
  topEmojiStory: EmojiStory | null
  emojiExamples: Record<string, ChatSnippet[]>
  emojiByPerson: PersonEmojis[]
  emojiExamplesByPerson: Record<string, Record<string, ChatSnippet[]>>
  topReactions: CountRow[]
  topReactionExample: ReactedMessage | null
  topReactionExamples: ReactedMessage[]
  reactionExamples: Record<string, ReactedMessage[]>
  introPhotoPath?: string
  coverCandidates: CoverCandidate[]
  mostReacted: ReactedMessage[]
  biggestReplyChain: ReplyChain | null
  topPhrases: PhraseHit[]
  longestMessage: { sender: string; text: string; length: number; snippet: ChatSnippet } | null
  conversationStarter: PersonCount | null
  nightOwl: PersonCount | null
  earlyBird: PersonCount | null
  awards: Award[]
  featuredPhotoPaths: FeaturedPhoto[]
  photographerPhotos: FeaturedPhoto[]
  photosByPersonStandouts: PersonPhotos[]
  gameStats: GameStats | null
  shareStats: ShareStats | null
  memeHits: MemeHit[]
  lore: LoreHit[]
  user: UserStats | null
}

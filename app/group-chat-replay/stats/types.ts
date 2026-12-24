import type { ScoreUnit } from './games'
import type { PromptId } from './prompts'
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

export type SnippetResponse = {
  text: string
  from: string
}

export type FeaturedPhoto = {
  path: string
  sender: string
  reactionCount: number
  replyCount?: number
  responseCount?: number
  messageId?: string
  reactions?: SnippetReaction[]
  responses?: SnippetResponse[]
  thread?: ChatSnippet[]
}

export type CoverCandidate = {
  path: string
  captionScore: number
  reactionCount: number
  replyCount: number
  responseCount: number
  cameraScore: number
  burstScore: number
  timestampMs: number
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
  videoPath?: string
  reactions: string[]
  reactionDetails?: SnippetReaction[]
  responses?: SnippetResponse[]
  hasPhoto?: boolean
  hasVideo?: boolean
  linkTitle?: string
  linkSource?: string
  linkUrl?: string
  linkPreviewUrl?: string
  replyToId?: string
  replyCount?: number
  context?: ChatSnippet[]
  thread?: ChatSnippet[]
}

export type ReactedMessage = {
  id: string
  sender: string
  text: string
  reactionCount: number
  reactions: string[]
  reactionDetails?: SnippetReaction[]
  responses?: SnippetResponse[]
  photoPath?: string
  videoPath?: string
  sentByMe: boolean
  timestampMs: number
  hasPhoto?: boolean
  hasVideo?: boolean
  linkTitle?: string
  linkSource?: string
  linkUrl?: string
  linkPreviewUrl?: string
  replyToId?: string
  replyCount?: number
  context?: ChatSnippet[]
  thread?: ChatSnippet[]
}

export type PhraseHit = {
  label: string
  count: number
  examples: ChatSnippet[]
}

export type SlangWord = {
  word: string
  // Every spelling counted, most used first: chud, chuds, chudda.
  forms: string[]
  count: number
  people: PersonCount[]
  examples: ChatSnippet[]
}

export type SlangStats = {
  words: SlangWord[]
  // How many different slang words were found, including ones not listed.
  vocabulary: number
  messageCount: number
  // Share of written messages with slang in them, 0 to 1.
  rate: number
  people: Array<PersonCount & { rate: number }>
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
  // When each person posted that day, in minutes after midnight.
  posts: Array<{ name: string; minutes: number[] }>
}

export type DayActivity = {
  isoDate: string
  count: number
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

export type GameScore = {
  name: string
  score: string
  value: number
  snippet: ChatSnippet
  art?: string[]
}

export type GameBoard = {
  id: string
  name: string
  count: number
  // Fewer is better, like guesses in Wordle.
  lowerWins: boolean
  unit?: ScoreUnit
  // Best average first.
  players: Array<{ name: string; plays: number; average?: number }>
  // Every score, oldest first.
  posts: GameScore[]
  high?: GameScore
  low?: GameScore
  // The most anyone won by on the same puzzle.
  win?: { winner: GameScore; loser: GameScore; gap: number }
}

export type PromptAnswer = { answer: string; count: number; last: string }

// What the slide needs to play the chat's own version of its games.
export type GamePlay = {
  answers: Partial<Record<PromptId, PromptAnswer[]>>
  words: Array<{ word: string; count: number }>
  guesses: string[]
}

export type GameStats = {
  playCount: number
  boards: GameBoard[]
  players: PersonCount[]
  play: GamePlay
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

export type VideoHit = {
  snippet: ChatSnippet
  path: string
  laughScore: number
  reactionCount: number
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

// A bonus star. Listed in the order they are handed out, so the clearest win comes last.
// A piece of a message as it was first sent.
export type TypoPart = { text: string; wrong: boolean }

export type Award = {
  title: string
  emblem: string
  reason: string
  winner: string
  detail: string
  // Someone else the award mentions, written as {name} until display names are applied.
  about?: string
  evidence?: ChatSnippet | null
  // What the evidence said before it was edited.
  before?: TypoPart[]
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
}

export type OrbitStats = {
  people: string[]
  // One entry a month. `together` is a square table, one row per person: how many conversations each
  // pair were both in. Someone against themselves is every conversation they were in.
  months: Array<{ startMs: number; sent: number[]; together: number[] }>
}

export type ReplayStats = {
  startMs: number
  endMs: number
  people: number
  reactionCount: number
  messages: ChatSnippet[]
}

export type WhoSaidStats = {
  people: string[]
  rounds: ChatSnippet[]
}

export type InsideJoke = {
  phrase: string
  count: number
  people: PersonCount[]
  bornMs: number
  lastMs: number
  // Still being said when the chat ends.
  alive: boolean
  times: number[]
  first: ChatSnippet
  last: ChatSnippet
}

export type JokeStats = {
  startMs: number
  endMs: number
  jokes: InsideJoke[]
}

export type CardHabit = {
  label: string
  count: number
  // Whoever has the bonus star for it, or else does it the most for how much they text.
  by: string
}

export type CardRank = {
  label: string
  value: string
  place: number
}

export type CardFriend = {
  name: string
  // Conversations both were in, and reactions each way.
  together: number
  toYou: number
  fromYou: number
}

export type CardYou = {
  laughs: number
  received: number
  words: number
  photos: number
  activeDays: number
  streak: number
  // Most messages in a row without anyone else getting a word in.
  run: number
  bestDay: { isoDate: string; count: number } | null
  // Best places first.
  ranks: CardRank[]
  friends: CardFriend[]
  // Messages by weekday, Monday first, then by hour.
  week: number[][]
  emojis: CountRow[]
  phrases: CountRow[]
  quote: { text: string; reactions: string[] } | null
  // Their most loved photos, best first.
  photoPaths: string[]
}

// Numbers only the share cards show.
export type CardStats = {
  words: number
  laughs: number
  activeDays: number
  streak: number
  // Messages sent each month, from the first month to the last.
  months: number[]
  people: Array<{
    name: string
    messages: number
    laughs: number
    received: number
    photos: number
  }>
  swears: { count: number; by: string | null }
  habits: CardHabit[]
  you: CardYou | null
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
  faceTimeCount: number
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
  emojiByPerson: PersonEmojis[]
  emojiExamplesByPerson: Record<string, Record<string, ChatSnippet[]>>
  topReactions: CountRow[]
  reactionExamples: Record<string, ReactedMessage[]>
  introPhotoPath?: string
  coverCandidates: CoverCandidate[]
  mostReacted: ReactedMessage[]
  biggestReplyChain: ReplyChain | null
  topPhrases: PhraseHit[]
  slang: SlangStats | null
  orbit: OrbitStats | null
  replay: ReplayStats | null
  whoSaid: WhoSaidStats | null
  jokes: JokeStats | null
  // Null for a chat too new or too quiet to have had any.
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
  videoHits: VideoHit[]
  // The funniest messages, best first.
  moments: ChatSnippet[]
  lore: LoreHit[]
  user: UserStats | null
  cards: CardStats
}

import { ChatMessage, ChatSummary, NormalizedChat, ParseProgress } from './types'
import { computeStats } from '../stats/engine'
import { loadEnglish } from '../stats/slang/load'
import { WrappedStats } from '../stats/types'

export type ProcessResult = {
  chat: ChatSummary
  stats: WrappedStats
  // Every message, for the search slide.
  messages: ChatMessage[]
}

export const countChat = async (
  chat: NormalizedChat,
  english: ReturnType<typeof loadEnglish>,
  onProgress?: (progress: ParseProgress) => void
): Promise<ProcessResult> => {
  const stats = computeStats(chat, await english, (part) =>
    onProgress?.({ stage: 'Crunching stats', pct: 20 + Math.round(part * 80) })
  )
  onProgress?.({ stage: 'Your replay is ready', pct: 100 })
  const { messages, ...summary } = chat
  return {
    chat: summary,
    stats,
    // The one that is shown is in the stats. The others have no business in a file for the whole chat.
    messages: messages.map((message) =>
      message.before === undefined ? message : { ...message, before: undefined }
    ),
  }
}

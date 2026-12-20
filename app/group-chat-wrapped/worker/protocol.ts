import { NormalizedChat, ParseProgress } from '../parse/types'
import { WrappedStats } from '../stats/types'

export type WorkerRequest = {
  html: string
  fileName: string
}

export type WorkerResponse =
  | { type: 'progress'; progress: ParseProgress }
  | { type: 'done'; chat: NormalizedChat; stats: WrappedStats }
  | { type: 'error'; message: string }

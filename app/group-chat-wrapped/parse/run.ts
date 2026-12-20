import { detectFormat } from './detect'
import { parseImessageHtml } from './imessage-html'
import { NormalizedChat, ParseProgress } from './types'
import { computeStats } from '../stats/engine'
import { WrappedStats } from '../stats/types'
import { WorkerResponse } from '../worker/protocol'

export type ProcessResult = {
  chat: NormalizedChat
  stats: WrappedStats
}

export const processTranscript = (
  html: string,
  fileName: string,
  onProgress?: (progress: ParseProgress) => void
): ProcessResult => {
  const format = detectFormat(fileName, html)
  if (format !== 'imessage-html') {
    throw new Error(
      'This file does not look like an iMessage HTML export. For now, Group Chat Wrapped expects HTML from imessage-exporter.'
    )
  }
  const chat = parseImessageHtml(html, fileName.replace(/\.(html|htm)$/i, ''), onProgress)
  if (!chat.messages.length) throw new Error('No messages were found in that HTML file.')
  onProgress?.({ stage: 'Crunching stats', pct: 90 })
  const stats = computeStats(chat)
  onProgress?.({ stage: 'Wrapped is ready', pct: 100 })
  return { chat, stats }
}

export const processTranscriptInWorker = (
  html: string,
  fileName: string,
  onProgress?: (progress: ParseProgress) => void
) =>
  new Promise<ProcessResult>((resolve, reject) => {
    if (typeof Worker === 'undefined') {
      try {
        resolve(processTranscript(html, fileName, onProgress))
      } catch (error) {
        reject(error)
      }
      return
    }

    const worker = new Worker(new URL('../worker/wrapped.worker.ts', import.meta.url))
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const message = event.data
      if (message.type === 'progress') onProgress?.(message.progress)
      if (message.type === 'done') {
        worker.terminate()
        resolve({ chat: message.chat, stats: message.stats })
      }
      if (message.type === 'error') {
        worker.terminate()
        try {
          resolve(processTranscript(html, fileName, onProgress))
        } catch (error) {
          reject(error instanceof Error ? error : new Error(message.message))
        }
      }
    }
    worker.onerror = () => {
      worker.terminate()
      try {
        resolve(processTranscript(html, fileName, onProgress))
      } catch (error) {
        reject(error)
      }
    }
    worker.onmessageerror = () => {
      worker.terminate()
      try {
        resolve(processTranscript(html, fileName, onProgress))
      } catch (error) {
        reject(error)
      }
    }
    worker.postMessage({ html, fileName })
  })

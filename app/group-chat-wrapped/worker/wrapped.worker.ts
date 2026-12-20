/// <reference lib="webworker" />

import { detectFormat } from '../parse/detect'
import { parseImessageHtml } from '../parse/imessage-html'
import { computeStats } from '../stats/engine'
import { WorkerRequest, WorkerResponse } from './protocol'

const post = (message: WorkerResponse) => {
  self.postMessage(message)
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  try {
    const { html, fileName } = event.data
    post({ type: 'progress', progress: { stage: 'Checking file', pct: 4 } })

    const format = detectFormat(fileName, html)
    if (format !== 'imessage-html') {
      post({
        type: 'error',
        message:
          'This file does not look like an iMessage HTML export. For now, Group Chat Wrapped expects HTML from imessage-exporter.',
      })
      return
    }

    const titleHint = fileName.replace(/\.(html|htm)$/i, '')
    const chat = parseImessageHtml(html, titleHint, (progress) => {
      post({ type: 'progress', progress })
    })

    if (!chat.messages.length) {
      post({
        type: 'error',
        message: 'No messages were found in that HTML file.',
      })
      return
    }

    post({ type: 'progress', progress: { stage: 'Crunching stats', pct: 90 } })
    const stats = computeStats(chat)
    post({ type: 'progress', progress: { stage: 'Wrapped is ready', pct: 100 } })
    post({ type: 'done', chat, stats })
  } catch (error) {
    post({
      type: 'error',
      message: error instanceof Error ? error.message : 'Could not process that transcript.',
    })
  }
}

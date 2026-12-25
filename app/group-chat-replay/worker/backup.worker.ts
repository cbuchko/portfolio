/// <reference lib="webworker" />

import { BackupFiles, Locked, MediaPlace, Opened, openSource } from '../backup/source'
import { WrongPassword } from '../backup/unlock'
import type { ChatChoice } from '../backup/messages'
import type { ProcessResult } from '../parse/process'
import type { ParseProgress } from '../parse/types'

export type BackupRequest =
  | { type: 'open'; files: BackupFiles; password: string | null }
  | { type: 'read'; id: number }
  | { type: 'found'; paths: string[] }

export type BackupResponse =
  | { type: 'opening'; part: number }
  | { type: 'locked'; wrong: boolean }
  | { type: 'chats'; chats: ChatChoice[] }
  | { type: 'progress'; progress: ParseProgress }
  | { type: 'media'; places: MediaPlace[] }
  | { type: 'done'; result: ProcessResult }
  | { type: 'error'; message: string }

let opened: Opened | null = null
let answer: (paths: string[]) => void = () => undefined

const post = (message: BackupResponse) => self.postMessage(message)

const fetchMedia = (places: MediaPlace[]) =>
  new Promise<string[]>((resolve) => {
    answer = resolve
    post({ type: 'media', places })
  })

self.onmessage = async ({ data }: MessageEvent<BackupRequest>) => {
  if (data.type === 'found') {
    answer(data.paths)
    return
  }
  try {
    if (data.type === 'open') {
      opened = await openSource(data.files, data.password, (part) =>
        post({ type: 'opening', part })
      )
      post({ type: 'chats', chats: opened.chats })
    } else if (opened) {
      const result = await opened.read(data.id, fetchMedia, (progress) =>
        post({ type: 'progress', progress })
      )
      post({ type: 'done', result })
    }
  } catch (error) {
    if (error instanceof Locked) post({ type: 'locked', wrong: false })
    else if (error instanceof WrongPassword) post({ type: 'locked', wrong: true })
    else {
      console.error('Could not read the messages', error)
      post({
        type: 'error',
        // Only the ones written for people. The browser's own say nothing to anybody.
        message:
          error instanceof Error && error.constructor === Error
            ? error.message
            : 'Those messages could not be read.',
      })
    }
  }
}

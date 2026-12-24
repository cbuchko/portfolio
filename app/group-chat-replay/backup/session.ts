import { LocalFile, LockedFile } from '../attachments/lockedFile'
import type { LocalAttachmentMap } from '../attachments/localFiles'
import { extensionOf, filenameOf } from '../parse/attachments'
import type { ProcessResult } from '../parse/process'
import { ParseProgress } from '../parse/types'
import type { BackupRequest, BackupResponse } from '../worker/backup.worker'
import { BACKUP, Folder, MAC } from './folder'
import type { ChatChoice } from './messages'
import type { BackupFiles, MediaPlace } from './source'

export type { ChatChoice }

export type ReadChat = { result: ProcessResult; attachments: LocalAttachmentMap }
export type OpenAnswer = { chats: ChatChoice[] } | { locked: true; wrong: boolean }

const FILES_AT_ONCE = 64
const STOPPED = 'Something went wrong while reading those messages. Try again.'

// Files in a backup have no ending to say what they are, and Safari won't play a video without.
const TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  heic: 'image/heic',
  mov: 'video/quicktime',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
}

const filesIn = async ({ kind, file }: Folder): Promise<BackupFiles> => {
  const [messages, changes, contacts, manifest, list] = await Promise.all(
    kind === 'mac'
      ? [file(MAC.messages), file(MAC.changes), null, null, null]
      : [
          file(BACKUP.messages),
          null,
          file(BACKUP.contacts),
          file(BACKUP.manifest),
          file(BACKUP.list),
        ]
  )
  if (!messages) throw new Error('The messages in that folder could not be opened.')
  return { kind, messages, changes, contacts, manifest, list }
}

/*
 * One folder of messages, open for as long as somebody is choosing from it. A worker does the
 * reading. It can't look in a dropped folder itself, so it asks for the photos it wants.
 */
export const startSession = (folder: Folder) => {
  const worker = new Worker(new URL('../worker/backup.worker.ts', import.meta.url))
  let handle: (message: BackupResponse) => void = () => undefined
  let fail: (error: Error) => void = () => undefined
  const send = (message: BackupRequest) => worker.postMessage(message)
  worker.onmessage = ({ data }: MessageEvent<BackupResponse>) => {
    if (data.type === 'error') fail(new Error(data.message))
    else handle(data)
  }
  worker.onerror = () => fail(new Error(STOPPED))

  const ask = <Answer>(
    request: BackupRequest,
    listen: (message: BackupResponse, resolve: (answer: Answer) => void) => void
  ) =>
    new Promise<Answer>((resolve, reject) => {
      fail = reject
      handle = (message) => listen(message, resolve)
      send(request)
    })

  const collect = async (places: MediaPlace[]) => {
    const attachments: LocalAttachmentMap = new Map()
    let next = 0
    const run = async () => {
      while (next < places.length) {
        const { path, at, key } = places[next]
        next += 1
        const file = await folder.file(at)
        if (!file?.size) continue
        const name = filenameOf(path)
        const type = TYPES[extensionOf(path)] ?? ''
        const { lastModified } = file
        const local: LocalFile = key
          ? new LockedFile(name, type, file, key)
          : new File([file], name, { type, lastModified })
        attachments.set(path.toLowerCase(), local)
      }
    }
    await Promise.all(Array.from({ length: FILES_AT_ONCE }, run))
    return attachments
  }

  return {
    open: async (password: string | null, onPart: (part: number) => void) => {
      const files = await filesIn(folder)
      return ask<OpenAnswer>({ type: 'open', files, password }, (message, resolve) => {
        if (message.type === 'opening') onPart(message.part)
        if (message.type === 'locked') resolve({ locked: true, wrong: message.wrong })
        if (message.type === 'chats') resolve({ chats: message.chats })
      })
    },
    read: (id: number, onProgress: (progress: ParseProgress) => void) => {
      let attachments: LocalAttachmentMap = new Map()
      return ask<ReadChat>({ type: 'read', id }, (message, resolve) => {
        if (message.type === 'progress') onProgress(message.progress)
        if (message.type === 'media') {
          void collect(message.places).then((found) => {
            attachments = found
            const paths = message.places.map(({ path }) => path)
            send({ type: 'found', paths: paths.filter((path) => found.has(path.toLowerCase())) })
          })
        }
        if (message.type === 'done') resolve({ result: message.result, attachments })
      })
    },
    close: () => worker.terminate(),
  }
}

export type Session = ReturnType<typeof startSession>

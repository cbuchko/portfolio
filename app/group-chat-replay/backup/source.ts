import { loadEnglish } from '../stats/slang/load'
import { countChat, ProcessResult } from '../parse/process'
import { ParseProgress } from '../parse/types'
import { Bytes, Readable, readBytes } from './bytes'
import { Contacts, readContacts } from './contacts'
import { BACKUP, Folder } from './folder'
import { ChatChoice, openMessages, StoredMedia, withoutMissing } from './messages'
import { field, readPlist } from './plist'
import { Database, openDatabase } from './sqlite'
import { keyFrom, Keys, noteIn, openKeys, unlocked, unlockWhole } from './unlock'

export type BackupFiles = {
  kind: Folder['kind']
  messages: File
  changes: File | null
  contacts: File | null
  manifest: File | null
  list: File | null
}

// Where a photo is in the folder, and the key to it if it has one.
export type MediaPlace = { path: string; at: string; key?: CryptoKey }

export type Opened = {
  chats: ChatChoice[]
  read: (
    id: number,
    fetchMedia: (places: MediaPlace[]) => Promise<string[]>,
    onProgress: (progress: ParseProgress) => void
  ) => Promise<ProcessResult>
}

export class Locked extends Error {}

const hash = async (value: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(value)))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')

const idOf = (at: string) => at.slice(at.indexOf('/') + 1)

// Notes on each locked file, by the name it has in the backup.
const notesFor = (list: Database, wanted: Set<string>) => {
  const notes = new Map<string, Bytes>()
  list.each('Files', ['fileID', 'file'], ([id, record]) => {
    if (typeof id !== 'string' || !wanted.has(id) || !(record instanceof Uint8Array)) return
    const note = noteIn(record as Bytes)
    if (note) notes.set(id, note)
  })
  return notes
}

const placeInBackup = async (storedAt: string) => {
  const inside = storedAt.replace(/^.*?(?=Library\/SMS\/)/, '')
  const id = await hash(`MediaDomain-${inside}`)
  return `${id.slice(0, 2)}/${id}`
}

const placeOnMac = (storedAt: string) => storedAt.replace(/^.*?Library\/Messages\//, '')

export const openSource = async (
  files: BackupFiles,
  password: string | null,
  onPart: (part: number) => void
): Promise<Opened> => {
  let keys: Keys | null = null
  let list: Database | null = null
  const manifest = files.manifest && readPlist(await readBytes(files.manifest))
  if (manifest && field(manifest, 'IsEncrypted') === true) {
    if (!password) throw new Locked()
    const bag = field(manifest, 'BackupKeyBag')
    const note = field(manifest, 'ManifestKey')
    if (!(bag instanceof Uint8Array) || !(note instanceof Uint8Array) || !files.list) {
      throw new Error('This backup is missing a part. Make a new one and try again.')
    }
    keys = await openKeys(bag, password)
    const key = await keyFrom(note, keys)
    if (!key) throw new Error('This backup is locked in a way this site can’t open.')
    list = await openDatabase(new Blob([await unlockWhole(files.list, key)]))
  }
  onPart(0.15)

  const notes = list
    ? notesFor(list, new Set([idOf(BACKUP.messages), idOf(BACKUP.contacts)]))
    : new Map<string, Bytes>()
  const open = async (file: File, at: string): Promise<Readable> => {
    const note = notes.get(idOf(at))
    const key = keys && note && (await keyFrom(note, keys))
    return key ? unlocked(file, key) : file
  }

  let contacts: Contacts = new Map()
  if (files.contacts) {
    try {
      contacts = readContacts(await openDatabase(await open(files.contacts, BACKUP.contacts)))
    } catch (error) {
      // Everyone is a phone number then, and gets a name on the next page.
      console.warn('Could not read the contacts', error)
    }
  }
  const db = await openDatabase(
    await open(files.messages, BACKUP.messages),
    files.changes,
    (part) => onPart(0.15 + part * 0.7)
  )
  const { chats, read } = openMessages(db, contacts)
  onPart(1)

  const locate = async (media: StoredMedia[]): Promise<MediaPlace[]> => {
    if (files.kind === 'mac') {
      return media.map(({ path, storedAt }) => ({ path, at: placeOnMac(storedAt) }))
    }
    const places = await Promise.all(
      media.map(async ({ path, storedAt }) => ({ path, at: await placeInBackup(storedAt) }))
    )
    if (!keys || !list) return places
    const opener = keys
    const found = notesFor(list, new Set(places.map(({ at }) => idOf(at))))
    const located = await Promise.all(
      places.map(async (place): Promise<MediaPlace | null> => {
        const note = found.get(idOf(place.at))
        const key = note && (await keyFrom(note, opener).catch(() => null))
        return key ? { ...place, key } : null
      })
    )
    return located.flatMap((place) => place ?? [])
  }

  return {
    chats,
    read: async (id, fetchMedia, onProgress) => {
      const english = loadEnglish()
      onProgress({ stage: 'Reading messages', pct: 2 })
      const { chat, media } = read(id)
      onProgress({ stage: 'Finding photos', pct: 10 })
      const found = new Set(await fetchMedia(await locate(media)))
      const missing = new Set(media.map(({ path }) => path).filter((path) => !found.has(path)))
      onProgress({ stage: 'Crunching stats', pct: 20 })
      return countChat(missing.size ? withoutMissing(chat, missing) : chat, english, onProgress)
    },
  }
}

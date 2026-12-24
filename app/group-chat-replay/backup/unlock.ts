import { Bytes, Readable, readBytes, toText } from './bytes'
import { openArchive } from './plist'

/*
 * An iPhone backup with a password. The password opens a set of keys, one for each kind of file,
 * and those open a key that every file has of its own.
 */

const BLOCK = 16

export class WrongPassword extends Error {}

export type Keys = Map<number, Bytes>

const unwrap = async (wrapped: Bytes, key: Bytes): Promise<Bytes> => {
  const opener = await crypto.subtle.importKey('raw', key, 'AES-KW', false, ['unwrapKey'])
  const opened = await crypto.subtle.unwrapKey('raw', wrapped, opener, 'AES-KW', 'AES-CBC', true, [
    'decrypt',
  ])
  return new Uint8Array(await crypto.subtle.exportKey('raw', opened))
}

const stretch = async (from: Bytes, hash: string, salt: Bytes, iterations: number) => {
  const base = await crypto.subtle.importKey('raw', from, 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'PBKDF2', hash, salt, iterations }, base, 256)
  )
}

export const openKeys = async (bag: Bytes, password: string): Promise<Keys> => {
  const view = new DataView(bag.buffer, bag.byteOffset, bag.byteLength)
  type Entry = { data: Bytes; number: number }
  const top = new Map<string, Entry>()
  const kinds: Array<Map<string, Entry>> = []
  for (let at = 0; at + 8 <= bag.length; ) {
    const name = toText(bag.subarray(at, at + 4))
    const length = view.getUint32(at + 4)
    const entry = {
      data: bag.slice(at + 8, at + 8 + length),
      number: length === 4 ? view.getUint32(at + 8) : 0,
    }
    at += 8 + length
    // The first name is the bag's own. Each one after that starts another key.
    if (name === 'UUID' && top.has('UUID')) kinds.push(new Map())
    ;(kinds[kinds.length - 1] ?? top).set(name, entry)
  }
  const [salt, rounds] = [top.get('SALT'), top.get('ITER')]
  if (!salt || !rounds) throw new Error('This backup is locked in a way this site can’t open.')
  let secret: Bytes = new Uint8Array(new TextEncoder().encode(password))
  const [longSalt, longRounds] = [top.get('DPSL'), top.get('DPIC')]
  if (longSalt && longRounds) {
    secret = await stretch(secret, 'SHA-256', longSalt.data, longRounds.number)
  }
  secret = await stretch(secret, 'SHA-1', salt.data, rounds.number)

  const keys: Keys = new Map()
  try {
    for (const kind of kinds) {
      const wrapped = kind.get('WPKY')
      const number = kind.get('CLAS')?.number
      const usesPassword = (kind.get('WRAP')?.number ?? 0) & 2
      if (wrapped && number !== undefined && usesPassword) {
        keys.set(number, await unwrap(wrapped.data, secret))
      }
    }
  } catch {
    throw new WrongPassword()
  }
  return keys
}

// A file's own key, from a note that says which kind of key opens it.
export const keyFrom = async (note: Bytes, keys: Keys) => {
  const kind = keys.get(new DataView(note.buffer, note.byteOffset, 4).getUint32(0, true))
  if (!kind) return null
  const raw = await unwrap(note.slice(4), kind)
  return crypto.subtle.importKey('raw', raw, 'AES-CBC', false, ['encrypt', 'decrypt'])
}

export const noteIn = (record: Bytes) => {
  const open = openArchive(record)
  const note = open('EncryptionKey', 'NS.data') ?? open('EncryptionKey')
  return note instanceof Uint8Array ? note : null
}

// Unlocks only the part that is read. What comes after the end of the real file comes along too.
export const unlocked = (file: Readable, key: CryptoKey): Readable => {
  const open = async (from: number, to: number) => {
    const start = Math.floor(from / BLOCK) * BLOCK
    const end = Math.min(Math.ceil(to / BLOCK) * BLOCK, file.size - (file.size % BLOCK))
    if (end <= start) return new ArrayBuffer(0)
    const iv = start ? await readBytes(file, start - BLOCK, start) : new Uint8Array(BLOCK)
    const locked = await readBytes(file, start, end)
    // Browsers insist on a proper ending, which a part of a file doesn't have, so one is added.
    const ending = await crypto.subtle.encrypt(
      { name: 'AES-CBC', iv: locked.slice(-BLOCK) },
      key,
      new Uint8Array(0)
    )
    const whole = new Uint8Array(locked.length + BLOCK)
    whole.set(locked)
    whole.set(new Uint8Array(ending), locked.length)
    const plain = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, whole)
    return plain.slice(from - start, Math.min(to, end) - start)
  }
  return { size: file.size, slice: (from, to) => ({ arrayBuffer: () => open(from, to) }) }
}

export const unlockWhole = async (file: Readable, key: CryptoKey): Promise<Bytes> => {
  const plain = await readBytes(unlocked(file, key))
  const extra = plain[plain.length - 1]
  return extra > 0 && extra <= BLOCK ? plain.subarray(0, plain.length - extra) : plain
}

export const keyedFile = (file: Readable, key: CryptoKey) => ({
  part: unlocked(file, key),
  whole: () => unlockWhole(file, key),
})

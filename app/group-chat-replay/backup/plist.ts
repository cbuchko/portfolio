import { Bytes, toText } from './bytes'

// Apple's binary property lists: a tree of values, some of them pointing at others by number.
export type Plist =
  | string
  | number
  | boolean
  | null
  | Bytes
  | Pointer
  | Plist[]
  | { [key: string]: Plist }

export class Pointer {
  constructor(readonly to: number) {}
}

const TRAILER = 32

export const readPlist = (data: Bytes): Plist => {
  if (toText(data.subarray(0, 6)) !== 'bplist') throw new Error('That isn’t a property list.')
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const number = (at: number, length: number) => {
    let value = 0
    for (let index = 0; index < length; index += 1) value = value * 256 + data[at + index]
    return value
  }
  const end = data.length - TRAILER
  const offsetSize = data[end + 6]
  const pointerSize = data[end + 7]
  const table = number(end + 24, 8)

  const read = (index: number, depth: number): Plist => {
    if (depth > 60) return null
    let at = number(table + index * offsetSize, offsetSize)
    const kind = data[at] >> 4
    let count = data[at] & 15
    at += 1
    if (kind === 0) return count === 9 ? true : count === 8 ? false : null
    if (kind === 1) return number(at, 1 << count)
    if (kind === 2 || kind === 3) {
      return count === 2 ? view.getFloat32(at) : count === 3 ? view.getFloat64(at) : null
    }
    if (kind === 8) return new Pointer(number(at, count + 1))
    if (count === 15) {
      const length = 1 << (data[at] & 15)
      count = number(at + 1, length)
      at += 1 + length
    }
    if (kind === 4) return data.slice(at, at + count)
    if (kind === 5) return toText(data.subarray(at, at + count))
    if (kind === 6) {
      let text = ''
      for (let letter = 0; letter < count; letter += 1) {
        text += String.fromCharCode(view.getUint16(at + letter * 2))
      }
      return text
    }
    const item = (place: number) => read(number(at + place * pointerSize, pointerSize), depth + 1)
    if (kind === 13) {
      return Object.fromEntries(
        Array.from({ length: count }, (_, place) => [String(item(place)), item(count + place)])
      )
    }
    return Array.from({ length: count }, (_, place) => item(place))
  }
  return read(number(end + 16, 8), 0)
}

const isDictionary = (value: Plist | undefined): value is { [key: string]: Plist } =>
  Boolean(value) &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  !(value instanceof Uint8Array) &&
  !(value instanceof Pointer)

// Follows a trail of names through a saved object, which keeps everything in one flat list.
export const openArchive = (data: Bytes) => {
  const archive = readPlist(data)
  const objects = isDictionary(archive) && Array.isArray(archive.$objects) ? archive.$objects : []
  const top = isDictionary(archive) && isDictionary(archive.$top) ? archive.$top : {}
  const settle = (value: Plist | undefined): Plist | undefined =>
    value instanceof Pointer ? objects[value.to] : value
  return (...trail: Array<string | number>): Plist | undefined => {
    let here = settle(top.root ?? Object.values(top)[0])
    for (const step of trail) {
      if (isDictionary(here) && Array.isArray(here['NS.objects']) && typeof step === 'number') {
        here = settle(here['NS.objects'][step])
      } else here = isDictionary(here) ? settle(here[step]) : undefined
    }
    return here
  }
}

export const field = (value: Plist, name: string) => (isDictionary(value) ? value[name] : undefined)

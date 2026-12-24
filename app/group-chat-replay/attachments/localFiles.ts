import { shrinkGif } from '../share/shrinkGif'
import {
  attachmentLookupKeys,
  isDisplayablePhoto,
  isHeicPhoto,
  normalizeAttachmentPath,
} from '../parse/attachments'
import { convertHeicForDisplay } from './heicPool'
import { isLightDevice } from './lightDevice'
import { LocalFile, openFile } from './lockedFile'
import { hurryPhoto, preparePhoto, warmPhotoPool } from './photoPool'

export type LocalAttachmentMap = Map<string, LocalFile>

type LoadSignal = { cancelled: boolean }

const displayCache = new Map<string, Promise<Blob>>()
const DISPLAY_QUALITY = 0.78
const loadPool = () => (isLightDevice() ? 4 : 12)
const displayEdge = () => (isLightDevice() ? 1000 : 1400)

export { warmPhotoPool }

export const filesFromList = (files: FileList | File[]) => {
  const map: LocalAttachmentMap = new Map()
  ;[...files].forEach((file) => {
    const relative =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name
    attachmentLookupKeys(relative).forEach((key) => {
      if (!map.has(key)) map.set(key, file)
    })
    attachmentLookupKeys(file.name).forEach((key) => {
      if (!map.has(key)) map.set(key, file)
    })
  })
  return map
}

export const findLocalFile = (map: LocalAttachmentMap, path: string) => {
  for (const key of attachmentLookupKeys(path)) {
    const file = map.get(key)
    if (file) return file
  }
  const normalized = normalizeAttachmentPath(path)
  for (const [key, file] of map.entries()) {
    if (key.endsWith(normalized) || normalized.endsWith(key)) return file
  }
  return undefined
}

const cacheKeyFor = (file: LocalFile) => `${file.name}:${file.size}:${file.lastModified}`

const convertHeicInSoftware = async (file: File) => {
  try {
    return await convertHeicForDisplay(file, displayEdge(), DISPLAY_QUALITY)
  } catch (error) {
    console.error('HEIC worker conversion failed, using fallback', error)
    const { heicTo } = await import('heic-to')
    const jpeg = await heicTo({ blob: file, type: 'image/jpeg', quality: 0.74 })
    return preparePhoto(jpeg, false, displayEdge(), DISPLAY_QUALITY).catch(() => jpeg)
  }
}

const makeDisplay = (local: LocalFile, heic: boolean): Promise<Blob> =>
  openFile(local).then((file) =>
    preparePhoto(file, heic, displayEdge(), DISPLAY_QUALITY).catch(() =>
      heic ? convertHeicInSoftware(file) : file
    )
  )

const isGif = (file: { name: string; type: string }, path: string) =>
  /\.gif$/i.test(path) || /\.gif$/i.test(file.name) || file.type === 'image/gif'

// Photos in a replay are JPEGs already, whatever they are called.
const isHeic = (file: { name: string; type: string }, path: string) =>
  file.type !== 'image/jpeg' && (isHeicPhoto(path) || isHeicPhoto(file.name))

const displayOf = (file: LocalFile, path: string) => {
  const key = cacheKeyFor(file)
  const made = displayCache.get(key)
  if (made) return made
  const display = makeDisplay(file, isHeic(file, path))
  displayCache.set(key, display)
  display.catch(() => displayCache.delete(key))
  return display
}

export const objectUrlForPhoto = async (map: LocalAttachmentMap, path: string) => {
  const file = findLocalFile(map, path)
  if (!file) return null
  if (!isDisplayablePhoto(path) && !isDisplayablePhoto(file.name)) return null
  if (isGif(file, path)) return openFile(file).then(URL.createObjectURL, () => null)

  try {
    return URL.createObjectURL(await displayOf(file, path))
  } catch (error) {
    console.error('Could not convert HEIC photo', path, error)
    return null
  }
}

const RECAP_EDGE = 1000
const RECAP_QUALITY = 0.7
// For photos that only show inside a conversation, where they are never big.
const THREAD_EDGE = 600
const THREAD_QUALITY = 0.5

// As good as it looks on the page.
export const photoToKeep = async (local: LocalFile, path: string): Promise<Blob> => {
  if (!isGif(local, path)) return displayOf(local, path)
  const file = await openFile(local)
  return file.slice(0, file.size, 'image/gif')
}

// A smaller copy to send along with a recap. One already made for the page is quicker to start from.
export const photoForRecap = async (
  local: LocalFile,
  path: string,
  inThread = false
): Promise<Blob> => {
  const edge = inThread ? THREAD_EDGE : RECAP_EDGE
  const quality = inThread ? THREAD_QUALITY : RECAP_QUALITY
  const shown = await displayCache.get(cacheKeyFor(local))?.catch(() => undefined)
  if (shown) return preparePhoto(shown, false, edge, quality).catch(() => shown)
  const file = await openFile(local)
  if (isGif(file, path)) {
    return shrinkGif(file).catch((error) => {
      console.warn('Sending a GIF at full size', error)
      return file.slice(0, file.size, 'image/gif')
    })
  }
  const heic = isHeic(file, path)
  return preparePhoto(file, heic, edge, quality).catch(() =>
    heic ? convertHeicForDisplay(file, edge, quality) : file
  )
}

const runPool = async <T>(items: T[], limit: number, worker: (item: T) => Promise<void>) => {
  let index = 0
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index]
      index += 1
      await worker(current)
    }
  })
  await Promise.all(runners)
}

// For a thread someone is waiting on: goes ahead of the background, and hands over each photo as
// soon as it is ready to draw.
export const loadPhotosNow = async (
  map: LocalAttachmentMap,
  paths: string[],
  signal: LoadSignal,
  created: string[],
  onPhoto: (path: string, url: string) => void
) => {
  const wanted = [...new Set(paths)]
  const loading = wanted.map(async (path) => {
    const url = await objectUrlForPhoto(map, path)
    if (!url) return
    if (signal.cancelled) {
      URL.revokeObjectURL(url)
      return
    }
    created.push(url)
    const image = new Image()
    image.src = url
    await image.decode().catch(() => undefined)
    if (!signal.cancelled) onPhoto(path, url)
  })
  // Last one first, so the thread's own order is the order they end up in.
  ;[...wanted].reverse().forEach((path) => {
    const file = findLocalFile(map, path)
    if (file) void openFile(file).then(hurryPhoto, () => undefined)
  })
  await Promise.all(loading)
}

// Fills in `urls` as photos load. The caller decides when to redraw the page with them.
export const loadPhotoUrls = async (
  map: LocalAttachmentMap,
  paths: string[],
  signal: LoadSignal,
  created: string[],
  onLoaded?: () => void,
  urls: Record<string, string> = {}
) => {
  await runPool([...new Set(paths)], loadPool(), async (path) => {
    if (signal.cancelled) return
    const url = await objectUrlForPhoto(map, path)
    if (url && signal.cancelled) URL.revokeObjectURL(url)
    else if (url) {
      created.push(url)
      urls[path] = url
    }
    onLoaded?.()
  })
  return urls
}

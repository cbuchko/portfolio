import {
  attachmentLookupKeys,
  isDisplayablePhoto,
  isHeicPhoto,
  normalizeAttachmentPath,
} from '../parse/attachments'
import { convertHeicForDisplay, warmHeicPool } from './heicPool'

export type LocalAttachmentMap = Map<string, File>

type LoadSignal = { cancelled: boolean }

const displayCache = new Map<string, Blob>()
const HEIC_POOL = 6
const NATIVE_POOL = 12
const DISPLAY_EDGE = 1400
const DISPLAY_QUALITY = 0.78

export { warmHeicPool }

export const filesFromList = (files: FileList | File[]) => {
  const map: LocalAttachmentMap = new Map()
  ;[...files].forEach((file) => {
    const relative = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name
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

const cacheKeyFor = (file: File) => `${file.name}:${file.size}:${file.lastModified}`

const readImageSize = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.slice(0, 256 * 1024).arrayBuffer())
  if (bytes.length < 24) return null

  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    return { width: view.getUint32(16), height: view.getUint32(20) }
  }

  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return { width: bytes[6] | (bytes[7] << 8), height: bytes[8] | (bytes[9] << 8) }
  }

  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2
    while (offset < bytes.length - 8) {
      if (bytes[offset] !== 0xff) break
      const marker = bytes[offset + 1]
      const size = (bytes[offset + 2] << 8) | bytes[offset + 3]
      if (marker >= 0xc0 && marker <= 0xc3) {
        return {
          height: (bytes[offset + 5] << 8) | bytes[offset + 6],
          width: (bytes[offset + 7] << 8) | bytes[offset + 8],
        }
      }
      if (size < 2) break
      offset += 2 + size
    }
  }

  return null
}

const encodeBitmap = async (bitmap: ImageBitmap, maxEdge: number) => {
  const edge = Math.max(bitmap.width, bitmap.height)
  const scale = edge > maxEdge ? maxEdge / edge : 1
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) {
    bitmap.close()
    return null
  }
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob((next) => resolve(next), 'image/jpeg', DISPLAY_QUALITY)
  )
}

const downscaleForDisplay = async (blob: Blob, maxEdge = DISPLAY_EDGE) => {
  const size = await readImageSize(blob)
  if (size && Math.max(size.width, size.height) <= maxEdge) return blob
  if (typeof createImageBitmap !== 'function') return blob
  try {
    if (size) {
      const edge = Math.max(size.width, size.height)
      const scale = maxEdge / edge
      const bitmap = await createImageBitmap(blob, {
        resizeWidth: Math.max(1, Math.round(size.width * scale)),
        resizeHeight: Math.max(1, Math.round(size.height * scale)),
        resizeQuality: 'medium',
      })
      return (await encodeBitmap(bitmap, maxEdge)) ?? blob
    }
    const bitmap = await createImageBitmap(blob)
    if (Math.max(bitmap.width, bitmap.height) <= maxEdge) {
      bitmap.close()
      return blob
    }
    return (await encodeBitmap(bitmap, maxEdge)) ?? blob
  } catch {
    return blob
  }
}

const convertHeicToJpeg = async (file: File) => {
  const key = cacheKeyFor(file)
  const cached = displayCache.get(key)
  if (cached) return cached
  try {
    const jpeg = await convertHeicForDisplay(file, DISPLAY_EDGE, DISPLAY_QUALITY)
    displayCache.set(key, jpeg)
    return jpeg
  } catch (error) {
    const { heicTo } = await import('heic-to')
    const jpeg = await heicTo({
      blob: file,
      type: 'image/jpeg',
      quality: 0.74,
    })
    const display = await downscaleForDisplay(jpeg)
    displayCache.set(key, display)
    console.error('HEIC worker conversion failed, used fallback', error)
    return display
  }
}

export const objectUrlForPhoto = async (map: LocalAttachmentMap, path: string) => {
  const file = findLocalFile(map, path)
  if (!file) return null
  if (!isDisplayablePhoto(path) && !isDisplayablePhoto(file.name)) return null

  if (isHeicPhoto(path) || isHeicPhoto(file.name)) {
    try {
      const jpeg = await convertHeicToJpeg(file)
      return URL.createObjectURL(jpeg)
    } catch (error) {
      console.error('Could not convert HEIC photo', path, error)
      return null
    }
  }

  if (/\.gif$/i.test(path) || /\.gif$/i.test(file.name) || file.type === 'image/gif') {
    return URL.createObjectURL(file)
  }

  const key = cacheKeyFor(file)
  const cached = displayCache.get(key)
  if (cached) return URL.createObjectURL(cached)

  const display = await downscaleForDisplay(file)
  displayCache.set(key, display)
  return URL.createObjectURL(display)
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

export const loadPhotoUrls = async (
  map: LocalAttachmentMap,
  paths: string[],
  onUpdate: (urls: Record<string, string>) => void,
  signal: LoadSignal,
  created: string[],
  onProgress?: (loaded: number, total: number) => void
) => {
  warmHeicPool()
  const urls: Record<string, string> = {}
  const uniquePaths = [...new Set(paths)]
  const total = uniquePaths.length
  let loaded = 0
  let frame = 0
  const report = () => {
    if (!onProgress || frame) return
    frame = window.requestAnimationFrame(() => {
      frame = 0
      onProgress(loaded, total)
    })
  }
  const tick = () => {
    loaded += 1
    report()
  }

  const nativePaths: string[] = []
  const heicPaths: string[] = []
  uniquePaths.forEach((path) => {
    const file = findLocalFile(map, path)
    if (!file) return
    if (isHeicPhoto(path) || isHeicPhoto(file.name)) heicPaths.push(path)
    else nativePaths.push(path)
  })

  const missing = uniquePaths.length - nativePaths.length - heicPaths.length
  loaded += missing
  if (missing) onProgress?.(loaded, total)

  let updateFrame = 0
  const publish = () => {
    if (!signal.cancelled) onUpdate({ ...urls })
  }
  const schedulePublish = () => {
    if (signal.cancelled || updateFrame) return
    updateFrame = window.requestAnimationFrame(() => {
      updateFrame = 0
      publish()
    })
  }

  const loadPath = async (path: string) => {
    if (signal.cancelled) return
    const url = await objectUrlForPhoto(map, path)
    if (url && !signal.cancelled) {
      created.push(url)
      urls[path] = url
      schedulePublish()
    } else if (url) {
      URL.revokeObjectURL(url)
    }
    tick()
  }

  await Promise.all([
    runPool(nativePaths, NATIVE_POOL, loadPath),
    runPool(heicPaths, Math.max(HEIC_POOL, 2), loadPath),
  ])

  if (frame) window.cancelAnimationFrame(frame)
  if (updateFrame) window.cancelAnimationFrame(updateFrame)
  if (!signal.cancelled) {
    onProgress?.(loaded, total)
    publish()
  }
  return urls
}

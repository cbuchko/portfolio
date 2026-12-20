import {
  attachmentLookupKeys,
  isDisplayablePhoto,
  isHeicPhoto,
  normalizeAttachmentPath,
} from '../parse/attachments'

export type LocalAttachmentMap = Map<string, File>

type LoadSignal = { cancelled: boolean }

const convertedCache = new Map<string, Blob>()
const HEIC_POOL = 10
const NATIVE_POOL = 12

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

const convertHeicToJpeg = async (file: File) => {
  const key = cacheKeyFor(file)
  const cached = convertedCache.get(key)
  if (cached) return cached
  const { heicTo } = await import('heic-to')
  const jpeg = await heicTo({
    blob: file,
    type: 'image/jpeg',
    quality: 0.74,
  })
  convertedCache.set(key, jpeg)
  return jpeg
}

const downscaleForDisplay = async (blob: Blob, maxEdge = 1400) => {
  if (typeof createImageBitmap !== 'function') return blob
  try {
    const bitmap = await createImageBitmap(blob)
    const edge = Math.max(bitmap.width, bitmap.height)
    if (edge <= maxEdge) {
      bitmap.close()
      return blob
    }
    const scale = maxEdge / edge
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) {
      bitmap.close()
      return blob
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const resized = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((next) => resolve(next), 'image/jpeg', 0.78)
    )
    return resized ?? blob
  } catch {
    return blob
  }
}

export const objectUrlForPhoto = async (map: LocalAttachmentMap, path: string) => {
  const file = findLocalFile(map, path)
  if (!file) return null
  if (!isDisplayablePhoto(path) && !isDisplayablePhoto(file.name)) return null

  if (isHeicPhoto(path) || isHeicPhoto(file.name)) {
    try {
      const jpeg = await convertHeicToJpeg(file)
      const display = await downscaleForDisplay(jpeg)
      return URL.createObjectURL(display)
    } catch (error) {
      console.error('Could not convert HEIC photo', path, error)
      return null
    }
  }

  if (/\.gif$/i.test(path) || /\.gif$/i.test(file.name) || file.type === 'image/gif') {
    return URL.createObjectURL(file)
  }

  const display = await downscaleForDisplay(file)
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
  const urls: Record<string, string> = {}
  const uniquePaths = [...new Set(paths)]
  const total = uniquePaths.length
  let loaded = 0
  const tick = () => {
    loaded += 1
    onProgress?.(loaded, total)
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

  const loadPath = async (path: string) => {
    if (signal.cancelled) return
    const url = await objectUrlForPhoto(map, path)
    if (url && !signal.cancelled) {
      created.push(url)
      urls[path] = url
    } else if (url) {
      URL.revokeObjectURL(url)
    }
    tick()
  }

  await Promise.all([
    runPool(nativePaths, NATIVE_POOL, loadPath),
    runPool(heicPaths, HEIC_POOL, loadPath),
  ])

  if (!signal.cancelled) onUpdate({ ...urls })
  return urls
}

import { findLocalFile, LocalAttachmentMap } from './localFiles'
import { openFile } from './lockedFile'

type VideoRecord = {
  thumbUrl?: string
  videoUrl?: string
  thumbFailed?: boolean
  videoFailed?: boolean
}

const records = new Map<string, VideoRecord>()
const created: string[] = []
const thumbWaiters = new Map<string, Promise<string | null>>()
const videoWaiters = new Map<string, Promise<string | null>>()
let activeThumbs = 0
const thumbQueue: Array<() => void> = []
const THUMB_LIMIT = 2

const track = (url: string) => {
  created.push(url)
  return url
}

const pumpThumbs = () => {
  while (activeThumbs < THUMB_LIMIT && thumbQueue.length) {
    const next = thumbQueue.shift()
    next?.()
  }
}

const withThumbSlot = <T>(work: () => Promise<T>, first?: boolean) =>
  new Promise<T>((resolve, reject) => {
    const run = () => {
      activeThumbs += 1
      work()
        .then(resolve, reject)
        .finally(() => {
          activeThumbs -= 1
          pumpThumbs()
        })
    }
    if (activeThumbs < THUMB_LIMIT) run()
    else if (first) thumbQueue.unshift(run)
    else thumbQueue.push(run)
  })

const waitFor = (video: HTMLVideoElement, event: string, timeoutMs: number) =>
  new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup()
      reject(new Error(`Video ${event} timed out`))
    }, timeoutMs)
    const onOk = () => {
      cleanup()
      resolve()
    }
    const onErr = () => {
      cleanup()
      reject(new Error('Video failed to load'))
    }
    const cleanup = () => {
      window.clearTimeout(timer)
      video.removeEventListener(event, onOk)
      video.removeEventListener('error', onErr)
    }
    video.addEventListener(event, onOk, { once: true })
    video.addEventListener('error', onErr, { once: true })
  })

const captureThumbnail = async (file: File) => {
  const source = URL.createObjectURL(file)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  video.setAttribute('playsinline', '')
  video.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none'
  document.body.appendChild(video)
  video.src = source
  try {
    await waitFor(video, 'loadeddata', 10000)
    const duration = Number.isFinite(video.duration) ? video.duration : 1
    const stamp = Math.min(0.4, Math.max(0.05, duration * 0.08))
    if (Math.abs(video.currentTime - stamp) > 0.01) {
      try {
        video.currentTime = stamp
        await waitFor(video, 'seeked', 4000)
      } catch {
        // Keep the first decoded frame if this file cannot seek.
      }
    }
    if (!video.videoWidth || !video.videoHeight) return null
    const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale))
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) return null
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.78))
    return blob ? track(URL.createObjectURL(blob)) : null
  } finally {
    video.removeAttribute('src')
    video.load()
    video.remove()
    URL.revokeObjectURL(source)
  }
}

export const resetVideoMedia = () => {
  created.forEach((url) => URL.revokeObjectURL(url))
  created.length = 0
  records.clear()
  thumbWaiters.clear()
  videoWaiters.clear()
}

export const peekVideoMedia = (path: string) => records.get(path)

// `first` goes ahead of the videos nobody is waiting on.
export const loadVideoThumb = (map: LocalAttachmentMap, path: string, first?: boolean) => {
  const existing = records.get(path)
  if (existing?.thumbUrl) return Promise.resolve(existing.thumbUrl)
  if (existing?.thumbFailed) return Promise.resolve(null)
  const pending = thumbWaiters.get(path)
  if (pending) return pending
  const task = withThumbSlot(async () => {
    const file = findLocalFile(map, path)
    if (!file) {
      records.set(path, { ...records.get(path), thumbFailed: true })
      return null
    }
    try {
      const thumbUrl = await captureThumbnail(await openFile(file))
      records.set(path, { ...records.get(path), thumbUrl: thumbUrl ?? undefined, thumbFailed: !thumbUrl })
      return thumbUrl
    } catch (error) {
      console.error('Could not make video thumbnail', path, error)
      records.set(path, { ...records.get(path), thumbFailed: true })
      return null
    }
  }, first).finally(() => thumbWaiters.delete(path))
  thumbWaiters.set(path, task)
  return task
}

export const loadVideoUrl = (map: LocalAttachmentMap, path: string) => {
  const existing = records.get(path)
  if (existing?.videoUrl) return Promise.resolve(existing.videoUrl)
  if (existing?.videoFailed) return Promise.resolve(null)
  const pending = videoWaiters.get(path)
  if (pending) return pending
  const task = Promise.resolve().then(async () => {
    const file = findLocalFile(map, path)
    if (!file) {
      records.set(path, { ...records.get(path), videoFailed: true })
      return null
    }
    const opened = await openFile(file).catch(() => null)
    if (!opened) {
      records.set(path, { ...records.get(path), videoFailed: true })
      return null
    }
    const videoUrl = track(URL.createObjectURL(opened))
    records.set(path, { ...records.get(path), videoUrl })
    return videoUrl
  }).finally(() => videoWaiters.delete(path))
  videoWaiters.set(path, task)
  return task
}

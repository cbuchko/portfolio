import { AttachmentKind, ChatAttachment } from './types'

const PHOTO_EXT = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif', 'heics', 'bmp', 'tif', 'tiff'])
const VIDEO_EXT = new Set(['mov', 'mp4', 'm4v', 'webm', 'avi'])
const AUDIO_EXT = new Set(['caf', 'm4a', 'mp3', 'aac', 'wav', 'amr', 'mp4a'])
const NATIVE_PHOTO_EXT = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'])
const HEIC_PHOTO_EXT = new Set(['heic', 'heif', 'heics'])

export const extensionOf = (path: string) => {
  const clean = path.split('?')[0]?.split('#')[0] ?? path
  const base = clean.split('/').pop() ?? clean
  const dot = base.lastIndexOf('.')
  return dot >= 0 ? base.slice(dot + 1).toLowerCase() : ''
}

export const filenameOf = (path: string) => path.split('/').pop() ?? path

export const kindFromPath = (path: string, hint?: AttachmentKind): AttachmentKind => {
  if (hint) return hint
  const ext = extensionOf(path)
  if (PHOTO_EXT.has(ext)) return 'photo'
  if (VIDEO_EXT.has(ext)) return 'video'
  if (AUDIO_EXT.has(ext)) return 'audio'
  return 'other'
}

export const isHeicPhoto = (path: string) => HEIC_PHOTO_EXT.has(extensionOf(path))

export const isNativePhoto = (path: string) => NATIVE_PHOTO_EXT.has(extensionOf(path))

export const isDisplayablePhoto = (path: string) => isNativePhoto(path) || isHeicPhoto(path)

export const makeAttachment = (path: string, hint?: AttachmentKind): ChatAttachment => ({
  kind: kindFromPath(path, hint),
  path,
  filename: filenameOf(path),
})

export const normalizeAttachmentPath = (path: string) =>
  path.replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase()

export const attachmentLookupKeys = (path: string) => {
  const normalized = normalizeAttachmentPath(path)
  const parts = normalized.split('/').filter(Boolean)
  const keys = new Set<string>([normalized])
  if (parts.length >= 2) keys.add(parts.slice(-2).join('/'))
  if (parts.length >= 3) keys.add(parts.slice(-3).join('/'))
  keys.add(parts[parts.length - 1] ?? normalized)
  return [...keys]
}

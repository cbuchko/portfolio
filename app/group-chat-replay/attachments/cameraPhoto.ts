import { isHeicPhoto } from '../parse/attachments'
import { planHeic } from './heicTiles'
import { LocalFile } from './lockedFile'

const CAMERA_MAKE_RE = /(Apple|iPhone|iPad|Canon|Nikon|SONY|samsung|Google|Pixel|FUJIFILM|Olympus|Panasonic)/i

const cameraCache = new Map<string, Promise<boolean>>()

const latin1Head = async (file: LocalFile, bytes = 128 * 1024) => {
  const buffer = await file.slice(0, bytes).arrayBuffer()
  return new TextDecoder('latin1').decode(buffer)
}

const cameraCacheKey = (file: LocalFile, path: string) =>
  `${path}:${file.name}:${file.size}:${file.lastModified}`

export const fileLooksLikeScreenshot = async (file: LocalFile) => {
  const head = await latin1Head(file)
  return /Screenshot/i.test(head)
}

export type MemeSource = {
  ok: boolean
  gif: boolean
  screenshot: boolean
}

export const fileLooksLikeMemeSource = async (file: LocalFile, path: string): Promise<MemeSource> => {
  const name = `${path} ${file.name}`.toLowerCase()
  if (/\.gif$/.test(name)) return { ok: true, gif: true, screenshot: false }
  if (/\.(heic|heif|heics)$/.test(name)) return { ok: false, gif: false, screenshot: false }
  if (await fileLooksLikeCameraPhoto(file, path)) return { ok: false, gif: false, screenshot: false }

  const screenshot = await fileLooksLikeScreenshot(file)
  if (screenshot) return { ok: true, gif: false, screenshot: true }
  if (/\.(png|webp|bmp)$/.test(name)) return { ok: true, gif: false, screenshot: false }
  if (/\.jpe?g$/.test(name)) {
    const head = await latin1Head(file)
    const cameraJpeg = CAMERA_MAKE_RE.test(head) && /Exif/i.test(head)
    return { ok: !cameraJpeg, gif: false, screenshot: false }
  }
  return { ok: false, gif: false, screenshot: false }
}

export const fileLooksLikeCameraPhoto = (file: LocalFile, path: string) => {
  const key = cameraCacheKey(file, path)
  const cached = cameraCache.get(key)
  if (cached) return cached

  const request = (async () => {
    const name = `${path} ${file.name}`.toLowerCase()
    if (/\.(png|gif|bmp|svg)$/.test(name)) return false

    const head = await latin1Head(file)
    if (/Screenshot/i.test(head)) return false

    const hasCameraMake = CAMERA_MAKE_RE.test(head)
    if (isHeicPhoto(path) || isHeicPhoto(file.name)) return true
    if (/\.(jpe?g)$/i.test(name)) return hasCameraMake && /Exif/i.test(head)
    return false
  })()

  cameraCache.set(key, request)
  return request
}

export type PhotoOrigin = {
  // Null when it is not a photo someone took, like a screenshot or a meme.
  source: 'camera' | 'unmarked' | null
  selfie: boolean
  landscape: boolean
}

// How a JPEG is meant to be seen: its size, and whether its camera was held sideways.
const jpegShape = (view: DataView) => {
  let sideways = false
  let at = 2
  while (at + 9 < view.byteLength && view.getUint8(at) === 0xff) {
    const marker = view.getUint8(at + 1)
    if (marker === 0xe1 && view.getUint32(at + 4) === 0x45786966) {
      const start = at + 10
      const little = view.getUint16(start) === 0x4949
      const directory = start + view.getUint32(start + 4, little)
      const entries = view.getUint16(directory, little)
      for (let index = 0; index < entries; index += 1) {
        const entry = directory + 2 + index * 12
        if (view.getUint16(entry, little) === 0x0112) {
          sideways = view.getUint16(entry + 8, little) >= 5
        }
      }
    }
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      const height = view.getUint16(at + 5)
      const width = view.getUint16(at + 7)
      return sideways ? { width: height, height: width } : { width, height }
    }
    at += 2 + view.getUint16(at + 2)
  }
  return null
}

const heicShape = (buffer: ArrayBuffer) => {
  const { crop, turns } = planHeic(buffer)
  const { width, height } = crop
  return turns % 2 ? { width: height, height: width } : { width, height }
}

// Apple's name alone is in the colours of any picture an iPhone saves, so only the end of its name
// as a maker counts. Noritsu and Fuji's Frontier are the machines that scan film.
const MADE_BY_RE =
  /Apple\0|iPhone|iPad|Canon|Nikon|SONY|samsung|Google|Pixel|FUJI|Olympus|Panasonic|Noritsu|Kodak|Leica|Ricoh|GoPro|HUAWEI|Xiaomi|OnePlus|motorola/i
const CAMERA_SHAPES = [4 / 3, 3 / 2]

// Read from the start of the file alone, so a thousand photos take a moment.
export const photoOrigin = async (file: LocalFile, path: string): Promise<PhotoOrigin> => {
  const buffer = await file.slice(0, 128 * 1024).arrayBuffer()
  const head = new TextDecoder('latin1').decode(buffer)
  const heic = isHeicPhoto(path) || isHeicPhoto(file.name)
  let shape: { width: number; height: number } | null = null
  try {
    shape = heic ? heicShape(buffer) : jpegShape(new DataView(buffer))
  } catch {
    // An unusual file. It is still looked at, just not early.
  }
  const { width, height } = shape ?? { width: 0, height: 0 }
  const long = Math.max(width, height)
  const short = Math.min(width, height)
  const facts = { selfie: /front (?:TrueDepth )?camera/i.test(head), landscape: width > height }
  if (/Screenshot/i.test(head)) return { source: null, ...facts }
  if (/Exif/.test(head) && MADE_BY_RE.test(head)) {
    return { source: 'camera', ...facts }
  }
  // Apps strip the camera details, but the photo keeps a camera's shape. Saved pictures and
  // stickers are HEIC files too, so the kind of file says nothing.
  const cameraShaped =
    long >= 1000 && CAMERA_SHAPES.some((ratio) => Math.abs(long / short - ratio) < 0.01)
  return { source: cameraShaped ? 'unmarked' : null, ...facts }
}

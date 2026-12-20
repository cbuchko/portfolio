import { isHeicPhoto } from '../parse/attachments'

const CAMERA_MAKE_RE = /(Apple|iPhone|iPad|Canon|Nikon|SONY|samsung|Google|Pixel|FUJIFILM|Olympus|Panasonic)/i
const SCREENSHOT_SIZES = new Set([
  '640x1136',
  '750x1334',
  '828x1792',
  '1125x2436',
  '1170x2532',
  '1179x2556',
  '1242x2208',
  '1242x2688',
  '1284x2778',
  '1290x2796',
  '1080x1920',
  '1440x2560',
])

const latin1Head = async (file: File, bytes = 512 * 1024) => {
  const buffer = await file.slice(0, bytes).arrayBuffer()
  return new TextDecoder('latin1').decode(buffer)
}

export const isScreenshotSize = (width: number, height: number) => {
  const key = `${width}x${height}`
  const flipped = `${height}x${width}`
  if (SCREENSHOT_SIZES.has(key) || SCREENSHOT_SIZES.has(flipped)) return true
  const long = Math.max(width, height)
  const short = Math.min(width, height)
  return short > 0 && long / short >= 1.9 && short <= 1400
}

export const fileLooksLikeCameraPhoto = async (file: File, path: string) => {
  const name = `${path} ${file.name}`.toLowerCase()
  if (/\.(png|gif|bmp|svg)$/.test(name)) return false

  const head = await latin1Head(file)
  if (/Screenshot/i.test(head)) return false

  const hasCameraMake = CAMERA_MAKE_RE.test(head)
  if (isHeicPhoto(path) || isHeicPhoto(file.name)) return hasCameraMake
  if (/\.(jpe?g)$/i.test(name)) return hasCameraMake && /Exif/i.test(head)
  return false
}

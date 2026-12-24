/// <reference lib="webworker" />

import type { FaceDetector } from '@mediapipe/tasks-vision'
import { canDecodeTiles, createTileDecoder } from '../attachments/heicTiles'
import { FACE_MODEL, installTelemetryGuard, WASM_ROOT } from '../attachments/mediapipe'
import type { Face } from '../stats/cover'

export type CoverRequest = { file: Blob; heic: boolean }
export type CoverResponse =
  | { type: 'ready' }
  | { type: 'broken' }
  | { type: 'faces'; faces: Face[]; landscape: boolean; print: string }
  | { type: 'unreadable' }

type Found = Face & { score: number }

const EDGE = 1000
const TILE = 512
const FIRST_LOOK = 0.5
const SURE = 0.6

// A worker has no page address of its own, so these are spelled out in full.
const here = (path: string) => `${self.location.origin}${path}`

const post = (message: CoverResponse) => self.postMessage(message)

const createDetector = async () => {
  installTelemetryGuard()
  const { FaceDetector, FilesetResolver } = await import('@mediapipe/tasks-vision')
  const vision = await FilesetResolver.forVisionTasks(here(WASM_ROOT))
  const open = async (delegate: 'GPU' | 'CPU') => {
    const detector = await FaceDetector.createFromOptions(vision, {
      baseOptions: { modelAssetPath: here(FACE_MODEL), delegate },
      canvas: new OffscreenCanvas(1, 1),
      runningMode: 'IMAGE',
      minDetectionConfidence: FIRST_LOOK,
    })
    const blank = new OffscreenCanvas(64, 64)
    blank.getContext('2d')
    detector.detect(blank)
    return detector
  }
  return open('GPU').catch(() => open('CPU'))
}

const detector = createDetector()
detector.then(
  () => post({ type: 'ready' }),
  (error) => {
    console.error('Cover photo detection is unavailable', error)
    post({ type: 'broken' })
  }
)

const decodeTiles = createTileDecoder()

const decode = async ({ file, heic }: CoverRequest) => {
  if (heic && canDecodeTiles()) {
    try {
      return await decodeTiles(await file.arrayBuffer(), EDGE)
    } catch {
      // Safari can still open it below.
    }
  }
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, EDGE / Math.max(bitmap.width, bitmap.height))
  const canvas = new OffscreenCanvas(
    Math.max(1, Math.round(bitmap.width * scale)),
    Math.max(1, Math.round(bitmap.height * scale))
  )
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas
}

const tile = new OffscreenCanvas(TILE, TILE)
const tileContext = tile.getContext('2d')

const facesIn = (
  faces: FaceDetector,
  source: OffscreenCanvas,
  photo: { width: number; height: number },
  left = 0,
  top = 0,
  scale = 1
): Found[] =>
  faces.detect(source).detections.flatMap(({ boundingBox: box, categories }) =>
    box
      ? {
          x: (left + box.originX * scale) / photo.width,
          y: (top + box.originY * scale) / photo.height,
          width: (box.width * scale) / photo.width,
          height: (box.height * scale) / photo.height,
          score: categories[0]?.score ?? 0,
        }
      : []
  )

const sameFace = (a: Face, b: Face) => {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
  if (width <= 0 || height <= 0) return false
  return (width * height) / Math.min(a.width * a.height, b.width * b.height) >= 0.4
}

// The detector shrinks what it is given to a couple of hundred pixels, which loses the smaller
// faces in a group. So a photo with anyone in it is looked at again, one part at a time.
const findFaces = (faces: FaceDetector, photo: OffscreenCanvas) => {
  const found = facesIn(faces, photo, photo)
  if (!found.length || !tileContext) return []
  const side = Math.min(photo.width, photo.height) / 1.45
  const steps = (length: number) => Math.min(4, Math.ceil((length - side * 0.25) / (side * 0.75)))
  const [columns, rows] = [steps(photo.width), steps(photo.height)]
  for (let column = 0; column < columns; column += 1) {
    for (let row = 0; row < rows; row += 1) {
      const left = ((photo.width - side) * column) / Math.max(1, columns - 1)
      const top = ((photo.height - side) * row) / Math.max(1, rows - 1)
      tileContext.drawImage(photo, left, top, side, side, 0, 0, TILE, TILE)
      found.push(...facesIn(faces, tile, photo, left, top, side / TILE))
    }
  }
  const kept: Found[] = []
  found
    .filter((face) => face.score >= SURE)
    .sort((a, b) => b.score - a.score)
    .forEach((face) => {
      if (!kept.some((other) => sameFace(face, other))) kept.push(face)
    })
  return kept.map(({ x, y, width, height }) => ({ x, y, width, height }))
}

const small = new OffscreenCanvas(9, 8)
const smallContext = small.getContext('2d', { willReadFrequently: true })

// Whether each patch of the photo is lighter than the next. Copies of a photo come out nearly
// the same, whatever their size or quality.
const printOf = (photo: OffscreenCanvas) => {
  if (!smallContext) return ''
  smallContext.imageSmoothingQuality = 'high'
  smallContext.drawImage(photo, 0, 0, 9, 8)
  const { data } = smallContext.getImageData(0, 0, 9, 8)
  const light = (at: number) => data[at * 4] * 0.3 + data[at * 4 + 1] * 0.6 + data[at * 4 + 2] * 0.1
  let print = ''
  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      const at = row * 9 + column
      print += light(at) > light(at + 1) ? '1' : '0'
    }
  }
  return print
}

self.onmessage = async (event: MessageEvent<CoverRequest>) => {
  try {
    const [faces, photo] = await Promise.all([detector, decode(event.data)])
    post({
      type: 'faces',
      faces: findFaces(faces, photo),
      landscape: photo.width > photo.height,
      print: printOf(photo),
    })
  } catch {
    post({ type: 'unreadable' })
  }
}

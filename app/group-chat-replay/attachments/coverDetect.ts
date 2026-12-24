import { Face } from '../stats/cover'
import { FACE_MODEL, installTelemetryGuard, WASM_ROOT } from './mediapipe'

const PERSON_MODEL = '/group-chat-replay/mediapipe/models/efficientdet_lite0.tflite'

type DetectInput = HTMLImageElement | HTMLCanvasElement

type FaceDetectorLike = {
  detect: (image: DetectInput) => {
    detections: Array<{
      boundingBox?: { originY: number; width: number; height: number }
    }>
  }
  close: () => void
}

type ObjectDetectorLike = {
  detect: (image: DetectInput) => {
    detections: Array<{
      categories?: Array<{ categoryName?: string }>
      boundingBox?: { originX: number; originY: number; width: number; height: number }
    }>
  }
  close: () => void
}

type Detectors = {
  faces: FaceDetectorLike
  people: ObjectDetectorLike
}

let detectorsPromise: Promise<Detectors> | null = null
let detectorsFailed = false

const createVisionCanvas = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  if (!canvas.getContext('webgl2')) canvas.getContext('webgl')
  return canvas
}

// Decoded before it is looked at, so the page never stops to do it.
export const loadImage = async (url: string) => {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

const probeDetectors = (detectors: Detectors) => {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  detectors.faces.detect(canvas)
  detectors.people.detect(canvas)
}

const createDetectors = async (delegate: 'GPU' | 'CPU'): Promise<Detectors> => {
  installTelemetryGuard()
  const { FaceDetector, FilesetResolver, ObjectDetector } = await import('@mediapipe/tasks-vision')
  const vision = await FilesetResolver.forVisionTasks(WASM_ROOT)
  const canvas = delegate === 'GPU' ? createVisionCanvas() : undefined
  const faces = await FaceDetector.createFromOptions(vision, {
    baseOptions: { modelAssetPath: FACE_MODEL, delegate },
    ...(canvas ? { canvas } : {}),
    runningMode: 'IMAGE',
    minDetectionConfidence: 0.5,
  })
  const people = await ObjectDetector.createFromOptions(vision, {
    baseOptions: { modelAssetPath: PERSON_MODEL, delegate },
    ...(canvas ? { canvas } : {}),
    runningMode: 'IMAGE',
    scoreThreshold: 0.35,
    categoryAllowlist: ['person', 'tv', 'laptop', 'cell phone'],
    maxResults: 40,
  })
  const detectors = { faces, people }
  try {
    probeDetectors(detectors)
    return detectors
  } catch (error) {
    faces.close()
    people.close()
    throw error
  }
}

const createWorkingDetectors = async (): Promise<Detectors> => {
  try {
    return await createDetectors('GPU')
  } catch (gpuError) {
    console.error('GPU cover detection unavailable, using CPU', gpuError)
    try {
      return await createDetectors('CPU')
    } catch (cpuError) {
      console.error('CPU cover detection unavailable', cpuError)
      throw cpuError
    }
  }
}

const getDetectors = () => {
  if (detectorsFailed) {
    return Promise.reject(new Error('Cover photo detection is unavailable.'))
  }
  if (!detectorsPromise) {
    detectorsPromise = createWorkingDetectors().catch((error) => {
      detectorsFailed = true
      throw error
    })
  }
  return detectorsPromise
}

export const warmCoverDetectors = () => {
  void getDetectors().catch(() => undefined)
}

// False when the detector cannot run here, or is taking too long to download.
export const detectorsWithin = (ms: number) =>
  Promise.race([
    getDetectors().then(
      () => true,
      () => false
    ),
    new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), ms)),
  ])

export const imageShowsPerson = async (image: HTMLImageElement) => {
  const detectors = await getDetectors()
  if (detectors.faces.detect(image).detections.length) return true
  return detectors.people
    .detect(image)
    .detections.some((detection) =>
      detection.categories?.some((category) => category.categoryName === 'person')
    )
}

// How far down the picture the faces start and end, from 0 to 1. Null when there are none.
export const faceSpan = async (image: HTMLImageElement) => {
  const { faces } = await getDetectors()
  const found = faces.detect(image).detections.flatMap(({ boundingBox }) => boundingBox ?? [])
  if (!found.length) return null
  const top = Math.min(...found.map((face) => face.originY))
  const bottom = Math.max(...found.map((face) => face.originY + face.height))
  return { top: top / image.naturalHeight, bottom: bottom / image.naturalHeight }
}

// Faces on a TV, a laptop or a phone are not people in the room.
export const facesInTheRoom = async (image: HTMLImageElement, faces: Face[]) => {
  const { people } = await getDetectors()
  const screens = people.detect(image).detections.flatMap(({ categories, boundingBox }) =>
    boundingBox && categories?.some(({ categoryName }) => categoryName !== 'person')
      ? boundingBox
      : []
  )
  return faces.filter((face) => {
    const x = (face.x + face.width / 2) * image.naturalWidth
    const y = (face.y + face.height / 2) * image.naturalHeight
    return !screens.some(
      (screen) =>
        x > screen.originX &&
        x < screen.originX + screen.width &&
        y > screen.originY &&
        y < screen.originY + screen.height
    )
  })
}

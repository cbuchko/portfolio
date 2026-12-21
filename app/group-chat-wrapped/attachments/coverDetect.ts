import {
  CoverCandidate,
} from '../stats/types'
import {
  candidateRank,
  crowdPeopleCount,
  groupFitScore,
  visiblePeopleCount,
} from '../stats/cover'
import { fileLooksLikeCameraPhoto, isScreenshotSize } from './cameraPhoto'
import { findLocalFile, LocalAttachmentMap, objectUrlForPhoto } from './localFiles'

const WASM_ROOT = '/group-chat-wrapped/mediapipe/wasm'
const FACE_MODEL = '/group-chat-wrapped/mediapipe/models/blaze_face_full_range.tflite'
const PERSON_MODEL = '/group-chat-wrapped/mediapipe/models/efficientdet_lite0.tflite'

type CoverSignal = { cancelled: boolean }

type CoverPickProgress = (loaded: number, total: number) => void

type DetectInput = HTMLImageElement | HTMLCanvasElement

type FaceDetectorLike = {
  detect: (image: DetectInput) => { detections: unknown[] }
  close: () => void
}

type ObjectDetectorLike = {
  detect: (image: DetectInput) => {
    detections: Array<{
      categories?: Array<{ categoryName?: string }>
      boundingBox?: { width: number; height: number }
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
let fetchGuardInstalled = false

const yieldToUi = () => new Promise((resolve) => window.setTimeout(resolve, 0))

const installTelemetryGuard = () => {
  if (fetchGuardInstalled || typeof window === 'undefined') return
  fetchGuardInstalled = true
  const originalFetch = window.fetch.bind(window)
  window.fetch = (input, init) => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (url.includes('odml.pa.googleapis.com')) {
      return Promise.resolve(new Response(null, { status: 204 }))
    }
    return originalFetch(input, init)
  }
}

const createVisionCanvas = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  if (!canvas.getContext('webgl2')) canvas.getContext('webgl')
  return canvas
}

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not read that photo.'))
    image.src = url
  })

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
  const faces = await FaceDetector.createFromOptions(vision, {
    baseOptions: { modelAssetPath: FACE_MODEL, delegate },
    canvas: createVisionCanvas(),
    runningMode: 'IMAGE',
    minDetectionConfidence: 0.5,
  })
  const people = await ObjectDetector.createFromOptions(vision, {
    baseOptions: { modelAssetPath: PERSON_MODEL, delegate },
    canvas: createVisionCanvas(),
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
    return createDetectors('CPU')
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

const scoreDetectedCover = (
  candidate: CoverCandidate,
  participantCount: number,
  faceCount: number,
  personCount: number,
  landscape: boolean
) => {
  const crowd = crowdPeopleCount(faceCount, personCount)
  const visible = visiblePeopleCount(faceCount, personCount, participantCount)
  const crowdFit = groupFitScore(crowd, participantCount)
  if (crowd > participantCount && crowdFit === 0) return -1
  const fit =
    crowd > participantCount
      ? Math.min(groupFitScore(visible, participantCount), crowdFit)
      : groupFitScore(visible, participantCount)
  const people = Math.min(visible, Math.max(1, participantCount))
  return (
    people * 1000 +
    faceCount * 40 +
    fit * 80 +
    candidate.captionScore * 5 +
    candidate.reactionCount * 2 +
    candidate.replyCount +
    candidate.burstScore +
    (landscape ? 4 : 0)
  )
}

const cameraFallbackRank = async (map: LocalAttachmentMap, candidates: CoverCandidate[]) => {
  const ranked: string[] = []
  const ordered = [...candidates].sort((a, b) => candidateRank(b) - candidateRank(a))
  for (const candidate of ordered) {
    const file = findLocalFile(map, candidate.path)
    if (file && (await fileLooksLikeCameraPhoto(file, candidate.path))) ranked.push(candidate.path)
  }
  return ranked
}

export const rankCoverPhotos = async (
  map: LocalAttachmentMap,
  candidates: CoverCandidate[],
  participantCount: number,
  fallbackPath: string | undefined,
  signal: CoverSignal,
  onProgress?: CoverPickProgress,
  photoUrls: Record<string, string> = {}
) => {
  if (!candidates.length) return fallbackPath ? [fallbackPath] : []

  let detectors: Detectors
  try {
    detectors = await getDetectors()
  } catch (error) {
    console.error('Could not start local cover photo detection', error)
    const fallbackRanked = await cameraFallbackRank(map, candidates)
    if (fallbackPath && !fallbackRanked.includes(fallbackPath)) {
      const fallbackFile = findLocalFile(map, fallbackPath)
      if (fallbackFile && (await fileLooksLikeCameraPhoto(fallbackFile, fallbackPath))) {
        fallbackRanked.unshift(fallbackPath)
      }
    }
    return fallbackRanked
  }

  const scored: Array<{ path: string; score: number }> = []
  const total = candidates.length

  for (let index = 0; index < candidates.length; index += 1) {
    if (signal.cancelled) return scored.map((item) => item.path)
    const candidate = candidates[index]
    const file = findLocalFile(map, candidate.path)
    if (!file) {
      onProgress?.(index + 1, total)
      continue
    }

    let url: string | null = null
    let ownedUrl = false
    try {
      if (!(await fileLooksLikeCameraPhoto(file, candidate.path))) {
        console.info('Cover candidate skipped', candidate.path, { reason: 'not a camera photo' })
        continue
      }
      url = photoUrls[candidate.path] ?? null
      if (!url) {
        url = await objectUrlForPhoto(map, candidate.path)
        ownedUrl = Boolean(url)
      }
      if (!url) {
        onProgress?.(index + 1, total)
        continue
      }
      const image = await loadImage(url)
      if (isScreenshotSize(image.naturalWidth, image.naturalHeight)) {
        console.info('Cover candidate skipped', candidate.path, { reason: 'screenshot size' })
        continue
      }
      const faceCount = detectors.faces.detect(image).detections.length
      const objects = detectors.people.detect(image).detections
      const personCount = objects.filter((detection) =>
        detection.categories?.some((category) => category.categoryName === 'person')
      ).length
      const screenArea = objects
        .filter((detection) =>
          detection.categories?.some((category) =>
            ['tv', 'laptop', 'cell phone'].includes(category.categoryName ?? '')
          )
        )
        .reduce((sum, detection) => {
          const box = detection.boundingBox
          return sum + (box ? box.width * box.height : 0)
        }, 0)
      const imageArea = Math.max(1, image.naturalWidth * image.naturalHeight)
      if (screenArea / imageArea >= 0.12) {
        console.info('Cover candidate skipped', candidate.path, { reason: 'screen or device' })
        continue
      }
      const visible = visiblePeopleCount(faceCount, personCount, participantCount)
      const score = scoreDetectedCover(
        candidate,
        participantCount,
        faceCount,
        personCount,
        image.naturalWidth >= image.naturalHeight
      )
      console.info('Cover candidate', candidate.path, { faceCount, personCount, visible, score })
      if (score >= 0) scored.push({ path: candidate.path, score })
    } catch (error) {
      console.error('Could not inspect cover candidate', candidate.path, error)
    } finally {
      if (ownedUrl && url) URL.revokeObjectURL(url)
    }

    onProgress?.(index + 1, total)
    await yieldToUi()
  }

  const ranked = scored
    .sort((a, b) => b.score - a.score || a.path.localeCompare(b.path))
    .map((item) => item.path)

  if (!ranked.length) {
    const fallbackRanked = await cameraFallbackRank(map, candidates)
    if (fallbackPath && !fallbackRanked.includes(fallbackPath)) {
      const fallbackFile = findLocalFile(map, fallbackPath)
      if (fallbackFile && (await fileLooksLikeCameraPhoto(fallbackFile, fallbackPath))) {
        fallbackRanked.unshift(fallbackPath)
      }
    }
    console.info('Cover photo', fallbackRanked[0] || fallbackPath, { ranked: fallbackRanked })
    return fallbackRanked
  }

  console.info('Cover photo', ranked[0], { ranked })
  return ranked
}

export const pickCoverPhoto = async (
  map: LocalAttachmentMap,
  candidates: CoverCandidate[],
  participantCount: number,
  fallbackPath: string | undefined,
  signal: CoverSignal,
  onProgress?: CoverPickProgress,
  photoUrls: Record<string, string> = {}
) => {
  const ranked = await rankCoverPhotos(
    map,
    candidates,
    participantCount,
    fallbackPath,
    signal,
    onProgress,
    photoUrls
  )
  return ranked[0] || fallbackPath
}

import { MemeHit } from '../stats/types'
import { fileLooksLikeMemeSource } from './cameraPhoto'
import { detectorsWithin, imageShowsPerson, loadImage } from './coverDetect'
import { findLocalFile, LocalAttachmentMap, objectUrlForPhoto } from './localFiles'

type FilterSignal = { cancelled: boolean }

const AHEAD = 6
const DETECTOR_LIMIT_MS = 20000

export const filterMemeHits = async (
  map: LocalAttachmentMap,
  hits: MemeHit[],
  photoUrls: Record<string, string>,
  signal: FilterSignal,
  onChecked?: () => void
) => {
  const kept = new Set<string>()
  // Without the detector, a few photos of people may get through. That beats an empty slide.
  const canDetect = detectorsWithin(DETECTOR_LIMIT_MS)

  const check = async ({ path }: MemeHit) => {
    const file = findLocalFile(map, path)
    if (!file) return
    let ownedUrl: string | null = null
    try {
      const source = await fileLooksLikeMemeSource(file, path)
      if (!source.ok) return
      const url = photoUrls[path] ?? (ownedUrl = await objectUrlForPhoto(map, path))
      if (!url || signal.cancelled) return
      const image = await loadImage(url)
      if (!(await canDetect) || !(await imageShowsPerson(image))) kept.add(path)
    } catch (error) {
      console.error('Could not inspect meme candidate', path, error)
    } finally {
      if (ownedUrl) URL.revokeObjectURL(ownedUrl)
    }
  }

  // Several files are read at once, so the next picture is ready when the last one is done.
  let index = 0
  await Promise.all(
    Array.from({ length: Math.min(AHEAD, hits.length) }, async () => {
      while (index < hits.length && !signal.cancelled) {
        const hit = hits[index]
        index += 1
        await check(hit)
        onChecked?.()
        await new Promise((resolve) => window.setTimeout(resolve, 0))
      }
    })
  )
  return hits.map((hit) => hit.path).filter((path) => kept.has(path))
}

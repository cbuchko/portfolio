import { WrappedStats } from '../stats/types'
import { photoOrigin, PhotoOrigin } from './cameraPhoto'
import { findLocalFile, LocalAttachmentMap } from './localFiles'

type Origins = Map<string, PhotoOrigin['source']>

const READ_AT_ONCE = 32
const CARD_PHOTOS = 6

// Where each photo for the personal card came from: a camera, or somebody's screen.
export const readOrigins = async (
  map: LocalAttachmentMap,
  stats: WrappedStats
): Promise<Origins> => {
  const paths = stats.cards.you?.photoPaths ?? []
  const origins: Origins = new Map()
  const read = async (path: string) => {
    const file = findLocalFile(map, path)
    if (file) origins.set(path, (await photoOrigin(file, path)).source)
  }
  for (let start = 0; start < paths.length; start += READ_AT_ONCE) {
    await Promise.all(
      paths.slice(start, start + READ_AT_ONCE).map((path) => read(path).catch(() => undefined))
    )
  }
  return origins
}

// Only photos someone took go behind a name, never a screenshot or a saved picture.
export const onlyTaken = (stats: WrappedStats, origins: Origins): WrappedStats => {
  const { you } = stats.cards
  const taken = (paths: string[], limit: number) => {
    const from = (source: PhotoOrigin['source']) =>
      paths.filter((path) => origins.get(path) === source)
    return [...from('camera'), ...from('unmarked')].slice(0, limit)
  }
  return {
    ...stats,
    cards: {
      ...stats.cards,
      you: you && {
        ...you,
        photoPaths: taken(you.photoPaths, CARD_PHOTOS),
      },
    },
  }
}

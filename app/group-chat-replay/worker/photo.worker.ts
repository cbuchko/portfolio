/// <reference lib="webworker" />

import { canDecodeTiles, createTileDecoder } from '../attachments/heicTiles'

export type PhotoRequest = {
  id: number
  file: Blob
  heic: boolean
  maxEdge: number
  quality: number
}

export type PhotoResponse = {
  id: number
  blob?: Blob
  error?: string
}

const decodeTiles = createTileDecoder()

const shrink = async (file: Blob, maxEdge: number, quality: number, mustConvert: boolean) => {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  if (scale === 1 && !mustConvert) {
    bitmap.close()
    return file
  }
  const canvas = new OffscreenCanvas(
    Math.max(1, Math.round(bitmap.width * scale)),
    Math.max(1, Math.round(bitmap.height * scale))
  )
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not draw that photo.')
  context.imageSmoothingQuality = 'medium'
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.convertToBlob({ type: 'image/jpeg', quality })
}

const prepare = async ({ file, heic, maxEdge, quality }: PhotoRequest) => {
  if (heic && canDecodeTiles()) {
    try {
      const canvas = await decodeTiles(await file.arrayBuffer(), maxEdge)
      return await canvas.convertToBlob({ type: 'image/jpeg', quality })
    } catch {
      // Not a photo the video decoder can read. Safari can still open it below.
    }
  }
  return shrink(file, maxEdge, quality, heic)
}

self.onmessage = async (event: MessageEvent<PhotoRequest>) => {
  const { id } = event.data
  try {
    self.postMessage({ id, blob: await prepare(event.data) } satisfies PhotoResponse)
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof Error ? error.message : String(error),
    } satisfies PhotoResponse)
  }
}

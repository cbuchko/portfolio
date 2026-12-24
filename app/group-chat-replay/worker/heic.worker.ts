/// <reference lib="webworker" />

import buildLibheif from '../../../node_modules/heic-to/src/lib/libheif.js'

type HeifImage = {
  is_primary: () => boolean
  get_width: () => number
  get_height: () => number
  display: (imageData: ImageData, callback: (data: ImageData | null) => void) => void
  free: () => void
}

type HeifDecoder = {
  decode: (buffer: ArrayBuffer) => HeifImage[]
  decoder: unknown
}

type Libheif = {
  HeifDecoder: new () => HeifDecoder
  heif_context_free: (decoder: unknown) => void
}

type HeicRequest = {
  id: number
  buffer: ArrayBuffer
  maxEdge: number
  quality: number
}

const libheif = (buildLibheif as () => Libheif)()

const decodeHeic = async (buffer: ArrayBuffer) => {
  let decoder: HeifDecoder | undefined
  let images: HeifImage[] | undefined
  try {
    decoder = new libheif.HeifDecoder()
    images = decoder.decode(buffer)
    if (!images.length) throw new Error('HEIF image not found')
    const image = images.find((item) => item.is_primary()) || images[0]
    const width = image.get_width()
    const height = image.get_height()
    const pixels = new ImageData(width, height)
    for (let index = 0; index < width * height; index += 1) {
      pixels.data[index * 4 + 3] = 255
    }
    return await new Promise<ImageData>((resolve, reject) => {
      image.display(pixels, (displayData) => {
        if (!displayData) {
          reject(new Error('HEIF processing error'))
          return
        }
        resolve(displayData)
      })
    })
  } finally {
    images?.forEach((image) => image.free())
    if (decoder?.decoder) libheif.heif_context_free(decoder.decoder)
  }
}

const displayJpeg = async (imageData: ImageData, maxEdge: number, quality: number) => {
  const edge = Math.max(imageData.width, imageData.height)
  const scale = edge > maxEdge ? maxEdge / edge : 1
  const width = Math.max(1, Math.round(imageData.width * scale))
  const height = Math.max(1, Math.round(imageData.height * scale))
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not draw that photo.')

  if (scale === 1) {
    context.putImageData(imageData, 0, 0)
  } else {
    const source = new OffscreenCanvas(imageData.width, imageData.height)
    const sourceContext = source.getContext('2d')
    if (!sourceContext) throw new Error('Could not draw that photo.')
    sourceContext.putImageData(imageData, 0, 0)
    context.drawImage(source, 0, 0, width, height)
    source.width = 1
    source.height = 1
  }

  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality })
  canvas.width = 1
  canvas.height = 1
  return blob
}

self.onmessage = async (event: MessageEvent<HeicRequest>) => {
  const { id, buffer, maxEdge, quality } = event.data
  try {
    const imageData = await decodeHeic(buffer)
    const blob = await displayJpeg(imageData, maxEdge, quality)
    self.postMessage({ id, blob })
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

/*
 * A much smaller copy of a GIF: fewer and smaller pictures, each kept as WebP, put back together as
 * one animation. GIFs store every picture almost whole, which is why they are so big.
 */

const LONG_EDGE = 360
const QUALITY = 0.4
const SHORTEST_MS = 95

type Bytes = Uint8Array<ArrayBuffer>

const chunk = (name: string, data: Uint8Array): Bytes => {
  const made = new Uint8Array(8 + data.length + (data.length % 2))
  made.set(new TextEncoder().encode(name))
  new DataView(made.buffer).setUint32(4, data.length, true)
  made.set(data, 8)
  return made
}

const u24 = (value: number) => [value & 255, (value >> 8) & 255, (value >> 16) & 255]

const join = (parts: Uint8Array[]): Bytes => {
  const whole = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  parts.forEach((part) => {
    whole.set(part, at)
    at += part.length
  })
  return whole
}

// The picture itself, out of a WebP file that holds only that.
const pictureIn = (file: Bytes) => {
  const view = new DataView(file.buffer)
  const parts: Uint8Array[] = []
  let at = 12
  while (at + 8 <= file.length) {
    const name = new TextDecoder('latin1').decode(file.subarray(at, at + 4))
    const size = view.getUint32(at + 4, true)
    const end = at + 8 + size + (size % 2)
    if (['ALPH', 'VP8 ', 'VP8L'].includes(name)) parts.push(file.subarray(at, end))
    at = end
  }
  return join(parts)
}

export const shrinkGif = async (file: Blob): Promise<Blob> => {
  if (typeof ImageDecoder === 'undefined') throw new Error('This browser can’t take GIFs apart.')
  const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: 'image/gif' })
  try {
    await decoder.tracks.ready
    await decoder.completed
    const count = decoder.tracks.selectedTrack?.frameCount ?? 0
    if (!count) throw new Error('This GIF has nothing in it.')
    const frames: Array<{ picture: Bytes; ms: number }> = []
    let canvas: OffscreenCanvas | undefined
    let waited = Infinity
    for (let index = 0; index < count; index += 1) {
      const { image } = await decoder.decode({ frameIndex: index })
      const ms = Math.max(20, (image.duration ?? 100_000) / 1000)
      if (waited < SHORTEST_MS && frames.length) {
        image.close()
        frames[frames.length - 1].ms += ms
        waited += ms
        continue
      }
      const scale = Math.min(1, LONG_EDGE / Math.max(image.displayWidth, image.displayHeight))
      canvas ??= new OffscreenCanvas(
        Math.max(1, Math.round(image.displayWidth * scale)),
        Math.max(1, Math.round(image.displayHeight * scale))
      )
      const context = canvas.getContext('2d')!
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      image.close()
      const blob = await canvas.convertToBlob({ type: 'image/webp', quality: QUALITY })
      // Safari can show WebP but not make it.
      if (blob.type !== 'image/webp') throw new Error('This browser can’t make WebP.')
      frames.push({ picture: pictureIn(new Uint8Array(await blob.arrayBuffer())), ms })
      waited = ms
    }
    const size = [...u24(canvas!.width - 1), ...u24(canvas!.height - 1)]
    const body = join([
      new TextEncoder().encode('WEBP'),
      // Can be see-through, and moves.
      chunk('VP8X', new Uint8Array([0x12, 0, 0, 0, ...size])),
      chunk('ANIM', new Uint8Array(6)),
      ...frames.map(({ picture, ms }) =>
        chunk(
          'ANMF',
          // Each picture replaces the one before it.
          join([new Uint8Array([0, 0, 0, 0, 0, 0, ...size, ...u24(Math.round(ms)), 2]), picture])
        )
      ),
    ])
    const small = new Blob([chunk('RIFF', body)], { type: 'image/webp' })
    return small.size < file.size ? small : file
  } finally {
    decoder.close()
  }
}

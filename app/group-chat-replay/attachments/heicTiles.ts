// iPhone photos (HEIC) are a grid of small HEVC video frames. The browser's own video decoder
// can read those on the graphics hardware, which is many times faster than decoding in software.
// Anything unusual throws, and the caller falls back to the software decoder.

type Range = { start: number; end: number }
type Property = Range & { type: string }

export type HeicPlan = {
  tiles: Range[]
  columns: number
  width: number
  height: number
  tileWidth: number
  tileHeight: number
  turns: number
  // The part of the picture that is meant to be seen.
  crop: { left: number; top: number; width: number; height: number }
  hvcC: Range
  colorSpace: VideoColorSpaceInit
}

const reader = (view: DataView) => {
  const text = (at: number) =>
    String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3))
  const uint = (at: number, size: number) => {
    let value = 0
    for (let index = 0; index < size; index += 1) value = value * 256 + view.getUint8(at + index)
    return value
  }
  const boxes = (start: number, end: number) => {
    const found: Property[] = []
    let at = start
    while (at + 8 <= end) {
      let size = view.getUint32(at)
      let head = 8
      if (size === 1) {
        size = uint(at + 8, 8)
        head = 16
      }
      if (size === 0) size = end - at
      if (size < head || at + size > end) break
      found.push({ type: text(at + 4), start: at + head, end: at + size })
      at += size
    }
    return found
  }
  return { text, uint, boxes }
}

const PRIMARIES: Record<number, string> = { 1: 'bt709', 9: 'bt2020', 12: 'smpte432' }
const TRANSFER: Record<number, string> = { 1: 'bt709', 13: 'iec61966-2-1' }
const MATRIX: Record<number, string> = { 1: 'bt709', 5: 'smpte170m', 6: 'smpte170m', 9: 'bt2020-ncl' }

// The photo's own colours. Most iPhone photos carry a Display P3 profile.
const readColor = (view: DataView, box?: Property): VideoColorSpaceInit => {
  let primaries = 'bt709'
  let transfer = 'iec61966-2-1'
  let matrix = 'smpte170m'
  let fullRange = true
  const kind = box ? view.getUint32(box.start) : 0
  if (box && kind === 0x6e636c78) {
    const code = view.getUint16(box.start + 6)
    if (code === 16 || code === 18) throw new Error('HEIC is HDR')
    primaries = PRIMARIES[view.getUint16(box.start + 4)] ?? primaries
    transfer = TRANSFER[code] ?? transfer
    matrix = MATRIX[view.getUint16(box.start + 8)] ?? matrix
    fullRange = view.getUint8(box.start + 10) >= 128
  } else if (box) {
    const bytes = new Uint8Array(view.buffer, box.start, box.end - box.start)
    const profile = new TextDecoder('latin1').decode(bytes).replaceAll('\0', '')
    if (profile.includes('Display P3')) primaries = 'smpte432'
  }
  // TypeScript's list of colour names is older than the browser's.
  return { primaries, transfer, matrix, fullRange } as VideoColorSpaceInit
}

export const planHeic = (buffer: ArrayBuffer): HeicPlan => {
  const view = new DataView(buffer)
  const { text, uint, boxes } = reader(view)
  const need = <T>(value: T | undefined, what: string): T => {
    if (value === undefined) throw new Error(`HEIC has no ${what}`)
    return value
  }

  const meta = need(boxes(0, view.byteLength).find((box) => box.type === 'meta'), 'meta')
  const parts = new Map(boxes(meta.start + 4, meta.end).map((box) => [box.type, box]))
  const part = (type: string) => need(parts.get(type), type)

  const pitm = part('pitm')
  const primary = uint(pitm.start + 4, view.getUint8(pitm.start) === 0 ? 2 : 4)

  const types = new Map<number, string>()
  const iinf = part('iinf')
  boxes(iinf.start + (view.getUint8(iinf.start) === 0 ? 6 : 8), iinf.end).forEach((box) => {
    const wide = view.getUint8(box.start) === 3 ? 4 : 2
    types.set(uint(box.start + 4, wide), text(box.start + 4 + wide + 2))
  })

  const places = new Map<number, Range>()
  const iloc = part('iloc')
  const version = view.getUint8(iloc.start)
  const sizes = view.getUint16(iloc.start + 4)
  const [offsetSize, lengthSize, baseSize] = [sizes >> 12, (sizes >> 8) & 15, (sizes >> 4) & 15]
  const indexSize = version > 0 ? sizes & 15 : 0
  const wide = version === 2 ? 4 : 2
  let at = iloc.start + 6
  const items = uint(at, wide)
  at += wide
  for (let index = 0; index < items; index += 1) {
    const id = uint(at, wide)
    at += wide
    let method = 0
    if (version > 0) {
      method = view.getUint16(at) & 15
      at += 2
    }
    at += 2
    const base = uint(at, baseSize)
    at += baseSize
    const extents = view.getUint16(at)
    at += 2
    for (let extent = 0; extent < extents; extent += 1) {
      at += indexSize
      const start = base + uint(at, offsetSize) + (method === 1 ? part('idat').start : 0)
      at += offsetSize
      const length = uint(at, lengthSize)
      at += lengthSize
      if (extents === 1 && method < 2) places.set(id, { start, end: start + length })
    }
  }

  const iprp = part('iprp')
  const inside = boxes(iprp.start, iprp.end)
  const ipco = need(inside.find((box) => box.type === 'ipco'), 'ipco')
  const properties = boxes(ipco.start, ipco.end)
  const owned = new Map<number, Property[]>()
  inside
    .filter((box) => box.type === 'ipma')
    .forEach((box) => {
      const idSize = view.getUint8(box.start) === 0 ? 2 : 4
      const big = view.getUint8(box.start + 3) & 1
      let cursor = box.start + 8
      const count = view.getUint32(box.start + 4)
      for (let index = 0; index < count; index += 1) {
        const id = uint(cursor, idSize)
        cursor += idSize
        const links = view.getUint8(cursor)
        cursor += 1
        const list: Property[] = []
        for (let link = 0; link < links; link += 1) {
          const which = big ? view.getUint16(cursor) & 0x7fff : view.getUint8(cursor) & 0x7f
          cursor += big ? 2 : 1
          const property = properties[which - 1]
          if (property) list.push(property)
        }
        owned.set(id, list)
      }
    })
  const owns = (id: number, type: string) => owned.get(id)?.find((box) => box.type === type)

  if (owns(primary, 'imir')) throw new Error('HEIC is mirrored')
  const irot = owns(primary, 'irot')
  const turns = irot ? view.getUint8(irot.start) & 3 : 0

  let ids = [primary]
  let columns = 1
  let shape = { width: 0, height: 0 }
  if (types.get(primary) === 'grid') {
    const iref = part('iref')
    const idSize = view.getUint8(iref.start) === 0 ? 2 : 4
    const link = need(
      boxes(iref.start + 4, iref.end).find(
        (box) => box.type === 'dimg' && uint(box.start, idSize) === primary
      ),
      'tiles'
    )
    ids = Array.from({ length: view.getUint16(link.start + idSize) }, (_, index) =>
      uint(link.start + idSize + 2 + index * idSize, idSize)
    )
    const grid = need(places.get(primary), 'grid')
    const size = view.getUint8(grid.start + 1) & 1 ? 4 : 2
    columns = view.getUint8(grid.start + 3) + 1
    shape = { width: uint(grid.start + 4, size), height: uint(grid.start + 4 + size, size) }
  }
  if (ids.some((id) => types.get(id) !== 'hvc1')) throw new Error('HEIC is not HEVC')

  const tileShape = need(owns(ids[0], 'ispe'), 'tile size')
  const tileWidth = view.getUint32(tileShape.start + 4)
  const tileHeight = view.getUint32(tileShape.start + 8)
  const width = shape.width || tileWidth
  const height = shape.height || tileHeight
  const crop = { left: 0, top: 0, width, height }
  const clap = owns(primary, 'clap')
  if (clap) {
    // Four fractions: the size that is kept, then how far its middle is from the picture's.
    const [keptWidth, keptHeight, right, down] = [0, 8, 16, 24].map(
      (offset) => view.getInt32(clap.start + offset) / view.getInt32(clap.start + offset + 4)
    )
    crop.width = keptWidth
    crop.height = keptHeight
    crop.left = (width - keptWidth) / 2 + right
    crop.top = (height - keptHeight) / 2 + down
    const inside =
      crop.width >= 1 &&
      crop.height >= 1 &&
      crop.left >= 0 &&
      crop.top >= 0 &&
      crop.left + crop.width <= width &&
      crop.top + crop.height <= height
    if (!inside) throw new Error('HEIC has an unusual crop')
  }
  return {
    tiles: ids.map((id) => need(places.get(id), 'tile data')),
    columns,
    width,
    height,
    tileWidth,
    tileHeight,
    turns,
    crop,
    hvcC: need(owns(ids[0], 'hvcC'), 'decoder settings'),
    colorSpace: readColor(view, owns(primary, 'colr') ?? owns(ids[0], 'colr')),
  }
}

const codecName = (bytes: Uint8Array) => {
  const space = ['', 'A', 'B', 'C'][bytes[1] >> 6]
  const flags = new DataView(bytes.buffer, bytes.byteOffset).getUint32(2)
  let reversed = 0
  for (let bit = 0; bit < 32; bit += 1) if (flags & (1 << bit)) reversed += 2 ** (31 - bit)
  const constraints = [...bytes.subarray(6, 12)]
  while (constraints.length && !constraints[constraints.length - 1]) constraints.pop()
  return [
    'hvc1',
    `${space}${bytes[1] & 31}`,
    reversed.toString(16).toUpperCase(),
    `${bytes[1] & 32 ? 'H' : 'L'}${bytes[12]}`,
    ...constraints.map((byte) => byte.toString(16).toUpperCase()),
  ].join('.')
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

// Tiles have to land on whole pixels, or thin seams show between them.
const outputScale = (plan: HeicPlan, maxEdge: number) => {
  const edge = Math.max(plan.crop.width, plan.crop.height)
  if (edge <= maxEdge) return 1
  const step = gcd(plan.tileWidth, plan.tileHeight)
  return Math.min(1, Math.ceil((maxEdge / edge) * step) / step)
}

export const canDecodeTiles = () =>
  typeof VideoDecoder !== 'undefined' && typeof OffscreenCanvas !== 'undefined'

export const createTileDecoder = () => {
  let decoder: VideoDecoder | null = null
  let configured = ''
  let onFrame: (frame: VideoFrame) => void = (frame) => frame.close()

  return async (buffer: ArrayBuffer, maxEdge: number): Promise<OffscreenCanvas> => {
    const plan = planHeic(buffer)
    const description = new Uint8Array(buffer, plan.hvcC.start, plan.hvcC.end - plan.hvcC.start)
    const key = `${description.join()}:${plan.tileWidth}x${plan.tileHeight}:${Object.values(plan.colorSpace).join()}`

    if (!decoder || decoder.state !== 'configured' || configured !== key) {
      const config: VideoDecoderConfig = {
        codec: codecName(description),
        codedWidth: plan.tileWidth,
        codedHeight: plan.tileHeight,
        description,
        hardwareAcceleration: 'prefer-hardware',
        colorSpace: plan.colorSpace,
      }
      if (!(await VideoDecoder.isConfigSupported(config)).supported) {
        throw new Error('No hardware decoder for this photo')
      }
      if (!decoder || decoder.state === 'closed') {
        decoder = new VideoDecoder({ output: (frame) => onFrame(frame), error: () => undefined })
      }
      decoder.configure(config)
      configured = key
    }

    const scale = outputScale(plan, maxEdge)
    const width = Math.max(1, Math.round(plan.crop.width * scale))
    const height = Math.max(1, Math.round(plan.crop.height * scale))
    const sideways = plan.turns % 2 === 1
    const canvas = new OffscreenCanvas(sideways ? height : width, sideways ? width : height)
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) throw new Error('Could not draw that photo.')
    context.imageSmoothingQuality = 'high'
    context.translate(canvas.width / 2, canvas.height / 2)
    context.rotate((-plan.turns * Math.PI) / 2)
    context.translate(
      -width / 2 - Math.round(plan.crop.left * scale),
      -height / 2 - Math.round(plan.crop.top * scale)
    )

    let drawn = 0
    onFrame = (frame) => {
      const index = frame.timestamp
      context.drawImage(
        frame,
        (index % plan.columns) * plan.tileWidth * scale,
        Math.floor(index / plan.columns) * plan.tileHeight * scale,
        plan.tileWidth * scale,
        plan.tileHeight * scale
      )
      frame.close()
      drawn += 1
    }
    plan.tiles.forEach((tile, index) => {
      decoder?.decode(
        new EncodedVideoChunk({
          type: 'key',
          timestamp: index,
          data: new Uint8Array(buffer, tile.start, tile.end - tile.start),
        })
      )
    })
    await decoder.flush()
    if (drawn !== plan.tiles.length) throw new Error('Some of that photo could not be decoded')
    return canvas
  }
}

/*
 * A much smaller copy of a video, to send along with a recap.
 *
 * iPhone videos are a list of pictures and a list of sounds in one file. The pictures are decoded,
 * drawn small and encoded again. The sound is copied as it is, and so is which way up to hold it.
 * Anything unusual throws, and the caller sends the original instead.
 */

const SIZES = {
  // For a TV.
  large: { edge: 1920, bitrate: 6_000_000, codec: 'avc1.640033' },
  small: { edge: 800, bitrate: 700_000, codec: 'avc1.42e01f' },
  // For the ones that only show inside a conversation.
  tiny: { edge: 480, bitrate: 150_000, codec: 'avc1.42e01f' },
}
export type VideoSize = keyof typeof SIZES
// Phones film at up to 60. Half of that is plenty for a small copy.
const MOST_FPS = 31
const KEY_EVERY = 60
const IN_FLIGHT = 8
const LARGEST_BYTES = 400_000_000

type Box = { type: string; start: number; body: number; end: number }
type Bytes = Uint8Array<ArrayBuffer>
type Track = { trak: Box; stbl: Box; kind: string; format: string }

const CONTAINERS = new Set(['trak', 'mdia', 'minf', 'stbl'])
// Notes about tracks that are left out, and sizes that no longer hold.
const LEFT_OUT = new Set(['tref', 'tapt', 'udta', 'meta'])

const typeAt = (view: DataView, at: number) =>
  String.fromCharCode(...[0, 1, 2, 3].map((offset) => view.getUint8(at + offset)))

const boxesIn = (view: DataView, from: number, to: number) => {
  const boxes: Box[] = []
  let at = from
  while (at + 8 <= to) {
    const size = view.getUint32(at)
    const long = size === 1
    const length = long ? Number(view.getBigUint64(at + 8)) : size || to - at
    if (length < 8 || at + length > to) break
    boxes.push({
      type: typeAt(view, at + 4),
      start: at,
      body: at + (long ? 16 : 8),
      end: at + length,
    })
    at += length
  }
  return boxes
}

const child = (view: DataView, parent: Box, ...path: string[]) => {
  let box: Box | undefined = parent
  for (const type of path)
    box = box && boxesIn(view, box.body, box.end).find((item) => item.type === type)
  return box
}

const need = <T>(value: T | null | undefined, what: string): T => {
  if (value === null || value === undefined) throw new Error(`This video has no ${what}.`)
  return value
}

const join = (parts: Uint8Array[]): Bytes => {
  const whole = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  parts.forEach((part) => {
    whole.set(part, at)
    at += part.length
  })
  return whole
}

const u32 = (...values: number[]) => {
  const view = new DataView(new ArrayBuffer(values.length * 4))
  values.forEach((value, index) => view.setUint32(index * 4, value))
  return new Uint8Array(view.buffer)
}

const box = (type: string, ...parts: Uint8Array[]) => {
  const size = parts.reduce((sum, part) => sum + part.length, 8)
  return join([u32(size), new TextEncoder().encode(type), ...parts])
}

const table = (view: DataView, stbl: Box, type: string) => {
  const found = child(view, stbl, type)
  return found && { at: found.body + 8, count: view.getUint32(found.body + 4) }
}

// Where each sample is in the file, and which samples share a chunk.
const samplesOf = (view: DataView, stbl: Box) => {
  const sizes = need(child(view, stbl, 'stsz'), 'sizes')
  const same = view.getUint32(sizes.body + 4)
  const count = view.getUint32(sizes.body + 8)
  const sizeOf = (index: number) => same || view.getUint32(sizes.body + 12 + index * 4)
  const long = table(view, stbl, 'co64')
  const chunks = need(long ?? table(view, stbl, 'stco'), 'chunks')
  const runs = need(table(view, stbl, 'stsc'), 'chunk sizes')
  const samples: Array<{ at: number; size: number }> = []
  const spans: Array<{ at: number; size: number }> = []
  let run = 0
  for (let chunk = 0; chunk < chunks.count; chunk += 1) {
    while (run + 1 < runs.count && view.getUint32(runs.at + (run + 1) * 12) <= chunk + 1) run += 1
    const start = long
      ? Number(view.getBigUint64(chunks.at + chunk * 8))
      : view.getUint32(chunks.at + chunk * 4)
    let at = start
    for (
      let left = view.getUint32(runs.at + run * 12 + 4);
      left && samples.length < count;
      left -= 1
    ) {
      const size = sizeOf(samples.length)
      samples.push({ at, size })
      at += size
    }
    spans.push({ at: start, size: at - start })
  }
  return { samples, spans }
}

// When each picture is shown, in the track's own ticks.
const timesOf = (view: DataView, stbl: Box, count: number) => {
  const times: number[] = []
  const lengths = need(table(view, stbl, 'stts'), 'timing')
  let now = 0
  for (let row = 0; row < lengths.count; row += 1) {
    const length = view.getUint32(lengths.at + row * 8 + 4)
    for (let left = view.getUint32(lengths.at + row * 8); left && times.length < count; left -= 1) {
      times.push(now)
      now += length
    }
  }
  const shifts = table(view, stbl, 'ctts')
  let index = 0
  for (let row = 0; shifts && row < shifts.count; row += 1) {
    const shift = view.getInt32(shifts.at + row * 8 + 4)
    for (let left = view.getUint32(shifts.at + row * 8); left && index < count; left -= 1) {
      times[index] += shift
      index += 1
    }
  }
  return times
}

const hex = (value: number) => value.toString(16).padStart(2, '0')

const codecOf = (setup: Uint8Array, hevc: boolean) => {
  if (!hevc) return `avc1.${hex(setup[1])}${hex(setup[2])}${hex(setup[3])}`
  const flags = new DataView(setup.buffer, setup.byteOffset).getUint32(2)
  let turned = 0
  for (let bit = 0; bit < 32; bit += 1) if (flags & (1 << bit)) turned |= 1 << (31 - bit)
  const rest = [...setup.subarray(6, 12)]
  while (rest.length && !rest[rest.length - 1]) rest.pop()
  return [
    'hvc1',
    `${['', 'A', 'B', 'C'][setup[1] >> 6]}${setup[1] & 31}`,
    (turned >>> 0).toString(16),
    `${setup[1] & 32 ? 'H' : 'L'}${setup[12]}`,
    ...rest.map((value) => value.toString(16)),
  ].join('.')
}

export const canShrinkVideo = () =>
  typeof VideoDecoder !== 'undefined' &&
  typeof VideoEncoder !== 'undefined' &&
  typeof OffscreenCanvas !== 'undefined'

export const shrinkVideo = async (file: File, size: VideoSize = 'small'): Promise<Blob> => {
  const { edge, bitrate, codec } = SIZES[size]
  if (!canShrinkVideo() || file.size > LARGEST_BYTES) throw new Error('Too much for this browser.')
  const buffer = await file.arrayBuffer()
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)
  const copy = (item: Box) => bytes.slice(item.start, item.end)
  const top = boxesIn(view, 0, buffer.byteLength)
  const moov = need(
    top.find((item) => item.type === 'moov'),
    'contents'
  )

  const tracks = boxesIn(view, moov.body, moov.end)
    .filter((item) => item.type === 'trak')
    .flatMap((trak): Track[] => {
      const handler = child(view, trak, 'mdia', 'hdlr')
      const stbl = child(view, trak, 'mdia', 'minf', 'stbl')
      const stsd = stbl && child(view, stbl, 'stsd')
      if (!handler || !stbl || !stsd) return []
      return [
        { trak, stbl, kind: typeAt(view, handler.body + 8), format: typeAt(view, stsd.body + 12) },
      ]
    })
  const picture = need(
    tracks.find((track) => track.kind === 'vide'),
    'picture'
  )
  const sounds = tracks.filter((track) => track.kind === 'soun')
  // Newer iPhones add a second soundtrack that few things can play. This one plays anywhere.
  const sound = sounds.find((track) => track.format === 'mp4a')
  if (sounds.length && !sound) throw new Error('This sound can’t be copied.')

  const { stbl } = picture
  const entry = boxesIn(view, need(child(view, stbl, 'stsd'), 'format').body + 8, stbl.end)[0]
  const width = view.getUint16(entry.body + 24)
  const height = view.getUint16(entry.body + 26)
  const setups = boxesIn(view, entry.body + 78, entry.end)
  const hvcC = setups.find((item) => item.type === 'hvcC')
  const setup = need(hvcC ?? setups.find((item) => item.type === 'avcC'), 'known format')
  const description = bytes.slice(setup.body, setup.end)
  const { samples } = samplesOf(view, stbl)
  const times = timesOf(view, stbl, samples.length)
  const mdhd = need(child(view, picture.trak, 'mdia', 'mdhd'), 'clock')
  const ticks = view.getUint32(mdhd.body + (view.getUint8(mdhd.body) ? 20 : 12))
  const first = times.reduce((least, time) => Math.min(least, time), Infinity)
  const last = times.reduce((most, time) => Math.max(most, time), 0)
  const seconds = (last - first) / ticks
  if (!samples.length || !(seconds > 0)) throw new Error('This video has nothing in it.')
  // Small already. Doing it again would only make it look worse.
  if ((file.size * 8) / seconds < bitrate * 1.3) return file

  const keys = table(view, stbl, 'stss')
  const isKey = new Set<number>()
  for (let row = 0; keys && row < keys.count; row += 1)
    isKey.add(view.getUint32(keys.at + row * 4) - 1)

  const scale = Math.min(1, edge / Math.max(width, height))
  const outWidth = Math.max(2, Math.round((width * scale) / 2) * 2)
  const outHeight = Math.max(2, Math.round((height * scale) / 2) * 2)
  const canvas = new OffscreenCanvas(outWidth, outHeight)
  const context = need(canvas.getContext('2d', { alpha: false }), 'canvas')

  const shownAt = new Map(
    times.map((time) => [Math.round(((time - first) * 1e6) / ticks), time - first])
  )
  const kept: number[] = []
  const encoded: Array<{ data: Bytes; key: boolean; time: number }> = []
  let avcC: Bytes | undefined
  let failed: unknown
  const fail = (error: unknown) => {
    failed ??= error
  }
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      encoded.push({ data, key: chunk.type === 'key', time: chunk.timestamp })
      const made = meta?.decoderConfig?.description
      if (made && !avcC) {
        avcC = ArrayBuffer.isView(made)
          ? new Uint8Array(made.buffer, made.byteOffset, made.byteLength).slice()
          : new Uint8Array(made as ArrayBuffer).slice()
      }
    },
    error: fail,
  })
  let lastKept = -Infinity
  const decoder = new VideoDecoder({
    output: (frame) => {
      const { timestamp } = frame
      if (!failed && timestamp - lastKept >= 1e6 / MOST_FPS) {
        context.drawImage(frame, 0, 0, outWidth, outHeight)
        const small = new VideoFrame(canvas, { timestamp })
        try {
          encoder.encode(small, { keyFrame: kept.length % KEY_EVERY === 0 })
          kept.push(timestamp)
          lastKept = timestamp
        } catch (error) {
          fail(error)
        }
        small.close()
      }
      frame.close()
    },
    error: fail,
  })

  try {
    decoder.configure({
      codec: codecOf(description, Boolean(hvcC)),
      description,
      codedWidth: width,
      codedHeight: height,
    })
    encoder.configure({
      codec,
      width: outWidth,
      height: outHeight,
      bitrate,
      framerate: 30,
      avc: { format: 'avc' },
    })
    for (let index = 0; index < samples.length && !failed; index += 1) {
      const { at, size } = samples[index]
      decoder.decode(
        new EncodedVideoChunk({
          type: !keys || isKey.has(index) ? 'key' : 'delta',
          timestamp: Math.round(((times[index] - first) * 1e6) / ticks),
          data: bytes.subarray(at, at + size),
        })
      )
      while (
        !failed &&
        (decoder.decodeQueueSize > IN_FLIGHT || encoder.encodeQueueSize > IN_FLIGHT)
      ) {
        await new Promise((resolve) => setTimeout(resolve, 2))
      }
    }
    if (!failed) await decoder.flush()
    if (!failed) await encoder.flush()
  } finally {
    if (decoder.state !== 'closed') decoder.close()
    if (encoder.state !== 'closed') encoder.close()
  }
  if (failed) throw failed
  const ordered = encoded.every((item, index) => item.time === kept[index])
  const lost = (last - first) / ticks - (kept[kept.length - 1] ?? 0) / 1e6
  if (!avcC || !ordered || encoded.length !== kept.length || lost > 0.5) {
    throw new Error('Some of this video went missing.')
  }

  // The file again: what kind it is, the pictures and the sound, then where to find it all.
  const ftyp = top.find((item) => item.type === 'ftyp')
  const head = ftyp ? copy(ftyp) : new Uint8Array(0)
  const spans = sound ? samplesOf(view, sound.stbl).spans : []
  const mdat = box(
    'mdat',
    ...encoded.map((item) => item.data),
    ...spans.map(({ at, size }) => bytes.subarray(at, at + size))
  )
  const picturesAt = head.length + 8
  let next = picturesAt + encoded.reduce((sum, item) => sum + item.data.length, 0)
  const soundAt = spans.map(({ size }) => {
    const at = next
    next += size
    return at
  })

  const starts = kept.map((time) => shownAt.get(time) ?? Math.round((time * ticks) / 1e6))
  const lengths = starts.map((start, index) =>
    index + 1 < starts.length
      ? starts[index + 1] - start
      : Math.max(1, Math.round((last - first) / Math.max(1, starts.length - 1)))
  )
  const sizes = new Uint8Array(78)
  const sizesView = new DataView(sizes.buffer)
  sizesView.setUint16(6, 1)
  sizesView.setUint16(24, outWidth)
  sizesView.setUint16(26, outHeight)
  sizesView.setUint32(28, 0x00480000)
  sizesView.setUint32(32, 0x00480000)
  sizesView.setUint16(40, 1)
  sizesView.setUint16(74, 24)
  sizesView.setInt16(76, -1)
  const keyframes = encoded.flatMap((item, index) => (item.key ? [index + 1] : []))
  const pictures = box(
    'stbl',
    box('stsd', u32(0, 1), box('avc1', sizes, box('avcC', avcC))),
    box('stts', u32(0, lengths.length, ...lengths.flatMap((length) => [1, length]))),
    box('stss', u32(0, keyframes.length, ...keyframes)),
    box('stsc', u32(0, 1, 1, encoded.length, 1)),
    box('stsz', u32(0, 0, encoded.length, ...encoded.map((item) => item.data.length))),
    box('stco', u32(0, 1, picturesAt))
  )

  const rebuild = (item: Box, changes: Record<string, (item: Box) => Bytes>): Bytes => {
    if (changes[item.type]) return changes[item.type](item)
    if (!CONTAINERS.has(item.type)) return copy(item)
    const inside = boxesIn(view, item.body, item.end).filter(({ type }) => !LEFT_OUT.has(type))
    return box(item.type, ...inside.map((part) => rebuild(part, changes)))
  }
  const chunksAt = () => box('stco', u32(0, soundAt.length, ...soundAt))
  const moovParts = boxesIn(view, moov.body, moov.end).flatMap((item) => {
    if (item.type === 'mvhd') return [copy(item)]
    if (item.start === sound?.trak.start) return [rebuild(item, { stco: chunksAt, co64: chunksAt })]
    if (item.start !== picture.trak.start) return []
    return [
      rebuild(item, {
        stbl: () => pictures,
        tkhd: (header) => {
          const made = copy(header)
          const edit = new DataView(made.buffer)
          const matrix = header.body - header.start + (view.getUint8(header.body) ? 52 : 40)
          // A turned video is moved back into view by its own size, which is smaller now.
          ;[24, 28].forEach((offset) =>
            edit.setInt32(matrix + offset, Math.round(edit.getInt32(matrix + offset) * scale))
          )
          edit.setUint32(matrix + 36, outWidth * 65536)
          edit.setUint32(matrix + 40, outHeight * 65536)
          return made
        },
        edts: (edits) => {
          const made = copy(edits)
          const list = child(view, edits, 'elst')
          if (!list) return made
          const edit = new DataView(made.buffer)
          const wide = view.getUint8(list.body) === 1
          for (let row = 0; row < view.getUint32(list.body + 4); row += 1) {
            const at = list.body - edits.start + 8 + row * (wide ? 20 : 12) + (wide ? 8 : 4)
            const from = wide ? Number(edit.getBigInt64(at)) : edit.getInt32(at)
            if (from < 0) continue
            if (wide) edit.setBigInt64(at, BigInt(Math.max(0, from - first)))
            else edit.setInt32(at, Math.max(0, from - first))
          }
          return made
        },
      }),
    ]
  })
  const type = file.type || (/\.mov$/i.test(file.name) ? 'video/quicktime' : 'video/mp4')
  const small = new Blob([head, mdat, box('moov', ...moovParts)], { type })
  return small.size < file.size ? small : file
}

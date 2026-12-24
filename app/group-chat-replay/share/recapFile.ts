import {
  findLocalFile,
  LocalAttachmentMap,
  filesFromList,
  photoForRecap,
  photoToKeep,
} from '../attachments/localFiles'
import { LocalFile, openFile } from '../attachments/lockedFile'
import { isDisplayablePhoto } from '../parse/attachments'
import { ChatMessage } from '../parse/types'
import { collectPhotoPaths } from '../stats/engine'
import { WrappedStats } from '../stats/types'
import { Look } from '../ui/people'
import { unwrapPdf, wrapInPdf } from './replayPdf'
import { fileSlug, SHARE_LIMIT_BYTES, sharesAreSmall } from './send'
import { shrinkVideo, VideoSize } from './shrinkVideo'

/*
 * A whole recap in one file, to send to the chat and open on this site.
 *
 * It starts with a mark and the length of the next part, then everything the slides say as zipped
 * JSON, then the photos and videos one after another. Opening it never reads the photos: each one
 * is a slice of the file, read when a slide draws it. All of it travels inside a PDF.
 */

// The first ones went out without the PDF around them.
export const isReplayFile = ({ name }: { name: string }) => /\.(pdf|recap)$/i.test(name)
const MARK = 'GCWRECAP'
const HEAD_BYTES = MARK.length + 4
// Goes up whenever an older recap would no longer open properly.
const VERSION = 1
// Messages is said to stop at about 100 MB.
const LIMIT_BYTES = 96_000_000
// One kept to watch later never goes through a message.
const KEPT_LIMIT_BYTES = 1_500_000_000
// Kept back from the videos, so some GIFs always make it.
const GIF_ROOM_BYTES = 5_000_000
// More than enough for the list of what is in the file.
const LIST_BYTES = 100_000
// And for the page around it.
const PAGE_BYTES = 1_000_000
const AT_ONCE = 8
const VIDEOS_AT_ONCE = 3
// How long a video takes to shrink, next to a photo.
const VIDEO_WORK = 40
const OTHERS_MS = 60_000
const KEPT_OTHERS_MS = 180_000

export type Recap = {
  title: string
  stats: WrappedStats
  messages: ChatMessage[]
  names: Record<string, string>
  looks: Record<string, Look>
  coverPath?: string
  endingPath?: string
  memePaths: string[] | null
  liveShareIds: string[] | null
}

type Packed = { path: string; type: string; bytes: number }
type Contents = Recap & { version: number; media: Packed[]; kept?: boolean }

const through = async (blob: Blob, stream: GenericTransformStream) =>
  new Response(blob.stream().pipeThrough(stream as ReadableWritablePair)).blob()

const zip = (text: string) => {
  const plain = new Blob([text])
  return typeof CompressionStream === 'undefined'
    ? Promise.resolve(plain)
    : through(plain, new CompressionStream('gzip'))
}

const unzip = async (blob: Blob) => {
  const [a, b] = new Uint8Array(await blob.slice(0, 2).arrayBuffer())
  return (
    a === 0x1f && b === 0x8b ? await through(blob, new DecompressionStream('gzip')) : blob
  ).text()
}

type Shrink = (file: LocalFile, path: string) => Promise<Blob>
type Item = { path: string; blob: Blob }

const isGif = (path: string) => /\.gif$/i.test(path)

// Safari won't play a video without being told what it is.
const typeOf = (path: string) =>
  /\.(mp4|m4v)$/i.test(path) ? 'video/mp4' : /\.mov$/i.test(path) ? 'video/quicktime' : ''

// Every photo or video in a message on any slide, or in the conversation around it.
const pathsIn = (stats: WrappedStats, kind: 'photoPath' | 'videoPath') => {
  const paths = new Set<string>()
  const look = (value: unknown) => {
    if (!value || typeof value !== 'object') return
    const path = (value as Record<string, unknown>)[kind]
    if (typeof path === 'string') paths.add(path)
    Object.values(value).forEach(look)
  }
  look(stats)
  return [...paths]
}

// The original, when this browser can't make it smaller.
const videoForRecap = (file: File, size: VideoSize): Promise<Blob> =>
  shrinkVideo(file, size).catch((error) => {
    console.warn('Sending a video at full size', error)
    return file
  })

// Either small enough to send, or kept at full quality by whoever made it.
export const packRecap = async (
  recap: Recap,
  attachments: LocalAttachmentMap,
  signal: { cancelled: boolean },
  onPart: (part: number) => void,
  kept = false
): Promise<File | null> => {
  const limit = kept ? KEPT_LIMIT_BYTES : LIMIT_BYTES
  const { opening, filters, threads: listed } = collectPhotoPaths(recap.stats)
  // The page fetches some of these only when a conversation is opened. The file has to have them all.
  const large = new Set([recap.coverPath, recap.endingPath])
  const listedFirst = new Set([...opening, ...filters])
  const threads = [...new Set([...listed, ...pathsIn(recap.stats, 'photoPath')])].filter(
    (path) => !listedFirst.has(path)
  )
  const photos = [
    ...new Set([
      ...[...large].flatMap((path) => path ?? []),
      ...opening,
      ...(recap.memePaths ?? []),
      ...filters,
      ...threads,
    ]),
  ].filter((path) => isDisplayablePhoto(path) && findLocalFile(attachments, path))
  const wanted = [...new Set(recap.stats.videoHits.map((video) => video.path))]
  const small = new Map<string, Blob>()
  const others = pathsIn(recap.stats, 'videoPath')
    .filter((path) => !wanted.includes(path))
    .flatMap((path) => {
      const file = findLocalFile(attachments, path)
      return file ? [{ path, size: file.size }] : []
    })
    .sort((a, b) => a.size - b.size)
    .map(({ path }) => path)
  const work = photos.length + (wanted.length + others.length) * VIDEO_WORK
  let done = 0
  const shrink = async (paths: string[], cost: number, make: Shrink, until = Infinity) => {
    let next = 0
    const run = async () => {
      while (next < paths.length && !signal.cancelled && performance.now() < until) {
        const path = paths[next]
        next += 1
        const file = findLocalFile(attachments, path)
        const blob = file && (await make(file, path).catch(() => null))
        if (blob) small.set(path, blob)
        done += cost
        onPart(Math.min(1, done / work))
      }
    }
    await Promise.all(Array.from({ length: cost > 1 ? VIDEOS_AT_ONCE : AT_ONCE }, run))
  }
  const threadOnly = new Set(threads)
  await shrink(photos, 1, (file, path) =>
    kept
      ? photoToKeep(file, path)
      : photoForRecap(file, path, threadOnly.has(path) && !large.has(path))
  )
  await shrink(wanted, VIDEO_WORK, async (file) =>
    videoForRecap(await openFile(file), kept ? 'large' : 'small')
  )
  if (signal.cancelled) return null

  const media: Packed[] = []
  const blobs: Blob[] = []
  const packed = new Set<string>()
  let room = limit - LIST_BYTES - PAGE_BYTES - (await zip(JSON.stringify(recap))).size
  // The smallest first, so as many as possible get in.
  const add = (items: Item[], leave = 0) =>
    [...items]
      .sort((a, b) => a.blob.size - b.blob.size)
      .forEach(({ path, blob }) => {
        if (packed.has(path) || blob.size > room - leave) return
        packed.add(path)
        room -= blob.size
        blobs.push(blob)
        media.push({ path, type: blob.type || typeOf(path), bytes: blob.size })
      })
  const made = (paths: string[]) =>
    paths.flatMap((path): Item[] => {
      const blob = small.get(path)
      return blob ? [{ path, blob }] : []
    })

  // GIFs are bigger than everything else put together, so they wait until the videos are in. What
  // only shows in a conversation goes last, along with the GIFs that didn't turn out to be memes.
  const memes = new Set(recap.memePaths ?? [])
  const later = new Set([
    ...threads.filter((path) => !large.has(path) && !memes.has(path)),
    ...recap.stats.memeHits
      .map((item) => item.path)
      .filter((path) => recap.memePaths && !memes.has(path)),
  ])
  const shown = photos.filter((path) => !later.has(path))
  add(made(shown.filter((path) => !isGif(path))))
  add(made(wanted), GIF_ROOM_BYTES)
  add(made(shown.filter(isGif)))
  add(made([...later]))

  // These only play in a conversation. They shouldn't be what makes it too big for the share sheet.
  const overShare = limit - SHARE_LIMIT_BYTES
  if (!kept && sharesAreSmall() && room > overShare) room -= overShare

  // Videos from the rest of the messages, for as long as there is room and it isn't a long wait.
  if (room > limit * 0.05) {
    await shrink(
      others,
      VIDEO_WORK,
      async (file) => videoForRecap(await openFile(file), kept ? 'small' : 'tiny'),
      performance.now() + (kept ? KEPT_OTHERS_MS : OTHERS_MS)
    )
    // There is room for the rest as they are.
    if (kept)
      await shrink(
        others.filter((path) => !small.has(path)),
        VIDEO_WORK,
        openFile
      )
    if (signal.cancelled) return null
    add(made(others))
  }

  const contents: Contents = { ...recap, version: VERSION, media, kept }
  const words = await zip(JSON.stringify(contents))
  if (signal.cancelled) return null
  const length = new DataView(new ArrayBuffer(4))
  length.setUint32(0, words.size)
  return wrapInPdf(
    new Blob([MARK, length.buffer, words, ...blobs]),
    recap.title,
    `${fileSlug(recap.title)}-replay.pdf`
  )
}

export type OpenedRecap = Recap & {
  // Opened by whoever made it, from the copy they saved for later.
  kept?: boolean
  attachments: LocalAttachmentMap
  photos: Array<{ path: string; blob: Blob }>
}

// Goes by what is in it, since files get renamed on the way.
export const isReplay = async (sent: File) => {
  try {
    const head = (await unwrapPdf(sent)).slice(0, MARK.length)
    return (await head.text()) === MARK
  } catch {
    // Dropped folders are in the list of files too, and can't be read.
    return false
  }
}

export const openRecap = async (sent: File): Promise<OpenedRecap> => {
  const file = await unwrapPdf(sent)
  const head = await file.slice(0, HEAD_BYTES).arrayBuffer()
  const mark = new TextDecoder('latin1').decode(head.slice(0, MARK.length))
  if (mark !== MARK || head.byteLength < HEAD_BYTES) {
    throw new Error(`That isn’t a replay. Choose the PDF you were sent`)
  }
  const start = HEAD_BYTES + new DataView(head).getUint32(MARK.length)
  let contents: Contents
  try {
    contents = JSON.parse(await unzip(file.slice(HEAD_BYTES, start)))
  } catch {
    throw new Error('That replay didn’t arrive in one piece. Ask for it to be sent again.')
  }
  const { version, media, ...recap } = contents
  if (version !== VERSION) {
    throw new Error('That replay is from a different version of this site. Ask for a new one.')
  }
  if (file.size < start + media.reduce((sum, item) => sum + item.bytes, 0)) {
    throw new Error('That replay didn’t arrive in one piece. Ask for it to be sent again.')
  }
  let at = start
  const files: File[] = []
  const photos: OpenedRecap['photos'] = []
  media.forEach(({ path, type, bytes }) => {
    const blob = file.slice(at, at + bytes, type)
    at += bytes
    const item = new File([blob], path.split('/').pop() ?? path, { type })
    Object.defineProperty(item, 'webkitRelativePath', { value: path })
    files.push(item)
    if (isDisplayablePhoto(path)) photos.push({ path, blob })
  })
  return { ...recap, attachments: filesFromList(files), photos }
}

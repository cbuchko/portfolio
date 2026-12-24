import { isHeicPhoto } from '../parse/attachments'
import { CoverCandidate } from '../stats/types'
import { candidateRank, CoverLook, isGroupLook, rankCovers } from '../stats/cover'
import type { CoverRequest, CoverResponse } from '../worker/cover.worker'
import { photoOrigin } from './cameraPhoto'
import { convertHeicForDisplay } from './heicPool'
import { isLightDevice } from './lightDevice'
import { LocalFile, openFile } from './lockedFile'
import { findLocalFile, LocalAttachmentMap } from './localFiles'

type Scanner = {
  ready: Promise<boolean>
  look: (request: CoverRequest) => Promise<CoverResponse>
  close: () => void
}

type ScanSignal = { cancelled: boolean }

type Waiting = {
  file: LocalFile
  candidate: CoverCandidate
  heic: boolean
  fromCamera: boolean
  priority: number
}

// Photos the browser cannot open by itself take about a second each, so only the likeliest few.
const SLOW_LIMIT = 24
const READ_AT_ONCE = 32

let scanners: Scanner[] = []

const startScanner = (): Scanner => {
  const worker = new Worker(new URL('../worker/cover.worker.ts', import.meta.url))
  let answer: ((response: CoverResponse) => void) | null = null
  let settle: (working: boolean) => void = () => undefined
  const ready = new Promise<boolean>((resolve) => {
    settle = resolve
  })
  worker.onmessage = ({ data }: MessageEvent<CoverResponse>) => {
    if (data.type === 'ready' || data.type === 'broken') settle(data.type === 'ready')
    else answer?.(data)
  }
  worker.onerror = () => {
    settle(false)
    answer?.({ type: 'unreadable' })
  }
  return {
    ready,
    look: (request) =>
      new Promise((resolve) => {
        answer = resolve
        worker.postMessage(request)
      }),
    close: () => {
      worker.terminate()
      settle(false)
      answer?.({ type: 'unreadable' })
    },
  }
}

// Enough to look at a thousand photos in the time it takes to click through the names.
const scannerCount = () =>
  isLightDevice() ? 1 : Math.min(6, Math.max(3, Math.floor((navigator.hardwareConcurrency || 4) / 2)))

// The detector takes a moment to start, so it starts as soon as there are photos.
export const warmCoverScan = () => {
  if (typeof Worker === 'undefined' || scanners.length) return
  scanners = Array.from({ length: scannerCount() }, startScanner)
}

// Likeliest group photos first, in case there is no time for them all. Selfies and photos held
// sideways are several times more likely to be one.
const inOrder = async (map: LocalAttachmentMap, candidates: CoverCandidate[]) => {
  const sizes = new Set<number>()
  const files = candidates.flatMap((candidate) => {
    const file = findLocalFile(map, candidate.path)
    // The same photo sent twice is the same size to the byte.
    if (!file || sizes.has(file.size)) return []
    sizes.add(file.size)
    return { file, candidate }
  })
  const found: Waiting[] = []
  const check = async ({ file, candidate }: (typeof files)[number]) => {
    const { source, selfie, landscape } = await photoOrigin(file, candidate.path)
    if (!source) return
    const liked = Math.min(3, candidateRank(candidate) / 12)
    const fromCamera = source === 'camera'
    found.push({
      file,
      candidate,
      fromCamera,
      heic: isHeicPhoto(candidate.path) || isHeicPhoto(file.name),
      priority: (selfie ? 3 : 0) + (landscape ? 4 : 0) + liked - (fromCamera ? 0 : 5),
    })
  }
  for (let start = 0; start < files.length; start += READ_AT_ONCE) {
    await Promise.all(
      files.slice(start, start + READ_AT_ONCE).map((item) => check(item).catch(() => undefined))
    )
  }
  return found.sort((a, b) => b.priority - a.priority)
}

export type CoverScan = {
  // How many photos there are to look at, once that is known.
  total: Promise<number>
  // Photos from a camera, most reacted to first, for when there is nobody in any of them.
  taken: Promise<string[]>
  done: Promise<void>
  groups: () => number
  // The best covers so far, best first.
  ranked: () => string[]
  look: (path: string) => CoverLook | undefined
}

export const scanCovers = (
  map: LocalAttachmentMap,
  candidates: CoverCandidate[],
  participantCount: number,
  signal: ScanSignal,
  onLooked: () => void
): CoverScan => {
  const looks = new Map<string, CoverLook>()
  let groups = 0
  warmCoverScan()
  // Its own from here on, so it can't stop the next chat's when it ends.
  const active = scanners
  scanners = []
  const waiting = inOrder(map, candidates)

  const scan = async () => {
    const queue = [...(await waiting)]
    const slow: Waiting[] = []
    const keep = ({ candidate, fromCamera }: Waiting, response: CoverResponse) => {
      if (response.type !== 'faces') return
      const { faces, landscape, print } = response
      const look = { path: candidate.path, faces, landscape, print, fromCamera }
      looks.set(look.path, look)
      if (isGroupLook(look, participantCount)) groups += 1
    }
    const run = (handle: (scanner: Scanner) => Promise<void>) =>
      Promise.all(
        active.map(async (scanner) => {
          if (await scanner.ready) await handle(scanner)
        })
      )
    await run(async (scanner) => {
      while (queue.length && !signal.cancelled) {
        const item = queue.shift() as Waiting
        const response = await openFile(item.file)
          .then((file) => scanner.look({ file, heic: item.heic }))
          .catch((): CoverResponse => ({ type: 'unreadable' }))
        if (response.type === 'unreadable' && item.heic) slow.push(item)
        else keep(item, response)
        onLooked()
      }
    })
    slow.splice(SLOW_LIMIT)
    await run(async (scanner) => {
      while (slow.length && !signal.cancelled) {
        const item = slow.shift() as Waiting
        try {
          const file = await convertHeicForDisplay(await openFile(item.file), 1000)
          keep(item, await scanner.look({ file, heic: false }))
        } catch (error) {
          console.error('Could not open a photo for the cover', error)
        }
      }
    })
    active.forEach((scanner) => scanner.close())
  }

  return {
    total: waiting.then((items) => items.length),
    taken: waiting.then((items) =>
      items
        .filter((item) => item.fromCamera)
        .map((item) => item.candidate)
        .sort((a, b) => candidateRank(b) - candidateRank(a))
        .map((candidate) => candidate.path)
    ),
    done: scan(),
    groups: () => groups,
    ranked: () => rankCovers([...looks.values()], candidates, participantCount),
    look: (path) => looks.get(path),
  }
}

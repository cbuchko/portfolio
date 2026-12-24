import { ChatMessage } from '../parse/types'
import { CoverCandidate, FeaturedPhoto } from './types'

const NEARBY_MS = 2 * 60 * 1000
const BURST_MS = 20 * 60 * 1000

const CAPTION_PATTERNS: Array<{ re: RegExp; score: number }> = [
  { re: /\b(photo|pic|picture|selfie|shot)\s+of\s+us\b/i, score: 10 },
  { re: /\bgroup\s+(pic|photo|picture|shot|selfie)\b/i, score: 10 },
  { re: /\b(literally|basically)\s+us\b/i, score: 8 },
  { re: /\b(this|that)\s+(is|was)\s+(literally\s+)?us\b/i, score: 8 },
  { re: /\bus\s+(at|in|on|after|before|outside|inside)\b/i, score: 7 },
  { re: /\b(the\s+)?whole\s+(gang|squad|crew|group)\b/i, score: 7 },
  { re: /\b(the\s+)?(squad|gang|crew)\b/i, score: 5 },
  { re: /\ball of us\b/i, score: 4 },
  { re: /\bthe\s+(boys|girls|guys)\b/i, score: 3 },
]

export const cameraCoverScore = (path: string) => {
  const lower = path.toLowerCase()
  if (/\.(heic|heif|heics)$/.test(lower)) return 3
  if (/\.(jpe?g|webp)$/.test(lower)) return 2
  return 0
}

export const isCoverCameraPhoto = (path: string) => cameraCoverScore(path) >= 2

export const captionScoreFor = (text: string) =>
  CAPTION_PATTERNS.reduce((score, pattern) => (pattern.re.test(text) ? score + pattern.score : score), 0)

const nearbyText = (messages: ChatMessage[], index: number) => {
  const message = messages[index]
  const parts = [message.text]
  for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
    const previous = messages[cursor]
    if (!previous.timestampMs || message.timestampMs - previous.timestampMs > NEARBY_MS) break
    if (previous.text) parts.push(previous.text)
  }
  for (let cursor = index + 1; cursor < messages.length; cursor += 1) {
    const next = messages[cursor]
    if (!next.timestampMs || next.timestampMs - message.timestampMs > NEARBY_MS) break
    if (next.text) parts.push(next.text)
  }
  return parts.join(' ')
}

export const candidateRank = (candidate: CoverCandidate) =>
  candidate.captionScore * 8 +
  candidate.reactionCount * 6 +
  candidate.responseCount * 2 +
  candidate.replyCount * 2 +
  candidate.burstScore * 2 +
  candidate.cameraScore

export const pickCoverCandidates = (
  photos: FeaturedPhoto[],
  messages: ChatMessage[],
  replyCounts: Map<string, number>,
  responseCounts: Map<string, number> = new Map()
): CoverCandidate[] => {
  const messageById = new Map(messages.map((message, index) => [message.id, { message, index }]))
  const cameraPhotos = photos.filter((photo) => isCoverCameraPhoto(photo.path))
  const timed = cameraPhotos.map((photo) => {
    const found = photo.messageId ? messageById.get(photo.messageId) : undefined
    return {
      photo,
      sender: photo.sender,
      timestampMs: found?.message.timestampMs ?? 0,
      index: found?.index ?? -1,
    }
  })

  const scored = timed.map((item) => {
    const senders = new Set<string>()
    let nearby = 0
    if (item.timestampMs) {
      timed.forEach((other) => {
        if (!other.timestampMs || Math.abs(other.timestampMs - item.timestampMs) > BURST_MS) return
        nearby += 1
        senders.add(other.sender)
      })
    }
    return {
      path: item.photo.path,
      captionScore: item.index >= 0 ? captionScoreFor(nearbyText(messages, item.index)) : 0,
      reactionCount: item.photo.reactionCount,
      replyCount: item.photo.messageId
        ? replyCounts.get(item.photo.messageId) ?? item.photo.replyCount ?? 0
        : 0,
      responseCount: item.photo.messageId
        ? responseCounts.get(item.photo.messageId) ?? item.photo.responseCount ?? 0
        : item.photo.responseCount ?? 0,
      cameraScore: cameraCoverScore(item.photo.path),
      burstScore: Math.min(6, senders.size) + Math.min(4, Math.max(0, nearby - 1)),
      timestampMs: item.timestampMs,
    }
  })

  // Every photo stays in. Only the faces in it can say whether it belongs on the cover.
  const best = new Map<string, CoverCandidate>()
  scored
    .sort((a, b) => candidateRank(b) - candidateRank(a))
    .forEach((candidate) => {
      if (!best.has(candidate.path)) best.set(candidate.path, candidate)
    })
  return [...best.values()]
}

export const fallbackCoverPath = (
  groupPhotoPath: string | undefined,
  candidates: CoverCandidate[],
  photos: FeaturedPhoto[]
) =>
  groupPhotoPath ||
  candidates.find((candidate) => candidate.cameraScore >= 3)?.path ||
  candidates[0]?.path ||
  photos.find((photo) => cameraCoverScore(photo.path) >= 3)?.path ||
  photos.find((photo) => isCoverCameraPhoto(photo.path))?.path ||
  photos[0]?.path

export type Face = { x: number; y: number; width: number; height: number }

export type CoverLook = {
  path: string
  // Boxes as parts of the photo, from 0 to 1.
  faces: Face[]
  landscape: boolean
  // The photo's pattern of light and dark, to recognise a copy of it.
  print: string
  // False for a photo that lost its camera details on the way, which could be from anywhere.
  fromCamera: boolean
}

const SAME_MOMENT_MS = 3 * 60 * 60 * 1000
const COPY_DIFFERENCE = 10

const isCopy = (a: string, b: string) => {
  if (!a || !b) return false
  let different = 0
  for (let at = 0; at < a.length; at += 1) if (a[at] !== b[at]) different += 1
  return different <= COPY_DIFFERENCE
}

// The people the photo is of. Tiny faces far behind them are strangers.
const mainFaces = (faces: Face[]) => {
  const largest = Math.max(0, ...faces.map((face) => face.height))
  return faces.filter((face) => face.height >= Math.max(0.015, largest * 0.2))
}

export const isGroupLook = (look: CoverLook, participantCount: number) =>
  mainFaces(look.faces).length >= Math.min(3, Math.max(2, participantCount))

const coverScore = (look: CoverLook, candidate: CoverCandidate, participantCount: number) => {
  const faces = mainFaces(look.faces)
  const group = Math.max(2, participantCount)
  // Friends of friends are welcome. Many more people than that is a crowd, or someone's old team.
  const extra = Math.max(0, faces.length - group)
  const crowd = extra > Math.max(3, group * 0.5)
  const people = crowd ? 2 : Math.max(1, Math.min(faces.length, group) - extra * 0.25)
  const liked =
    candidate.captionScore * 0.5 +
    candidate.reactionCount +
    (candidate.responseCount + candidate.replyCount) * 0.5
  const size = faces.reduce((sum, face) => sum + face.height, 0) / faces.length
  return (
    people * 10 +
    Math.min(8, liked) +
    Math.min(5, size * 30) +
    (look.landscape ? 2 : 0)
  )
}

// Best first: the most people, and one from each occasion while there are others to
// show. Photos with nobody in them never make it.
export const rankCovers = (
  looks: CoverLook[],
  candidates: CoverCandidate[],
  participantCount: number
) => {
  const byPath = new Map(candidates.map((candidate) => [candidate.path, candidate]))
  const scored = looks
    .flatMap((look) => {
      const candidate = byPath.get(look.path)
      if (!candidate || !look.faces.length) return []
      return {
        path: look.path,
        at: candidate.timestampMs,
        print: look.print,
        fromCamera: look.fromCamera,
        group: isGroupLook(look, participantCount),
        score: coverScore(look, candidate, participantCount),
      }
    })
    .sort((a, b) => b.score - a.score || a.path.localeCompare(b.path))
  const kept: typeof scored = []
  const repeats: typeof scored = []
  scored.forEach((item) => {
    if ([...kept, ...repeats].some((other) => isCopy(item.print, other.print))) return
    const alike = kept.some(
      (other) => item.at && other.at && Math.abs(other.at - item.at) < SAME_MOMENT_MS
    )
    ;(alike ? repeats : kept).push(item)
  })
  const all = [...kept, ...repeats]
  // A picture from who knows where is a last resort. It could be of anyone.
  const place = (item: (typeof all)[number]) => (item.fromCamera ? 0 : 2) + (item.group ? 0 : 1)
  return all.sort((a, b) => place(a) - place(b)).map((item) => item.path)
}

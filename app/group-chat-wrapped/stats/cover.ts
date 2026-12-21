import { ChatMessage } from '../parse/types'
import { CoverCandidate, FeaturedPhoto } from './types'

const NEARBY_MS = 2 * 60 * 1000
const BURST_MS = 20 * 60 * 1000
const COVER_CANDIDATE_LIMIT = 80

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

export const groupFitScore = (count: number, participantCount: number) => {
  const groupSize = Math.max(1, participantCount)
  if (count <= 0) return 0

  if (groupSize <= 2) {
    if (count === groupSize) return 1
    if (count > groupSize) return count > groupSize + 1 ? 0 : 0.2
    return count === 1 ? 0.45 : 0
  }

  if (count > groupSize) {
    if (count >= groupSize * 1.5 || count >= groupSize + 4) return 0
    return Math.max(0, 0.25 * (1 - (count - groupSize) / Math.max(1, groupSize * 0.5)))
  }

  if (count === 1) return 0.08
  if (count >= groupSize) return 1
  return 0.12 + 0.88 * (count / groupSize)
}

export const visiblePeopleCount = (faceCount: number, personCount: number, participantCount: number) => {
  if (faceCount >= 2) return Math.max(faceCount, Math.min(personCount, faceCount + 1))
  if (personCount >= 3 && faceCount >= 1) return Math.min(personCount, participantCount)
  return Math.max(faceCount, Math.min(personCount, 2))
}

export const crowdPeopleCount = (faceCount: number, personCount: number) =>
  Math.max(faceCount, personCount)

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
  candidate.reactionCount * 3 +
  candidate.replyCount * 2 +
  candidate.burstScore * 2 +
  candidate.cameraScore

export const pickCoverCandidates = (
  photos: FeaturedPhoto[],
  messages: ChatMessage[],
  replyCounts: Map<string, number>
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
      cameraScore: cameraCoverScore(item.photo.path),
      burstScore: Math.min(6, senders.size) + Math.min(4, Math.max(0, nearby - 1)),
      sender: item.sender,
    }
  })

  const ranked = [...scored].sort(
    (a, b) =>
      b.cameraScore - a.cameraScore ||
      candidateRank(b) - candidateRank(a) ||
      b.reactionCount - a.reactionCount
  )
  const picked = new Map<string, CoverCandidate>()
  const add = (candidate: (typeof scored)[number]) => {
    if (picked.has(candidate.path)) return
    picked.set(candidate.path, {
      path: candidate.path,
      captionScore: candidate.captionScore,
      reactionCount: candidate.reactionCount,
      replyCount: candidate.replyCount,
      cameraScore: candidate.cameraScore,
      burstScore: candidate.burstScore,
    })
  }

  ranked.filter((candidate) => candidate.captionScore > 0).slice(0, 16).forEach(add)
  ranked.filter((candidate) => candidate.cameraScore >= 3).slice(0, 36).forEach(add)
  ranked.slice(0, 24).forEach(add)
  ranked
    .filter((candidate) => candidate.reactionCount >= 2)
    .slice(0, 36)
    .forEach(add)
  ranked
    .filter((candidate) => candidate.reactionCount >= 1)
    .slice(0, 16)
    .forEach(add)

  const timedCamera = timed
    .filter((item) => item.timestampMs)
    .sort((a, b) => a.timestampMs - b.timestampMs)
  const spreadStep = Math.max(1, Math.floor(timedCamera.length / 18))
  const spreadPaths = new Set<string>()
  for (let index = 0; index < timedCamera.length; index += spreadStep) {
    const match = scored.find((candidate) => candidate.path === timedCamera[index].photo.path)
    if (!match) continue
    spreadPaths.add(match.path)
    add(match)
  }

  const bySender = new Map<string, typeof scored>()
  scored.forEach((candidate) => {
    const list = bySender.get(candidate.sender) ?? []
    list.push(candidate)
    bySender.set(candidate.sender, list)
  })
  bySender.forEach((list) => {
    list
      .sort((a, b) => candidateRank(b) - candidateRank(a))
      .slice(0, 2)
      .forEach(add)
  })

  const rankedPicked = [...picked.values()].sort((a, b) => candidateRank(b) - candidateRank(a))
  const top = rankedPicked.slice(0, COVER_CANDIDATE_LIMIT - 16)
  const extras = rankedPicked.filter(
    (candidate) => spreadPaths.has(candidate.path) && !top.some((item) => item.path === candidate.path)
  )
  return [...top, ...extras].slice(0, COVER_CANDIDATE_LIMIT)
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

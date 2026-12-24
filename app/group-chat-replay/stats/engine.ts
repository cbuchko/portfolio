import { freshFirst } from './fresh'
import { extractEmojis } from '../parse/emoji'
import { collectChatEmojis } from '../parse/emoji'
import { ChatMessage, NormalizedChat } from '../parse/types'
import { fallbackCoverPath, pickCoverCandidates } from './cover'
import { buildGames } from './gameBoards'
import { isGameMessage } from './games'
import { isDislikeReaction, isLaughReaction } from './reactions'
import { collectPositiveResponses, engagementScore, responseScore } from './responses'
import { buildCards } from './cards'
import { awardStars, profilePeople } from './stars'
import { findJokes } from './jokes'
import { findMoments } from './moments'
import { buildOrbit } from './orbit'
import { findReplay } from './replay'
import { pickWhoSaid } from './whoSaid'
import { findHeavyMoments } from './heavy'
import { detectSlang, EnglishFrequencies } from './slang/detect'
import {
  attachChatContext,
  bump,
  countedReactions,
  formatDay,
  localIsoDate,
  messagePreview,
  primaryLink,
  spreadWindow,
  pickEvidence,
  rankPhrases,
  sortCounts,
  sortRows,
  toSnippet,
} from './helpers'
import {
  FeaturedPhoto,
  HourBucket,
  LoreHit,
    VideoHit,
  PersonEmojis,
  PersonPhotos,
  ReactedMessage,
  ReplyChain,
  ShareStats,
  UserStats,
  WrappedStats,
} from './types'

// TikTok is left out: it blocks its player for some people, and a page can't tell when it has.
const SOCIAL_SOURCES = new Set(['twitter', 'instagram', 'youtube', 'reddit'])
const DAY_SAMPLES = 90
const GAME_EMOJI = new Set(['⬛', '⬜', '🟨', '🟩', '🟦', '🟪', '🟧', '⬛', '⬜'])

const cameraPhotoScore = (path: string) => {
  const lower = path.toLowerCase()
  if (/\.(heic|heif|heics)$/.test(lower)) return 3
  if (/\.(jpe?g|webp)$/.test(lower)) return 2
  if (/\.gif$/.test(lower)) return 1
  return 0
}

const photoLaughs = (photo: FeaturedPhoto) =>
  (photo.reactions ?? []).filter((reaction) => isLaughReaction(reaction.value)).length

const photoEngagement = (photo: FeaturedPhoto) =>
  engagementScore(photo.reactionCount, photo.responses) ||
  photo.reactionCount * 8 + (photo.responseCount ?? 0) * 2

// The biggest reactions first. A funny screenshot has as much right to be here as a photo.
const standoutPhotos = (photos: FeaturedPhoto[], limit: number, excludePaths?: Set<string>) => {
  const ranked = [...photos].filter((photo) => !excludePaths?.has(photo.path)).sort(
    (a, b) =>
      photoEngagement(b) - photoEngagement(a) ||
      photoLaughs(b) - photoLaughs(a) ||
      b.reactionCount - a.reactionCount ||
      (b.responseCount ?? 0) - (a.responseCount ?? 0) ||
      (b.replyCount ?? 0) - (a.replyCount ?? 0) ||
      cameraPhotoScore(b.path) - cameraPhotoScore(a.path)
  )
  // GIFs have a slide of their own.
  const stills = ranked.filter((photo) => !/\.gif$/i.test(photo.path))
  const source = stills.length >= Math.min(3, limit) ? stills : ranked
  const loved = source.filter((photo) => photo.reactionCount + (photo.responseCount ?? 0) >= 2)
  const reacted = source.filter((photo) => photo.reactionCount + (photo.responseCount ?? 0) >= 1)
  const pool = [
    ...loved,
    ...reacted.filter((photo) => photo.reactionCount + (photo.responseCount ?? 0) < 2),
    ...source.filter((photo) => photo.reactionCount + (photo.responseCount ?? 0) < 1),
  ]
  return pool.slice(0, limit)
}

const claimSnippet = (
  snippet: { id: string; photoPath?: string } | null | undefined,
  claimedMessages: Set<string>,
  claimedPhotos: Set<string>
) => {
  if (!snippet) return
  claimedMessages.add(snippet.id)
  if (snippet.photoPath) claimedPhotos.add(snippet.photoPath)
}

const claimSnippets = (
  snippets: Array<{ id: string; photoPath?: string } | null | undefined>,
  claimedMessages: Set<string>,
  claimedPhotos: Set<string>
) => {
  snippets.forEach((snippet) => claimSnippet(snippet, claimedMessages, claimedPhotos))
}

const claimPhoto = (
  photo: FeaturedPhoto,
  claimedMessages: Set<string>,
  claimedPhotos: Set<string>
) => {
  claimedPhotos.add(photo.path)
  if (photo.messageId) claimedMessages.add(photo.messageId)
}

const laughScoreFor = (
  message: ChatMessage,
  responsesById: Map<string, { text: string; from: string }[]>
) =>
  countedReactions(message).filter((reaction) => isLaughReaction(reaction.value)).length * 5 +
  responseScore(responsesById.get(message.id))

const chainForRoot = (root: ChatMessage, children: Map<string, ChatMessage[]>) => {
  const stack = [root.id]
  const seen = new Set<string>()
  const members: ChatMessage[] = []

  while (stack.length) {
    const id = stack.pop()!
    if (seen.has(id)) continue
    seen.add(id)
    const replies = children.get(id) ?? []
    replies.forEach((reply) => {
      members.push(reply)
      stack.push(reply.id)
    })
  }

  return members
}

const toReacted = (message: ChatMessage): ReactedMessage => {
  const link = primaryLink(message)
  return {
    id: message.id,
    sender: message.sender,
    text: messagePreview(message),
    reactionCount: countedReactions(message).length,
    reactions: countedReactions(message).map((reaction) => reaction.value),
    reactionDetails: countedReactions(message).map((reaction) => ({ value: reaction.value, from: reaction.from })),
    responses: [],
    photoPath: message.attachments.find((item) => item.kind === 'photo')?.path,
    videoPath: message.attachments.find((item) => item.kind === 'video')?.path,
    sentByMe: message.sentByMe,
    timestampMs: message.timestampMs,
    hasPhoto: message.attachments.some((item) => item.kind === 'photo'),
    hasVideo: message.attachments.some((item) => item.kind === 'video'),
    linkTitle: link?.caption || link?.title,
    linkSource: link?.source,
    linkUrl: link?.url,
    linkPreviewUrl: link?.previewUrl,
    replyToId: message.replyToId,
    replyCount: 0,
  }
}

const hourOf = (message: ChatMessage) => new Date(message.timestampMs).getHours()
const dayOf = (message: ChatMessage) => localIsoDate(message.timestampMs)

export const computeStats = (
  chat: NormalizedChat,
  english?: EnglishFrequencies,
  // How far along it is, from 0 to 1, going by how long each part usually takes.
  onPart?: (part: number) => void
): WrappedStats => {
  const messagesByPerson = new Map<string, number>()
  const photosByPerson = new Map<string, number>()
  const reactionsGiven = new Map<string, number>()
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }))
  const days = new Map<string, { count: number; ms: number }>()
  const messagesByDay = new Map<string, ChatMessage[]>()
  const reactionTypes = new Map<string, number>()
  const nightOwls = new Map<string, number>()
  const earlyBirds = new Map<string, number>()
  const starters = new Map<string, number>()
  const children = new Map<string, ChatMessage[]>()
  // Totals count everything. Anything that shows a message, a photo or a day picks from these.
  const heavy = findHeavyMoments(chat.messages, dayOf)
  const showable = heavy.messages.size
    ? { ...chat, messages: chat.messages.filter((message) => !heavy.messages.has(message.id)) }
    : chat
  const byId = new Map(showable.messages.map((message) => [message.id, message]))
  const photosBySender = new Map<string, FeaturedPhoto[]>()
  const emojiBySender = new Map<string, Map<string, number>>()

  let photoCount = 0
  let videoCount = 0
  let stickerCount = 0
  let audioCount = 0
  let linkCount = 0
  let reactionCount = 0
  let longest: ChatMessage | null = null
  const featured: FeaturedPhoto[] = []
  const reactedMessages: ChatMessage[] = []

  const allSocial = chat.messages.filter((message) => !isGameMessage(message))
  const socialMessages = showable.messages.filter((message) => !isGameMessage(message))
  const responsesById = collectPositiveResponses(chat.messages)
  const responseCounts = new Map(
    [...responsesById.entries()].map(([id, responses]) => [id, responses.length])
  )
  const messageEngagement = (message: ChatMessage) =>
    engagementScore(countedReactions(message).length, responsesById.get(message.id))

  chat.messages.forEach((message, index) => {
    const photos = message.attachments.filter((item) => item.kind === 'photo')
    photoCount += photos.length
    videoCount += message.attachments.filter((item) => item.kind === 'video').length
    stickerCount += message.attachments.filter((item) => item.kind === 'sticker').length
    audioCount += message.attachments.filter((item) => item.kind === 'audio').length
    if (photos.length) bump(photosByPerson, message.sender, photos.length)
    if (message.hasLink) linkCount += 1

    if (!isGameMessage(message)) {
      bump(messagesByPerson, message.sender)
      extractEmojis(message.text).forEach((emoji) => {
        if (GAME_EMOJI.has(emoji)) return
        const counts = emojiBySender.get(message.sender) ?? new Map<string, number>()
        bump(counts, emoji)
        emojiBySender.set(message.sender, counts)
      })
      if (message.timestampMs) {
        const date = new Date(message.timestampMs)
        hours[date.getHours()].count += 1
        const isoDate = localIsoDate(message.timestampMs)
        const day = days.get(isoDate)
        days.set(isoDate, { count: (day?.count ?? 0) + 1, ms: message.timestampMs })
        const dayMessages = messagesByDay.get(isoDate) ?? []
        dayMessages.push(message)
        messagesByDay.set(isoDate, dayMessages)
        if (date.getHours() >= 23 || date.getHours() < 5) bump(nightOwls, message.sender)
        if (date.getHours() >= 5 && date.getHours() < 9) bump(earlyBirds, message.sender)
      }
      if (!heavy.messages.has(message.id) && (!longest || message.text.length > longest.text.length)) longest = message
    }

    countedReactions(message).forEach((reaction) => {
      reactionCount += 1
      bump(reactionsGiven, reaction.from)
      bump(reactionTypes, reaction.value)
    })

    const shows = !heavy.messages.has(message.id)
    if (shows && countedReactions(message).length) reactedMessages.push(message)

    if (shows && !isGameMessage(message)) {
      photos.forEach((photo) => {
        const responses = responsesById.get(message.id) ?? []
        const item = {
          path: photo.path,
          sender: message.sender,
          reactionCount: countedReactions(message).length,
          responseCount: responses.length,
          messageId: message.id,
          reactions: countedReactions(message).map((reaction) => ({ value: reaction.value, from: reaction.from })),
          responses,
        }
        featured.push(item)
        const list = photosBySender.get(message.sender) ?? []
        list.push(item)
        photosBySender.set(message.sender, list)
      })
    }

    if (message.replyToId) {
      if (!shows) return
      const list = children.get(message.replyToId) ?? []
      list.push(message)
      children.set(message.replyToId, list)
    } else {
      const prev = chat.messages[index - 1]
      const gap = prev ? message.timestampMs - prev.timestampMs : Number.POSITIVE_INFINITY
      if (!isGameMessage(message) && (!prev || gap > 45 * 60 * 1000)) bump(starters, message.sender)
    }
  })

  const emojiCounts = collectChatEmojis(allSocial)
  GAME_EMOJI.forEach((emoji) => emojiCounts.delete(emoji))
  const topEmojis = sortRows(emojiCounts)
  const peakHourBucket = hours.reduce<HourBucket | null>(
    (best, bucket) => (!best || bucket.count > best.count ? bucket : best),
    null
  )

  let busiest: { isoDate: string; count: number; ms: number } | null = null
  days.forEach((day, isoDate) => {
    if (heavy.days.has(isoDate)) return
    if (!busiest || day.count > busiest.count) {
      busiest = { isoDate, count: day.count, ms: day.ms }
    }
  })
  const busiestDay = busiest as { isoDate: string; count: number; ms: number } | null

  let biggestReplyChain: ReplyChain | null = null
  showable.messages.forEach((message) => {
    if (message.replyToId && byId.has(message.replyToId)) return
    const replies = chainForRoot(message, children)
    const size = replies.length + 1
    if (size < 3) return
    if (!biggestReplyChain || size > biggestReplyChain.size) {
      biggestReplyChain = {
        rootId: message.id,
        rootSender: message.sender,
        rootText: messagePreview(message),
        size,
        participants: [...new Set([message.sender, ...replies.map((reply) => reply.sender)])],
        messages: [message, ...replies]
          .sort((a, b) => a.timestampMs - b.timestampMs)
          .slice(0, 12)
          .map(toSnippet),
      }
    }
  })

  photosBySender.forEach((list, sender) => {
    photosBySender.set(
      sender,
      list.map((photo) => ({
        ...photo,
        replyCount: photo.messageId ? children.get(photo.messageId)?.length ?? 0 : 0,
      }))
    )
  })
  featured.forEach((photo, index) => {
    featured[index] = {
      ...photo,
      replyCount: photo.messageId ? children.get(photo.messageId)?.length ?? 0 : 0,
    }
  })

  const rankedPeople = sortCounts(messagesByPerson)
  const rankedPhotos = sortCounts(photosByPerson)
  const topPhotographer = rankedPhotos[0]?.name
  const replyCounts = new Map<string, number>()
  children.forEach((replies, id) => replyCounts.set(id, replies.length))
  const withReplies = <T extends { id: string }>(item: T) => ({
    ...item,
    replyCount: replyCounts.get(item.id) ?? 0,
  })

  const peakHourMessages = peakHourBucket
    ? socialMessages.filter((message) => message.timestampMs && hourOf(message) === peakHourBucket.hour)
    : []
  const busiestDayMessages = busiestDay
    ? socialMessages.filter((message) => message.timestampMs && dayOf(message) === busiestDay.isoDate)
    : []
  const dayTalkers = new Map<string, number>()
  busiestDayMessages.forEach((message) => bump(dayTalkers, message.sender))

  const topEmoji = topEmojis[0]
  const emojiMessages = topEmoji
    ? socialMessages.filter((message) => extractEmojis(message.text).includes(topEmoji.label))
    : []

  const generatorOriginalName =
    chat.messages.find((message) => message.sentByMe)?.sender ??
    (chat.participants.includes('Me') ? 'Me' : chat.participants[0] ?? 'Me')

  const userMessages = allSocial.filter((message) => message.sender === generatorOriginalName)
  const userHours = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }))
  const userEmojis = new Map<string, number>()
  userMessages.forEach((message) => {
    if (message.timestampMs) userHours[hourOf(message)].count += 1
    extractEmojis(message.text).forEach((emoji) => bump(userEmojis, emoji))
  })
  const userPeak = userHours.reduce<HourBucket | null>(
    (best, bucket) => (!best || bucket.count > best.count ? bucket : best),
    null
  )
  const user: UserStats | null = userMessages.length
    ? {
        originalName: generatorOriginalName,
        name: generatorOriginalName,
        messageCount: userMessages.length,
        rank: Math.max(1, rankedPeople.findIndex((row) => row.name === generatorOriginalName) + 1),
        photoCount: photosByPerson.get(generatorOriginalName) ?? 0,
        reactionsGiven: reactionsGiven.get(generatorOriginalName) ?? 0,
        topEmoji: sortRows(userEmojis)[0] ?? null,
        peakHour: userPeak && userPeak.count > 0 ? userPeak : null,
      }
    : null

  const nightOwl = sortCounts(nightOwls)[0] ?? null
  const earlyBird = sortCounts(earlyBirds)[0] ?? null
  const conversationStarter = sortCounts(starters)[0] ?? null
  const longestMessage = longest as ChatMessage | null

  const gameStats = buildGames(chat.messages, chat.participants, english)

  const shareMessages = showable.messages
    .map((message, index) => ({ message, index }))
    .filter(({ message }) => message.links.some((link) => SOCIAL_SOURCES.has(link.source)))
  const sourceCounts = new Map<string, number>()
  const sharers = new Map<string, number>()
  shareMessages.forEach(({ message }) => {
    const source = message.links.find((link) => SOCIAL_SOURCES.has(link.source))?.source ?? 'other'
    bump(sourceCounts, source)
    bump(sharers, message.sender)
  })
  const rankedShares = shareMessages
    .map(({ message, index }) => {
      const link = message.links.find((item) => SOCIAL_SOURCES.has(item.source)) ?? message.links[0]
      const follow = showable.messages[index + 1]
      const title = link?.title || ''
      const authorMatch =
        title.match(/^(.*?)\s+\(@?([^)]+)\)/) ||
        title.match(/^(.*?)\s+on Instagram/i)
      const quoted = (link?.caption || title).match(/[“"]([^”"]+)[”"]/)
      return {
        snippet: toSnippet(message),
        source: link?.source ?? 'other',
        title: title || messagePreview(message),
        caption: quoted?.[1] || link?.caption || message.text || title || '',
        author: authorMatch?.[1]?.trim() || title || message.sender,
        handle: authorMatch?.[2]?.replace(/^@/, ''),
        url: link?.url,
        previewUrl: link?.previewUrl,
        laughScore: laughScoreFor(message, responsesById),
        followup:
          follow && follow.timestampMs - message.timestampMs < 30 * 60 * 1000 ? toSnippet(follow) : undefined,
      }
    })
    .sort(
      (a, b) =>
        b.laughScore - a.laughScore ||
        engagementScore(b.snippet.reactions.length, responsesById.get(b.snippet.id)) -
          engagementScore(a.snippet.reactions.length, responsesById.get(a.snippet.id))
    )
  const rankedMemes = showable.messages
    .map((message, index) => ({ message, index }))
    .filter(({ message }) => {
      // A picture sent with a link is the link's preview, not a photo.
      if (message.links.some((link) => SOCIAL_SOURCES.has(link.source) || link.source === 'tiktok')) return false
      return message.attachments.some((item) => item.kind === 'photo')
    })
    .flatMap(({ message, index }) =>
      message.attachments
        .filter((item) => item.kind === 'photo')
        .map((item) => {
          const lower = item.path.toLowerCase()
          const gif = lower.endsWith('.gif')
          const still = /\.(png|webp|bmp|jpe?g)$/.test(lower)
          if (!gif && !still) return null
          const reactions = countedReactions(message)
          const laughCount = reactions.filter((reaction) => isLaughReaction(reaction.value)).length
          if (!gif && laughCount < 1) return null
          return {
            snippet: toSnippet(message),
            path: item.path,
            kind: gif ? ('gif' as const) : ('meme' as const),
            laughScore: laughScoreFor(message, responsesById),
            laughCount,
            reactionCount: reactions.length,
            otherReactionCount: reactions.length - laughCount,
          }
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
    )
    .sort(
      (a, b) =>
        b.laughCount - a.laughCount ||
        b.laughScore - a.laughScore ||
        b.otherReactionCount - a.otherReactionCount ||
        b.reactionCount - a.reactionCount
    )
    .filter((item, index, list) => list.findIndex((other) => other.path === item.path) === index)
  onPart?.(0.1)
  const rankedVideos = showable.messages
    .flatMap((message) =>
      message.attachments
        .filter((item) => item.kind === 'video')
        .map((item) => {
          const reactions = countedReactions(message)
          const laughCount = reactions.filter((reaction) => isLaughReaction(reaction.value)).length
          const responses = responsesById.get(message.id)
          return {
            snippet: toSnippet(message),
            path: item.path,
            laughCount,
            laughScore: laughScoreFor(message, responsesById),
            reactionCount: reactions.length,
            engagement: engagementScore(reactions.length, responses),
            replyCount: replyCounts.get(message.id) ?? 0,
          }
        })
    )
    .sort(
      (a, b) =>
        b.laughCount - a.laughCount ||
        b.laughScore - a.laughScore ||
        b.engagement - a.engagement ||
        b.reactionCount - a.reactionCount ||
        b.replyCount - a.replyCount
    )
    .filter((item, index, list) => list.findIndex((other) => other.path === item.path) === index)
  const engagedVideos = rankedVideos.filter((item) => item.reactionCount + item.laughScore + item.replyCount > 0)
  const videoHits: VideoHit[] = (engagedVideos.length >= 3 ? engagedVideos : rankedVideos)
    .slice(0, 12)
    .map(({ snippet, path, laughScore, reactionCount }) => ({ snippet, path, laughScore, reactionCount }))
  const sharePool = [...SOCIAL_SOURCES].flatMap((source) =>
    rankedShares.filter((item) => item.source === source).slice(0, 20)
  )
  const funniest = sharePool
    .sort(
      (a, b) =>
        b.laughScore - a.laughScore ||
        engagementScore(b.snippet.reactions.length, responsesById.get(b.snippet.id)) -
          engagementScore(a.snippet.reactions.length, responsesById.get(a.snippet.id))
    )
    .filter((item, index, list) => list.findIndex((other) => other.snippet.id === item.snippet.id) === index)
  const preferredByPerson = [...new Set(shareMessages.map(({ message }) => message.sender))]
    .map((name) => {
      const counts = new Map<string, number>()
      shareMessages.forEach(({ message }) => {
        if (message.sender !== name) return
        const source = message.links.find((link) => SOCIAL_SOURCES.has(link.source))?.source ?? 'other'
        bump(counts, source)
      })
      const top = sortRows(counts)[0]
      return top ? { name, source: top.label, count: top.count } : null
    })
    .filter((row): row is { name: string; source: string; count: number } => Boolean(row))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  const rankedSharers = sortCounts(sharers)
  const shareStats: ShareStats | null = shareMessages.length
    ? {
        shareCount: shareMessages.length,
        sources: sortRows(sourceCounts),
        sharers: rankedSharers,
        topSource: sortRows(sourceCounts)[0]?.label ?? 'links',
        topSharer: rankedSharers[0] ?? null,
        preferredByPerson,
        funniest,
      }
    : null

  const lore: LoreHit[] = []
  let killer: { message: ChatMessage; gap: number; next?: ChatMessage } | null = null
  chat.messages.forEach((message, index) => {
    const next = chat.messages[index + 1]
    if (heavy.messages.has(message.id) || (next && heavy.messages.has(next.id))) return
    if (!next || !message.timestampMs || !next.timestampMs) return
    const gap = next.timestampMs - message.timestampMs
    if (gap < 4 * 60 * 60 * 1000) return
    if (!killer || gap > killer.gap) killer = { message, gap, next }
  })
  const chatKiller = killer as { message: ChatMessage; gap: number; next?: ChatMessage } | null
  if (chatKiller) {
    const hoursQuiet = Math.round(chatKiller.gap / (60 * 60 * 1000))
    lore.push({
      id: 'chat-killer',
      kicker: 'Longest silence',
      title: 'Chat went quiet',
      detail: `After this, nobody said anything for ${hoursQuiet} hours.`,
      message: toSnippet(chatKiller.message),
      followup: chatKiller.next ? toSnippet(chatKiller.next) : undefined,
    })
  }
  const mostDisliked = [...showable.messages]
    .map((message) => ({
      message,
      dislikes: countedReactions(message).filter((reaction) => isDislikeReaction(reaction.value)).length,
    }))
    .filter((item) => item.dislikes > 0)
    .sort(
      (a, b) =>
        b.dislikes - a.dislikes || countedReactions(b.message).length - countedReactions(a.message).length
    )[0]
  if (mostDisliked) {
    lore.push({
      id: 'downvoted',
      kicker: 'Dislikes',
      title: 'Most disliked',
      detail: `${mostDisliked.dislikes} dislike${mostDisliked.dislikes === 1 ? '' : 's'} landed on this one.`,
      message: toSnippet(mostDisliked.message),
    })
  }
  const ignored = [...socialMessages]
    .filter((message) => message.text.length >= 80 && countedReactions(message).length === 0)
    .map((message) => {
      const index = chat.messages.findIndex((item) => item.id === message.id)
      const next = chat.messages[index + 1]
      const gap = next && message.timestampMs ? next.timestampMs - message.timestampMs : 0
      return { message, gap }
    })
    .sort((a, b) => b.gap - a.gap || b.message.text.length - a.message.text.length)[0]
  if (ignored && ignored.gap >= 60 * 60 * 1000) {
    lore.push({
      id: 'ignored',
      kicker: 'No replies',
      title: 'No response',
      detail: 'No reactions. Then the chat went quiet.',
      message: toSnippet(ignored.message),
    })
  }

  const claimedMessages = new Set<string>()
  const claimedPhotos = new Set<string>()

  const replyChain = biggestReplyChain as ReplyChain | null
  replyChain?.messages.forEach((message) =>
    claimSnippet(message, claimedMessages, claimedPhotos)
  )

  lore.forEach((item) => {
    claimSnippet(item.message, claimedMessages, claimedPhotos)
    claimSnippet(item.followup, claimedMessages, claimedPhotos)
  })

  if (longestMessage && longestMessage.text.length >= 80) {
    claimSnippet(toSnippet(longestMessage), claimedMessages, claimedPhotos)
  }

  const mostReacted = [...socialMessages]
    .filter(
      (message) =>
        !claimedMessages.has(message.id) &&
        (countedReactions(message).length > 0 || responseScore(responsesById.get(message.id)) > 0)
    )
    .sort(
      (a, b) =>
        countedReactions(b).length - countedReactions(a).length ||
        messageEngagement(b) - messageEngagement(a) ||
        responseScore(responsesById.get(b.id)) - responseScore(responsesById.get(a.id)) ||
        a.timestampMs - b.timestampMs
    )
    .slice(0, 5)
    .map(toReacted)
  claimSnippets(mostReacted, claimedMessages, claimedPhotos)

  const moments = findMoments(showable.messages)

  const uniqueShares = (shareStats?.funniest ?? []).filter((item) => !claimedMessages.has(item.snippet.id))
  if (shareStats) shareStats.funniest = uniqueShares
  uniqueShares.slice(0, 8).forEach((item) => {
    claimSnippet(item.snippet, claimedMessages, claimedPhotos)
    claimSnippet(item.followup, claimedMessages, claimedPhotos)
  })

  onPart?.(0.2)
  const topPhrases = rankPhrases(socialMessages, 3, 48, 0, undefined, 6)
  onPart?.(0.3)

  const claimedEmojiExamples = topEmoji ? pickEvidence(emojiMessages, 16, [], claimedMessages, replyCounts, responseCounts) : []
  const emojiExamples = claimedEmojiExamples.length
    ? claimedEmojiExamples
    : topEmoji
      ? pickEvidence(emojiMessages, 16, [], undefined, replyCounts, responseCounts)
      : []
  const emojiScenes = emojiExamples.map((example) => {
    const index = showable.messages.findIndex((message) => message.id === example.id)
    const before = index > 0 ? showable.messages[index - 1] : null
    return {
      before: before && before.id !== example.id ? toSnippet(before) : null,
      message: example,
    }
  })
  claimSnippets(emojiExamples, claimedMessages, claimedPhotos)

  const emojiByPerson: PersonEmojis[] = rankedPeople.map((person) => ({
    name: person.name,
    emojis: sortRows(emojiBySender.get(person.name) ?? new Map()).slice(0, 5),
  }))
  const emojiExamplesByPerson: Record<string, Record<string, ReturnType<typeof pickEvidence>>> = {}
  emojiByPerson.forEach((person) => {
    emojiExamplesByPerson[person.name] = {}
    person.emojis.forEach((emoji) => {
      const pool = socialMessages.filter(
        (message) =>
          message.sender === person.name && extractEmojis(message.text).includes(emoji.label)
      )
      emojiExamplesByPerson[person.name][emoji.label] = pickEvidence(
        pool,
        28,
        [],
        undefined,
        replyCounts,
        responseCounts
      )
    })
  })

  const rankedReactions = sortRows(reactionTypes)
  const reactionExamples: Record<string, ReturnType<typeof toReacted>[]> = {}
  rankedReactions.forEach((reaction) => {
    reactionExamples[reaction.label] = [...reactedMessages]
      .filter((message) => countedReactions(message).some((item) => item.value === reaction.label))
      .sort(
        (a, b) =>
          countedReactions(b).filter((item) => item.value === reaction.label).length -
            countedReactions(a).filter((item) => item.value === reaction.label).length ||
          messageEngagement(b) - messageEngagement(a) ||
          responseScore(responsesById.get(b.id)) - responseScore(responsesById.get(a.id)) ||
          countedReactions(b).length - countedReactions(a).length ||
          a.timestampMs - b.timestampMs
      )
      .slice(0, 36)
      .map((message) => withReplies(toReacted(message)))
  })

  const photosByPersonStandouts: PersonPhotos[] = rankedPhotos.map((row) => {
    const photos = standoutPhotos(photosBySender.get(row.name) ?? [], 24)
    photos.forEach((photo) => claimPhoto(photo, claimedMessages, claimedPhotos))
    return { name: row.name, photos }
  })
  const photographerPhotos = photosByPersonStandouts.find((row) => row.name === topPhotographer)?.photos ?? []
  const featuredPhotoPaths = standoutPhotos(featured, 24)
  featuredPhotoPaths.forEach((photo) => claimPhoto(photo, claimedMessages, claimedPhotos))

  const coverCandidates = pickCoverCandidates(featured, showable.messages, replyCounts, responseCounts)

  const hourSamples = Array.from({ length: 24 }, (_, hour) => {
    const hourMessages = socialMessages.filter(
      (message) => message.timestampMs && hourOf(message) === hour
    )
    return spreadWindow(hourMessages, 28, undefined, messageEngagement)
  })
  const peakHourSamples = peakHourBucket ? hourSamples[peakHourBucket.hour] : []
  claimSnippets(peakHourSamples, claimedMessages, claimedPhotos)

  const rankedDays = [...days.entries()]
    .filter(([isoDate]) => !heavy.days.has(isoDate))
    .map(([isoDate, day]) => ({ isoDate, count: day.count, ms: day.ms }))
    .sort((a, b) => b.count - a.count || a.ms - b.ms)
    .slice(0, 5)

  const busiestDays = rankedDays.map((day) => {
    const dayMessages = socialMessages.filter(
      (message) => message.timestampMs && dayOf(message) === day.isoDate
    )
    const talkers = new Map<string, number>()
    dayMessages.forEach((message) => bump(talkers, message.sender))
    // The best of every ten minutes, so the whole day is covered, then the best of the rest.
    const slots = new Set<number>()
    const byEngagement = [...dayMessages].sort(
      (a, b) => messageEngagement(b) - messageEngagement(a) || a.timestampMs - b.timestampMs
    )
    const best = byEngagement.filter((message) => {
      const slot = Math.floor(message.timestampMs / 600000)
      return slots.has(slot) ? false : slots.add(slot)
    })
    const kept = new Set(best)
    byEngagement.forEach((message) => kept.size < DAY_SAMPLES && kept.add(message))
    const samples = [...kept].sort((a, b) => a.timestampMs - b.timestampMs).map(toSnippet)
    const minutes = new Map<string, number[]>()
    dayMessages.forEach((message) => {
      const date = new Date(message.timestampMs)
      const list = minutes.get(message.sender) ?? []
      list.push(date.getHours() * 60 + date.getMinutes())
      minutes.set(message.sender, list)
    })
    if (busiestDay && day.isoDate === busiestDay.isoDate) {
      claimSnippets(samples, claimedMessages, claimedPhotos)
    }
    return {
      isoDate: day.isoDate,
      count: day.count,
      label: formatDay(day.ms),
      topTalker: sortCounts(talkers)[0] ?? null,
      topPhrases: rankPhrases(dayMessages, 2, 3).map(({ label, count }) => ({ label, count })),
      sampleMessages: samples,
      posts: rankedPeople.map(({ name }) => ({ name, minutes: minutes.get(name) ?? [] })),
    }
  })
  const busiestDayStory = busiestDays[0] ?? null

  const dayActivity: WrappedStats['dayActivity'] = []
  if (chat.startMs && chat.endMs) {
    const cursor = new Date(chat.startMs)
    cursor.setHours(0, 0, 0, 0)
    const end = new Date(chat.endMs)
    end.setHours(0, 0, 0, 0)
    while (cursor.getTime() <= end.getTime()) {
      const isoDate = localIsoDate(cursor.getTime())
      const count = days.get(isoDate)?.count ?? 0
      dayActivity.push({ isoDate, count })
      cursor.setDate(cursor.getDate() + 1)
    }
  } else {
    days.forEach((day, isoDate) => dayActivity.push({ isoDate, count: day.count }))
    dayActivity.sort((a, b) => a.isoDate.localeCompare(b.isoDate))
  }

  onPart?.(0.4)
  const slang = english ? detectSlang(showable, english, { avoid: claimedMessages, limit: 32 }) : null
  slang?.words.forEach((word) => claimSnippets(word.examples.slice(0, 6), claimedMessages, claimedPhotos))
  const slangForms = new Set(slang?.words.flatMap((word) => word.forms) ?? [])
  onPart?.(0.5)
  const jokes = english ? findJokes(showable.messages, chat.participants, english, slangForms) : null
  onPart?.(0.75)
  const replay = findReplay(showable.messages)
  claimSnippets(replay?.messages ?? [], claimedMessages, claimedPhotos)
  const whoSaid = pickWhoSaid(
    showable.messages,
    rankedPeople.map((row) => row.name),
    generatorOriginalName,
    claimedMessages
  )
  claimSnippets(whoSaid?.rounds ?? [], claimedMessages, claimedPhotos)
  onPart?.(0.8)
  const profiles = profilePeople(chat, english, heavy.messages)
  const { awards, owners } = awardStars(chat, slang, profiles, claimedMessages, heavy.messages, english)
  const introPhotoPath = fallbackCoverPath(chat.groupPhotoPath, coverCandidates, featured)

  onPart?.(0.9)
  const stats: WrappedStats = {
    generatorOriginalName,
    messageCount: chat.messages.length,
    socialMessageCount: allSocial.length,
    participantCount: chat.participants.length,
    photoCount,
    videoCount,
    stickerCount,
    audioCount,
    linkCount,
    faceTimeCount: chat.faceTimeCount,
    reactionCount,
    startMs: chat.startMs,
    endMs: chat.endMs,
    messagesByPerson: rankedPeople,
    photosByPerson: rankedPhotos,
    reactionsGiven: sortCounts(reactionsGiven),
    hours,
    peakHour:
      peakHourBucket && peakHourBucket.count > 0
        ? {
            hour: peakHourBucket.hour,
            count: peakHourBucket.count,
            topPhrases: rankPhrases(peakHourMessages, 2, 3).map(({ label, count }) => ({ label, count })),
            sampleMessages: peakHourSamples,
          }
        : null,
    hourSamples,
    busiestDay: busiestDayStory,
    busiestDays,
    dayActivity,
    topEmojis,
    topEmojiStory: topEmoji
      ? { emoji: topEmoji.label, count: topEmoji.count, examples: emojiExamples, scenes: emojiScenes }
      : null,
    emojiByPerson,
    emojiExamplesByPerson,
    topReactions: rankedReactions,
    reactionExamples,
    introPhotoPath,
    coverCandidates,
    mostReacted,
    biggestReplyChain: replyChain,
    topPhrases,
    slang,
    orbit: buildOrbit(
      chat.messages,
      rankedPeople.map((row) => row.name)
    ),
    replay,
    whoSaid,
    jokes,
    longestMessage:
      longestMessage && longestMessage.text.length >= 80
        ? {
            sender: longestMessage.sender,
            text: longestMessage.text,
            length: longestMessage.text.length,
            snippet: toSnippet(longestMessage),
          }
        : null,
    conversationStarter,
    nightOwl,
    earlyBird,
    awards,
    featuredPhotoPaths,
    photographerPhotos,
    photosByPersonStandouts,
    gameStats,
    shareStats,
    memeHits: [],
    videoHits,
    moments,
    lore,
    user,
    cards: buildCards(chat, profiles, owners, user?.originalName ?? null, introPhotoPath, heavy.messages),
  }

  const freshMemes = freshFirst(rankedMemes, stats)
  const picked = new Set([
    ...freshMemes.filter((item) => item.kind === 'gif').slice(0, 72),
    ...freshMemes.filter((item) => item.kind !== 'gif').slice(0, 72),
  ])
  stats.memeHits = freshMemes
    .filter((item) => picked.has(item))
    .map(({ snippet, path, kind, laughScore }) => ({ snippet, path, kind, laughScore }))

  return attachChatContext(stats, showable)
}

// Photos in the order they are needed: what each slide opens with, what its filters show,
// and what is only seen by opening a message's thread.
export const collectPhotoPaths = (stats: WrappedStats) => {
  const opening = new Set<string>()
  const filters = new Set<string>()
  const threads = new Set<string>()
  const add = (path?: string) => {
    if (path) opening.add(path)
  }
  const addThread = (messages?: { photoPath?: string }[]) =>
    messages?.forEach((item) => {
      if (item.photoPath) threads.add(item.photoPath)
    })
  type Shown = {
    photoPath?: string
    context?: { photoPath?: string }[]
    thread?: { photoPath?: string }[]
  }
  const addMessage = (message?: Shown | null) => {
    if (!message) return
    add(message.photoPath)
    addThread(message.context)
    addThread(message.thread)
  }
  const addFiltered = (message: Shown) => {
    if (message.photoPath) filters.add(message.photoPath)
    addThread(message.context)
    addThread(message.thread)
  }
  add(stats.introPhotoPath)
  stats.cards.you?.photoPaths.forEach(add)
  stats.mostReacted.forEach(addMessage)
  stats.photographerPhotos.forEach((photo) => {
    add(photo.path)
    addThread(photo.thread)
  })
  stats.photosByPersonStandouts.forEach((person, index) =>
    person.photos.forEach((photo) => {
      ;(index ? filters : opening).add(photo.path)
      addThread(photo.thread)
    })
  )
  stats.featuredPhotoPaths.forEach((photo) => {
    add(photo.path)
    addThread(photo.thread)
  })
  stats.peakHour?.sampleMessages.forEach(addMessage)
  stats.hourSamples.forEach((samples) => samples.forEach(addFiltered))
  stats.busiestDay?.sampleMessages.forEach(addMessage)
  stats.busiestDays.forEach((day) => day.sampleMessages.forEach(addMessage))
  stats.topEmojiStory?.examples.forEach(addMessage)
  Object.values(stats.emojiExamplesByPerson).forEach((byEmoji) =>
    Object.values(byEmoji).forEach((examples) => examples.forEach(addFiltered))
  )
  stats.topPhrases.forEach((phrase) => phrase.examples.forEach(addMessage))
  stats.slang?.words.forEach((word) => word.examples.forEach(addMessage))
  stats.replay?.messages.forEach(addMessage)
  stats.whoSaid?.rounds.forEach(addMessage)
  stats.jokes?.jokes.forEach((joke) => {
    addMessage(joke.first)
    addMessage(joke.last)
  })
  stats.awards.forEach((award) => addMessage(award.evidence))
  // A game's messages only show once a thread is opened.
  stats.gameStats?.boards.forEach((board) =>
    board.posts.forEach((post) => addThread(post.snippet.thread))
  )
  stats.shareStats?.funniest.forEach((item) => {
    addMessage(item.snippet)
  })
  stats.memeHits.forEach((item) => {
    add(item.path)
    addMessage(item.snippet)
  })
  stats.videoHits?.forEach((item) => addMessage(item.snippet))
  stats.moments.forEach(addMessage)
  const topReaction = stats.topReactions[0]?.label
  Object.entries(stats.reactionExamples).forEach(([label, examples]) =>
    examples.forEach(label === topReaction ? addMessage : addFiltered)
  )
  opening.forEach((path) => filters.delete(path))
  return {
    opening: [...opening],
    filters: [...filters],
    threads: [...threads].filter((path) => !opening.has(path) && !filters.has(path)),
  }
}

import { extractEmojis } from '../parse/emoji'
import { collectChatEmojis } from '../parse/imessage-html'
import { ChatMessage, NormalizedChat } from '../parse/types'
import { fallbackCoverPath, pickCoverCandidates } from './cover'
import { countGridSquares, detectGame, isGameMessage } from './games'
import { isDislikeReaction, isLaughReaction, LAUGH_TEXT_RE } from './reactions'
import {
  attachChatContext,
  bump,
  formatDay,
  localIsoDate,
  messagePreview,
  spreadWindow,
  pickEvidence,
  rankPhrases,
  sortCounts,
  sortRows,
  toSnippet,
} from './helpers'
import {
  Award,
  FeaturedPhoto,
  GameStats,
  HourBucket,
  LoreHit,
  MemeHit,
  PersonEmojis,
  PersonPhotos,
  ReactedMessage,
  ReplyChain,
  ShareStats,
  UserStats,
  WrappedStats,
} from './types'

const SOCIAL_SOURCES = new Set(['twitter', 'instagram', 'tiktok', 'youtube', 'reddit'])
const GAME_EMOJI = new Set(['⬛', '⬜', '🟨', '🟩', '🟦', '🟪', '🟧', '⬛', '⬜'])

const cameraPhotoScore = (path: string) => {
  const lower = path.toLowerCase()
  if (/\.(heic|heif|heics)$/.test(lower)) return 3
  if (/\.(jpe?g|webp)$/.test(lower)) return 2
  if (/\.gif$/.test(lower)) return 1
  return 0
}

const isCameraPhoto = (path: string) => cameraPhotoScore(path) >= 2

const standoutPhotos = (photos: FeaturedPhoto[], limit: number, excludePaths?: Set<string>) => {
  const ranked = [...photos].filter((photo) => !excludePaths?.has(photo.path)).sort(
    (a, b) =>
      b.reactionCount - a.reactionCount ||
      (b.replyCount ?? 0) - (a.replyCount ?? 0) ||
      cameraPhotoScore(b.path) - cameraPhotoScore(a.path)
  )
  const camera = ranked.filter((photo) => isCameraPhoto(photo.path))
  const source = camera.length >= Math.min(3, limit) ? camera : ranked
  const loved = source.filter((photo) => photo.reactionCount >= 2)
  const reacted = source.filter((photo) => photo.reactionCount >= 1)
  const pool = [
    ...loved,
    ...reacted.filter((photo) => photo.reactionCount < 2),
    ...source.filter((photo) => photo.reactionCount < 1),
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

const laughScoreFor = (messages: ChatMessage[], index: number) => {
  const message = messages[index]
  let score = message.reactions.filter((reaction) => isLaughReaction(reaction.value)).length * 3
  for (let offset = 1; offset <= 3; offset += 1) {
    const next = messages[index + offset]
    if (!next) break
    if (next.timestampMs - message.timestampMs > 30 * 60 * 1000) break
    if (LAUGH_TEXT_RE.test(next.text) || extractEmojis(next.text).some((emoji) => emoji === '😂' || emoji === '💀')) {
      score += 2
    }
    score += next.reactions.filter((reaction) => isLaughReaction(reaction.value)).length
  }
  return score
}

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

const toReacted = (message: ChatMessage): ReactedMessage => ({
  id: message.id,
  sender: message.sender,
  text: messagePreview(message),
  reactionCount: message.reactions.length,
  reactions: message.reactions.map((reaction) => reaction.value),
  reactionDetails: message.reactions.map((reaction) => ({ value: reaction.value, from: reaction.from })),
  photoPath: message.attachments.find((item) => item.kind === 'photo')?.path,
  sentByMe: message.sentByMe,
  timestampMs: message.timestampMs,
  hasPhoto: message.attachments.some((item) => item.kind === 'photo'),
  linkTitle: message.links[0]?.title || message.links[0]?.caption,
  linkSource: message.links[0]?.source,
  replyToId: message.replyToId,
  replyCount: 0,
})

const hourOf = (message: ChatMessage) => new Date(message.timestampMs).getHours()
const dayOf = (message: ChatMessage) => localIsoDate(message.timestampMs)

export const computeStats = (chat: NormalizedChat): WrappedStats => {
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
  const byId = new Map(chat.messages.map((message) => [message.id, message]))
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

  const socialMessages = chat.messages.filter((message) => !isGameMessage(message))
  const gameMessages = chat.messages.filter((message) => isGameMessage(message))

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
      if (!longest || message.text.length > longest.text.length) longest = message
    }

    message.reactions.forEach((reaction) => {
      reactionCount += 1
      bump(reactionsGiven, reaction.from)
      bump(reactionTypes, reaction.value)
    })

    if (message.reactions.length) reactedMessages.push(message)

    if (!isGameMessage(message)) {
      photos.forEach((photo) => {
        const item = {
          path: photo.path,
          sender: message.sender,
          reactionCount: message.reactions.length,
          messageId: message.id,
          reactions: message.reactions.map((reaction) => ({ value: reaction.value, from: reaction.from })),
        }
        featured.push(item)
        const list = photosBySender.get(message.sender) ?? []
        list.push(item)
        photosBySender.set(message.sender, list)
      })
    }

    if (message.replyToId) {
      const list = children.get(message.replyToId) ?? []
      list.push(message)
      children.set(message.replyToId, list)
    } else {
      const prev = chat.messages[index - 1]
      const gap = prev ? message.timestampMs - prev.timestampMs : Number.POSITIVE_INFINITY
      if (!isGameMessage(message) && (!prev || gap > 45 * 60 * 1000)) bump(starters, message.sender)
    }
  })

  const emojiCounts = collectChatEmojis(socialMessages)
  GAME_EMOJI.forEach((emoji) => emojiCounts.delete(emoji))
  const topEmojis = sortRows(emojiCounts)
  const peakHourBucket = hours.reduce<HourBucket | null>(
    (best, bucket) => (!best || bucket.count > best.count ? bucket : best),
    null
  )

  let busiest: { isoDate: string; count: number; ms: number } | null = null
  days.forEach((day, isoDate) => {
    if (!busiest || day.count > busiest.count) {
      busiest = { isoDate, count: day.count, ms: day.ms }
    }
  })
  const busiestDay = busiest as { isoDate: string; count: number; ms: number } | null

  let biggestReplyChain: ReplyChain | null = null
  chat.messages.forEach((message) => {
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
  const topReaction = sortRows(reactionTypes)[0]

  const generatorOriginalName =
    chat.messages.find((message) => message.sentByMe)?.sender ??
    (chat.participants.includes('Me') ? 'Me' : chat.participants[0] ?? 'Me')

  const userMessages = socialMessages.filter((message) => message.sender === generatorOriginalName)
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
  const userReacted = [...userMessages]
    .filter((message) => message.reactions.length)
    .sort((a, b) => b.reactions.length - a.reactions.length)[0]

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
        mostReacted: userReacted ? toReacted(userReacted) : null,
        sampleMessages: [],
      }
    : null

  const nightOwl = sortCounts(nightOwls)[0] ?? null
  const earlyBird = sortCounts(earlyBirds)[0] ?? null
  const conversationStarter = sortCounts(starters)[0] ?? null
  const reactionDealer = sortCounts(reactionsGiven)[0] ?? null
  const longestMessage = longest as ChatMessage | null

  const awards: Award[] = []
  if (reactionDealer) {
    awards.push({
      title: 'Reaction dealer',
      winner: reactionDealer.name,
      detail: `${reactionDealer.count.toLocaleString()} reactions given`,
      evidence: null,
    })
  }
  if (conversationStarter) {
    awards.push({
      title: 'Conversation starter',
      winner: conversationStarter.name,
      detail: `${conversationStarter.count.toLocaleString()} conversation openers`,
      evidence: null,
    })
  }
  if (nightOwl) {
    awards.push({
      title: 'Night owl',
      winner: nightOwl.name,
      detail: `${nightOwl.count.toLocaleString()} late messages`,
      evidence: null,
    })
  }
  if (earlyBird) {
    awards.push({
      title: 'Early bird',
      winner: earlyBird.name,
      detail: `${earlyBird.count.toLocaleString()} morning messages`,
      evidence: null,
    })
  }
  if (longestMessage && longestMessage.text.length >= 80) {
    awards.push({
      title: 'Longest message',
      winner: longestMessage.sender,
      detail: `${longestMessage.text.length.toLocaleString()} characters`,
      evidence: toSnippet(longestMessage),
    })
  }

  const gameCounts = new Map<string, number>()
  const gamePlayers = new Map<string, number>()
  const scoredGames = new Map<string, Array<{ name: string; score: string; value: number; higherIsBetter: boolean }>>()
  gameMessages.forEach((message) => {
    const game = detectGame(message)
    if (!game) return
    bump(gameCounts, game.name)
    bump(gamePlayers, message.sender)
    if (game.scoreLabel && Number.isFinite(game.scoreValue)) {
      const list = scoredGames.get(game.name) ?? []
      list.push({
        name: message.sender,
        score: game.scoreLabel,
        value: game.scoreValue as number,
        higherIsBetter: Boolean(game.higherIsBetter),
      })
      scoredGames.set(game.name, list)
    }
  })
  const gameRecords = [...scoredGames.entries()].map(([game, rows]) => {
    const higherIsBetter = rows[0]?.higherIsBetter ?? true
    const ranked = [...rows].sort((a, b) => (higherIsBetter ? b.value - a.value : a.value - b.value))
    return {
      game,
      best: ranked[0] ? { name: ranked[0].name, score: ranked[0].score } : undefined,
      worst: ranked[ranked.length - 1]
        ? { name: ranked[ranked.length - 1].name, score: ranked[ranked.length - 1].score }
        : undefined,
    }
  })
  const gameStats: GameStats | null = gameMessages.length
    ? {
        playCount: gameMessages.length,
        games: sortRows(gameCounts),
        players: sortCounts(gamePlayers),
        topGame: sortRows(gameCounts)[0]?.label ?? 'Daily games',
        highlights: [],
        records: gameRecords,
      }
    : null

  const shareMessages = chat.messages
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
      const follow = chat.messages[index + 1]
      const title = link?.title || ''
      const authorMatch =
        title.match(/^(.*?)\s+\(@?([^)]+)\)/) ||
        title.match(/^(.*?)\s+on Instagram/i) ||
        title.match(/^(.*?)\s+on TikTok/i)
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
        laughScore: laughScoreFor(chat.messages, index),
        followup:
          follow && follow.timestampMs - message.timestampMs < 30 * 60 * 1000 ? toSnippet(follow) : undefined,
      }
    })
    .sort((a, b) => b.laughScore - a.laughScore || b.snippet.reactions.length - a.snippet.reactions.length)
  const rankedMemes = chat.messages
    .map((message, index) => ({ message, index }))
    .filter(({ message }) => {
      if (message.links.some((link) => SOCIAL_SOURCES.has(link.source))) return false
      return message.attachments.some((item) => item.kind === 'photo')
    })
    .flatMap(({ message, index }) =>
      message.attachments
        .filter((item) => item.kind === 'photo')
        .map((item) => {
          const lower = item.path.toLowerCase()
          const gif = lower.endsWith('.gif')
          const graphic = /\.(png|webp|bmp|gif)$/.test(lower)
          if (!graphic) return null
          return {
            snippet: toSnippet(message),
            path: item.path,
            kind: gif ? ('gif' as const) : ('meme' as const),
            laughScore: laughScoreFor(chat.messages, index),
            graphic,
            reactionCount: message.reactions.length,
          }
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
    )
    .filter((item) => item.reactionCount >= 1 || item.laughScore >= 2 || item.kind === 'gif')
    .sort(
      (a, b) =>
        b.reactionCount - a.reactionCount ||
        b.laughScore - a.laughScore ||
        Number(b.graphic) - Number(a.graphic)
    )
    .filter((item, index, list) => list.findIndex((other) => other.path === item.path) === index)
  const topGifs = rankedMemes.filter((item) => item.kind === 'gif').slice(0, 16)
  const topMemes = rankedMemes.filter((item) => item.kind !== 'gif').slice(0, 32)
  const memeHits: MemeHit[] = [...topGifs, ...topMemes]
    .sort(
      (a, b) =>
        b.reactionCount - a.reactionCount ||
        b.laughScore - a.laughScore ||
        Number(b.kind === 'gif') - Number(a.kind === 'gif')
    )
    .map(({ snippet, path, kind, laughScore }) => ({ snippet, path, kind, laughScore }))
  const sharePool = [...SOCIAL_SOURCES].flatMap((source) =>
    rankedShares.filter((item) => item.source === source).slice(0, 20)
  )
  const funniest = sharePool
    .sort((a, b) => b.laughScore - a.laughScore)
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
  const mostDisliked = [...chat.messages]
    .map((message) => ({
      message,
      dislikes: message.reactions.filter((reaction) => isDislikeReaction(reaction.value)).length,
    }))
    .filter((item) => item.dislikes > 0)
    .sort((a, b) => b.dislikes - a.dislikes || b.message.reactions.length - a.message.reactions.length)[0]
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
    .filter((message) => message.text.length >= 80 && message.reactions.length === 0)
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

  const mostReacted = reactedMessages
    .filter((message) => !claimedMessages.has(message.id))
    .sort((a, b) => b.reactions.length - a.reactions.length || a.timestampMs - b.timestampMs)
    .slice(0, 5)
    .map(toReacted)
  claimSnippets(mostReacted, claimedMessages, claimedPhotos)

  awards.forEach((award) => {
    if (award.title === 'Longest message' && longestMessage) {
      award.evidence = toSnippet(longestMessage)
      return
    }
    if (award.title === 'Reaction dealer' && reactionDealer) {
      award.evidence =
        pickEvidence(
          chat.messages.filter((message) =>
            message.reactions.some((reaction) => reaction.from === reactionDealer.name)
          ),
          1,
          [],
          claimedMessages
        )[0] ?? null
    }
    if (award.title === 'Conversation starter' && conversationStarter) {
      award.evidence =
        pickEvidence(
          chat.messages.filter((message) => message.sender === conversationStarter.name),
          1,
          [],
          claimedMessages
        )[0] ?? null
    }
    if (award.title === 'Night owl' && nightOwl) {
      award.evidence =
        pickEvidence(
          chat.messages.filter((message) => {
            const hour = hourOf(message)
            return message.sender === nightOwl.name && (hour >= 23 || hour < 5)
          }),
          1,
          [],
          claimedMessages
        )[0] ?? null
    }
    if (award.title === 'Early bird' && earlyBird) {
      award.evidence =
        pickEvidence(
          chat.messages.filter((message) => {
            const hour = hourOf(message)
            return message.sender === earlyBird.name && hour >= 5 && hour < 9
          }),
          1,
          [],
          claimedMessages
        )[0] ?? null
    }
    claimSnippet(award.evidence, claimedMessages, claimedPhotos)
  })

  const gameHighlightPool = gameMessages.filter(
    (message) => countGridSquares(message.text) >= 4 || /#\d+|[1-6X]\/[4-6]/.test(message.text)
  )
  if (gameStats) {
    gameStats.highlights = pickEvidence(
      gameHighlightPool.length ? gameHighlightPool : gameMessages,
      12,
      [],
      claimedMessages,
      replyCounts
    )
    claimSnippets(gameStats.highlights, claimedMessages, claimedPhotos)
  }

  const uniqueShares = (shareStats?.funniest ?? []).filter((item) => !claimedMessages.has(item.snippet.id))
  if (shareStats) shareStats.funniest = uniqueShares
  uniqueShares.slice(0, 8).forEach((item) => {
    claimSnippet(item.snippet, claimedMessages, claimedPhotos)
    claimSnippet(item.followup, claimedMessages, claimedPhotos)
  })

  const topPhrases = rankPhrases(socialMessages, 3, 48, 0, undefined, 6)

  const claimedEmojiExamples = topEmoji ? pickEvidence(emojiMessages, 16, [], claimedMessages, replyCounts) : []
  const emojiExamples = claimedEmojiExamples.length
    ? claimedEmojiExamples
    : topEmoji
      ? pickEvidence(emojiMessages, 16, [], undefined, replyCounts)
      : []
  const emojiScenes = emojiExamples.map((example) => {
    const index = chat.messages.findIndex((message) => message.id === example.id)
    const before = index > 0 ? chat.messages[index - 1] : null
    return {
      before: before && before.id !== example.id ? toSnippet(before) : null,
      message: example,
    }
  })
  claimSnippets(emojiExamples, claimedMessages, claimedPhotos)

  const emojiExamplesByLabel: Record<string, ReturnType<typeof pickEvidence>> = {}
  topEmojis.forEach((emoji) => {
    const pool = socialMessages.filter((message) => extractEmojis(message.text).includes(emoji.label))
    const claimed = pickEvidence(pool, 16, [], claimedMessages, replyCounts)
    emojiExamplesByLabel[emoji.label] = claimed.length
      ? claimed
      : pickEvidence(pool, 16, [], undefined, replyCounts)
  })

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
        16,
        [],
        undefined,
        replyCounts
      )
    })
  })

  const topReactionMessages = topReaction
    ? [...reactedMessages]
        .filter(
          (message) =>
            !claimedMessages.has(message.id) &&
            message.reactions.some((reaction) => reaction.value === topReaction.label)
        )
        .sort(
          (a, b) =>
            b.reactions.filter((reaction) => reaction.value === topReaction.label).length -
              a.reactions.filter((reaction) => reaction.value === topReaction.label).length ||
            b.reactions.length - a.reactions.length ||
            a.timestampMs - b.timestampMs
        )
        .slice(0, 8)
    : []
  const topReactionMessage = topReactionMessages[0]
  claimSnippets(topReactionMessages.map(toReacted), claimedMessages, claimedPhotos)

  const rankedReactions = sortRows(reactionTypes)
  const reactionExamples: Record<string, ReturnType<typeof toReacted>[]> = {}
  rankedReactions.forEach((reaction) => {
    reactionExamples[reaction.label] = [...reactedMessages]
      .filter((message) => message.reactions.some((item) => item.value === reaction.label))
      .sort(
        (a, b) =>
          b.reactions.filter((item) => item.value === reaction.label).length -
            a.reactions.filter((item) => item.value === reaction.label).length ||
          b.reactions.length - a.reactions.length ||
          a.timestampMs - b.timestampMs
      )
      .slice(0, 24)
      .map((message) => withReplies(toReacted(message)))
  })

  const photosByPersonStandouts: PersonPhotos[] = rankedPhotos.map((row) => {
    const photos = standoutPhotos(photosBySender.get(row.name) ?? [], 24, claimedPhotos)
    photos.forEach((photo) => claimPhoto(photo, claimedMessages, claimedPhotos))
    return { name: row.name, photos }
  })
  const photographerPhotos = photosByPersonStandouts.find((row) => row.name === topPhotographer)?.photos ?? []
  const featuredPhotoPaths = standoutPhotos(featured, 24, claimedPhotos)
  featuredPhotoPaths.forEach((photo) => claimPhoto(photo, claimedMessages, claimedPhotos))

  const coverCandidates = pickCoverCandidates(featured, chat.messages, replyCounts)

  const hourSamples = Array.from({ length: 24 }, (_, hour) => {
    const hourMessages = socialMessages.filter(
      (message) => message.timestampMs && hourOf(message) === hour
    )
    return spreadWindow(hourMessages, 28)
  })
  const peakHourSamples = peakHourBucket ? hourSamples[peakHourBucket.hour] : []
  claimSnippets(peakHourSamples, claimedMessages, claimedPhotos)

  const rankedDays = [...days.entries()]
    .map(([isoDate, day]) => ({ isoDate, count: day.count, ms: day.ms }))
    .sort((a, b) => b.count - a.count || a.ms - b.ms)
    .slice(0, 5)

  const busiestDays = rankedDays.map((day) => {
    const dayMessages = socialMessages.filter(
      (message) => message.timestampMs && dayOf(message) === day.isoDate
    )
    const talkers = new Map<string, number>()
    dayMessages.forEach((message) => bump(talkers, message.sender))
    const samples = spreadWindow(dayMessages, 36)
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
    }
  })
  const busiestDayStory = busiestDays[0] ?? null

  const dayActivity: WrappedStats['dayActivity'] = []
  const samplesForDay = (isoDate: string, count: number) =>
    count ? pickEvidence(messagesByDay.get(isoDate) ?? [], 3) : []
  if (chat.startMs && chat.endMs) {
    const cursor = new Date(chat.startMs)
    cursor.setHours(0, 0, 0, 0)
    const end = new Date(chat.endMs)
    end.setHours(0, 0, 0, 0)
    while (cursor.getTime() <= end.getTime()) {
      const isoDate = localIsoDate(cursor.getTime())
      const count = days.get(isoDate)?.count ?? 0
      dayActivity.push({ isoDate, count, samples: samplesForDay(isoDate, count) })
      cursor.setDate(cursor.getDate() + 1)
    }
  } else {
    days.forEach((day, isoDate) =>
      dayActivity.push({ isoDate, count: day.count, samples: samplesForDay(isoDate, day.count) })
    )
    dayActivity.sort((a, b) => a.isoDate.localeCompare(b.isoDate))
  }

  if (user) {
    if (user.mostReacted && claimedMessages.has(user.mostReacted.id)) {
      const fallback = [...userMessages]
        .filter((message) => message.reactions.length && !claimedMessages.has(message.id))
        .sort((a, b) => b.reactions.length - a.reactions.length)[0]
      user.mostReacted = fallback ? toReacted(fallback) : user.mostReacted
    }
    if (user.mostReacted) claimSnippet(user.mostReacted, claimedMessages, claimedPhotos)
    user.sampleMessages = pickEvidence(userMessages, 16, [], claimedMessages, replyCounts)
    claimSnippets(user.sampleMessages, claimedMessages, claimedPhotos)
  }

  const stats: WrappedStats = {
    generatorOriginalName,
    messageCount: chat.messages.length,
    socialMessageCount: socialMessages.length,
    participantCount: chat.participants.length,
    photoCount,
    videoCount,
    stickerCount,
    audioCount,
    linkCount,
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
    emojiExamples: emojiExamplesByLabel,
    emojiByPerson,
    emojiExamplesByPerson,
    topReactions: rankedReactions,
    topReactionExample: topReactionMessage ? toReacted(topReactionMessage) : null,
    topReactionExamples: topReactionMessages.map(toReacted),
    reactionExamples,
    introPhotoPath: fallbackCoverPath(chat.groupPhotoPath, coverCandidates, featured),
    coverCandidates,
    mostReacted,
    biggestReplyChain: replyChain,
    topPhrases,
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
    memeHits,
    lore,
    user,
  }

  return attachChatContext(stats, chat)
}

export const collectPhotoPaths = (stats: WrappedStats) => {
  const paths = new Set<string>()
  const add = (path?: string) => {
    if (path) paths.add(path)
  }
  const addMessage = (message?: { photoPath?: string; context?: { photoPath?: string }[] } | null) => {
    if (!message) return
    add(message.photoPath)
    message.context?.forEach((item) => add(item.photoPath))
  }
  add(stats.introPhotoPath)
  stats.mostReacted.forEach(addMessage)
  stats.topReactionExamples.forEach(addMessage)
  stats.photographerPhotos.forEach((photo) => add(photo.path))
  stats.photosByPersonStandouts.forEach((person) => person.photos.forEach((photo) => add(photo.path)))
  stats.featuredPhotoPaths.forEach((photo) => add(photo.path))
  stats.peakHour?.sampleMessages.forEach(addMessage)
  stats.hourSamples.forEach((samples) => samples.forEach(addMessage))
  stats.busiestDay?.sampleMessages.forEach(addMessage)
  stats.busiestDays.forEach((day) => day.sampleMessages.forEach(addMessage))
  stats.dayActivity.forEach((day) => day.samples.forEach(addMessage))
  Object.values(stats.reactionExamples).forEach((examples) => examples.forEach(addMessage))
  stats.coverCandidates.forEach((candidate) => add(candidate.path))
  stats.topEmojiStory?.examples.forEach(addMessage)
  Object.values(stats.emojiExamples).forEach((examples) => examples.forEach(addMessage))
  Object.values(stats.emojiExamplesByPerson).forEach((byEmoji) =>
    Object.values(byEmoji).forEach((examples) => examples.forEach(addMessage))
  )
  stats.topEmojiStory?.scenes.forEach((scene) => {
    addMessage(scene.before)
    addMessage(scene.message)
  })
  addMessage(stats.topReactionExample)
  stats.topPhrases.forEach((phrase) => phrase.examples.forEach(addMessage))
  stats.biggestReplyChain?.messages.forEach(addMessage)
  stats.awards.forEach((award) => addMessage(award.evidence))
  stats.user?.sampleMessages.forEach(addMessage)
  addMessage(stats.user?.mostReacted)
  addMessage(stats.longestMessage?.snippet)
  stats.gameStats?.highlights.forEach(addMessage)
  stats.shareStats?.funniest.forEach((item) => {
    addMessage(item.snippet)
    addMessage(item.followup)
  })
  stats.memeHits.forEach((item) => {
    add(item.path)
    addMessage(item.snippet)
  })
  stats.lore.forEach((item) => {
    addMessage(item.message)
    addMessage(item.followup)
  })
  return [...paths]
}

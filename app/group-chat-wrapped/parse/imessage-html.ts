import { makeAttachment } from './attachments'
import { extractEmojis, isEmojiOnly } from './emoji'
import {
  ChatAttachment,
  ChatLink,
  ChatMessage,
  ChatReaction,
  NormalizedChat,
  ParseProgress,
  ShareSource,
} from './types'

const TAPBACK_RE = /^(.+?)\s+by\s+(.+)$/i
const REACTION_NOTICE_RE = /^Reacted\s+.+\s+to\s+/i
const MESSAGE_OPEN_RE = /<div class="message"(?:\s+id="([^"]*)")?\s*>/g

const decode = (value: string) =>
  value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

const parseTimestamp = (raw: string) => {
  const cleaned = raw.replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim()
  const ms = Date.parse(cleaned)
  return Number.isFinite(ms) ? ms : 0
}

const extractDivAt = (html: string, start: number) => {
  const openEnd = html.indexOf('>', start)
  if (openEnd < 0) return html.slice(start)
  let depth = 1
  let i = openEnd + 1
  while (i < html.length && depth > 0) {
    const nextOpen = html.indexOf('<div', i)
    const nextClose = html.indexOf('</div>', i)
    if (nextClose < 0) break
    if (nextOpen >= 0 && nextOpen < nextClose) {
      depth += 1
      i = nextOpen + 4
    } else {
      depth -= 1
      i = nextClose + 6
    }
  }
  return html.slice(start, i)
}

const stripNestedMessages = (messageHtml: string) => {
  const repliesAt = messageHtml.search(/<div class="replies">/)
  return repliesAt >= 0 ? messageHtml.slice(0, repliesAt) : messageHtml
}

const firstMatch = (html: string, re: RegExp) => html.match(re)?.[1] ?? ''

const guidFromHtml = (messageHtml: string, fallback: string) => {
  const href = firstMatch(messageHtml, /sms:\/\/open\?message-guid=([A-Za-z0-9-]+)/i)
  if (href) return href
  const id = firstMatch(messageHtml, /<div class="message" id="([^"]+)"/)
  if (id) return id.replace(/^r-/, '')
  return fallback
}

export const uniqueReactions = (reactions: ChatReaction[]): ChatReaction[] => {
  const seen = new Set<string>()
  const unique: ChatReaction[] = []
  reactions.forEach((reaction) => {
    const key = reaction.from.trim().toLowerCase()
    if (!key || seen.has(key)) return
    seen.add(key)
    unique.push(reaction)
  })
  return unique
}

const tapbackBlocks = (html: string) => {
  const blocks: string[] = []
  const open = /<div class="tapback">/g
  let match: RegExpExecArray | null
  while ((match = open.exec(html))) {
    blocks.push(extractDivAt(html, match.index))
  }
  return blocks
}

const parseReactions = (html: string): ChatReaction[] => {
  const reactions: ChatReaction[] = []
  tapbackBlocks(html).forEach((block) => {
    const stickerBy = decode(firstMatch(block, /<div class="sticker_tapback">([\s\S]*?)<\/div>/)).replace(
      /^by\s+/i,
      ''
    )
    if (stickerBy) {
      reactions.push({
        from: stickerBy,
        kind: 'sticker',
        value: decode(firstMatch(block, /<div class="sticker_name">([\s\S]*?)<\/div>/)) || 'Sticker',
      })
      return
    }
    const label = decode(firstMatch(block, /<span class="tapback">([\s\S]*?)<\/span>/) || block)
    const match = label.match(TAPBACK_RE)
    if (!match) return
    const value = match[1].trim()
    reactions.push({
      from: match[2].trim(),
      kind: isEmojiOnly(value) ? 'emoji' : 'tapback',
      value,
    })
  })
  return uniqueReactions(reactions)
}

const parseAttachments = (html: string): ChatAttachment[] => {
  const attachments: ChatAttachment[] = []
  const photoSrcs = [...html.matchAll(/<div class="attachment"><img src="([^"]+)"/g)]
  photoSrcs.forEach((match) => attachments.push(makeAttachment(match[1], 'photo')))

  const videoSrcs = [...html.matchAll(/<div class="attachment"><video[\s\S]*?<source src="([^"]+)"/g)]
  videoSrcs.forEach((match) => attachments.push(makeAttachment(match[1], 'video')))

  const audioSrcs = [...html.matchAll(/<audio[^>]*src="([^"]+)"/g)]
  audioSrcs.forEach((match) => attachments.push(makeAttachment(match[1], 'audio')))

  const stickerSrcs = [...html.matchAll(/<div class="sticker"><img src="([^"]+)"/g)]
  stickerSrcs.forEach((match) => attachments.push(makeAttachment(match[1], 'sticker')))

  const seen = new Set<string>()
  return attachments.filter((attachment) => {
    const key = `${attachment.kind}:${attachment.path}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const decodeHref = (value: string) =>
  value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .trim()

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return ''
  }
}

const sourceFromHost = (host: string): ShareSource => {
  if (host === 'x.com' || host.endsWith('.x.com') || host.includes('twitter.com') || host === 't.co') {
    return 'twitter'
  }
  if (host.includes('instagram.com')) return 'instagram'
  if (host.includes('tiktok.com')) return 'tiktok'
  if (host.includes('youtube.com') || host === 'youtu.be') return 'youtube'
  if (host.includes('reddit.com')) return 'reddit'
  return 'other'
}

const makeLink = (url: string, title = '', caption = '', previewUrl = ''): ChatLink | null => {
  const clean = decodeHref(url)
  if (!/^https?:\/\//i.test(clean)) return null
  const host = hostOf(clean)
  const preview = decodeHref(previewUrl)
  return {
    url: clean,
    host,
    source: sourceFromHost(host),
    title: decode(title),
    caption: decode(caption),
    previewUrl: /^https?:\/\//i.test(preview) ? preview : undefined,
  }
}

const parseLinks = (html: string): ChatLink[] => {
  const links: ChatLink[] = []
  const seen = new Set<string>()
  const add = (link: ChatLink | null) => {
    if (!link || seen.has(link.url)) return
    seen.add(link.url)
    links.push(link)
  }

  ;[...html.matchAll(/<div class="app"><a href="([^"]+)">([\s\S]*?)<\/a><\/div>/g)].forEach((match) => {
    const inner = match[2] ?? ''
    add(
      makeLink(
        match[1],
        firstMatch(inner, /<div class="caption">([\s\S]*?)<\/div>/) ||
          firstMatch(inner, /<div class="name">([\s\S]*?)<\/div>/),
        firstMatch(inner, /<div class="subcaption">([\s\S]*?)<\/div>/),
        firstMatch(inner, /<img[^>]+src="([^"]+)"/)
      )
    )
  })

  ;[...html.matchAll(/<a href="(https?:[^"]+)"/g)].forEach((match) => {
    add(makeLink(match[1]))
  })

  return links
}

const parseEditedText = (html: string) => {
  const block = html.match(/<div class="edited">([\s\S]*?)<\/div>/)?.[1] ?? ''
  if (!block) return ''
  const footer = block.match(/<tfoot>([\s\S]*?)<\/tfoot>/)?.[1] ?? ''
  const source = footer || block
  const cells = [...source.matchAll(/<td>([\s\S]*?)<\/td>/g)]
    .map((match) => decode(match[1]))
    .filter((text) => text && !/^Edited\b/i.test(text))
  return cells[cells.length - 1] ?? ''
}

const stripEditNotice = (text: string) =>
  text.replace(/^Edited\s+\d+\s+\w+\s+later\s*/i, '').trim()

const parseText = (html: string) => {
  const bubbles = [...html.matchAll(/<span class="bubble(?:\s[^"]*)?">([\s\S]*?)<\/span>/g)]
    .map((match) => stripEditNotice(decode(match[1])))
    .filter(Boolean)
  if (bubbles.length) return bubbles.join('\n').trim()
  const edited = parseEditedText(html)
  if (edited) return edited
  if (/digital_touch/i.test(html)) return 'a Digital Touch'
  if (/attachment_error/i.test(html)) return 'an attachment'
  return ''
}

export const parseGroupPhotoPath = (html: string) => {
  const announcements = [...html.matchAll(/<div class="announcement">([\s\S]*?)<\/div>/g)]
  for (let index = announcements.length - 1; index >= 0; index -= 1) {
    const block = announcements[index]?.[1] ?? ''
    if (!/group photo/i.test(block)) continue
    const src = block.match(/<img[^>]+src="([^"]+)"/)?.[1]
    if (src) return src
  }
  return ''
}

export const deduceSelfName = (titleHint: string, participants: string[]) => {
  const listed = titleHint
    .split(/[,&]/)
    .map((part) => part.trim())
    .filter((part) => part && !/^group chat$/i.test(part))
  if (listed.length < 2) return ''
  const others = new Set(participants.filter((name) => name !== 'Me'))
  const missing = listed.filter((name) => name !== 'Me' && !others.has(name))
  return missing.length === 1 ? missing[0] : ''
}

const mergeMessages = (existing: ChatMessage, incoming: ChatMessage): ChatMessage => {
  const reactions = [...existing.reactions]
  incoming.reactions.forEach((reaction) => {
    const already = reactions.some(
      (item) => item.from === reaction.from && item.value === reaction.value && item.kind === reaction.kind
    )
    if (!already) reactions.push(reaction)
  })
  const unique = uniqueReactions(reactions)
  reactions.length = 0
  reactions.push(...unique)

  const attachments = [...existing.attachments]
  incoming.attachments.forEach((attachment) => {
    if (!attachments.some((item) => item.path === attachment.path && item.kind === attachment.kind)) {
      attachments.push(attachment)
    }
  })

  return {
    ...existing,
    text: existing.text || incoming.text,
    timestampMs: existing.timestampMs || incoming.timestampMs,
    sender: existing.sender || incoming.sender,
    sentByMe: existing.sentByMe || incoming.sentByMe,
    replyToId: existing.replyToId || incoming.replyToId,
    hasLink: existing.hasLink || incoming.hasLink,
    links: [...existing.links, ...incoming.links.filter((link) => !existing.links.some((item) => item.url === link.url))],
    reactions,
    attachments,
  }
}

export const parseImessageHtml = (
  html: string,
  titleHint: string,
  onProgress?: (progress: ParseProgress) => void
): NormalizedChat => {
  onProgress?.({ stage: 'Reading transcript', pct: 8 })
  const starts: number[] = []
  MESSAGE_OPEN_RE.lastIndex = 0
  let openMatch: RegExpExecArray | null
  while ((openMatch = MESSAGE_OPEN_RE.exec(html))) starts.push(openMatch.index)
  onProgress?.({ stage: 'Finding messages', pct: 18 })

  const byId = new Map<string, ChatMessage>()
  const stack: { id: string; end: number }[] = []

  starts.forEach((start, index) => {
    const raw = extractDivAt(html, start)
    const end = start + raw.length
    while (stack.length && start >= stack[stack.length - 1].end) stack.pop()
    const parentId = stack[stack.length - 1]?.id
    const own = stripNestedMessages(raw)
    const text = parseText(own)
    const id = guidFromHtml(raw, `msg-${index}`)
    stack.push({ id, end })

    if (REACTION_NOTICE_RE.test(text)) return

    const sender = decode(firstMatch(own, /<span class="sender">([\s\S]*?)<\/span>/)) || 'Unknown'
    const timestampRaw =
      decode(firstMatch(own, /<span class="timestamp">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/)) ||
      decode(firstMatch(own, /<span class="timestamp">([\s\S]*?)<\/span>/))
    const sentByMe = /<div class="sent/.test(own) || sender === 'Me'
    const threadHref = firstMatch(own, /<span class="reply_anchor"><a[^>]*href="#([^"]+)"/)
    const replyToId =
      parentId ||
      (own.includes('reply_context') && threadHref ? threadHref.replace(/^r-/, '') : undefined)

    const links = parseLinks(own)
    const parsed: ChatMessage = {
      id,
      sender,
      sentByMe,
      timestampMs: parseTimestamp(timestampRaw),
      text,
      attachments: parseAttachments(own),
      reactions: parseReactions(own),
      replyToId: replyToId && replyToId !== id ? replyToId : undefined,
      hasLink: links.length > 0 || /<div class="app">/.test(own) || /<span class="bubble(?:\s[^"]*)?">[\s\S]*?<a /.test(own),
      links,
    }

    const existing = byId.get(id)
    byId.set(id, existing ? mergeMessages(existing, parsed) : parsed)

    if (index % 1500 === 0) {
      onProgress?.({
        stage: 'Reading messages',
        pct: 18 + Math.round((index / Math.max(starts.length, 1)) * 62),
      })
    }
  })

  const parsedMessages = [...byId.values()]
    .filter((message) => message.timestampMs || message.text || message.attachments.length)
    .sort((a, b) => a.timestampMs - b.timestampMs)

  const rawParticipants = [...new Set(parsedMessages.map((message) => message.sender))]
  const deducedSelfName = deduceSelfName(titleHint, rawParticipants) || undefined
  const messages = deducedSelfName
    ? parsedMessages.map((message) => ({
        ...message,
        sender: message.sender === deducedSelfName ? 'Me' : message.sender,
        sentByMe: message.sentByMe || message.sender === deducedSelfName,
        reactions: uniqueReactions(
          message.reactions.map((reaction) =>
            reaction.from === deducedSelfName ? { ...reaction, from: 'Me' } : reaction
          )
        ),
      }))
    : parsedMessages.map((message) => ({
        ...message,
        reactions: uniqueReactions(message.reactions),
      }))

  const participants = [...new Set(messages.map((message) => message.sender))].sort((a, b) =>
    a.localeCompare(b)
  )
  const times = messages.map((message) => message.timestampMs).filter(Boolean)
  onProgress?.({ stage: 'Transcript ready', pct: 84 })

  return {
    source: 'imessage-html',
    titleHint,
    participants,
    messages,
    startMs: times[0] ?? 0,
    endMs: times[times.length - 1] ?? 0,
    groupPhotoPath: parseGroupPhotoPath(html) || undefined,
    deducedSelfName,
  }
}

export const collectChatEmojis = (messages: ChatMessage[]) => {
  const counts = new Map<string, number>()
  messages.forEach((message) => {
    extractEmojis(message.text).forEach((emoji) => {
      counts.set(emoji, (counts.get(emoji) ?? 0) + 1)
    })
  })
  return counts
}

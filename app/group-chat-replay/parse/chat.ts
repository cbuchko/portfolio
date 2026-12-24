import { ChatLink, ChatReaction, ShareSource } from './types'

// One reaction a person, whichever comes first.
export const uniqueReactions = (reactions: ChatReaction[]): ChatReaction[] => {
  const seen = new Set<string>()
  return reactions.filter((reaction) => {
    const key = reaction.from.trim().toLowerCase()
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return ''
  }
}

const sourceFromHost = (host: string): ShareSource => {
  if (
    host === 'x.com' ||
    host.endsWith('.x.com') ||
    host.includes('twitter.com') ||
    host === 't.co'
  ) {
    return 'twitter'
  }
  if (host.includes('instagram.com')) return 'instagram'
  if (host.includes('tiktok.com')) return 'tiktok'
  if (host.includes('youtube.com') || host === 'youtu.be') return 'youtube'
  if (host.includes('reddit.com')) return 'reddit'
  return 'other'
}

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim()

export const makeLink = (
  url: string,
  title = '',
  caption = '',
  previewUrl = ''
): ChatLink | null => {
  const clean = url.trim()
  if (!/^https?:\/\//i.test(clean)) return null
  const host = hostOf(clean)
  const preview = previewUrl.trim()
  return {
    url: clean,
    host,
    source: sourceFromHost(host),
    title: oneLine(title),
    caption: oneLine(caption),
    previewUrl: /^https?:\/\//i.test(preview) ? preview : undefined,
  }
}

const REDIAL_MS = 60 * 1000

// There is one notice for each FaceTime. Calling straight back is still the same call.
export const countCalls = (times: Iterable<number>) =>
  [...times]
    .sort((a, b) => a - b)
    .filter((time, index, all) => !index || time - all[index - 1] >= REDIAL_MS).length

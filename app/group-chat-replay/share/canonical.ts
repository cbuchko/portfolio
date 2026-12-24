const decodeUrl = (value: string) => {
  try {
    return decodeURIComponent(value.replace(/&amp;/g, '&'))
  } catch {
    return value.replace(/&amp;/g, '&')
  }
}

const parsedUrl = (value: string) => {
  try {
    return new URL(decodeUrl(value))
  } catch {
    return null
  }
}

export const twitterStatusId = (url: string) =>
  decodeUrl(url).match(/(?:twitter\.com|x\.com)\/(?:[^/]+\/)?status\/(\d+)/i)?.[1] ?? null

export const instagramMedia = (url: string) => {
  const match = decodeUrl(url).match(/instagram\.com\/(?:[^/?#]+\/)?(p|reel|tv)\/([^/?#]+)/i)
  return match ? { kind: match[1].toLowerCase(), code: match[2] } : null
}

export const youtubeVideoId = (url: string) => {
  const parsed = parsedUrl(url)
  if (!parsed) return null
  if (parsed.hostname.includes('youtu.be')) return parsed.pathname.split('/').filter(Boolean)[0] ?? null
  if (parsed.searchParams.get('v')) return parsed.searchParams.get('v')
  const parts = parsed.pathname.split('/').filter(Boolean)
  if (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') return parts[1] ?? null
  return null
}

export const canonicalShareUrl = (url: string | undefined, source: string) => {
  if (!url) return null
  if (source === 'twitter') {
    const id = twitterStatusId(url)
    return id ? `https://x.com/i/status/${id}` : null
  }
  if (source === 'instagram') {
    const media = instagramMedia(url)
    return media ? `https://www.instagram.com/${media.kind}/${media.code}/` : null
  }
  if (source === 'youtube') {
    const id = youtubeVideoId(url)
    return id ? `https://www.youtube.com/watch?v=${id}` : null
  }
  const parsed = parsedUrl(url)
  if (!parsed) return null
  parsed.search = ''
  parsed.hash = ''
  return parsed.toString()
}

export const embedUrlForShare = (url: string | undefined, source: string) => {
  if (!url) return null
  if (source === 'twitter') {
    const id = twitterStatusId(url)
    return id
      ? `https://platform.twitter.com/embed/Tweet.html?id=${id}&dnt=true&theme=dark`
      : null
  }
  if (source === 'instagram') {
    const media = instagramMedia(url)
    return media ? `https://www.instagram.com/${media.kind}/${media.code}/embed` : null
  }
  if (source === 'youtube') {
    const id = youtubeVideoId(url)
    return id ? `https://www.youtube.com/embed/${id}` : null
  }
  return null
}

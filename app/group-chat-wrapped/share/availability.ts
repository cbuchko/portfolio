import { ShareHit } from '../stats/types'
import { canonicalShareUrl, instagramMedia, youtubeVideoId } from './canonical'

const availability = new Map<string, Promise<boolean>>()

const imageLoads = (src: string) =>
  new Promise<boolean>((resolve) => {
    const image = new Image()
    const finish = (ok: boolean) => {
      image.onload = null
      image.onerror = null
      resolve(ok)
    }
    const timer = window.setTimeout(() => finish(false), 8000)
    image.referrerPolicy = 'no-referrer'
    image.onload = () => {
      window.clearTimeout(timer)
      finish(true)
    }
    image.onerror = () => {
      window.clearTimeout(timer)
      finish(false)
    }
    image.src = src
  })

const fetchOk = async (url: string) => {
  try {
    const response = await fetch(url)
    return response.ok
  } catch {
    return false
  }
}

const fetchStatus = async (url: string) => {
  try {
    const response = await fetch(url)
    return response.status
  } catch {
    return 0
  }
}

const probeShare = async (item: ShareHit, photoUrls: Record<string, string>) => {
  if (item.source === 'gif') {
    return Boolean(item.snippet.photoPath && photoUrls[item.snippet.photoPath])
  }

  const canonical = canonicalShareUrl(item.url, item.source)
  if (!canonical) return false

  if (item.source === 'instagram') {
    const media = instagramMedia(item.url || canonical)
    return media ? imageLoads(`https://www.instagram.com/p/${media.code}/media/?size=m`) : false
  }

  if (item.source === 'youtube') {
    const id = youtubeVideoId(item.url || canonical)
    return id
      ? fetchOk(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`)
      : false
  }

  if (item.source === 'twitter') {
    return fetchOk(`https://publish.twitter.com/oembed?omit_script=true&url=${encodeURIComponent(canonical)}`)
  }

  if (item.source === 'tiktok') {
    const status = await fetchStatus(`https://www.tiktok.com/oembed?url=${encodeURIComponent(canonical)}`)
    return status !== 404
  }

  if (item.source === 'reddit') {
    return item.previewUrl ? imageLoads(item.previewUrl) : true
  }

  return true
}

export const publicPostAvailable = (source: string, canonicalUrl: string) =>
  shareStillAvailable({
    source,
    url: canonicalUrl,
    title: '',
    caption: '',
    author: '',
    laughScore: 0,
    snippet: {
      id: canonicalUrl,
      sender: '',
      text: '',
      timestampMs: 0,
      sentByMe: false,
      reactions: [],
      reactionDetails: [],
      hasPhoto: false,
    },
  })

export const shareStillAvailable = (item: ShareHit, photoUrls: Record<string, string> = {}) => {
  const key = `${item.source}:${item.url || item.snippet.id}:${item.snippet.photoPath || ''}`
  const cached = availability.get(key)
  if (cached) return cached
  const request = probeShare(item, photoUrls)
  availability.set(key, request)
  return request
}

const mapPool = async <T, R>(items: T[], limit: number, mapper: (item: T) => Promise<R>) => {
  const results: R[] = []
  let index = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index
      index += 1
      results[current] = await mapper(items[current])
    }
  })
  await Promise.all(workers)
  return results
}

export const pickLiveShares = async (
  items: ShareHit[],
  photoUrls: Record<string, string>,
  onProgress?: (loaded: number, total: number) => void
) => {
  const ranked = [...items].sort(
    (a, b) => b.laughScore - a.laughScore || b.snippet.reactions.length - a.snippet.reactions.length
  )
  const bySource = new Map<string, ShareHit[]>()
  ranked.forEach((item) => {
    const list = bySource.get(item.source) ?? []
    list.push(item)
    bySource.set(item.source, list)
  })

  const live: ShareHit[] = []
  const sources = [...bySource.entries()]
  let checked = 0
  const total = ranked.length
  onProgress?.(0, total)

  for (const [, sourceItems] of sources) {
    const kept: ShareHit[] = []
    for (let start = 0; start < sourceItems.length && kept.length < 20; start += 6) {
      const batch = sourceItems.slice(start, start + 6)
      const flags = await mapPool(batch, 4, (item) => shareStillAvailable(item, photoUrls))
      batch.forEach((item, index) => {
        checked += 1
        if (flags[index] && kept.length < 20) kept.push(item)
      })
      onProgress?.(Math.min(checked, total), total)
    }
    live.push(...kept)
  }

  return live.sort(
    (a, b) => b.laughScore - a.laughScore || b.snippet.reactions.length - a.snippet.reactions.length
  )
}

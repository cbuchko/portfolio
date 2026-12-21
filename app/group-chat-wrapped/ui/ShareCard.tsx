'use client'

import { ReactNode, useEffect, useRef, useState } from 'react'
import { formatTime } from '../stats/helpers'
import { ShareHit } from '../stats/types'
import { publicPostAvailable } from '../share/availability'
import { canonicalShareUrl, embedUrlForShare, twitterStatusId } from '../share/canonical'
import { TapbackCluster } from './TapbackCluster'

const initialFor = (name: string) => name.trim().slice(0, 1).toUpperCase() || '?'

declare global {
  interface Window {
    twttr?: { widgets?: { load: (node?: HTMLElement) => void } }
  }
}

let twitterWidgetsPromise: Promise<void> | null = null

const loadTwitterWidgets = () => {
  if (typeof window === 'undefined') return Promise.resolve()
  if (window.twttr?.widgets) return Promise.resolve()
  if (!twitterWidgetsPromise) {
    twitterWidgetsPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-gcw-twitter-widgets]')
      if (existing) {
        existing.addEventListener('load', () => resolve())
        existing.addEventListener('error', () => reject(new Error('Could not load X embeds.')))
        return
      }
      const script = document.createElement('script')
      script.src = 'https://platform.twitter.com/widgets.js'
      script.async = true
      script.dataset.gcwTwitterWidgets = 'true'
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Could not load X embeds.'))
      document.body.appendChild(script)
    })
  }
  return twitterWidgetsPromise
}

const PreviewImage = ({ src, alt }: { src: string; alt: string }) => {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
    // Public preview URLs already stored in the export; chat text is never sent with the request.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}

const TweetEmbed = ({ url, fallback }: { url: string; fallback: ReactNode }) => {
  const hostRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const statusId = twitterStatusId(url)

  useEffect(() => {
    const host = hostRef.current
    if (!host || !statusId) return
    let cancelled = false
    loadTwitterWidgets()
      .then(() => {
        if (cancelled || !hostRef.current) return
        window.twttr?.widgets?.load(hostRef.current)
        window.setTimeout(() => {
          if (!cancelled && hostRef.current && !hostRef.current.querySelector('iframe')) {
            setFailed(true)
          }
        }, 4000)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [statusId])

  if (!statusId || failed) return <>{fallback}</>

  return (
    <div ref={hostRef} className="gcw-embed gcw-embed-tweet">
      <blockquote className="twitter-tweet" data-theme="dark" data-dnt="true">
        <a
          href={`https://x.com/i/status/${statusId}`}
          onClick={(event) => event.preventDefault()}
        >
          {' '}
        </a>
      </blockquote>
    </div>
  )
}

const FrameEmbed = ({
  src,
  title,
  className,
}: {
  src: string
  title: string
  className: string
}) => (
  <iframe
    className={`gcw-embed ${className}`}
    src={src}
    title={title}
    loading="eager"
    referrerPolicy="strict-origin-when-cross-origin"
    allow="encrypted-media; picture-in-picture; fullscreen"
    allowFullScreen
  />
)

const PublicEmbed = ({
  source,
  canonical,
  embedUrl,
  title,
  className,
  fallback,
}: {
  source: string
  canonical: string
  embedUrl: string
  title: string
  className: string
  fallback: ReactNode
}) => {
  const [status, setStatus] = useState<'checking' | 'ready' | 'missing'>('checking')

  useEffect(() => {
    let cancelled = false
    publicPostAvailable(source, canonical).then((available) => {
      if (!cancelled) setStatus(available ? 'ready' : 'missing')
    })
    return () => {
      cancelled = true
    }
  }, [canonical, source])

  if (status !== 'ready') return <>{fallback}</>
  return <FrameEmbed src={embedUrl} title={title} className={className} />
}

export function ShareCard({
  item,
  photoUrls,
}: {
  item: ShareHit
  photoUrls: Record<string, string>
}) {
  const localPhoto = item.snippet.photoPath ? photoUrls[item.snippet.photoPath] : undefined
  const source = item.source
  const text = item.caption || item.snippet.text || item.title
  const canonical = canonicalShareUrl(item.url, source)
  const tiktokUser = canonical?.match(/tiktok\.com\/@([^/]+)/i)?.[1]
  const handle = tiktokUser || item.handle?.replace(/^@/, '')
  const author =
    tiktokUser ||
    item.author.replace(/^TikTok\s*[·•-]\s*/i, '').replace(/^Instagram\s*[·•-]\s*/i, '') ||
    item.snippet.sender
  const sharedBy = item.snippet.sender
  const time = item.snippet.timestampMs ? formatTime(item.snippet.timestampMs) : ''
  const embedUrl = embedUrlForShare(item.url, source)
  const preview = item.previewUrl

  const sharedFooter = (
    <footer className="gcw-share-by">
      Shared by {sharedBy}
      {item.laughScore ? ` · ${item.laughScore} laughs` : ''}
      {time ? ` · ${time}` : ''}
    </footer>
  )
  const shareReactions = (
    <TapbackCluster
      reactions={item.snippet.reactions}
      details={item.snippet.reactionDetails}
      sentByMe={item.snippet.sentByMe}
    />
  )

  const fallbackTweet = (
    <article className="gcw-tweet">
      <div className="gcw-tweet-avatar" aria-hidden="true">
        {initialFor(author)}
      </div>
      <div className="gcw-tweet-body">
        <header>
          <strong>{author}</strong>
          {handle ? <span>@{handle}</span> : null}
          <span className="gcw-tweet-x">𝕏</span>
        </header>
        {text && <p>{text}</p>}
        {localPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={localPhoto} alt={text || `Tweet shared by ${sharedBy}`} />
        ) : preview ? (
          <PreviewImage src={preview} alt={text || `Tweet shared by ${sharedBy}`} />
        ) : null}
      </div>
    </article>
  )

  if (source === 'twitter' && canonical) {
    return (
      <article className={`gcw-share-embed ${item.snippet.reactions.length ? 'has-tapbacks' : ''}`}>
        {shareReactions}
        <TweetEmbed url={canonical} fallback={fallbackTweet} />
        {sharedFooter}
      </article>
    )
  }

  const fallbackInstagram = (
    <article className="gcw-ig">
      <header>
        <span className="gcw-ig-avatar" aria-hidden="true">
          {initialFor(author)}
        </span>
        <strong>{handle || author}</strong>
      </header>
      {localPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={localPhoto} alt={text || `Instagram post shared by ${sharedBy}`} />
      ) : preview ? (
        <PreviewImage src={preview} alt={text || `Instagram post shared by ${sharedBy}`} />
      ) : (
        <div className="gcw-ig-fallback">Instagram post</div>
      )}
      {text ? (
        <p>
          <strong>{handle || author}</strong> {text}
        </p>
      ) : null}
      {canonical ? (
        <a className="gcw-share-open" href={canonical} target="_blank" rel="noreferrer">
          Open on Instagram
        </a>
      ) : null}
    </article>
  )

  const fallbackTiktok = (
    <article className="gcw-tiktok is-text">
      <header className="gcw-tiktok-brand">
        <span aria-hidden="true">♪</span>
        <strong>TikTok</strong>
      </header>
      {localPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={localPhoto} alt={text || `TikTok shared by ${sharedBy}`} />
      ) : preview ? (
        <PreviewImage src={preview} alt={text || `TikTok shared by ${sharedBy}`} />
      ) : (
        <div className="gcw-tiktok-fallback">TikTok video</div>
      )}
      <div className="gcw-tiktok-meta">
        <strong>@{handle || author}</strong>
        {text && <p>{text}</p>}
        {canonical ? (
          <a className="gcw-share-open" href={canonical} target="_blank" rel="noreferrer">
            Watch on TikTok
          </a>
        ) : null}
      </div>
    </article>
  )

  if (source === 'instagram' && embedUrl && canonical) {
    return (
      <article className={`gcw-share-embed ${item.snippet.reactions.length ? 'has-tapbacks' : ''}`}>
        {shareReactions}
        <PublicEmbed
          source="instagram"
          canonical={canonical}
          embedUrl={embedUrl}
          title={`Instagram post shared by ${sharedBy}`}
          className="gcw-embed-ig"
          fallback={fallbackInstagram}
        />
        {sharedFooter}
      </article>
    )
  }

  if (source === 'tiktok') {
    return (
      <article className={`gcw-share-embed ${item.snippet.reactions.length ? 'has-tapbacks' : ''}`}>
        {shareReactions}
        {fallbackTiktok}
        {sharedFooter}
      </article>
    )
  }

  if (source === 'youtube' && embedUrl) {
    return (
      <article className={`gcw-share-embed ${item.snippet.reactions.length ? 'has-tapbacks' : ''}`}>
        {shareReactions}
        <FrameEmbed src={embedUrl} title={item.title || `YouTube video shared by ${sharedBy}`} className="gcw-embed-yt" />
        {sharedFooter}
      </article>
    )
  }

  if (source === 'twitter') {
    return (
      <article className={`gcw-share-embed ${item.snippet.reactions.length ? 'has-tapbacks' : ''}`}>
        {shareReactions}
        {fallbackTweet}
        {sharedFooter}
      </article>
    )
  }

  if (source === 'instagram') {
    return (
      <article className={`gcw-share-embed ${item.snippet.reactions.length ? 'has-tapbacks' : ''}`}>
        {shareReactions}
        {fallbackInstagram}
        {sharedFooter}
      </article>
    )
  }

  if (source === 'youtube') {
    return (
      <article className={`gcw-yt ${item.snippet.reactions.length ? 'has-tapbacks' : ''}`}>
        {shareReactions}
        {localPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={localPhoto} alt={text || `YouTube video shared by ${sharedBy}`} />
        ) : preview ? (
          <PreviewImage src={preview} alt={text || `YouTube video shared by ${sharedBy}`} />
        ) : null}
        <div className="gcw-yt-meta">
          <strong>{item.title || text}</strong>
          <span>{author}</span>
          {sharedFooter}
        </div>
      </article>
    )
  }

  const redditTitle = (() => {
    if (item.title && !/^reddit$/i.test(item.title.trim())) return item.title
    if (item.caption && !/^reddit$/i.test(item.caption.trim())) return item.caption
    try {
      const slug = new URL(item.url || '').pathname.split('/').filter(Boolean).at(-1) ?? ''
      const decoded = decodeURIComponent(slug).replace(/[_-]+/g, ' ').trim()
      if (decoded && !/^[a-z0-9]{5,8}$/i.test(decoded)) return decoded
    } catch {
      return item.title || text
    }
    return item.title || text || 'Reddit post'
  })()

  if (source === 'reddit') {
    return (
      <article className={`gcw-source-card is-reddit is-title ${item.snippet.reactions.length ? 'has-tapbacks' : ''}`}>
        {shareReactions}
        <header>
          <span>Reddit</span>
        </header>
        <strong className="gcw-reddit-title">{redditTitle}</strong>
        {item.caption && item.caption !== redditTitle ? <p>{item.caption}</p> : null}
        <footer>
          <span>{sharedBy}</span>
          {item.laughScore ? <span>{item.laughScore} laughs</span> : null}
          {time ? <span>{time}</span> : null}
        </footer>
      </article>
    )
  }

  return (
    <article className={`gcw-source-card is-${source} ${item.snippet.reactions.length ? 'has-tapbacks' : ''}`}>
      {shareReactions}
      <header>
        <span>{source}</span>
        <strong>{author}</strong>
      </header>
      {localPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={localPhoto} alt={text || `Shared by ${sharedBy}`} />
      ) : preview ? (
        <PreviewImage src={preview} alt={text || `Shared by ${sharedBy}`} />
      ) : null}
      {text && <p>{text}</p>}
      <footer>
        <span>{sharedBy}</span>
        {item.laughScore ? <span>{item.laughScore} laughs</span> : null}
        {time ? <span>{time}</span> : null}
      </footer>
    </article>
  )
}

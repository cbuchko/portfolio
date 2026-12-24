'use client'

import { CSSProperties, memo, ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { formatShortDate, formatTime } from '../stats/helpers'
import { ShareHit } from '../stats/types'
import { canonicalShareUrl, embedUrlForShare } from '../share/canonical'
import { InstagramEmbed, TweetEmbed, YoutubeEmbed } from './Embeds'
import { TapbackCluster } from './TapbackCluster'
import { ThreadButton, useThreadTap } from './ThreadButton'

const initialFor = (name: string) => name.trim().slice(0, 1).toUpperCase() || '?'

const PreviewImage = ({ src, alt }: { src: string; alt: string }) => {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
    // Public preview URLs already saved with the message; chat text is never sent with the request.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}

const ShareShell = ({
  className,
  tap,
  reactions,
  children,
}: {
  className: string
  tap: ReturnType<typeof useThreadTap>
  reactions: ReactNode
  children: ReactNode
}) => {
  const hostRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState({ scale: 1, width: 0, height: 0 })

  useLayoutEffect(() => {
    const host = hostRef.current
    const inner = innerRef.current
    if (!host || !inner) return

    const update = () => {
      const track = host.closest('.gcw-carousel-track')
      const trackStyle = track ? getComputedStyle(track) : null
      const hostStyle = getComputedStyle(host)
      const availW = track
        ? track.clientWidth - parseFloat(trackStyle?.paddingLeft || '0') - parseFloat(trackStyle?.paddingRight || '0')
        : host.clientWidth
      const availH =
        host.clientHeight - parseFloat(hostStyle.paddingTop || '0') - parseFloat(hostStyle.paddingBottom || '0')
      const naturalW = inner.offsetWidth
      const naturalH = inner.offsetHeight
      if (availW < 8 || availH < 8 || naturalW < 8 || naturalH < 8) return
      const scale = Math.min(1, availW / naturalW, availH / naturalH)
      setFit((current) =>
        current.scale === scale && current.width === naturalW && current.height === naturalH
          ? current
          : { scale, width: naturalW, height: naturalH },
      )
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(host)
    observer.observe(inner)
    const track = host.closest('.gcw-carousel-track')
    if (track) observer.observe(track)
    const watchFrames = () => {
      inner.querySelectorAll('iframe').forEach((frame) => observer.observe(frame))
      update()
    }
    watchFrames()
    const mutations = new MutationObserver(watchFrames)
    mutations.observe(inner, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      mutations.disconnect()
    }
  }, [])

  const hasTapbacks = className.includes('has-tapbacks')

  return (
    <div
      className={`gcw-share-fit${hasTapbacks ? ' has-tapbacks' : ''}`}
      ref={hostRef}
    >
      <div
        className="gcw-share-fit-slot"
        style={
          fit.width
            ? { width: fit.width * fit.scale, height: fit.height * fit.scale }
            : undefined
        }
      >
        <div
          className="gcw-share-fit-inner"
          ref={innerRef}
          style={
            fit.scale === 1
              ? undefined
              : ({
                  transform: `scale(${fit.scale})`,
                  transformOrigin: 'top left',
                } as CSSProperties)
          }
        >
          <article className={`${className} ${tap.className}`} onClick={tap.onClick}>
            <div className="gcw-share-embed-body">{children}</div>
          </article>
        </div>
        {hasTapbacks ? <div className="gcw-share-reactions">{reactions}</div> : null}
      </div>
    </div>
  )
}

export const ShareCard = memo(function ShareCard({
  item,
  photoUrls,
  threadView,
  onGone,
}: {
  item: ShareHit
  photoUrls: Record<string, string>
  threadView?: boolean
  // The post has been deleted or made private since it was shared.
  onGone?: (id: string) => void
}) {
  const tap = useThreadTap(item.snippet, threadView)
  const localPhoto = item.snippet.photoPath ? photoUrls[item.snippet.photoPath] : undefined
  const source = item.source
  const text = item.caption || item.snippet.text || item.title
  const canonical = canonicalShareUrl(item.url, source)
  const handle = item.handle?.replace(/^@/, '')
  const author =
    item.author.replace(/^Instagram\s*[·•-]\s*/i, '') ||
    item.snippet.sender
  const sharedBy = item.snippet.sender
  const time = item.snippet.timestampMs
    ? `${formatShortDate(item.snippet.timestampMs)}, ${formatTime(item.snippet.timestampMs)}`
    : ''
  const embedUrl = embedUrlForShare(item.url, source)
  const youtubeShort = source === 'youtube' && /youtube\.com\/shorts\//i.test(item.url || '')
  const preview = item.previewUrl
  const gone = onGone ? () => onGone(item.snippet.id) : undefined

  const sharedFooter = (
    <footer className="gcw-share-by">
      <span>
        Shared by {sharedBy}
        {item.laughScore ? ` · ${item.laughScore} laughs` : ''}
        {time ? ` · ${time}` : ''}
      </span>
      {threadView ? null : <ThreadButton message={item.snippet} />}
    </footer>
  )
  const shareReactions = (
    <TapbackCluster
      reactions={item.snippet.reactions}
      details={item.snippet.reactionDetails}
    />
  )
  const shareChrome = item.snippet.reactions.length ? ' has-tapbacks' : ''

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

  if (source === 'twitter' && embedUrl) {
    return (
      <ShareShell
        className={`gcw-share-embed${shareChrome}`}
        tap={tap}
        reactions={shareReactions}
      >
        <TweetEmbed
          src={embedUrl}
          title={`Tweet shared by ${sharedBy}`}
          fallback={fallbackTweet}
          onGone={gone}
        />
        {sharedFooter}
      </ShareShell>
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

  if (source === 'instagram' && embedUrl && canonical) {
    return (
      <ShareShell
        className={`gcw-share-embed${shareChrome}`}
        tap={tap}
        reactions={shareReactions}
      >
        <InstagramEmbed
          canonical={canonical}
          src={embedUrl}
          title={`Instagram post shared by ${sharedBy}`}
          fallback={fallbackInstagram}
        />
        {sharedFooter}
      </ShareShell>
    )
  }

  if (source === 'youtube' && embedUrl) {
    return (
      <ShareShell
        className={`gcw-share-embed${shareChrome}`}
        tap={tap}
        reactions={shareReactions}
      >
        <YoutubeEmbed
          src={embedUrl}
          title={item.title || `YouTube video shared by ${sharedBy}`}
          short={youtubeShort}
        />
        {sharedFooter}
      </ShareShell>
    )
  }

  if (source === 'twitter') {
    return (
      <ShareShell
        className={`gcw-share-embed${shareChrome}`}
        tap={tap}
        reactions={shareReactions}
      >
        {fallbackTweet}
        {sharedFooter}
      </ShareShell>
    )
  }

  if (source === 'instagram') {
    return (
      <ShareShell
        className={`gcw-share-embed${shareChrome}`}
        tap={tap}
        reactions={shareReactions}
      >
        {fallbackInstagram}
        {sharedFooter}
      </ShareShell>
    )
  }

  if (source === 'youtube') {
    return (
      <ShareShell
        className={`gcw-yt${shareChrome}`}
        tap={tap}
        reactions={shareReactions}
      >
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
      </ShareShell>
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
      <ShareShell
        className={`gcw-source-card is-reddit is-title${shareChrome}`}
        tap={tap}
        reactions={shareReactions}
      >
        <header>
          <span>Reddit</span>
        </header>
        <strong className="gcw-reddit-title">{redditTitle}</strong>
        {item.caption && item.caption !== redditTitle ? <p>{item.caption}</p> : null}
        <footer>
          <span>{sharedBy}</span>
          {item.laughScore ? <span>{item.laughScore} laughs</span> : null}
          {time ? <span>{time}</span> : null}
          {threadView ? null : <ThreadButton message={item.snippet} />}
        </footer>
      </ShareShell>
    )
  }

  return (
    <ShareShell
      className={`gcw-source-card is-${source}${shareChrome}`}
      tap={tap}
      reactions={shareReactions}
    >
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
        {threadView ? null : <ThreadButton message={item.snippet} />}
      </footer>
    </ShareShell>
  )
})

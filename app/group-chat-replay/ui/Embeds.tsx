'use client'

import { ReactNode, RefObject, useEffect, useRef, useState } from 'react'
import { publicPostAvailable } from '../share/availability'

/*
 * Posts from other apps, shown with each app's own player.
 *
 * Only the post's public link is sent, never anything from the chat. A post starts loading shortly
 * before it scrolls into view, with a grey stand-in until the app says it has drawn it.
 */

type EmbedState = 'loading' | 'ready' | 'gone'

// How long to wait for an app to answer before showing the plain card.
const PATIENCE_MS = 15000

const useSoon = (ref: RefObject<HTMLElement | null>) => {
  const [soon, setSoon] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node || soon) return
    const options: IntersectionObserverInit & { scrollMargin?: string } = {
      root: node.closest('.gcw-recap-page'),
      rootMargin: '90% 0px',
      // Also reaches past the edges of the carousel.
      scrollMargin: '0px 900px',
    }
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && setSoon(true), options)
    watcher.observe(node)
    return () => watcher.disconnect()
  }, [ref, soon])
  return soon
}

const parsed = (data: unknown) => {
  if (typeof data !== 'string') return data
  try {
    return JSON.parse(data) as unknown
  } catch {
    return null
  }
}

const Waiting = ({ kind }: { kind: 'tweet' | 'ig' }) => (
  <div className={`gcw-embed-waiting is-${kind}`} aria-hidden="true">
    <i />
    <span />
    <span />
    <span />
  </div>
)

function PostFrame({
  src,
  title,
  fallback,
  onGone,
  read,
}: {
  src: string
  title: string
  fallback: ReactNode
  onGone?: () => void
  // Turns a message from the app into what it means for this post.
  read: (message: unknown) => { state?: EmbedState; height?: number } | null
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const goneRef = useRef(onGone)
  const soon = useSoon(hostRef)
  const [state, setState] = useState<EmbedState>('loading')
  const [height, setHeight] = useState<number>()

  useEffect(() => {
    goneRef.current = onGone
  }, [onGone])

  useEffect(() => {
    if (!soon) return
    const timer = window.setTimeout(
      () => setState((current) => (current === 'loading' ? 'gone' : current)),
      PATIENCE_MS
    )
    const onMessage = (event: MessageEvent) => {
      if (!frameRef.current || event.source !== frameRef.current.contentWindow) return
      const news = read(parsed(event.data))
      if (news?.height) setHeight(news.height)
      if (!news?.state) return
      setState(news.state)
      if (news.state === 'gone') goneRef.current?.()
    }
    window.addEventListener('message', onMessage)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('message', onMessage)
    }
  }, [soon, read])

  if (state === 'gone') return <>{fallback}</>

  return (
    <div
      ref={hostRef}
      className={`gcw-post is-tweet ${state === 'ready' ? 'is-ready' : ''}`}
      style={height ? { height } : undefined}
    >
      {state === 'loading' && <Waiting kind="tweet" />}
      {soon && (
        <iframe
          ref={frameRef}
          className="gcw-embed gcw-embed-tweet"
          src={src}
          title={title}
          scrolling="no"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      )}
    </div>
  )
}

const readTweet = (message: unknown) => {
  const news = (message as { 'twttr.embed'?: { method?: string; params?: Array<{ height?: number }> } } | null)?.[
    'twttr.embed'
  ]
  const method = news?.method?.replace('twttr.private.', '')
  if (method === 'resize') return { height: Math.ceil(Number(news?.params?.[0]?.height)) || undefined }
  if (method === 'rendered') return { state: 'ready' as const }
  if (method === 'no_results') return { state: 'gone' as const }
  return null
}

export const TweetEmbed = ({
  src,
  title,
  fallback,
  onGone,
}: {
  src: string
  title: string
  fallback: ReactNode
  onGone?: () => void
}) => <PostFrame src={src} title={title} fallback={fallback} onGone={onGone} read={readTweet} />

const instagramHeight = (data: unknown) => {
  const message = parsed(data) as { type?: unknown; details?: { height?: unknown } } | null
  if (message?.type !== 'MEASURE') return null
  const height = Number(message.details?.height)
  return Number.isFinite(height) && height >= 200 ? Math.ceil(height) : null
}

export const InstagramEmbed = ({
  canonical,
  src,
  title,
  fallback,
}: {
  canonical: string
  src: string
  title: string
  fallback: ReactNode
}) => {
  const hostRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const soon = useSoon(hostRef)
  const [found, setFound] = useState<boolean | null>(null)
  const [height, setHeight] = useState(740)

  useEffect(() => {
    if (!soon) return
    let cancelled = false
    publicPostAvailable('instagram', canonical).then((available) => {
      if (!cancelled) setFound(available)
    })
    const openedAt = Date.now()
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://www.instagram.com') return
      if (event.source !== frameRef.current?.contentWindow) return
      const next = instagramHeight(event.data)
      if (next) setHeight((current) => (next > current || Date.now() - openedAt < 4000 ? next : current))
    }
    window.addEventListener('message', onMessage)
    return () => {
      cancelled = true
      window.removeEventListener('message', onMessage)
    }
  }, [soon, canonical])

  if (found === false) return <>{fallback}</>
  return (
    <div ref={hostRef} className="gcw-post is-ig">
      {found ? (
        <iframe
          ref={frameRef}
          className="gcw-embed gcw-embed-ig"
          src={src}
          title={title}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          style={{ height }}
        />
      ) : (
        <Waiting kind="ig" />
      )}
    </div>
  )
}

export const YoutubeEmbed = ({ src, title, short }: { src: string; title: string; short: boolean }) => {
  const hostRef = useRef<HTMLDivElement>(null)
  const soon = useSoon(hostRef)
  return (
    <div ref={hostRef} className={`gcw-post gcw-embed-yt ${short ? 'is-short' : ''}`}>
      {soon && (
        <iframe
          className="gcw-embed"
          src={src}
          title={title}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      )}
    </div>
  )
}

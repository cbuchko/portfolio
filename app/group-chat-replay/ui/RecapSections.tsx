'use client'

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { formatHour, percent } from '../stats/helpers'
import { ChatSnippet, FeaturedPhoto, PersonCount, ReactedMessage, ShareHit, WrappedStats } from '../stats/types'
import { findLocalFile } from '../attachments/localFiles'
import { sourceLabel, StorySection } from '../story/slides'
import { Carousel } from './Carousel'
import { FilterControl } from './FilterControl'
import { beside, useRemote } from './remote'
import { MessageScatter } from './MessageScatter'
import { MessageThread } from './MessageThread'
import { Avatar } from './Avatar'
import { useLook } from './people'
import { Panels } from './Panels'
import { PersonEmojiBoard } from './PersonEmojiBoard'
import { ReactionCloud } from './ReactionCloud'
import { ReactionGlyph } from './ReactionGlyph'
import { ShareCard } from './ShareCard'
import { Toggle } from './Toggle'
import { useNear } from './useNear'
import { useRowsTradePlaces } from './useRowsTradePlaces'
import { TapbackCluster } from './TapbackCluster'
import { ThreadButton, useThreadTap } from './ThreadButton'
import { useVideoMedia } from './videoMediaContext'
import { VideoMessage } from './VideoMessage'
import { boxOf } from './bigScreen'

type BoardMode = 'messages' | 'photos' | 'reactions'

const BOARD_MODES: Array<{ value: BoardMode; label: string }> = [
  { value: 'messages', label: 'Messages' },
  { value: 'photos', label: 'Photos' },
  { value: 'reactions', label: 'Reactions given' },
]

const ALL_SHARE_LIMIT = 24
const ALL_SHARE_PER_SOURCE = 6
// More than fit on the biggest screens.
const FIT_MOST = 18

const reactionTotal = (item: {
  reactions?: string[] | { value: string }[]
  reactionCount?: number
}) => item.reactionCount ?? item.reactions?.length ?? 0

const responseTotal = (item: { responses?: { text: string }[]; responseCount?: number }) =>
  item.responseCount ?? item.responses?.length ?? 0

export const byEngagement = <
  T extends {
    reactions?: string[] | { value: string }[]
    reactionCount?: number
    responses?: { text: string }[]
    responseCount?: number
    replyCount?: number
    timestampMs?: number
  },
>(
  items: T[]
) =>
  [...items].sort(
    (a, b) =>
      reactionTotal(b) * 8 + responseTotal(b) * 2 - (reactionTotal(a) * 8 + responseTotal(a) * 2) ||
      reactionTotal(b) - reactionTotal(a) ||
      responseTotal(b) - responseTotal(a) ||
      (b.replyCount ?? 0) - (a.replyCount ?? 0) ||
      (a.timestampMs ?? 0) - (b.timestampMs ?? 0)
  )

const photoToSnippet = (photo: FeaturedPhoto): ChatSnippet => ({
  id: photo.messageId ?? photo.path,
  sender: photo.sender,
  text: '',
  timestampMs: 0,
  sentByMe: false,
  photoPath: photo.path,
  reactions: photo.reactions?.map((item) => item.value) ?? [],
  reactionDetails: photo.reactions,
  responses: photo.responses,
  hasPhoto: true,
  thread: photo.thread,
})

export const reactedToSnippet = (message: ReactedMessage): ChatSnippet => ({
  id: message.id,
  sender: message.sender,
  text: message.text,
  timestampMs: message.timestampMs,
  sentByMe: message.sentByMe,
  photoPath: message.photoPath,
  videoPath: message.videoPath,
  reactions: message.reactions,
  reactionDetails: message.reactionDetails,
  responses: message.responses,
  hasPhoto: message.hasPhoto,
  hasVideo: message.hasVideo,
  linkTitle: message.linkTitle,
  linkSource: message.linkSource,
  linkUrl: message.linkUrl,
  linkPreviewUrl: message.linkPreviewUrl,
  replyToId: message.replyToId,
  context: message.context,
  thread: message.thread,
})

const mixShares = (items: ShareHit[]) => {
  const counts = new Map<string, number>()
  const picked: ShareHit[] = []
  items.forEach((item) => {
    if (picked.length >= ALL_SHARE_LIMIT) return
    const used = counts.get(item.source) ?? 0
    if (used >= ALL_SHARE_PER_SOURCE) return
    counts.set(item.source, used + 1)
    picked.push(item)
  })
  if (picked.length < ALL_SHARE_LIMIT) {
    items.forEach((item) => {
      if (picked.length >= ALL_SHARE_LIMIT) return
      if (picked.some((chosen) => chosen.snippet.id === item.snippet.id)) return
      picked.push(item)
    })
  }
  return picked
}

export const RankList = ({ rows, total }: { rows: PersonCount[]; total: number }) => {
  const lookOf = useLook()
  const max = rows[0]?.count ?? 1
  const listRef = useRowsTradePlaces(rows)
  return (
    <ol className="gcw-leaderboard" ref={listRef}>
      {rows.map((row, index) => (
        <li key={row.name} className={index === 0 ? 'is-first' : ''}>
          <Avatar look={lookOf(row.name)} size="small" />
          <div className="gcw-leader-main">
            <div className="gcw-bar-meta">
              <span>{row.name}</span>
              <span>
                {row.count.toLocaleString()} · {percent(row.count, total)}%
              </span>
            </div>
            <div className="gcw-bar-track">
              <div className="gcw-bar-fill" style={{
                  transform: `translateX(${Math.max(1, (row.count / max) * 100) - 100}%)`,
                  background: lookOf(row.name).color,
                }}
              />
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}

export const SectionHead = ({ section }: { section: StorySection }) => (
  <header className="gcw-section-head">
    <h2>
      <span key={section.title} className="gcw-swap">{section.title}</span>
    </h2>
    {section.body && (
      <p className="gcw-body">
        <span key={section.body} className="gcw-swap">{section.body}</span>
      </p>
    )}
  </header>
)

export const FitMessages = memo(function FitMessages({
  messages,
  photoUrls,
  photosExpected,
  compact,
  preserveOrder,
}: {
  messages: ChatSnippet[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
  preserveOrder?: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const ordered = useMemo(
    () => (preserveOrder ? messages : byEngagement(messages)).slice(0, FIT_MOST),
    [messages, preserveOrder]
  )
  const packRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const host = hostRef.current
    const pack = packRef.current
    if (!host || !pack) return

    // Show every message that fits whole. One that doesn't is skipped, not cut off.
    // Everything is measured once, then lined up in rows the way the page will wrap them.
    const measure = () => {
      if (host.clientHeight < 24 || host.clientWidth < 24) return
      const items = [...pack.querySelectorAll<HTMLElement>(':scope > .gcw-fit-item')]
      items.forEach((item) => {
        item.hidden = false
        item.classList.remove('is-scrolling')
      })
      const style = getComputedStyle(pack)
      const gapX = parseFloat(style.columnGap) || 0
      const gapY = parseFloat(style.rowGap) || 0
      const room = pack.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) + 0.5
      const bottom = host.clientHeight + 2
      const boxes = items.map((item) => {
        const box = boxOf(item)
        return { width: box.width, height: box.height, above: parseFloat(getComputedStyle(item).marginTop) || 0 }
      })
      let top = parseFloat(style.paddingTop) || 0
      let left = 0
      let tallest = 0
      const fits = boxes.map(({ width, height, above }) => {
        const wraps = left > 0 && left + gapX + width > room
        const rowTop = wraps ? top + tallest + gapY : top
        if (!height || rowTop + above + height > bottom) return false
        tallest = wraps ? above + height : Math.max(tallest, above + height)
        left = wraps || !left ? width : left + gapX + width
        top = rowTop
        return true
      })
      // Nothing fits: show the first one and let it scroll.
      const none = !fits.includes(true)
      items.forEach((item, index) => {
        item.hidden = !fits[index] && !(none && index === 0)
        item.classList.toggle('is-scrolling', none && index === 0)
      })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    pack.addEventListener('load', measure, true)
    pack.addEventListener('error', measure, true)
    return () => {
      observer.disconnect()
      pack.removeEventListener('load', measure, true)
      pack.removeEventListener('error', measure, true)
    }
  }, [ordered, photoUrls])

  return (
    <div className="gcw-fit-host" ref={hostRef} aria-label="fitted messages">
      <div className="gcw-fit-messages" ref={packRef}>
        {ordered.map((message) => (
          <div key={message.id} className="gcw-fit-item">
            <MessageThread
              message={message}
              photoUrls={photoUrls}
              photosExpected={photosExpected}
              compact={compact}
            />
          </div>
        ))}
      </div>
    </div>
  )
})

function PhotoFigure({ photo, url }: { photo: FeaturedPhoto; url?: string }) {
  const message = photoToSnippet(photo)
  const tap = useThreadTap(message)
  return (
    <figure
      className={`gcw-photo-plain ${photo.reactions?.length ? 'has-tapbacks' : ''} ${tap.className}`}
      onClick={tap.onClick}
    >
      <TapbackCluster reactions={photo.reactions?.map((item) => item.value) ?? []} details={photo.reactions} />
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={`Photo from ${photo.sender}`} />
      ) : (
        <div className="gcw-photo-pending" />
      )}
      <figcaption>{photo.sender}</figcaption>
      <ThreadButton message={message} />
    </figure>
  )
}

export const PhotoCarousel = memo(function PhotoCarousel({
  photos,
  photoUrls,
  photosExpected,
  compact,
}: {
  photos: FeaturedPhoto[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) {
  const loaded = photos.filter((photo) => photoUrls[photo.path])
  const visible = loaded.length || !photosExpected ? loaded : photos
  if (!visible.length && !photosExpected) {
    return (
      <div className="gcw-empty">
        <strong>None of these photos could be found</strong>
        <p>They may only be saved in iCloud.</p>
      </div>
    )
  }
  if (!visible.length) {
    return (
      <div className="gcw-empty">
        <strong>Photos are still loading</strong>
        <p>They’ll show up here in a moment.</p>
      </div>
    )
  }
  return (
    <Carousel label="photos" compact={compact}>
      {byEngagement(visible).map((photo) => (
        <PhotoFigure key={photo.path} photo={photo} url={photoUrls[photo.path]} />
      ))}
    </Carousel>
  )
})

export const LeaderboardSection = memo(function LeaderboardSection({
  section,
  stats,
  socialTotal,
}: {
  section: StorySection
  stats: WrappedStats
  socialTotal: number
}) {
  const [boardMode, setBoardMode] = useState<BoardMode>('messages')
  useRemote(section.id, {
    step: (direction) => {
      const next = beside(BOARD_MODES.map((mode) => mode.value), boardMode, direction)
      if (next) setBoardMode(next)
      return Boolean(next)
    },
  })
  const boardRows =
    boardMode === 'photos'
      ? stats.photosByPerson
      : boardMode === 'reactions'
        ? stats.reactionsGiven
        : stats.messagesByPerson
  const boardTotal =
    boardMode === 'photos' ? stats.photoCount : boardMode === 'reactions' ? stats.reactionCount : socialTotal
  const displaySection = boardRows[0]
    ? {
        ...section,
        title:
          boardMode === 'photos'
            ? `${boardRows[0].name} is the paparazzi`
            : boardMode === 'reactions'
              ? `${boardRows[0].name} reacts to everything`
              : `${boardRows[0].name} was the MVP`,
        body: `${boardRows[0].count.toLocaleString()} ${
          boardMode === 'photos' ? 'photos' : boardMode === 'reactions' ? 'reactions' : 'messages'
        } · ${percent(boardRows[0].count, boardTotal)}% of the chat`,
      }
    : section

  return (
    <>
      <SectionHead section={displaySection} />
      <Toggle label="Leaderboard metric" value={boardMode} onChange={setBoardMode} options={BOARD_MODES} />
      <RankList rows={boardRows} total={boardTotal} />
    </>
  )
})

export const PhotosSection = memo(function PhotosSection({
  section,
  stats,
  photoUrls,
  photosExpected,
  compact,
}: {
  section: StorySection
  stats: WrappedStats
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) {
  const photoPeople = useMemo(
    () =>
      stats.photosByPersonStandouts.length
        ? stats.photosByPersonStandouts
        : [{ name: '', photos: stats.featuredPhotoPaths }],
    [stats.photosByPersonStandouts, stats.featuredPhotoPaths]
  )
  const [photoPerson, setPhotoPerson] = useState(photoPeople[0].name)
  const selectedPhotos = photoPeople.find((person) => person.name === photoPerson)?.photos ?? []
  const photosVisible = photosExpected
    ? selectedPhotos.length > 0
    : selectedPhotos.some((photo) => photoUrls[photo.path])
  const names = useMemo(() => photoPeople.map((person) => person.name), [photoPeople])
  const showPerson = useCallback(
    (name: string) => (
      <PhotoCarousel
        photos={photoPeople.find((person) => person.name === name)?.photos ?? []}
        photoUrls={photoUrls}
        photosExpected={photosExpected}
        compact={compact}
      />
    ),
    [photoPeople, photoUrls, photosExpected, compact]
  )

  return (
    <>
      <SectionHead section={section} />
      {photosVisible && photoPeople.length > 1 && (
        <div className="gcw-controls">
          <FilterControl
            label="Person"
            value={photoPerson}
            onChange={setPhotoPerson}
            options={photoPeople.map((person) => ({
              value: person.name,
              label: person.name,
            }))}
          />
        </div>
      )}
      <Panels options={names} active={photoPerson} render={showPerson} />
    </>
  )
})

export const VideosSection = memo(function VideosSection({
  section,
  stats,
  photosExpected,
  compact,
}: {
  section: StorySection
  stats: WrappedStats
  photosExpected?: boolean
  compact?: boolean
}) {
  const { attachments, failed } = useVideoMedia()
  const hits = stats.videoHits ?? []
  const videos = attachments.size
    ? hits.filter((video) => !failed.has(video.path) && findLocalFile(attachments, video.path))
    : hits
  if (!hits.length) return null
  if (!photosExpected) {
    return (
      <>
        <SectionHead section={section} />
        <div className="gcw-empty">
          <strong>None of these videos could be found</strong>
          <p>They may only be saved in iCloud.</p>
        </div>
      </>
    )
  }
  if (!videos.length) {
    return (
      <>
        <SectionHead section={section} />
        <div className="gcw-empty">
          <strong>None of these videos could be opened</strong>
          <p>This browser may not be able to play them.</p>
        </div>
      </>
    )
  }
  return (
    <>
      <SectionHead section={section} />
      <Carousel label="videos" compact={compact} oneByOne>
        {videos.map((video) => (
          <figure
            key={video.path}
            className={`gcw-photo-plain gcw-video-plain ${video.snippet.reactions.length ? 'has-tapbacks' : ''}`}
          >
            <TapbackCluster
              reactions={video.snippet.reactions}
              details={video.snippet.reactionDetails}
            />
            <VideoMessage path={video.path} sender={video.snippet.sender} />
            <figcaption>{video.snippet.sender}</figcaption>
            <ThreadButton message={video.snippet} />
          </figure>
        ))}
      </Carousel>
    </>
  )
})

const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const NO_MESSAGES: ChatSnippet[] = []

export const HoursSection = memo(function HoursSection({
  section,
  stats,
  photoUrls,
  photosExpected,
  compact,
}: {
  section: StorySection
  stats: WrappedStats
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) {
  const [selectedHour, setSelectedHour] = useState(stats.peakHour?.hour ?? 0)
  const hourBarsRef = useRef<HTMLDivElement>(null)
  const maxHour = Math.max(...stats.hours.map((hour) => hour.count), 1)
  const axisHours = [0, 6, 12, 18, 23]
  const displaySection = {
    ...section,
    title: selectedHour === stats.peakHour?.hour ? section.title : `What gets said at ${formatHour(selectedHour)}`,
    body: `${(stats.hours[selectedHour]?.count ?? 0).toLocaleString()} ${
      (stats.hours[selectedHour]?.count ?? 0) === 1 ? 'message' : 'messages'
    }`,
  }

  useEffect(() => {
    const bars = hourBarsRef.current
    const selected = bars?.querySelector<HTMLElement>('.gcw-hour.is-peak')
    if (!bars || !selected) return
    bars.scrollLeft = selected.offsetLeft - bars.clientWidth / 2 + selected.clientWidth / 2
  }, [selectedHour, compact])

  const showHour = useCallback(
    (hour: number) => (
      <MessageScatter
        messages={stats.hourSamples[hour] ?? NO_MESSAGES}
        photoUrls={photoUrls}
        photosExpected={photosExpected}
        compact={compact}
        resetKey={hour}
      />
    ),
    [stats.hourSamples, photoUrls, photosExpected, compact]
  )

  if (!stats.peakHour) return <SectionHead section={section} />

  return (
    <>
      <SectionHead section={displaySection} />
      <div className="gcw-hours">
        <div className="gcw-hour-bars" ref={hourBarsRef}>
          {stats.hours.map((hour) => (
            <button
              key={hour.hour}
              type="button"
              className={`gcw-hour ${hour.hour === selectedHour ? 'is-peak' : ''}`}
              onClick={() => setSelectedHour(hour.hour)}
              aria-label={`${formatHour(hour.hour)}, ${hour.count.toLocaleString()} messages`}
            >
              <div
                className="gcw-hour-fill"
                style={{ height: `${Math.max(4, (hour.count / maxHour) * 100)}%` }}
              />
            </button>
          ))}
        </div>
        <div className="gcw-hour-axis">
          {axisHours.map((hour) => (
            <span key={hour} style={{ left: `${(hour / 23) * 100}%` }}>
              {formatHour(hour)}
            </span>
          ))}
        </div>
      </div>
      <Panels options={HOURS} active={selectedHour} render={showHour} />
    </>
  )
})

export const EmojiSection = memo(function EmojiSection({
  section,
  stats,
  photoUrls,
  photosExpected,
  compact,
}: {
  section: StorySection
  stats: WrappedStats
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) {
  const emojiPeople = stats.emojiByPerson ?? []
  const firstEmojiPerson = emojiPeople.find((person) => person.emojis[0]) ?? emojiPeople[0]
  const [selectedEmojiPerson, setSelectedEmojiPerson] = useState(firstEmojiPerson?.name ?? '')
  const [selectedEmoji, setSelectedEmoji] = useState(firstEmojiPerson?.emojis[0]?.label ?? '')
  const selectedEmojiPersonRow =
    emojiPeople.find((person) => person.name === selectedEmojiPerson) ?? firstEmojiPerson
  const selectedEmojiRow =
    selectedEmojiPersonRow?.emojis.find((emoji) => emoji.label === selectedEmoji) ??
    selectedEmojiPersonRow?.emojis[0]
  const choices = useMemo(
    () => (stats.emojiByPerson ?? []).flatMap((person) => person.emojis.map((emoji) => `${person.name}\n${emoji.label}`)),
    [stats.emojiByPerson]
  )
  const showChoice = useCallback(
    (choice: string) => {
      const [name, emoji] = choice.split('\n')
      return (
        <FitMessages
          messages={stats.emojiExamplesByPerson?.[name]?.[emoji] ?? NO_MESSAGES}
          photoUrls={photoUrls}
          photosExpected={photosExpected}
          compact={compact}
        />
      )
    },
    [stats.emojiExamplesByPerson, photoUrls, photosExpected, compact]
  )
  const displaySection =
    selectedEmojiPersonRow && selectedEmojiRow
      ? {
          ...section,
          body: `${selectedEmojiPersonRow.name} sent ${selectedEmojiRow.label} ${selectedEmojiRow.count.toLocaleString()} ${
            selectedEmojiRow.count === 1 ? 'time' : 'times'
          }`,
        }
      : section

  if (!emojiPeople.length) return <SectionHead section={section} />

  return (
    <>
      <SectionHead section={displaySection} />
      <div className="gcw-emoji-layout">
        <PersonEmojiBoard
          people={emojiPeople}
          selectedPerson={selectedEmojiPersonRow?.name ?? ''}
          selectedEmoji={selectedEmojiRow?.label ?? ''}
          onSelect={(person, emoji) => {
            setSelectedEmojiPerson(person)
            setSelectedEmoji(emoji)
          }}
        />
        <div className="gcw-emoji-examples">
          <Panels
            options={choices}
            active={`${selectedEmojiPersonRow?.name}\n${selectedEmojiRow?.label}`}
            render={showChoice}
          />
        </div>
      </div>
    </>
  )
})

export const ReactionsSection = memo(function ReactionsSection({
  section,
  stats,
  photoUrls,
  photosExpected,
  compact,
}: {
  section: StorySection
  stats: WrappedStats
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) {
  const [selected, setSelected] = useState(stats.topReactions[0]?.label ?? '')
  const labels = useMemo(() => stats.topReactions.map((reaction) => reaction.label), [stats.topReactions])
  const times = stats.topReactions.find((reaction) => reaction.label === selected)?.count ?? 0
  const showReaction = useCallback(
    (label: string) => (
      <FitMessages
        messages={(stats.reactionExamples[label] ?? []).map(reactedToSnippet)}
        photoUrls={photoUrls}
        photosExpected={photosExpected}
        compact={compact}
        preserveOrder
      />
    ),
    [stats.reactionExamples, photoUrls, photosExpected, compact]
  )

  return (
    <>
      <header className="gcw-section-head">
        <h2>{section.title}</h2>
        <p className="gcw-body">
          <span key={selected} className="gcw-swap">
            <ReactionGlyph value={selected} /> · {times.toLocaleString()} {times === 1 ? 'time' : 'times'}
          </span>{' '}
          · {section.body}
        </p>
      </header>
      <div className="gcw-reactions-layout">
        <div className="gcw-reactions-cloud-col">
          <ReactionCloud reactions={stats.topReactions} selected={selected} onSelect={setSelected} />
        </div>
        <div className="gcw-reactions-examples">
          <Panels options={labels} active={selected} render={showReaction} />
        </div>
      </div>
    </>
  )
})

const READY_POSTS = 2
const EMBED_SOURCES = ['twitter', 'instagram', 'youtube']

export const SharesSection = memo(function SharesSection({
  section,
  stats,
  photoUrls,
  compact,
}: {
  section: StorySection
  stats: WrappedStats
  photoUrls: Record<string, string>
  compact?: boolean
}) {
  const [shareApp, setShareApp] = useState('all')
  const [sharePerson, setSharePerson] = useState('all')
  const hostRef = useRef<HTMLDivElement>(null)
  const near = useNear(hostRef)
  // Posts that turned out to be deleted.
  const [gone, setGone] = useState<string[]>([])
  const onGone = useCallback((id: string) => setGone((current) => [...current, id]), [])
  const ranked = useMemo(
    () =>
      byEngagement(
        (stats.shareStats?.funniest ?? []).map((item) => ({
          ...item,
          reactions: item.snippet.reactions,
          responses: item.snippet.responses,
          replyCount: item.snippet.replyCount,
          timestampMs: item.snippet.timestampMs,
        }))
      ),
    [stats.shareStats]
  )
  const sharePeople = useMemo(
    () => (stats.shareStats?.sharers ?? []).map((row) => row.name),
    [stats.shareStats]
  )
  // The first posts of every filter, loaded before anybody asks for them.
  const ready = useMemo(() => {
    const firsts = (items: ShareHit[]) => items.slice(0, READY_POSTS).map((item) => item.snippet.id)
    return new Set([
      ...EMBED_SOURCES.flatMap((source) => firsts(ranked.filter((item) => item.source === source))),
      ...sharePeople.flatMap((name) => firsts(ranked.filter((item) => item.snippet.sender === name))),
    ])
  }, [ranked, sharePeople])

  const shown = useMemo(() => {
    const live = ranked.filter((item) => !gone.includes(item.snippet.id))
    const matching = live.filter(
      (item) =>
        (shareApp === 'all' || item.source === shareApp) &&
        (sharePerson === 'all' || item.snippet.sender === sharePerson)
    )
    const picked = shareApp === 'all' && sharePerson === 'all' ? mixShares(matching) : matching
    return new Set(picked.map((item) => item.snippet.id))
  }, [ranked, gone, shareApp, sharePerson])
  // A post stays loaded once it has been seen, so going back to a filter is instant.
  const [seen, setSeen] = useState(shown)
  if ([...shown].some((id) => !seen.has(id))) setSeen(new Set([...seen, ...shown]))
  const cards = ranked.filter(
    ({ snippet: { id } }) => !gone.includes(id) && (shown.has(id) || seen.has(id) || (near && ready.has(id)))
  )
  const out = new Set(cards.flatMap((item, index) => (shown.has(item.snippet.id) ? [] : [index])))

  if (!stats.shareStats) return <SectionHead section={section} />

  return (
    <>
      <SectionHead section={section} />
      <div className="gcw-shares" ref={hostRef}>
        <div className="gcw-share-filters">
          <div className="gcw-controls">
            <FilterControl
              label="App"
              value={shareApp}
              onChange={setShareApp}
              options={[
                { value: 'all', label: 'All apps' },
                ...stats.shareStats.sources.map((source) => ({
                  value: source.label,
                  label: sourceLabel(source.label),
                })),
              ]}
            />
          </div>
          <div className="gcw-controls">
            <FilterControl
              label="Person"
              value={sharePerson}
              onChange={setSharePerson}
              options={[
                { value: 'all', label: 'All people' },
                ...sharePeople.map((name) => ({ value: name, label: name })),
              ]}
            />
          </div>
        </div>
        {shown.size ? (
          <Carousel label="shared posts" compact={compact} resetKey={`${shareApp}-${sharePerson}`} out={out}>
            {cards.map((item) => (
              <ShareCard key={item.snippet.id} item={item} photoUrls={photoUrls} onGone={onGone} />
            ))}
          </Carousel>
        ) : (
          <div className="gcw-empty gcw-empty-shares">
            <strong>No shares match these filters</strong>
            <p>
              No {shareApp === 'all' ? 'posts' : sourceLabel(shareApp)}
              {sharePerson === 'all' ? '' : ` from ${sharePerson}`}. Try All apps or All people.
            </p>
          </div>
        )}
      </div>
    </>
  )
})

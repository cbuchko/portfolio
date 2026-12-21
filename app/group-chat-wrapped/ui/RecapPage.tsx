'use client'

import { MutableRefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { formatHour, percent } from '../stats/helpers'
import { ChatSnippet, FeaturedPhoto, MemeHit, PersonCount, ReactedMessage, ShareHit, WrappedStats } from '../stats/types'
import { buildSections, sourceLabel, StorySection } from '../story/slides'
import { ActivityHeatmap } from './ActivityHeatmap'
import { Carousel } from './Carousel'
import { FilterControl } from './FilterControl'
import { MessageBubble } from './MessageBubble'
import { PersonEmojiBoard } from './PersonEmojiBoard'
import { PhraseField } from './PhraseField'
import { MessageScatter } from './MessageScatter'
import { MessageThread } from './MessageThread'
import { ReactionCloud } from './ReactionCloud'
import { ShareCard } from './ShareCard'
import { SHARE_POSTERS, SharePoster, SharePosterKind } from './SharePoster'
import { TapbackCluster } from './TapbackCluster'

type RecapPageProps = {
  stats: WrappedStats
  photoUrls: Record<string, string>
  chatTitle: string
  photosExpected?: boolean
  compact?: boolean
  saving?: boolean
  posterRefs: MutableRefObject<Array<HTMLDivElement | null>>
  onSavePoster: (kind: SharePosterKind) => void
  onSaveAll: () => void
  onReset: () => void
  onProgress?: (label: string) => void
}

type BoardMode = 'messages' | 'photos' | 'reactions'

const ALL_SHARE_LIMIT = 24
const ALL_SHARE_PER_SOURCE = 6

const reactionTotal = (item: {
  reactions?: string[] | { value: string }[]
  reactionCount?: number
}) => item.reactionCount ?? item.reactions?.length ?? 0

const byEngagement = <
  T extends {
    reactions?: string[] | { value: string }[]
    reactionCount?: number
    replyCount?: number
    timestampMs?: number
  },
>(
  items: T[]
) =>
  [...items].sort(
    (a, b) =>
      reactionTotal(b) - reactionTotal(a) ||
      (b.replyCount ?? 0) - (a.replyCount ?? 0) ||
      (a.timestampMs ?? 0) - (b.timestampMs ?? 0)
  )

const reactedToSnippet = (message: ReactedMessage): ChatSnippet => ({
  id: message.id,
  sender: message.sender,
  text: message.text,
  timestampMs: message.timestampMs,
  sentByMe: message.sentByMe,
  photoPath: message.photoPath,
  reactions: message.reactions,
  reactionDetails: message.reactionDetails,
  hasPhoto: message.hasPhoto,
  linkTitle: message.linkTitle,
  linkSource: message.linkSource,
  replyToId: message.replyToId,
  context: message.context,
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

const RankList = ({ rows, total }: { rows: PersonCount[]; total: number }) => {
  const max = rows[0]?.count ?? 1
  return (
    <ol className="gcw-leaderboard">
      {rows.map((row, index) => (
        <li key={row.name} className={index === 0 ? 'is-first' : ''}>
          <span className="gcw-rank">{index + 1}</span>
          <div className="gcw-leader-main">
            <div className="gcw-bar-meta">
              <span>{row.name}</span>
              <span>
                {row.count.toLocaleString()} · {percent(row.count, total)}%
              </span>
            </div>
            <div className="gcw-bar-track">
              <div className="gcw-bar-fill" style={{ width: `${Math.max(8, (row.count / max) * 100)}%` }} />
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}

const shortDayLabel = (isoDate: string, fallback: string) => {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return fallback
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const BubbleList = ({
  messages,
  photoUrls,
  photosExpected,
  compact,
  label,
  resetKey,
  preserveOrder,
}: {
  messages: ChatSnippet[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
  label: string
  resetKey?: string | number
  preserveOrder?: boolean
}) => (
  <Carousel label={label} compact={compact} resetKey={resetKey} variant="pack">
    {(preserveOrder ? messages : byEngagement(messages)).map((message) => (
      <MessageThread
        key={message.id}
        message={message}
        photoUrls={photoUrls}
        photosExpected={photosExpected}
      />
    ))}
  </Carousel>
)

const PhotoCarousel = ({
  photos,
  photoUrls,
  photosExpected,
  compact,
  resetKey,
}: {
  photos: FeaturedPhoto[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
  resetKey?: string | number
}) => {
  const loaded = photos.filter((photo) => photoUrls[photo.path])
  const visible = loaded.length || !photosExpected ? loaded : photos
  if (!visible.length && !photosExpected) {
    return (
      <div className="gcw-empty">
        <strong>Photos need the attachments folder</strong>
        <p>Add the attachments folder to show photos. HEIC files are converted on this device.</p>
      </div>
    )
  }
  if (!visible.length) {
    return (
      <div className="gcw-empty">
        <strong>Photos are still loading</strong>
        <p>Photos are ready once this recap opens.</p>
      </div>
    )
  }
  return (
    <Carousel label="photos" compact={compact} resetKey={resetKey}>
      {byEngagement(visible).map((photo) => (
        <figure
          key={photo.path}
          className={`gcw-photo-plain ${photo.reactions?.length ? 'has-tapbacks' : ''}`}
        >
          <TapbackCluster reactions={photo.reactions?.map((item) => item.value) ?? []} details={photo.reactions} />
          {photoUrls[photo.path] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrls[photo.path]} alt={`Photo from ${photo.sender}`} />
          ) : (
            <div className="gcw-photo-pending" />
          )}
          <figcaption>{photo.sender}</figcaption>
        </figure>
      ))}
    </Carousel>
  )
}

const MemeCarousel = ({
  items,
  photoUrls,
  photosExpected,
  compact,
}: {
  items: MemeHit[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) => {
  const loaded = items.filter((item) => photoUrls[item.path])
  const visible = loaded.length || !photosExpected ? loaded : items
  if (!visible.length && !photosExpected) {
    return (
      <div className="gcw-empty">
        <strong>GIFs and memes need the attachments folder</strong>
        <p>Add the attachments folder to show GIFs, screenshots, and meme images from the chat.</p>
      </div>
    )
  }
  if (!visible.length) {
    return (
      <div className="gcw-empty">
        <strong>GIFs and memes are still loading</strong>
        <p>They show up once this recap opens.</p>
      </div>
    )
  }
  return (
    <Carousel label="GIFs and memes" compact={compact}>
      {visible.map((item) => (
        <figure
          key={item.path}
          className={`gcw-photo-plain ${item.snippet.reactions.length ? 'has-tapbacks' : ''}`}
        >
          <TapbackCluster
            reactions={item.snippet.reactions}
            details={item.snippet.reactionDetails}
            sentByMe={item.snippet.sentByMe}
          />
          {photoUrls[item.path] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrls[item.path]} alt={`${item.kind === 'gif' ? 'GIF' : 'Meme'} from ${item.snippet.sender}`} />
          ) : (
            <div className="gcw-photo-pending" />
          )}
          <figcaption>
            {item.snippet.sender}
            {item.kind === 'gif' ? ' · GIF' : ''}
          </figcaption>
        </figure>
      ))}
    </Carousel>
  )
}

const SectionHead = ({ section }: { section: StorySection }) => (
  <header className="gcw-section-head">
    <h2>{section.title}</h2>
    {section.body && <p className="gcw-body">{section.body}</p>}
  </header>
)

export function RecapPage({
  stats,
  photoUrls,
  chatTitle,
  photosExpected,
  compact,
  saving,
  posterRefs,
  onSavePoster,
  onSaveAll,
  onReset,
  onProgress,
}: RecapPageProps) {
  const sections = useMemo(() => buildSections(stats, chatTitle), [stats, chatTitle])
  const pageRef = useRef<HTMLDivElement>(null)
  const posterStageRef = useRef<HTMLDivElement>(null)
  const hourBarsRef = useRef<HTMLDivElement>(null)
  const [boardMode, setBoardMode] = useState<BoardMode>('messages')
  const [posterKind, setPosterKind] = useState<SharePosterKind>('numbers')
  const [posterScale, setPosterScale] = useState(1)
  const [posterHeight, setPosterHeight] = useState(720)
  const photoPeople = stats.photosByPersonStandouts.length
    ? stats.photosByPersonStandouts
    : stats.photosByPerson.map((row) => ({ name: row.name, photos: stats.featuredPhotoPaths }))
  const [photoPerson, setPhotoPerson] = useState(photoPeople[0]?.name ?? '')
  const [selectedHour, setSelectedHour] = useState(stats.peakHour?.hour ?? 0)
  const [selectedDay, setSelectedDay] = useState(0)
  const [selectedReaction, setSelectedReaction] = useState(stats.topReactions[0]?.label ?? '')
  const emojiPeople = stats.emojiByPerson ?? []
  const firstEmojiPerson = emojiPeople.find((person) => person.emojis[0]) ?? emojiPeople[0]
  const [selectedEmojiPerson, setSelectedEmojiPerson] = useState(firstEmojiPerson?.name ?? '')
  const [selectedEmoji, setSelectedEmoji] = useState(firstEmojiPerson?.emojis[0]?.label ?? '')
  const [shareApp, setShareApp] = useState('all')
  const [sharePerson, setSharePerson] = useState('all')
  const socialTotal = stats.socialMessageCount || stats.messageCount
  const maxHour = Math.max(...stats.hours.map((hour) => hour.count), 1)
  const selectedPhotos =
    photoPeople.find((person) => person.name === photoPerson)?.photos ??
    photoPeople[0]?.photos ??
    stats.featuredPhotoPaths
  const introPhoto = stats.introPhotoPath ? photoUrls[stats.introPhotoPath] : undefined
  const boardRows =
    boardMode === 'photos'
      ? stats.photosByPerson
      : boardMode === 'reactions'
        ? stats.reactionsGiven
        : stats.messagesByPerson
  const boardTotal =
    boardMode === 'photos'
      ? stats.photoCount
      : boardMode === 'reactions'
        ? stats.reactionCount
        : socialTotal
  const axisHours = [0, 6, 12, 18, 23]
  const hourMessages = stats.hourSamples[selectedHour] ?? stats.peakHour?.sampleMessages ?? []
  const dayStory = stats.busiestDays[selectedDay] ?? stats.busiestDay
  const reactionExamples = [...(stats.reactionExamples[selectedReaction] ?? [])]
    .sort((a, b) => {
      const selectedCount = (message: ReactedMessage) =>
        message.reactionDetails?.filter((reaction) => reaction.value === selectedReaction).length ??
        message.reactions.filter((reaction) => reaction === selectedReaction).length
      return (
        selectedCount(b) - selectedCount(a) ||
        b.reactionCount - a.reactionCount ||
        a.timestampMs - b.timestampMs
      )
    })
    .map(reactedToSnippet)
  const memeHits = stats.memeHits ?? []
  const selectedEmojiPersonRow =
    emojiPeople.find((person) => person.name === selectedEmojiPerson) ?? firstEmojiPerson
  const selectedEmojiRow =
    selectedEmojiPersonRow?.emojis.find((emoji) => emoji.label === selectedEmoji) ??
    selectedEmojiPersonRow?.emojis[0]
  const emojiExamples =
    selectedEmojiPersonRow && selectedEmojiRow
      ? stats.emojiExamplesByPerson?.[selectedEmojiPersonRow.name]?.[selectedEmojiRow.label] ?? []
      : []
  const filteredShares = (stats.shareStats?.funniest ?? []).filter((item) => {
    const appOk = shareApp === 'all' || item.source === shareApp
    const personOk = sharePerson === 'all' || item.snippet.sender === sharePerson
    return appOk && personOk
  })
  const shareItems = byEngagement(
    (shareApp === 'all' && sharePerson === 'all' ? mixShares(filteredShares) : filteredShares).map(
      (item) => ({
        ...item,
        reactions: item.snippet.reactions,
        replyCount: item.snippet.replyCount,
        timestampMs: item.snippet.timestampMs,
      })
    )
  )
  const sharePeople = stats.shareStats?.sharers.map((row) => row.name) ?? []
  const photosVisible = photosExpected
    ? selectedPhotos.length > 0
    : selectedPhotos.some((photo) => photoUrls[photo.path])

  useEffect(() => {
    const root = pageRef.current
    if (!root) return
    const nodes = [...root.querySelectorAll<HTMLElement>('.gcw-section')]
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (!visible) return
        const index = nodes.indexOf(visible.target as HTMLElement)
        if (index >= 0) onProgress?.(`${index + 1} / ${nodes.length}`)
      },
      { root, threshold: 0.55 }
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [onProgress, sections])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(event.key)) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      const root = pageRef.current
      if (!root) return
      const nodes = [...root.querySelectorAll<HTMLElement>('.gcw-section')]
      const current = nodes.findIndex((node) => {
        const top = node.getBoundingClientRect().top
        const rootTop = root.getBoundingClientRect().top
        return Math.abs(top - rootTop) < 48
      })
      const delta = event.key === 'ArrowDown' || event.key === 'PageDown' ? 1 : -1
      const next = nodes[Math.max(0, Math.min(nodes.length - 1, (current < 0 ? 0 : current) + delta))]
      if (!next) return
      event.preventDefault()
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      next.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const bars = hourBarsRef.current
    const selected = bars?.querySelector<HTMLElement>('.gcw-hour.is-peak')
    if (!bars || !selected) return
    bars.scrollLeft = selected.offsetLeft - bars.clientWidth / 2 + selected.clientWidth / 2
  }, [selectedHour, compact])

  useLayoutEffect(() => {
    const stage = posterStageRef.current
    if (!stage) return
    const fit = () => {
      const poster = stage.querySelector<HTMLElement>('.gcw-poster-wrap.is-active .gcw-poster')
      if (!poster) return
      const scale = Math.min(1, stage.clientWidth / poster.offsetWidth, stage.clientHeight / poster.offsetHeight)
      setPosterScale(Number.isFinite(scale) && scale > 0 ? scale : 1)
      setPosterHeight(poster.offsetHeight || 720)
    }
    fit()
    const frame = window.requestAnimationFrame(fit)
    const observer = new ResizeObserver(fit)
    observer.observe(stage)
    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [posterKind])

  return (
    <div className="gcw-recap-page" ref={pageRef}>
      {sections.map((section) => {
        if (section.kind === 'intro') {
          return (
            <section
              key={section.id}
              id={section.id}
              className={`gcw-section gcw-hero ${introPhoto ? 'has-photo' : ''}`}
              style={
                introPhoto
                  ? {
                      backgroundImage: `linear-gradient(180deg, rgba(8,8,10,0.25), rgba(8,8,10,0.82)), url(${introPhoto})`,
                    }
                  : undefined
              }
            >
              <h1>{section.title}</h1>
              <p className="gcw-body">{section.body}</p>
              <div className="gcw-intro-pills">
                <span>{stats.participantCount} people</span>
                <span>{stats.messageCount.toLocaleString()} messages</span>
                <span>{stats.photoCount.toLocaleString()} photos</span>
              </div>
            </section>
          )
        }

        if (section.kind === 'share') {
          return (
            <section key={section.id} id={section.id} className="gcw-section gcw-share-section">
              <SectionHead section={section} />
              <div className="gcw-toggle" role="tablist" aria-label="Share card options">
                {SHARE_POSTERS.map((poster) => (
                  <button
                    key={poster.kind}
                    type="button"
                    className={posterKind === poster.kind ? 'is-active' : ''}
                    onClick={() => setPosterKind(poster.kind)}
                  >
                    {poster.label}
                  </button>
                ))}
              </div>
              <div
                className="gcw-poster-stage"
                ref={posterStageRef}
                style={{
                  ['--gcw-poster-scale' as string]: String(posterScale),
                  ['--gcw-poster-height' as string]: `${posterHeight}px`,
                }}
              >
                {SHARE_POSTERS.map((poster, index) => (
                  <div
                    key={poster.kind}
                    id={`share-${poster.kind}`}
                    className={`gcw-poster-wrap ${posterKind === poster.kind ? 'is-active' : ''}`}
                    ref={(node) => {
                      posterRefs.current[index] = node
                    }}
                  >
                    <div className="gcw-poster-fit">
                      <SharePoster
                        kind={poster.kind}
                        stats={stats}
                        photoUrls={photoUrls}
                        chatTitle={chatTitle}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="gcw-row">
                <button
                  type="button"
                  className="gcw-btn"
                  onClick={() => onSavePoster(posterKind)}
                  disabled={saving}
                >
                  {saving ? 'Saving…' : 'Share this card'}
                </button>
                <button type="button" className="gcw-btn gcw-btn-secondary" onClick={onSaveAll} disabled={saving}>
                  Download all cards
                </button>
                <button type="button" className="gcw-btn gcw-btn-secondary" onClick={onReset}>
                  Wrap another chat
                </button>
              </div>
            </section>
          )
        }

        const displaySection =
          section.kind === 'leaderboard' && boardRows[0]
            ? {
                ...section,
                title: `${boardRows[0].name} was the MVP`,
                body: `${boardRows[0].count.toLocaleString()} ${
                  boardMode === 'photos' ? 'photos' : boardMode === 'reactions' ? 'reactions' : 'messages'
                } · ${percent(boardRows[0].count, boardTotal)}% of the chat`,
              }
            : section.kind === 'emojis' && selectedEmojiPersonRow && selectedEmojiRow
              ? {
                  ...section,
                  body: `${selectedEmojiPersonRow.name} · ${selectedEmojiRow.label} · ${selectedEmojiRow.count.toLocaleString()} ${
                    selectedEmojiRow.count === 1 ? 'time' : 'times'
                  }`,
                }
              : section.kind === 'hours'
                ? {
                    ...section,
                    title: formatHour(selectedHour),
                    body: `${(stats.hours[selectedHour]?.count ?? 0).toLocaleString()} ${
                      (stats.hours[selectedHour]?.count ?? 0) === 1 ? 'message' : 'messages'
                    }`,
                  }
                : section.kind === 'busiest-day' && dayStory
                ? {
                    ...section,
                    title: 'Biggest day',
                    body: `${dayStory.count.toLocaleString()} ${
                      dayStory.count === 1 ? 'message' : 'messages'
                    }`,
                  }
                : section.kind === 'you' && stats.user
                  ? {
                      ...section,
                      body: `#${stats.user.rank} · ${stats.user.messageCount.toLocaleString()} ${
                        stats.user.messageCount === 1 ? 'message' : 'messages'
                      } · ${percent(stats.user.messageCount, socialTotal)}% of the chat`,
                    }
                  : section

        return (
          <section key={section.id} id={section.id} className={`gcw-section gcw-section-${section.kind}`}>
            <SectionHead section={displaySection} />

            {section.kind === 'totals' && (
              <div className="gcw-stat-grid gcw-totals-grid">
                <div className="is-hero">
                  <strong>{stats.messageCount.toLocaleString()}</strong>
                  <span>messages</span>
                </div>
                <div>
                  <strong>{stats.photoCount.toLocaleString()}</strong>
                  <span>photos</span>
                </div>
                <div>
                  <strong>{stats.reactionCount.toLocaleString()}</strong>
                  <span>reactions</span>
                </div>
                <div>
                  <strong>{stats.videoCount.toLocaleString()}</strong>
                  <span>videos</span>
                </div>
                <div>
                  <strong>{stats.linkCount.toLocaleString()}</strong>
                  <span>links</span>
                </div>
                <div>
                  <strong>{stats.stickerCount.toLocaleString()}</strong>
                  <span>stickers</span>
                </div>
              </div>
            )}

            {section.kind === 'heatmap' && <ActivityHeatmap days={stats.dayActivity} compact={compact} />}

            {section.kind === 'leaderboard' && (
              <>
                <div className="gcw-toggle" role="tablist" aria-label="Leaderboard metric">
                  {(
                    [
                      ['messages', 'Messages'],
                      ['photos', 'Photos'],
                      ['reactions', 'Reactions given'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      className={boardMode === mode ? 'is-active' : ''}
                      onClick={() => setBoardMode(mode)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <RankList rows={boardRows} total={boardTotal} />
              </>
            )}

            {section.kind === 'photos' && (
              <>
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
                <PhotoCarousel
                  photos={selectedPhotos}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                  resetKey={photoPerson}
                />
              </>
            )}

            {section.kind === 'hours' && stats.peakHour && (
              <>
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
                <MessageScatter
                  messages={hourMessages}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                  resetKey={selectedHour}
                />
              </>
            )}

            {section.kind === 'busiest-day' && dayStory && (
              <>
                {stats.busiestDays.length > 1 && (
                  <div className="gcw-controls">
                    <FilterControl
                      label="Day"
                      value={String(selectedDay)}
                      onChange={(value) => setSelectedDay(Number(value))}
                      options={stats.busiestDays.map((day, index) => ({
                        value: String(index),
                        label: shortDayLabel(day.isoDate, day.label),
                      }))}
                    />
                  </div>
                )}
                <MessageScatter
                  messages={dayStory.sampleMessages}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                  resetKey={dayStory.isoDate}
                />
              </>
            )}

            {section.kind === 'emojis' && emojiPeople.length > 0 && (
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
                  {emojiExamples.length ? (
                    <BubbleList
                      messages={emojiExamples}
                      photoUrls={photoUrls}
                      photosExpected={photosExpected}
                      compact={compact}
                      label="emoji messages"
                      resetKey={`${selectedEmojiPersonRow?.name ?? ''}-${selectedEmojiRow?.label ?? ''}`}
                    />
                  ) : (
                    <div className="gcw-empty">
                      <strong>No examples for that emoji</strong>
                      <p>Pick another emoji on the left to see messages.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {section.kind === 'reactions' && (
              <div className="gcw-reactions-layout">
                <div className="gcw-reactions-cloud-col">
                  <ReactionCloud
                    reactions={stats.topReactions}
                    selected={selectedReaction}
                    onSelect={setSelectedReaction}
                  />
                </div>
                <div className="gcw-reactions-examples">
                  <BubbleList
                    messages={reactionExamples}
                    photoUrls={photoUrls}
                    photosExpected={photosExpected}
                    compact={compact}
                    label="reaction examples"
                    resetKey={selectedReaction}
                    preserveOrder
                  />
                </div>
              </div>
            )}

            {section.kind === 'most-reacted' && stats.mostReacted[0] && (
              <div className={`gcw-most-reacted ${stats.mostReacted.length > 1 ? '' : 'is-solo'}`}>
                <article
                  className="gcw-hof-item gcw-most-reacted-hero"
                  aria-label={`#1 · ${stats.mostReacted[0].reactionCount} reactions`}
                >
                  <div className="gcw-most-reacted-body">
                    <MessageBubble
                      message={reactedToSnippet(stats.mostReacted[0])}
                      photoUrls={photoUrls}
                      photosExpected={photosExpected}
                      result
                    />
                  </div>
                </article>
                {stats.mostReacted.length > 1 && (
                  <div className="gcw-most-reacted-rest">
                    {stats.mostReacted.slice(1, 5).map((message, index) => (
                      <article
                        key={message.id}
                        className="gcw-hof-item"
                        aria-label={`#${index + 2} · ${message.reactionCount} reactions`}
                      >
                        <div className="gcw-most-reacted-body">
                          <MessageBubble
                            message={reactedToSnippet(message)}
                            photoUrls={photoUrls}
                            photosExpected={photosExpected}
                            result
                          />
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {section.kind === 'phrase' && <PhraseField phrases={stats.topPhrases} />}

            {section.kind === 'games' && stats.gameStats && (
              <div className="gcw-games">
                <div className="gcw-game-pills">
                  {stats.gameStats.games.map((game) => (
                    <span key={game.label}>
                      {game.label} · {game.count.toLocaleString()}
                    </span>
                  ))}
                </div>
                {stats.gameStats.records.length > 0 && (
                  <div className="gcw-game-records">
                    {stats.gameStats.records.map((record) => (
                      <div key={record.game} className="gcw-game-record">
                        <p className="gcw-game-name">{record.game}</p>
                        {record.best && (
                          <p>
                            Best · {record.best.name} · {record.best.score}
                          </p>
                        )}
                        {record.worst && record.worst.score !== record.best?.score && (
                          <p>
                            Lowest · {record.worst.name} · {record.worst.score}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <RankList rows={stats.gameStats.players} total={stats.gameStats.playCount} />
                <BubbleList
                  messages={stats.gameStats.highlights}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                  label="game highlights"
                />
              </div>
            )}

            {section.kind === 'shares' && stats.shareStats && (
              <div className="gcw-shares">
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
                {shareItems.length ? (
                  <Carousel
                    label="shared posts"
                    compact={compact}
                    resetKey={`${shareApp}-${sharePerson}`}
                  >
                    {shareItems.map((item) => (
                      <ShareCard key={item.snippet.id} item={item} photoUrls={photoUrls} />
                    ))}
                  </Carousel>
                ) : (
                  <div className="gcw-empty gcw-empty-shares">
                    <strong>No shares match these filters</strong>
                    <p>
                      Nothing live turned up for {shareApp === 'all' ? 'these apps' : sourceLabel(shareApp)}
                      {sharePerson === 'all' ? '' : ` from ${sharePerson}`}. Try All apps or All people.
                    </p>
                  </div>
                )}
              </div>
            )}

            {section.kind === 'memes' && (
              <MemeCarousel
                items={memeHits}
                photoUrls={photoUrls}
                photosExpected={photosExpected}
                compact={compact}
              />
            )}

            {section.kind === 'superlatives' && (
              <Carousel label="awards" compact={compact} variant="pack">
                {stats.awards.map((award, index) => (
                  <article key={award.title} className={`gcw-oscar ${index === 0 ? 'is-featured' : ''}`}>
                    <p className="gcw-oscar-title">{award.title}</p>
                    <h3>{award.winner}</h3>
                    <p className="gcw-oscar-detail">{award.detail}</p>
                    {award.evidence && (
                      <MessageThread
                        message={award.evidence}
                        photoUrls={photoUrls}
                        photosExpected={photosExpected}
                      />
                    )}
                  </article>
                ))}
              </Carousel>
            )}

            {section.kind === 'you' && stats.user && (
              <BubbleList
                messages={stats.user.sampleMessages}
                photoUrls={photoUrls}
                photosExpected={photosExpected}
                compact={compact}
                label="your messages"
              />
            )}
          </section>
        )
      })}
    </div>
  )
}

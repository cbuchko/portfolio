'use client'

import { MutableRefObject, useMemo, useState } from 'react'
import { formatHour, percent } from '../stats/helpers'
import { reactionGlyph } from '../stats/reactions'
import { ChatSnippet, FeaturedPhoto, PersonCount, ReactedMessage, ShareHit, WrappedStats } from '../stats/types'
import { buildSections, sourceLabel, StorySection } from '../story/slides'
import { ActivityHeatmap } from './ActivityHeatmap'
import { Carousel } from './Carousel'
import { MessageBubble } from './MessageBubble'
import { MessageRun, MessageThread } from './MessageThread'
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
}

type BoardMode = 'messages' | 'photos' | 'reactions'

const THREAD_GAP_MS = 2 * 60 * 1000
const ALL_SHARE_LIMIT = 8
const ALL_SHARE_PER_SOURCE = 2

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

const groupRuns = (messages: ChatSnippet[]) => {
  const groups: ChatSnippet[][] = []
  messages.forEach((message) => {
    const current = groups[groups.length - 1]
    const previous = current?.[current.length - 1]
    if (previous && message.timestampMs - previous.timestampMs <= THREAD_GAP_MS) {
      current.push(message)
      return
    }
    groups.push([message])
  })
  return groups
}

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

const BubbleList = ({
  messages,
  photoUrls,
  photosExpected,
  compact,
  label,
}: {
  messages: ChatSnippet[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
  label: string
}) => (
  <Carousel label={label} compact={compact}>
    {messages.map((message) => (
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
}: {
  photos: FeaturedPhoto[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) => {
  const visible = photosExpected ? photos : photos.filter((photo) => photoUrls[photo.path])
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
    <Carousel label="photos" compact={compact}>
      {visible.map((photo) => (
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

const SectionHead = ({ section }: { section: StorySection }) => (
  <header className="gcw-section-head">
    <p className="gcw-kicker">{section.kicker}</p>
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
}: RecapPageProps) {
  const sections = useMemo(() => buildSections(stats, chatTitle), [stats, chatTitle])
  const [boardMode, setBoardMode] = useState<BoardMode>('messages')
  const [posterKind, setPosterKind] = useState<SharePosterKind>('numbers')
  const photoPeople = stats.photosByPersonStandouts.length
    ? stats.photosByPersonStandouts
    : stats.photosByPerson.map((row) => ({ name: row.name, photos: stats.featuredPhotoPaths }))
  const [photoPerson, setPhotoPerson] = useState(photoPeople[0]?.name ?? '')
  const [selectedHour, setSelectedHour] = useState(stats.peakHour?.hour ?? 0)
  const [selectedDay, setSelectedDay] = useState(0)
  const [selectedReaction, setSelectedReaction] = useState(stats.topReactions[0]?.label ?? '')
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
  const reactionExamples = (stats.reactionExamples[selectedReaction] ?? []).map(reactedToSnippet)
  const filteredShares = (stats.shareStats?.funniest ?? []).filter((item) => {
    const appOk = shareApp === 'all' || item.source === shareApp
    const personOk = sharePerson === 'all' || item.snippet.sender === sharePerson
    return appOk && personOk
  })
  const shareItems =
    shareApp === 'all' && sharePerson === 'all' ? mixShares(filteredShares) : filteredShares
  const sharePeople = stats.shareStats?.sharers.map((row) => row.name) ?? []

  return (
    <div className="gcw-recap-page">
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
              <p className="gcw-kicker">{section.kicker}</p>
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
              <div className="gcw-poster-stage">
                {SHARE_POSTERS.map((poster, index) => (
                  <div
                    key={poster.kind}
                    id={`share-${poster.kind}`}
                    className={`gcw-poster-wrap ${posterKind === poster.kind ? 'is-active' : ''}`}
                    ref={(node) => {
                      posterRefs.current[index] = node
                    }}
                  >
                    <SharePoster
                      kind={poster.kind}
                      stats={stats}
                      photoUrls={photoUrls}
                      chatTitle={chatTitle}
                    />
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

        return (
          <section key={section.id} id={section.id} className={`gcw-section gcw-section-${section.kind}`}>
            <SectionHead section={section} />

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

            {section.kind === 'heatmap' && <ActivityHeatmap days={stats.dayActivity} />}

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
                <div className="gcw-toggle" role="tablist" aria-label="Photos by person">
                  {photoPeople.map((person) => (
                    <button
                      key={person.name}
                      type="button"
                      className={photoPerson === person.name ? 'is-active' : ''}
                      onClick={() => setPhotoPerson(person.name)}
                    >
                      {person.name}
                    </button>
                  ))}
                </div>
                <PhotoCarousel
                  photos={selectedPhotos}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                />
              </>
            )}

            {section.kind === 'hours' && stats.peakHour && (
              <>
                <div className="gcw-hours">
                  <div className="gcw-hour-bars">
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
                <p className="gcw-note gcw-filter-note">
                  {formatHour(selectedHour)} · {(stats.hours[selectedHour]?.count ?? 0).toLocaleString()} messages
                </p>
                <BubbleList
                  messages={hourMessages}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                  label="hour messages"
                />
              </>
            )}

            {section.kind === 'busiest-day' && dayStory && (
              <>
                <p className="gcw-note gcw-filter-note">{dayStory.label}</p>
                <div className="gcw-toggle" role="tablist" aria-label="Busiest days">
                  {stats.busiestDays.map((day, index) => (
                    <button
                      key={day.isoDate}
                      type="button"
                      className={selectedDay === index ? 'is-active' : ''}
                      onClick={() => setSelectedDay(index)}
                    >
                      {day.label.replace(/, \d{4}$/, '')}
                    </button>
                  ))}
                </div>
                <div className="gcw-day-meta">
                  <span>
                    {dayStory.count.toLocaleString()} messages
                  </span>
                  {dayStory.topTalker && (
                    <span>
                      {dayStory.topTalker.name} · {dayStory.topTalker.count.toLocaleString()}
                    </span>
                  )}
                </div>
                <Carousel label="day threads" compact={compact}>
                  {groupRuns(dayStory.sampleMessages).map((run) => (
                    <MessageRun
                      key={run[0].id}
                      messages={run}
                      photoUrls={photoUrls}
                      photosExpected={photosExpected}
                    />
                  ))}
                </Carousel>
              </>
            )}

            {section.kind === 'emojis' && stats.topEmojiStory && (
              <>
                <div className="gcw-emoji-hero">{stats.topEmojiStory.emoji}</div>
                <div className="gcw-emoji-row">
                  {stats.topEmojis.slice(1).map((emoji) => (
                    <div key={emoji.label} className="gcw-emoji">
                      <span>{emoji.label}</span>
                      <small>{emoji.count.toLocaleString()}</small>
                    </div>
                  ))}
                </div>
                <BubbleList
                  messages={stats.topEmojiStory.examples}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                  label="emoji messages"
                />
              </>
            )}

            {section.kind === 'reactions' && (
              <>
                <ReactionCloud
                  reactions={stats.topReactions.slice(0, 16)}
                  selected={selectedReaction}
                  onSelect={setSelectedReaction}
                />
                {stats.topReactions.length > 16 && (
                  <div className="gcw-reaction-more">
                    {stats.topReactions.slice(16).map((reaction) => (
                      <button
                        key={reaction.label}
                        type="button"
                        className={`gcw-reaction-chip ${selectedReaction === reaction.label ? 'is-active' : ''}`}
                        onClick={() => setSelectedReaction(reaction.label)}
                      >
                        {reactionGlyph(reaction.label)} · {reaction.count.toLocaleString()}
                      </button>
                    ))}
                  </div>
                )}
                <BubbleList
                  messages={reactionExamples}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                  label="reaction examples"
                />
              </>
            )}

            {section.kind === 'most-reacted' && (
              <Carousel label="most reacted messages" compact={compact}>
                {stats.mostReacted.map((message, index) => (
                  <div key={message.id} className="gcw-hof-item">
                    <p className="gcw-hof-rank">
                      #{index + 1} · {message.reactionCount} reactions
                    </p>
                    <MessageThread
                      message={reactedToSnippet(message)}
                      photoUrls={photoUrls}
                      photosExpected={photosExpected}
                    />
                  </div>
                ))}
              </Carousel>
            )}

            {section.kind === 'reply-chain' && stats.biggestReplyChain && (
              <div className="gcw-convo">
                {stats.biggestReplyChain.messages.map((message, index) => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    photoUrls={photoUrls}
                    photosExpected={photosExpected}
                    thread={index > 0}
                  />
                ))}
              </div>
            )}

            {section.kind === 'phrase' && (
              <Carousel label="phrases" compact={compact}>
                {stats.topPhrases.map((phrase, index) => (
                  <div key={phrase.label} className="gcw-phrase">
                    <div className="gcw-phrase-head">
                      <p className="gcw-phrase-rank">#{index + 1}</p>
                      <h3>“{phrase.label}”</h3>
                      <span>{phrase.count.toLocaleString()}×</span>
                    </div>
                    {phrase.examples.map((example) => (
                      <MessageThread
                        key={example.id}
                        message={example}
                        photoUrls={photoUrls}
                        photosExpected={photosExpected}
                      />
                    ))}
                  </div>
                ))}
              </Carousel>
            )}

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
                        <p className="gcw-kicker">{record.game}</p>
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
                <div className="gcw-toggle" role="tablist" aria-label="Share apps">
                  <button
                    type="button"
                    className={shareApp === 'all' ? 'is-active' : ''}
                    onClick={() => setShareApp('all')}
                  >
                    All apps
                  </button>
                  {stats.shareStats.sources.map((source) => (
                    <button
                      key={source.label}
                      type="button"
                      className={shareApp === source.label ? 'is-active' : ''}
                      onClick={() => setShareApp(source.label)}
                    >
                      {sourceLabel(source.label)} · {source.count.toLocaleString()}
                    </button>
                  ))}
                </div>
                <div className="gcw-toggle" role="tablist" aria-label="Share people">
                  <button
                    type="button"
                    className={sharePerson === 'all' ? 'is-active' : ''}
                    onClick={() => setSharePerson('all')}
                  >
                    All people
                  </button>
                  {sharePeople.map((name) => (
                    <button
                      key={name}
                      type="button"
                      className={sharePerson === name ? 'is-active' : ''}
                      onClick={() => setSharePerson(name)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div className="gcw-share-findings">
                  {stats.shareStats.topSharer && (
                    <p>
                      Most shares · {stats.shareStats.topSharer.name} ·{' '}
                      {stats.shareStats.topSharer.count.toLocaleString()}
                    </p>
                  )}
                  <p className="gcw-note">
                    Link previews load from the original sites using the public post link only. Chat
                    messages stay on this device.
                  </p>
                </div>
                {shareItems.length ? (
                  <Carousel label="shared posts" compact={compact}>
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

            {section.kind === 'superlatives' && (
              <Carousel label="awards" compact={compact}>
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
              <>
                <div className="gcw-you-hero">
                  <strong>#{stats.user.rank}</strong>
                  <span>
                    {stats.user.messageCount.toLocaleString()}{' '}
                    {stats.user.messageCount === 1 ? 'message' : 'messages'} ·{' '}
                    {percent(stats.user.messageCount, socialTotal)}% of the chat
                  </span>
                </div>
                <div className="gcw-stat-grid">
                  <div>
                    <strong>{stats.user.photoCount.toLocaleString()}</strong>
                    <span>photos</span>
                  </div>
                  <div>
                    <strong>{stats.user.reactionsGiven.toLocaleString()}</strong>
                    <span>reactions given</span>
                  </div>
                  <div>
                    <strong>{stats.user.topEmoji?.label ?? '—'}</strong>
                    <span>top emoji</span>
                  </div>
                </div>
                <div className="gcw-you-notes">
                  {stats.user.peakHour && <p>Peak hour · {formatHour(stats.user.peakHour.hour)}</p>}
                  {stats.user.topEmoji && (
                    <p>
                      {stats.user.topEmoji.label} · {stats.user.topEmoji.count.toLocaleString()}
                    </p>
                  )}
                </div>
                {stats.user.mostReacted && (
                  <div className="gcw-hof-item">
                    <p className="gcw-hof-rank">
                      Most reacted · {stats.user.mostReacted.reactionCount}
                    </p>
                    <MessageThread
                      message={reactedToSnippet(stats.user.mostReacted)}
                      photoUrls={photoUrls}
                      photosExpected={photosExpected}
                    />
                  </div>
                )}
                <BubbleList
                  messages={stats.user.sampleMessages}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                  label="your messages"
                />
              </>
            )}
          </section>
        )
      })}
    </div>
  )
}

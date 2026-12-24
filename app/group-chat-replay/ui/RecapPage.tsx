'use client'

import { useEffect, useMemo, useRef } from 'react'
import { LocalAttachmentMap } from '../attachments/localFiles'
import { ChatMessage } from '../parse/types'
import { WrappedStats } from '../stats/types'
import { freshFirst } from '../stats/fresh'
import { buildSections } from '../story/slides'
import { ActivityHeatmap } from './ActivityHeatmap'
import { PhraseField } from './PhraseField'
import { MemeCollage } from './MemeCollage'
import { MomentsSection } from './MomentsSection'
import {
  EmojiSection,
  HoursSection,
  LeaderboardSection,
  PhotosSection,
  VideosSection,
  ReactionsSection,
  SectionHead,
  SharesSection,
} from './RecapSections'
import { GamesSection } from './games/GamesSection'
import { DaySky } from './moments/DaySky'
import { InsideJokes } from './moments/InsideJokes'
import { InstantReplay } from './moments/InstantReplay'
import { Orbit } from './moments/Orbit'
import { WhoSaidIt } from './moments/WhoSaidIt'
import { BonusStars } from './stars/BonusStars'
import { EndingSlide } from './EndingSlide'
import { IntroSlide } from './IntroSlide'
import { Look, Looks } from './people'
import { useRemoteKeys } from './remote'
import { PackRecap } from './SaveRecap'
import { SlangSection } from './SlangSection'
import { SearchSection } from './SearchSection'
import { ShareCards } from './ShareCards'
import { ThreadFocusProvider } from './ThreadFocus'
import { VideoMediaProvider } from './VideoMediaProvider'

function Totals({ stats }: { stats: WrappedStats }) {
  const tiles = (
    [
      ['photos', stats.photoCount],
      ['reactions', stats.reactionCount],
      ['videos', stats.videoCount],
      ['links', stats.linkCount],
      [stats.faceTimeCount === 1 ? 'FaceTime' : 'FaceTimes', stats.faceTimeCount],
      ['stickers', stats.stickerCount],
    ] as const
  ).filter(([, count]) => count > 0)

  return (
    <div className="gcw-stat-grid gcw-totals-grid" data-count={tiles.length}>
      <div className="is-hero">
        <strong>{stats.messageCount.toLocaleString()}</strong>
        <span>messages</span>
      </div>
      {tiles.map(([label, count]) => (
        <div key={label}>
          <strong>{count.toLocaleString()}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  )
}

const NO_MEMES: WrappedStats['memeHits'] = []

type RecapPageProps = {
  stats: WrappedStats
  messages: ChatMessage[]
  // What each person in the chat is called on screen.
  names: Record<string, string>
  looks: Map<string, Look>
  photoUrls: Record<string, string>
  attachments: LocalAttachmentMap
  chatTitle: string
  endingPhotoPath?: string
  photosExpected?: boolean
  photosReady?: boolean
  memesReady?: boolean
  loadPhotos?: (paths: string[], onPhoto: (path: string, url: string) => void) => Promise<void>
  compact?: boolean
  // Somebody else made this one, and it came as a file.
  sent: boolean
  // Only for whoever is making it.
  onPackForLater?: PackRecap
  onSaved: () => void
  onPack: PackRecap
  onChangePhoto?: () => void
  onReset: () => void
  onProgress?: (label: string) => void
}

export function RecapPage({
  stats,
  messages,
  names,
  looks,
  photoUrls,
  attachments,
  chatTitle,
  endingPhotoPath,
  photosExpected,
  photosReady,
  memesReady,
  loadPhotos,
  compact,
  sent,
  onPackForLater,
  onSaved,
  onPack,
  onChangePhoto,
  onReset,
  onProgress,
}: RecapPageProps) {
  const sections = useMemo(() => buildSections(stats, chatTitle), [stats, chatTitle])
  const pageRef = useRef<HTMLDivElement>(null)
  const socialTotal = stats.socialMessageCount || stats.messageCount
  const memeHits = useMemo(
    () => (memesReady ? freshFirst(stats.memeHits, stats) : NO_MEMES),
    [memesReady, stats]
  )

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

  useRemoteKeys(pageRef)

  return (
    <Looks.Provider value={looks}>
    <VideoMediaProvider attachments={attachments}>
      <ThreadFocusProvider
        photoUrls={photoUrls}
        photosExpected={photosExpected}
        photosReady={photosReady}
        loadPhotos={loadPhotos}
        compact={compact}
      >
      <div className="gcw-recap-page" ref={pageRef}>
        {sections.map((section) => {
          if (section.kind === 'intro') {
            return (
              <IntroSlide
                key={section.id}
                title={section.title}
                body={section.body}
                stats={stats}
                photo={stats.introPhotoPath ? photoUrls[stats.introPhotoPath] : undefined}
                onChangePhoto={onChangePhoto}
                onPackForLater={onPackForLater}
                onSaved={onSaved}
              />
            )
          }

          if (section.kind === 'ending') {
            return (
              <EndingSlide
                key={section.id}
                section={section}
                stats={stats}
                photo={endingPhotoPath ? photoUrls[endingPhotoPath] : undefined}
              />
            )
          }

          if (section.kind === 'share') {
            return (
              <section key={section.id} id={section.id} className="gcw-section gcw-share-section">
                <ShareCards
                  section={section}
                  stats={stats}
                  photoUrls={photoUrls}
                  chatTitle={chatTitle}
                  sent={sent}
                  onPack={onPack}
                  onReset={onReset}
                />
              </section>
            )
          }

          return (
            <section key={section.id} id={section.id} className={`gcw-section gcw-section-${section.kind}`}>
              {section.kind === 'leaderboard' ? (
                <LeaderboardSection section={section} stats={stats} socialTotal={socialTotal} />
              ) : section.kind === 'photos' ? (
                <PhotosSection
                  section={section}
                  stats={stats}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                />
              ) : section.kind === 'videos' ? (
                <VideosSection
                  section={section}
                  stats={stats}
                  photosExpected={photosExpected}
                  compact={compact}
                />
              ) : section.kind === 'hours' ? (
                <HoursSection
                  section={section}
                  stats={stats}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                />
              ) : section.kind === 'busiest-day' ? (
                <DaySky
                  section={section}
                  days={stats.busiestDays}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                />
              ) : section.kind === 'orbit' && stats.orbit ? (
                <Orbit section={section} orbit={stats.orbit} compact={compact} />
              ) : section.kind === 'replay' && stats.replay ? (
                <InstantReplay
                  section={section}
                  replay={stats.replay}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                />
              ) : section.kind === 'jokes' && stats.jokes ? (
                <InsideJokes
                  section={section}
                  stats={stats.jokes}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                />
              ) : section.kind === 'who-said' && stats.whoSaid ? (
                <WhoSaidIt section={section} stats={stats.whoSaid} photoUrls={photoUrls} />
              ) : section.kind === 'emojis' ? (
                <EmojiSection
                  section={section}
                  stats={stats}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                />
              ) : section.kind === 'moments' ? (
                <MomentsSection section={section} stats={stats} photoUrls={photoUrls} compact={compact} />
              ) : section.kind === 'reactions' ? (
                <ReactionsSection
                  section={section}
                  stats={stats}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                />
              ) : section.kind === 'slang' ? (
                <SlangSection
                  section={section}
                  stats={stats}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                />
              ) : section.kind === 'superlatives' ? (
                <BonusStars
                  title={section.title}
                  awards={stats.awards}
                  photoUrls={photoUrls}
                  photosExpected={photosExpected}
                  compact={compact}
                />
              ) : section.kind === 'search' ? (
                <SearchSection section={section} messages={messages} names={names} compact={compact} />
              ) : section.kind === 'games' && stats.gameStats ? (
                <GamesSection section={section} stats={stats.gameStats} />
              ) : section.kind === 'shares' ? (
                <SharesSection section={section} stats={stats} photoUrls={photoUrls} compact={compact} />
              ) : (
                <>
                  <SectionHead section={section} />

                  {section.kind === 'totals' && <Totals stats={stats} />}

                  {section.kind === 'heatmap' && <ActivityHeatmap days={stats.dayActivity} compact={compact} />}

                  {section.kind === 'phrase' && <PhraseField phrases={stats.topPhrases} />}

                  {section.kind === 'memes' && (
                    <MemeCollage items={memeHits} photoUrls={photoUrls} photosExpected={photosExpected} />
                  )}
                </>
              )}
            </section>
          )
        })}
      </div>
      </ThreadFocusProvider>
    </VideoMediaProvider>
    </Looks.Provider>
  )
}

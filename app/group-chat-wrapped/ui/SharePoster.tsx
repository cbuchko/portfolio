'use client'

import { formatHour, formatShortDate, percent } from '../stats/helpers'
import { reactionGlyph } from '../stats/reactions'
import { WrappedStats } from '../stats/types'
import { sourceLabel } from '../story/slides'

export type SharePosterKind = 'numbers' | 'lore' | 'people'

type SharePosterProps = {
  kind: SharePosterKind
  stats: WrappedStats
  photoUrls: Record<string, string>
  chatTitle: string
}

const dateRange = (stats: WrappedStats) =>
  stats.startMs && stats.endMs
    ? `${formatShortDate(stats.startMs)} – ${formatShortDate(stats.endMs)}`
    : 'All time'

const photoFor = (stats: WrappedStats, photoUrls: Record<string, string>) => {
  const path =
    stats.introPhotoPath ||
    stats.mostReacted.find((message) => message.photoPath)?.photoPath ||
    stats.photographerPhotos[0]?.path
  return path ? photoUrls[path] : undefined
}

export function SharePoster({ kind, stats, photoUrls, chatTitle }: SharePosterProps) {
  const socialTotal = stats.socialMessageCount || stats.messageCount
  const background = photoFor(stats, photoUrls)
  const topTalkers = stats.messagesByPerson.slice(0, 5)
  const topPhotos = stats.photosByPerson.slice(0, 5)

  return (
    <article
      className={`gcw-poster gcw-poster-${kind}`}
      style={
        background
          ? {
              backgroundImage: `linear-gradient(180deg, rgba(8,8,10,0.55), rgba(8,8,10,0.92)), url(${background})`,
            }
          : undefined
      }
    >
      <header className="gcw-poster-head">
        <p>Group Chat Wrapped</p>
        <h2>{chatTitle}</h2>
        <span>{dateRange(stats)}</span>
      </header>

      {kind === 'numbers' && (
        <>
          <div className="gcw-poster-hero">
            <strong>{stats.messageCount.toLocaleString()}</strong>
            <span>messages</span>
          </div>
          <div className="gcw-poster-metrics">
            <div>
              <strong>{stats.photoCount.toLocaleString()}</strong>
              <span>photos</span>
            </div>
            <div>
              <strong>{stats.reactionCount.toLocaleString()}</strong>
              <span>reactions</span>
            </div>
            <div>
              <strong>{stats.participantCount}</strong>
              <span>people</span>
            </div>
            <div>
              <strong>{stats.linkCount.toLocaleString()}</strong>
              <span>links</span>
            </div>
          </div>
          <ol className="gcw-poster-ranks">
            {topTalkers.map((row, index) => (
              <li key={row.name}>
                <span>#{index + 1}</span>
                <strong>{row.name}</strong>
                <em>
                  {row.count.toLocaleString()} · {percent(row.count, socialTotal)}%
                </em>
              </li>
            ))}
          </ol>
          <div className="gcw-poster-facts">
            {stats.peakHour && (
              <p>
                Peak hour <strong>{formatHour(stats.peakHour.hour)}</strong>
              </p>
            )}
            {stats.busiestDay && (
              <p>
                Busiest day <strong>{stats.busiestDay.label}</strong>
              </p>
            )}
            {stats.topEmojiStory && (
              <p>
                Top emoji <strong>{stats.topEmojiStory.emoji}</strong>
              </p>
            )}
            {stats.topReactions[0] && (
              <p>
                Top reaction{' '}
                <strong>
                  {reactionGlyph(stats.topReactions[0].label)} {stats.topReactions[0].label}
                </strong>
              </p>
            )}
          </div>
        </>
      )}

      {kind === 'lore' && (
        <>
          {stats.mostReacted[0] && (
            <div className="gcw-poster-quote">
              <p>
                {stats.mostReacted[0].reactionCount} reactions · {stats.mostReacted[0].sender}
              </p>
              <strong>
                {stats.mostReacted[0].text || (stats.mostReacted[0].hasPhoto ? 'Photo' : '')}
              </strong>
            </div>
          )}
          {stats.topPhrases[0] && (
            <div className="gcw-poster-hero is-small">
              <strong>“{stats.topPhrases[0].label}”</strong>
              <span>{stats.topPhrases[0].count.toLocaleString()} times</span>
            </div>
          )}
          <div className="gcw-poster-awards">
            {stats.awards.slice(0, 5).map((award) => (
              <div key={award.title}>
                <span>{award.title}</span>
                <strong>{award.winner}</strong>
                <em>{award.detail}</em>
              </div>
            ))}
          </div>
          {stats.gameStats?.records.length ? (
            <div className="gcw-poster-facts">
              {stats.gameStats.records.map((record) => (
                <p key={record.game}>
                  {record.game}{' '}
                  <strong>
                    {record.best ? `${record.best.name} ${record.best.score}` : '—'}
                    {record.worst && record.worst.score !== record.best?.score
                      ? ` · low ${record.worst.name} ${record.worst.score}`
                      : ''}
                  </strong>
                </p>
              ))}
            </div>
          ) : null}
          {stats.lore[0] && (
            <div className="gcw-poster-facts">
              <p>
                {stats.lore[0].title} <strong>{stats.lore[0].detail}</strong>
              </p>
            </div>
          )}
        </>
      )}

      {kind === 'people' && (
        <>
          <div className="gcw-poster-hero is-small">
            <strong>{stats.messagesByPerson[0]?.name ?? chatTitle}</strong>
            <span>
              {stats.messagesByPerson[0]
                ? `${stats.messagesByPerson[0].count.toLocaleString()} messages`
                : 'The chat'}
            </span>
          </div>
          <ol className="gcw-poster-ranks">
            {stats.messagesByPerson.slice(0, 8).map((row, index) => (
              <li key={row.name}>
                <span>#{index + 1}</span>
                <strong>{row.name}</strong>
                <em>{row.count.toLocaleString()}</em>
              </li>
            ))}
          </ol>
          <div className="gcw-poster-facts">
            {topPhotos[0] && (
              <p>
                Photos <strong>{topPhotos[0].name}</strong>
              </p>
            )}
            {stats.reactionsGiven[0] && (
              <p>
                Reactions given <strong>{stats.reactionsGiven[0].name}</strong>
              </p>
            )}
            {stats.user && (
              <p>
                Your rank{' '}
                <strong>
                  #{stats.user.rank} · {stats.user.name}
                </strong>
              </p>
            )}
            {stats.shareStats?.topSharer && (
              <p>
                Most shares <strong>{stats.shareStats.topSharer.name}</strong>
              </p>
            )}
            {stats.shareStats?.preferredByPerson.slice(0, 4).map((row) => (
              <p key={row.name}>
                {row.name} <strong>{sourceLabel(row.source)}</strong>
              </p>
            ))}
          </div>
        </>
      )}
    </article>
  )
}

export const SHARE_POSTERS: Array<{ kind: SharePosterKind; label: string }> = [
  { kind: 'numbers', label: 'The numbers' },
  { kind: 'lore', label: 'The lore' },
  { kind: 'people', label: 'The people' },
]

import { formatHour, formatShortDate, percent } from '../stats/helpers'
import { reactionGlyph } from '../stats/reactions'
import { WrappedStats } from '../stats/types'

export type SectionKind =
  | 'intro'
  | 'totals'
  | 'heatmap'
  | 'leaderboard'
  | 'photos'
  | 'hours'
  | 'busiest-day'
  | 'emojis'
  | 'reactions'
  | 'most-reacted'
  | 'phrase'
  | 'games'
  | 'shares'
  | 'memes'
  | 'superlatives'
  | 'you'
  | 'share'

export type StorySection = {
  id: string
  kind: SectionKind
  kicker: string
  title: string
  body?: string
}

const SOURCE_LABEL: Record<string, string> = {
  twitter: 'X / Twitter',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  reddit: 'Reddit',
}

export const sourceLabel = (source: string) => SOURCE_LABEL[source] ?? source

export const buildSections = (stats: WrappedStats, chatTitle: string): StorySection[] => {
  const sections: StorySection[] = []
  const topTalker = stats.messagesByPerson[0]
  const socialTotal = stats.socialMessageCount || stats.messageCount
  const dateRange =
    stats.startMs && stats.endMs
      ? `${formatShortDate(stats.startMs)} – ${formatShortDate(stats.endMs)}`
      : 'All time'

  sections.push({
    id: 'intro',
    kind: 'intro',
    kicker: 'Group Chat Wrapped',
    title: chatTitle,
    body: dateRange,
  })

  sections.push({
    id: 'totals',
    kind: 'totals',
    kicker: 'Totals',
    title: 'The totals',
    body: dateRange,
  })

  if (stats.dayActivity.length) {
    sections.push({
      id: 'heatmap',
      kind: 'heatmap',
      kicker: 'Activity',
      title: 'Every day in the chat',
    })
  }

  if (topTalker) {
    sections.push({
      id: 'leaderboard',
      kind: 'leaderboard',
      kicker: 'The cast',
      title: `${topTalker.name} was the MVP`,
      body: `${topTalker.count.toLocaleString()} messages · ${percent(topTalker.count, socialTotal)}% of the chat`,
    })
  }

  if (stats.photoCount > 0) {
    sections.push({
      id: 'photos',
      kind: 'photos',
      kicker: 'Photos',
      title: 'Photos',
      body: `${stats.photoCount.toLocaleString()} ${stats.photoCount === 1 ? 'photo' : 'photos'}`,
    })
  }

  if (stats.peakHour) {
    sections.push({
      id: 'hours',
      kind: 'hours',
      kicker: 'Peak hour',
      title: formatHour(stats.peakHour.hour),
      body: `${stats.peakHour.count.toLocaleString()} ${stats.peakHour.count === 1 ? 'message' : 'messages'} at the peak`,
    })
  }

  if (stats.busiestDays.length) {
    sections.push({
      id: 'busiest-day',
      kind: 'busiest-day',
      kicker: 'Busiest days',
      title: 'Biggest day',
      body: `${stats.busiestDays[0].label} · ${stats.busiestDays[0].count.toLocaleString()} messages`,
    })
  }

  if (stats.topEmojiStory) {
    sections.push({
      id: 'emojis',
      kind: 'emojis',
      kicker: 'Favourite emoji',
      title: 'Favourite emoji',
      body: 'Each person and the emoji they used most',
    })
  }

  if (stats.topReactions.length) {
    sections.push({
      id: 'reactions',
      kind: 'reactions',
      kicker: 'Reactions',
      title: 'Reactions',
      body: `${reactionGlyph(stats.topReactions[0].label)} · ${stats.topReactions[0].count.toLocaleString()} ${stats.topReactions[0].count === 1 ? 'time' : 'times'}`,
    })
  }

  if (stats.mostReacted.length) {
    sections.push({
      id: 'most-reacted',
      kind: 'most-reacted',
      kicker: 'Most reacted',
      title: 'Most reacted',
      body: `Top ${stats.mostReacted.length}`,
    })
  }

  if (stats.topPhrases.length) {
    sections.push({
      id: 'phrase',
      kind: 'phrase',
      kicker: 'Phrases',
      title: 'Top phrases',
    })
  }

  if (stats.gameStats) {
    sections.push({
      id: 'games',
      kind: 'games',
      kicker: 'Games',
      title: 'Games',
      body: `${stats.gameStats.playCount.toLocaleString()} ${stats.gameStats.playCount === 1 ? 'play' : 'plays'}`,
    })
  }

  if (stats.shareStats) {
    sections.push({
      id: 'shares',
      kind: 'shares',
      kicker: 'Shared links',
      title: 'Shared from other apps',
      body: `${stats.shareStats.shareCount.toLocaleString()} ${stats.shareStats.shareCount === 1 ? 'share' : 'shares'}`,
    })
  }

  if (stats.memeHits?.length) {
    sections.push({
      id: 'memes',
      kind: 'memes',
      kicker: 'GIFs and memes',
      title: 'GIFs and memes',
      body: `${stats.memeHits.length.toLocaleString()} from the chat`,
    })
  }

  if (stats.awards.length) {
    sections.push({
      id: 'superlatives',
      kind: 'superlatives',
      kicker: 'Awards',
      title: 'Awards',
    })
  }

  if (stats.user) {
    sections.push({
      id: 'you',
      kind: 'you',
      kicker: 'You',
      title: stats.user.name,
    })
  }

  sections.push({
    id: 'share',
    kind: 'share',
    kicker: 'Share',
    title: 'Share cards',
    body: 'Save a card for the chat.',
  })

  return sections
}

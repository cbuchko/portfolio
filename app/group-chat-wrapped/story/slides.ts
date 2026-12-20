import { formatHour, formatShortDate, percent } from '../stats/helpers'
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
  | 'reply-chain'
  | 'phrase'
  | 'games'
  | 'shares'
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
  gif: 'GIFs',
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
    body: `${stats.participantCount} people · ${dateRange}`,
  })

  sections.push({
    id: 'totals',
    kind: 'totals',
    kicker: 'Totals',
    title: `${stats.messageCount.toLocaleString()} messages`,
    body: dateRange,
  })

  if (stats.dayActivity.length) {
    sections.push({
      id: 'heatmap',
      kind: 'heatmap',
      kicker: 'Activity',
      title: 'Every day in the chat',
      body: 'Darker squares are quieter days. Brighter squares are the days that popped off.',
    })
  }

  if (topTalker) {
    sections.push({
      id: 'leaderboard',
      kind: 'leaderboard',
      kicker: 'The cast',
      title: topTalker.name,
      body: `${topTalker.count.toLocaleString()} messages · ${percent(topTalker.count, socialTotal)}% of the chat`,
    })
  }

  if (stats.photoCount > 0) {
    sections.push({
      id: 'photos',
      kind: 'photos',
      kicker: 'Photos',
      title: 'Photos',
      body: `${stats.photoCount.toLocaleString()} photos`,
    })
  }

  if (stats.peakHour) {
    sections.push({
      id: 'hours',
      kind: 'hours',
      kicker: 'Peak hour',
      title: formatHour(stats.peakHour.hour),
      body: `${stats.peakHour.count.toLocaleString()} messages`,
    })
  }

  if (stats.busiestDays.length) {
    sections.push({
      id: 'busiest-day',
      kind: 'busiest-day',
      kicker: 'Busiest days',
      title: stats.busiestDays[0].label,
      body: `${stats.busiestDays[0].count.toLocaleString()} messages`,
    })
  }

  if (stats.topEmojiStory) {
    sections.push({
      id: 'emojis',
      kind: 'emojis',
      kicker: 'Top emoji',
      title: stats.topEmojiStory.emoji,
      body: `${stats.topEmojiStory.count.toLocaleString()} ${stats.topEmojiStory.count === 1 ? 'time' : 'times'}`,
    })
  }

  if (stats.topReactions.length) {
    sections.push({
      id: 'reactions',
      kind: 'reactions',
      kicker: 'Reactions',
      title: stats.topReactions[0].label,
      body: `${stats.topReactions[0].count.toLocaleString()} ${stats.topReactions[0].count === 1 ? 'time' : 'times'}`,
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

  if (stats.biggestReplyChain) {
    sections.push({
      id: 'reply-chain',
      kind: 'reply-chain',
      kicker: 'Reply chain',
      title: `${stats.biggestReplyChain.size} messages`,
      body: `${stats.biggestReplyChain.rootSender} started it`,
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
      body: `${stats.gameStats.playCount.toLocaleString()} shares`,
    })
  }

  if (stats.shareStats) {
    sections.push({
      id: 'shares',
      kind: 'shares',
      kicker: 'Shared links',
      title: 'Shared from other apps',
      body: `${stats.shareStats.shareCount.toLocaleString()} shares`,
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
      body: `#${stats.user.rank} · ${stats.user.messageCount.toLocaleString()} ${stats.user.messageCount === 1 ? 'message' : 'messages'}`,
    })
  }

  sections.push({
    id: 'share',
    kind: 'share',
    kicker: 'Share',
    title: 'Share cards',
    body: 'Three dense cards for the group chat.',
  })

  return sections
}

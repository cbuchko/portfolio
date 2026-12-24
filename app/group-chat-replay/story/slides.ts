import { formatHour, formatShortDate, percent } from '../stats/helpers'
import { WrappedStats } from '../stats/types'

export type SectionKind =
  | 'intro'
  | 'totals'
  | 'heatmap'
  | 'leaderboard'
  | 'moments'
  | 'photos'
  | 'videos'
  | 'hours'
  | 'emojis'
  | 'reactions'
  | 'phrase'
  | 'slang'
  | 'jokes'
  | 'busiest-day'
  | 'replay'
  | 'shares'
  | 'games'
  | 'memes'
  | 'orbit'
  | 'who-said'
  | 'superlatives'
  | 'ending'
  | 'search'
  | 'share'

export type StorySection = {
  id: string
  kind: SectionKind
  kicker: string
  title: string
  body?: string
}

const SOURCE_LABEL: Record<string, string> = {
  twitter: 'Tweets',
  instagram: 'Instagram',
  youtube: 'YouTube',
  reddit: 'Reddit',
}

export const sourceLabel = (source: string) => SOURCE_LABEL[source] ?? source

const count = (value: number, one: string, many = `${one}s`) =>
  `${value.toLocaleString()} ${value === 1 ? one : many}`

// How many days the chat had something to say.
const activeTitle = (days: WrappedStats['dayActivity']) => {
  const quiet = days.filter((day) => !day.count).length
  // Too soon for anyone to have earned a streak.
  if (days.length < 30) return `${count(days.length - quiet, 'day')} of chatting so far`
  if (!quiet) return 'The chat never took a day off'
  const active = days.length - quiet
  return quiet < days.length / 3
    ? `The chat showed up ${active.toLocaleString()} days out of ${days.length.toLocaleString()}`
    : `${count(active, 'day')} of good company`
}

export const buildSections = (stats: WrappedStats, chatTitle: string): StorySection[] => {
  const sections: StorySection[] = []
  const topTalker = stats.messagesByPerson[0]
  const socialTotal = stats.socialMessageCount || stats.messageCount
  const dateRange =
    stats.startMs && stats.endMs
      ? `${formatShortDate(stats.startMs)} – ${formatShortDate(stats.endMs)}`
      : 'All time'

  // A few numbers, then what everyone came to see. The big ones come late, with lighter ones in between.
  sections.push({
    id: 'intro',
    kind: 'intro',
    kicker: 'Group Chat Replay',
    title: chatTitle,
    body: dateRange,
  })

  sections.push({
    id: 'totals',
    kind: 'totals',
    kicker: 'Totals',
    title: stats.messageCount < 500 ? 'This chat is just getting started' : 'What a run this chat has had',
    body: `Everything the chat sent, ${dateRange}`,
  })

  if (stats.dayActivity.length) {
    sections.push({
      id: 'heatmap',
      kind: 'heatmap',
      kicker: 'Activity',
      title: activeTitle(stats.dayActivity),
      body: 'Every day in the chat, and how busy it got',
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

  if (stats.moments.length >= 3) {
    sections.push({
      id: 'moments',
      kind: 'moments',
      kicker: 'Funniest messages',
      title: 'The funniest things anyone’s ever said',
      body: 'Ranked by how many people laughed',
    })
  }

  if (stats.photoCount > 0) {
    sections.push({
      id: 'photos',
      kind: 'photos',
      kicker: 'Photos',
      title: 'The camera roll’s greatest hits',
      body: `${count(stats.photoCount, 'photo')}. These got the biggest reactions.`,
    })
  }

  if (stats.videoHits?.length) {
    sections.push({
      id: 'videos',
      kind: 'videos',
      kicker: 'Videos',
      title: 'Straight to the highlight reel',
      body: `${count(stats.videoCount, 'video')}. These got the biggest reactions.`,
    })
  }

  if (stats.peakHour) {
    sections.push({
      id: 'hours',
      kind: 'hours',
      kicker: 'Peak hour',
      title: `The chat ${stats.peakHour.count < 20 ? 'is busiest' : 'goes off'} at ${formatHour(stats.peakHour.hour)}`,
      body: `${count(stats.peakHour.count, 'message')} at the peak`,
    })
  }

  if (stats.topEmojiStory) {
    sections.push({
      id: 'emojis',
      kind: 'emojis',
      kicker: 'Favourite emoji',
      title: 'Everyone has a signature emoji',
      body: 'Each person and the emoji they used most',
    })
  }

  if (stats.topReactions.length) {
    sections.push({
      id: 'reactions',
      kind: 'reactions',
      kicker: 'Top reactions',
      title: 'Reacting is a love language',
      body: 'Tap a reaction to see what earned it',
    })
  }

  if (stats.topPhrases.length) {
    sections.push({
      id: 'phrase',
      kind: 'phrase',
      kicker: 'Phrases',
      title: `“${stats.topPhrases[0].label}” never gets old`,
      body: 'The phrases this chat comes back to the most',
    })
  }

  if (stats.slang && stats.slang.words.length >= 3) {
    sections.push({
      id: 'slang',
      kind: 'slang',
      kicker: 'Slang',
      title: 'Nobody else talks like this',
      body:
        stats.slang.rate > 0.5
          ? 'The chat’s slang shows up in most of its messages'
          : `The chat’s slang shows up in 1 of every ${Math.round(1 / stats.slang.rate).toLocaleString()} messages`,
    })
  }

  if (stats.jokes) {
    sections.push({
      id: 'jokes',
      kind: 'jokes',
      kicker: 'Inside jokes',
      title: 'You had to be there',
      body: 'The chat’s inside jokes, and when each one took over the chat',
    })
  }

  if (stats.busiestDays.length) {
    sections.push({
      id: 'busiest-day',
      kind: 'busiest-day',
      kicker: 'Busiest days',
      title: stats.busiestDays[0].count < 50 ? 'The chattiest day so far' : 'The day nobody put their phone down',
      body: `${stats.busiestDays[0].label} · ${count(stats.busiestDays[0].count, 'message')}`,
    })
  }

  if (stats.replay) {
    sections.push({
      id: 'replay',
      kind: 'replay',
      kicker: 'Instant replay',
      title: 'Relive the moment it all kicked off',
      body: 'The fastest the chat has ever moved',
    })
  }

  if (stats.shareStats) {
    sections.push({
      id: 'shares',
      kind: 'shares',
      kicker: 'Shared links',
      title: !stats.shareStats.sharers[0]
        ? 'Everyone here finds the good stuff'
        : `${stats.shareStats.sharers[0].name} finds the good stuff`,
      body: `${count(stats.shareStats.shareCount, 'post')} shared from other apps`,
    })
  }

  if (stats.gameStats) {
    sections.push({
      id: 'games',
      kind: 'games',
      kicker: 'Games',
      title: stats.gameStats.players[0] ? `${stats.gameStats.players[0].name} is always up for a game` : 'Always up for a game',
      body: `${count(stats.gameStats.playCount, 'game')} played in the chat`,
    })
  }

  if (stats.memeHits?.length) {
    sections.push({
      id: 'memes',
      kind: 'memes',
      kicker: 'GIFs and memes',
      title: 'Who needs words anyway?',
      body: `${count(stats.memeHits.length, 'GIF or meme', 'GIFs and memes')} that said it better`,
    })
  }

  if (stats.orbit) {
    sections.push({
      id: 'orbit',
      kind: 'orbit',
      kicker: 'The orbit',
      title: 'Who’s secretly best friends?',
    })
  }

  if (stats.whoSaid) {
    sections.push({
      id: 'who-said',
      kind: 'who-said',
      kicker: 'Who said it?',
      title: 'How well do you know your friends?',
      body: 'Tap who you think sent it',
    })
  }

  if (stats.awards.length) {
    sections.push({
      id: 'superlatives',
      kind: 'superlatives',
      kicker: 'Bonus stars',
      title: 'The moment everyone’s been waiting for',
    })
  }

  sections.push({
    id: 'ending',
    kind: 'ending',
    kicker: 'The end',
    title: 'Here’s to the group chat',
    body: `${count(stats.messageCount, 'message')} between ${count(stats.participantCount, 'person', 'people')}`,
  })

  sections.push({
    id: 'search',
    kind: 'search',
    kicker: 'Search',
    title: 'Looking for something specific?',
    body: 'Search it here',
  })

  sections.push({
    id: 'share',
    kind: 'share',
    kicker: 'Share',
    title: 'Something to remember it by',
    body: 'Share a card with the chat',
  })

  return sections
}

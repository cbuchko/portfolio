import {
  Award,
  ChatSnippet,
  DayStory,
  EmojiStory,
  GameStats,
  HourStory,
  LoreHit,
  PhraseHit,
  ReactedMessage,
  ReplyChain,
  ShareStats,
  UserStats,
  WrappedStats,
} from './types'

const rename = (value: string, names: Record<string, string>) => names[value] ?? value

const uniqueDetails = (reactions: ChatSnippet['reactionDetails']) => {
  if (!reactions) return reactions
  const seen = new Set<string>()
  return reactions.filter((reaction) => {
    const key = reaction.from.trim().toLowerCase()
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const renameReactions = (reactions: ChatSnippet['reactionDetails'], names: Record<string, string>) =>
  uniqueDetails(reactions?.map((reaction) => ({ ...reaction, from: rename(reaction.from, names) })))

const renameSnippet = (snippet: ChatSnippet, names: Record<string, string>): ChatSnippet => {
  const reactionDetails = renameReactions(snippet.reactionDetails, names)
  return {
    ...snippet,
    sender: rename(snippet.sender, names),
    reactions: reactionDetails?.map((reaction) => reaction.value) ?? snippet.reactions,
    reactionDetails,
    context: snippet.context?.map((item) => renameSnippet(item, names)),
  }
}

const renameReacted = (message: ReactedMessage, names: Record<string, string>): ReactedMessage => {
  const reactionDetails = renameReactions(message.reactionDetails, names)
  return {
    ...message,
    sender: rename(message.sender, names),
    reactions: reactionDetails?.map((reaction) => reaction.value) ?? message.reactions,
    reactionDetails,
    reactionCount: reactionDetails?.length ?? message.reactionCount,
    context: message.context?.map((item) => renameSnippet(item, names)),
  }
}

const renamePhrases = (phrases: PhraseHit[], names: Record<string, string>): PhraseHit[] =>
  phrases.map((phrase) => ({
    ...phrase,
    examples: phrase.examples.map((example) => renameSnippet(example, names)),
  }))

const renameHour = (story: HourStory | null, names: Record<string, string>): HourStory | null =>
  story
    ? { ...story, sampleMessages: story.sampleMessages.map((message) => renameSnippet(message, names)) }
    : null

const renameDay = (story: DayStory | null, names: Record<string, string>): DayStory | null =>
  story
    ? {
        ...story,
        topTalker: story.topTalker
          ? { ...story.topTalker, name: rename(story.topTalker.name, names) }
          : null,
        sampleMessages: story.sampleMessages.map((message) => renameSnippet(message, names)),
      }
    : null

const renameEmoji = (story: EmojiStory | null, names: Record<string, string>): EmojiStory | null =>
  story
    ? {
        ...story,
        examples: story.examples.map((example) => renameSnippet(example, names)),
        scenes: story.scenes.map((scene) => ({
          before: scene.before ? renameSnippet(scene.before, names) : null,
          message: renameSnippet(scene.message, names),
        })),
      }
    : null

const renameChain = (chain: ReplyChain | null, names: Record<string, string>): ReplyChain | null =>
  chain
    ? {
        ...chain,
        rootSender: rename(chain.rootSender, names),
        participants: chain.participants.map((name) => rename(name, names)),
        messages: chain.messages.map((message) => renameSnippet(message, names)),
      }
    : null

const renameAwards = (awards: Award[], names: Record<string, string>): Award[] =>
  awards.map((award) => ({
    ...award,
    winner: rename(award.winner, names),
    evidence: award.evidence ? renameSnippet(award.evidence, names) : null,
  }))

const renameGames = (stats: GameStats | null, names: Record<string, string>): GameStats | null =>
  stats
    ? {
        ...stats,
        players: stats.players.map((row) => ({ ...row, name: rename(row.name, names) })),
        highlights: stats.highlights.map((message) => renameSnippet(message, names)),
        records: stats.records.map((record) => ({
          ...record,
          best: record.best ? { ...record.best, name: rename(record.best.name, names) } : undefined,
          worst: record.worst ? { ...record.worst, name: rename(record.worst.name, names) } : undefined,
        })),
      }
    : null

const renameShares = (stats: ShareStats | null, names: Record<string, string>): ShareStats | null =>
  stats
    ? {
        ...stats,
        sharers: stats.sharers.map((row) => ({ ...row, name: rename(row.name, names) })),
        topSharer: stats.topSharer
          ? { ...stats.topSharer, name: rename(stats.topSharer.name, names) }
          : null,
        preferredByPerson: stats.preferredByPerson.map((row) => ({
          ...row,
          name: rename(row.name, names),
        })),
        funniest: stats.funniest.map((item) => ({
          ...item,
          snippet: renameSnippet(item.snippet, names),
          followup: item.followup ? renameSnippet(item.followup, names) : undefined,
        })),
      }
    : null

const renameLore = (lore: LoreHit[], names: Record<string, string>): LoreHit[] =>
  lore.map((item) => ({
    ...item,
    message: item.message ? renameSnippet(item.message, names) : undefined,
    followup: item.followup ? renameSnippet(item.followup, names) : undefined,
  }))

const renameUser = (user: UserStats | null, names: Record<string, string>): UserStats | null =>
  user
    ? {
        ...user,
        name: rename(user.originalName, names),
        mostReacted: user.mostReacted ? renameReacted(user.mostReacted, names) : null,
        sampleMessages: user.sampleMessages.map((message) => renameSnippet(message, names)),
      }
    : null

export const applyDisplayNames = (
  stats: WrappedStats,
  names: Record<string, string>
): WrappedStats => ({
  ...stats,
  messagesByPerson: stats.messagesByPerson.map((row) => ({ ...row, name: rename(row.name, names) })),
  photosByPerson: stats.photosByPerson.map((row) => ({ ...row, name: rename(row.name, names) })),
  reactionsGiven: stats.reactionsGiven.map((row) => ({ ...row, name: rename(row.name, names) })),
  mostReacted: stats.mostReacted.map((message) => renameReacted(message, names)),
  topReactionExample: stats.topReactionExample
    ? renameReacted(stats.topReactionExample, names)
    : null,
  topReactionExamples: stats.topReactionExamples.map((message) => renameReacted(message, names)),
  reactionExamples: Object.fromEntries(
    Object.entries(stats.reactionExamples).map(([label, examples]) => [
      label,
      examples.map((message) => renameReacted(message, names)),
    ])
  ),
  hourSamples: stats.hourSamples.map((samples) => samples.map((message) => renameSnippet(message, names))),
  dayActivity: stats.dayActivity.map((day) => ({
    ...day,
    samples: day.samples.map((message) => renameSnippet(message, names)),
  })),
  busiestDays: stats.busiestDays.map((day) => renameDay(day, names)!),
  biggestReplyChain: renameChain(stats.biggestReplyChain, names),
  topPhrases: renamePhrases(stats.topPhrases, names),
  longestMessage: stats.longestMessage
    ? {
        ...stats.longestMessage,
        sender: rename(stats.longestMessage.sender, names),
        snippet: renameSnippet(stats.longestMessage.snippet, names),
      }
    : null,
  conversationStarter: stats.conversationStarter
    ? { ...stats.conversationStarter, name: rename(stats.conversationStarter.name, names) }
    : null,
  nightOwl: stats.nightOwl ? { ...stats.nightOwl, name: rename(stats.nightOwl.name, names) } : null,
  earlyBird: stats.earlyBird
    ? { ...stats.earlyBird, name: rename(stats.earlyBird.name, names) }
    : null,
  featuredPhotoPaths: stats.featuredPhotoPaths.map((photo) => ({
    ...photo,
    sender: rename(photo.sender, names),
    reactions: renameReactions(photo.reactions, names),
    reactionCount: renameReactions(photo.reactions, names)?.length ?? photo.reactionCount,
  })),
  photographerPhotos: stats.photographerPhotos.map((photo) => ({
    ...photo,
    sender: rename(photo.sender, names),
    reactions: renameReactions(photo.reactions, names),
    reactionCount: renameReactions(photo.reactions, names)?.length ?? photo.reactionCount,
  })),
  photosByPersonStandouts: stats.photosByPersonStandouts.map((person) => ({
    name: rename(person.name, names),
    photos: person.photos.map((photo) => ({
      ...photo,
      sender: rename(photo.sender, names),
      reactions: renameReactions(photo.reactions, names),
      reactionCount: renameReactions(photo.reactions, names)?.length ?? photo.reactionCount,
    })),
  })),
  gameStats: renameGames(stats.gameStats, names),
  shareStats: renameShares(stats.shareStats, names),
  memeHits: stats.memeHits.map((item) => ({
    ...item,
    snippet: renameSnippet(item.snippet, names),
  })),
  lore: renameLore(stats.lore, names),
  peakHour: renameHour(stats.peakHour, names),
  busiestDay: renameDay(stats.busiestDay, names),
  topEmojiStory: renameEmoji(stats.topEmojiStory, names),
  emojiExamples: Object.fromEntries(
    Object.entries(stats.emojiExamples).map(([label, examples]) => [
      label,
      examples.map((example) => renameSnippet(example, names)),
    ])
  ),
  emojiByPerson: stats.emojiByPerson.map((person) => ({
    ...person,
    name: rename(person.name, names),
  })),
  emojiExamplesByPerson: Object.fromEntries(
    Object.entries(stats.emojiExamplesByPerson).map(([name, byEmoji]) => [
      rename(name, names),
      Object.fromEntries(
        Object.entries(byEmoji).map(([label, examples]) => [
          label,
          examples.map((example) => renameSnippet(example, names)),
        ])
      ),
    ])
  ),
  awards: renameAwards(stats.awards, names),
  user: renameUser(stats.user, names),
})

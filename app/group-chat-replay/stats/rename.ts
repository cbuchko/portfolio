import {
  Award,
  CardStats,
  ChatSnippet,
  DayStory,
  EmojiStory,
  GameScore,
  GameStats,
  HourStory,
  LoreHit,
  PhraseHit,
  ReactedMessage,
  ReplyChain,
  ShareStats,
  SlangStats,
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

const renameReactions = (
  reactions: ChatSnippet['reactionDetails'],
  names: Record<string, string>
) =>
  uniqueDetails(reactions?.map((reaction) => ({ ...reaction, from: rename(reaction.from, names) })))

export const renameSnippet = (snippet: ChatSnippet, names: Record<string, string>): ChatSnippet => {
  const reactionDetails = renameReactions(snippet.reactionDetails, names)
  return {
    ...snippet,
    sender: rename(snippet.sender, names),
    reactions: reactionDetails?.map((reaction) => reaction.value) ?? snippet.reactions,
    reactionDetails,
    responses: snippet.responses?.map((response) => ({
      ...response,
      from: rename(response.from, names),
    })),
    context: snippet.context?.map((item) => renameSnippet(item, names)),
    thread: snippet.thread?.map((item) => renameSnippet(item, names)),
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
    responses: message.responses?.map((response) => ({
      ...response,
      from: rename(response.from, names),
    })),
    context: message.context?.map((item) => renameSnippet(item, names)),
    thread: message.thread?.map((item) => renameSnippet(item, names)),
  }
}

const renamePhrases = (phrases: PhraseHit[], names: Record<string, string>): PhraseHit[] =>
  phrases.map((phrase) => ({
    ...phrase,
    examples: phrase.examples.map((example) => renameSnippet(example, names)),
  }))

const renameSlang = (
  slang: SlangStats | null,
  names: Record<string, string>
): SlangStats | null => {
  if (!slang) return null
  // A nickname typed in as someone's name is a name, not slang.
  const chosen = new Set(
    Object.values(names).flatMap((name) => name.toLowerCase().split(/[^a-z]+/))
  )
  return {
    ...slang,
    words: slang.words
      .filter((word) => !word.forms.some((form) => chosen.has(form)))
      .map((word) => ({
        ...word,
        people: word.people.map((row) => ({ ...row, name: rename(row.name, names) })),
        examples: word.examples.map((example) => renameSnippet(example, names)),
      })),
    people: slang.people.map((row) => ({ ...row, name: rename(row.name, names) })),
  }
}

const renameHour = (story: HourStory | null, names: Record<string, string>): HourStory | null =>
  story
    ? {
        ...story,
        sampleMessages: story.sampleMessages.map((message) => renameSnippet(message, names)),
      }
    : null

const renameDay = (story: DayStory | null, names: Record<string, string>): DayStory | null =>
  story
    ? {
        ...story,
        topTalker: story.topTalker
          ? { ...story.topTalker, name: rename(story.topTalker.name, names) }
          : null,
        sampleMessages: story.sampleMessages.map((message) => renameSnippet(message, names)),
        posts: story.posts.map((row) => ({ ...row, name: rename(row.name, names) })),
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

const fillName = (text: string, about: string | undefined, names: Record<string, string>) =>
  about ? text.replace('{name}', rename(about, names)) : text

const renameAwards = (awards: Award[], names: Record<string, string>): Award[] =>
  awards.map((award) => ({
    ...award,
    winner: rename(award.winner, names),
    title: fillName(award.title, award.about, names),
    reason: fillName(award.reason, award.about, names),
    detail: fillName(award.detail, award.about, names),
    evidence: award.evidence ? renameSnippet(award.evidence, names) : null,
  }))

const renameScore = (post: GameScore, names: Record<string, string>): GameScore => ({
  ...post,
  name: rename(post.name, names),
  snippet: renameSnippet(post.snippet, names),
})

const renameGames = (stats: GameStats | null, names: Record<string, string>): GameStats | null =>
  stats
    ? {
        ...stats,
        players: stats.players.map((row) => ({ ...row, name: rename(row.name, names) })),
        boards: stats.boards.map((board) => ({
          ...board,
          players: board.players.map((row) => ({ ...row, name: rename(row.name, names) })),
          posts: board.posts.map((post) => renameScore(post, names)),
          high: board.high && renameScore(board.high, names),
          low: board.low && renameScore(board.low, names),
          win: board.win && {
            ...board.win,
            winner: renameScore(board.win.winner, names),
            loser: renameScore(board.win.loser, names),
          },
        })),
        play: {
          ...stats.play,
          answers: Object.fromEntries(
            Object.entries(stats.play.answers).map(([prompt, answers]) => [
              prompt,
              answers.map((row) => ({ ...row, last: rename(row.last, names) })),
            ])
          ),
        },
      }
    : null

const renameShares = (
  stats: ShareStats | null,
  names: Record<string, string>
): ShareStats | null =>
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
      }
    : null

const renameCards = (cards: CardStats, names: Record<string, string>): CardStats => {
  const named = <T extends { name: string }>(rows: T[]) =>
    rows.map((row) => ({ ...row, name: rename(row.name, names) }))
  return {
    ...cards,
    people: named(cards.people),
    swears: { ...cards.swears, by: cards.swears.by && rename(cards.swears.by, names) },
    habits: cards.habits.map((habit) => ({ ...habit, by: rename(habit.by, names) })),
    you: cards.you && { ...cards.you, friends: named(cards.you.friends) },
  }
}

export const applyDisplayNames = (
  stats: WrappedStats,
  names: Record<string, string>
): WrappedStats => ({
  ...stats,
  messagesByPerson: stats.messagesByPerson.map((row) => ({
    ...row,
    name: rename(row.name, names),
  })),
  photosByPerson: stats.photosByPerson.map((row) => ({ ...row, name: rename(row.name, names) })),
  reactionsGiven: stats.reactionsGiven.map((row) => ({ ...row, name: rename(row.name, names) })),
  mostReacted: stats.mostReacted.map((message) => renameReacted(message, names)),
  hourSamples: stats.hourSamples.map((samples) =>
    samples.map((message) => renameSnippet(message, names))
  ),
  busiestDays: stats.busiestDays.map((day) => renameDay(day, names)!),
  biggestReplyChain: renameChain(stats.biggestReplyChain, names),
  topPhrases: renamePhrases(stats.topPhrases, names),
  slang: renameSlang(stats.slang, names),
  orbit: stats.orbit
    ? { ...stats.orbit, people: stats.orbit.people.map((name) => rename(name, names)) }
    : null,
  replay: stats.replay
    ? {
        ...stats.replay,
        messages: stats.replay.messages.map((message) => renameSnippet(message, names)),
      }
    : null,
  whoSaid: stats.whoSaid
    ? {
        people: stats.whoSaid.people.map((name) => rename(name, names)),
        rounds: stats.whoSaid.rounds.map((message) => renameSnippet(message, names)),
      }
    : null,
  jokes: stats.jokes
    ? {
        ...stats.jokes,
        jokes: stats.jokes.jokes.map((joke) => ({
          ...joke,
          people: joke.people.map((row) => ({ ...row, name: rename(row.name, names) })),
          first: renameSnippet(joke.first, names),
          last: renameSnippet(joke.last, names),
        })),
      }
    : null,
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
    responses: photo.responses?.map((response) => ({
      ...response,
      from: rename(response.from, names),
    })),
    thread: photo.thread?.map((item) => renameSnippet(item, names)),
  })),
  photographerPhotos: stats.photographerPhotos.map((photo) => ({
    ...photo,
    sender: rename(photo.sender, names),
    reactions: renameReactions(photo.reactions, names),
    reactionCount: renameReactions(photo.reactions, names)?.length ?? photo.reactionCount,
    responses: photo.responses?.map((response) => ({
      ...response,
      from: rename(response.from, names),
    })),
    thread: photo.thread?.map((item) => renameSnippet(item, names)),
  })),
  photosByPersonStandouts: stats.photosByPersonStandouts.map((person) => ({
    name: rename(person.name, names),
    photos: person.photos.map((photo) => ({
      ...photo,
      sender: rename(photo.sender, names),
      reactions: renameReactions(photo.reactions, names),
      reactionCount: renameReactions(photo.reactions, names)?.length ?? photo.reactionCount,
      responses: photo.responses?.map((response) => ({
        ...response,
        from: rename(response.from, names),
      })),
      thread: photo.thread?.map((item) => renameSnippet(item, names)),
    })),
  })),
  gameStats: renameGames(stats.gameStats, names),
  shareStats: renameShares(stats.shareStats, names),
  memeHits: stats.memeHits.map((item) => ({
    ...item,
    snippet: renameSnippet(item.snippet, names),
  })),
  moments: stats.moments.map((message) => renameSnippet(message, names)),
  reactionExamples: Object.fromEntries(
    Object.entries(stats.reactionExamples).map(([label, examples]) => [
      label,
      examples.map((message) => renameReacted(message, names)),
    ])
  ),
  videoHits: (stats.videoHits ?? []).map((item) => ({
    ...item,
    snippet: renameSnippet(item.snippet, names),
  })),
  lore: renameLore(stats.lore, names),
  peakHour: renameHour(stats.peakHour, names),
  busiestDay: renameDay(stats.busiestDay, names),
  topEmojiStory: renameEmoji(stats.topEmojiStory, names),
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
  cards: renameCards(stats.cards, names),
})

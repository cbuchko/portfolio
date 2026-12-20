const TAPBACK_EMOJI: Record<string, string> = {
  loved: '❤️',
  liked: '👍',
  disliked: '👎',
  laughed: '😂',
  emphasized: '‼️',
  questioned: '❓',
}

export const reactionGlyph = (value: string) => TAPBACK_EMOJI[value.trim().toLowerCase()] ?? value

export const isLaughReaction = (value: string) => {
  const glyph = reactionGlyph(value)
  return glyph === '😂' || glyph === '💀' || /laugh/i.test(value)
}

export const isDislikeReaction = (value: string) => reactionGlyph(value) === '👎' || /dislik/i.test(value)

export const LAUGH_TEXT_RE = /\b(l+o+l+|lmao+|lmfao+|rofl|hahaha+|hehe+)\b/i

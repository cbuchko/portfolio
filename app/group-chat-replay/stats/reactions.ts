const TAPBACK_EMOJI: Record<string, string> = {
  loved: '❤️',
  liked: '👍',
  disliked: '👎',
  laughed: 'HA HA',
  emphasized: '‼️',
  questioned: '❓',
}

export const isLaughedTapback = (value: string) => value.trim().toLowerCase() === 'laughed'

export const reactionGlyph = (value: string) => TAPBACK_EMOJI[value.trim().toLowerCase()] ?? value

export const isLaughReaction = (value: string) => {
  const glyph = reactionGlyph(value)
  return isLaughedTapback(value) || ['😂', '🤣', '💀', '😹'].includes(glyph) || /laugh/i.test(value)
}

export const isDislikeReaction = (value: string) => reactionGlyph(value) === '👎' || /dislik/i.test(value)

// How the rest of the world types a laugh: jajaja, kkkk, rsrs, mdr, wkwk, хаха, ㅋㅋ, 哈哈 and so on.
export const WORLD_LAUGH_RE =
  /\b(?:a?(?:ja){2,}j?|a?(?:je){2,}j?|(?:ji){3,}j?|k{4,}|(?:rs){2,}|mdr+|ptdr+|(?:wk){2,}w?|(?:xa){2,}x?|w{4,}|a(?:ha){2,}h?|(?:ah){3,}a?)\b|(?:ха){2,}|(?:χα){2,}|ㅋ{2,}|ㅎ{2,}|哈{2,}|ه{3,}|ח{3,}|笑/i

export const LAUGH_TEXT_RE = new RegExp(
  `\\b(l+o+l+|lmao+|lmfao+|rofl|hahaha+|hehe+)\\b|${WORLD_LAUGH_RE.source}`,
  'i'
)

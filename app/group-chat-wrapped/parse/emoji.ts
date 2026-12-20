const EMOJI_RE =
  /\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?)*/gu

export const extractEmojis = (text: string): string[] => {
  if (!text) return []
  return text.match(EMOJI_RE) ?? []
}

export const isEmojiOnly = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed) return false
  const emojis = extractEmojis(trimmed)
  return emojis.length > 0 && emojis.join('') === trimmed.replace(/\s/g, '')
}

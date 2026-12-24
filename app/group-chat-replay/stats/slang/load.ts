import { EnglishFrequencies, readEnglish } from './detect'

// Loaded only when a chat is being read, so it never slows the first page down.
// The recap still works without it, just with no Slang slide.
export const loadEnglish = async (): Promise<EnglishFrequencies | undefined> => {
  try {
    const rows = await import('./english.json')
    return readEnglish(rows.default as Record<string, string>)
  } catch (error) {
    console.error('Could not load the English word list', error)
    return undefined
  }
}

export type DetectedFormat = 'imessage-html' | 'unknown'

export const detectFormat = (fileName: string, contents: string): DetectedFormat => {
  const lowerName = fileName.toLowerCase()
  const looksHtml = lowerName.endsWith('.html') || lowerName.endsWith('.htm') || contents.includes('<html')
  if (!looksHtml) return 'unknown'

  const sample = contents.slice(0, 200_000)
  const hasExporterMarkers =
    sample.includes('class="message"') &&
    (sample.includes('class="sender"') || sample.includes('sms://open?message-guid=')) &&
    (sample.includes('imessage') || sample.includes('tapback') || sample.includes('message_part'))

  return hasExporterMarkers ? 'imessage-html' : 'unknown'
}

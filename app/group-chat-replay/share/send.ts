export const fileSlug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'group-chat-replay'

export const cardFile = (blob: Blob, title: string, kind: string) =>
  new File([blob], `${fileSlug(title)}-${kind}.png`, { type: 'image/png' })

// Whether this device has a share sheet that takes pictures.
export const canShare = () => {
  if (typeof navigator === 'undefined' || !navigator.canShare) return false
  return navigator.canShare({ files: [new File([], 'card.png', { type: 'image/png' })] })
}

// Chrome and Edge turn down anything bigger, and only say so after the tap.
export const SHARE_LIMIT_BYTES = 50 * 1024 * 1024
export const sharesAreSmall = () => 'userAgentData' in navigator

// Whether this device's share sheet takes a replay, or this one in particular.
export const canShareReplay = (file = new File([], 'replay.pdf', { type: 'application/pdf' })) =>
  file.type === 'application/pdf' &&
  !(sharesAreSmall() && file.size > SHARE_LIMIT_BYTES) &&
  Boolean(navigator.canShare?.({ files: [file] }))

export const canCopy = () =>
  typeof ClipboardItem !== 'undefined' && Boolean(navigator.clipboard && 'write' in navigator.clipboard)

export const saveFiles = (files: File[]) =>
  files.forEach((file, index) =>
    // Browsers drop downloads that start at the same moment.
    window.setTimeout(() => {
      // A big replay takes a while to save, longer if the browser asks first.
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = file.name
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 600_000)
    }, index * 200)
  )

// Where the app lives, from any of its pages.
export const replayUrl = () =>
  window.location.origin + window.location.pathname.replace(/(\/open)?\/?$/, '')

// Without any text: it would arrive as its own message, or get lost. Says whether the files had to
// be downloaded instead.
export const shareFiles = async (files: File[]) => {
  try {
    await navigator.share({ files })
    return false
  } catch (error) {
    // Closing the share sheet, or tapping again while it opens, is not a failure.
    if (error instanceof DOMException && ['AbortError', 'InvalidStateError'].includes(error.name)) return false
    saveFiles(files)
    return true
  }
}

export const copyFile = (file: File) => navigator.clipboard.write([new ClipboardItem({ 'image/png': file })])

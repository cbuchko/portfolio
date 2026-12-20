import { toPng } from 'html-to-image'

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export const cardToPngBlob = async (node: HTMLElement) => {
  const dataUrl = await toPng(node, {
    cacheBust: false,
    pixelRatio: 2,
    backgroundColor: '#0b0b0d',
  })
  const response = await fetch(dataUrl)
  return response.blob()
}

export const downloadCard = async (node: HTMLElement, filename: string) => {
  const blob = await cardToPngBlob(node)
  const file = new File([blob], filename, { type: 'image/png' })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename })
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }

  downloadBlob(blob, filename)
}

export const downloadAllCards = async (nodes: HTMLElement[], title: string) => {
  for (let i = 0; i < nodes.length; i += 1) {
    const blob = await cardToPngBlob(nodes[i])
    downloadBlob(blob, `${slug(title)}-${String(i + 1).padStart(2, '0')}.png`)
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
}

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'group-chat-wrapped'

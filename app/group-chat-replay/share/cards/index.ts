import { CARD_HEIGHT, CARD_WIDTH, CardArt, Ctx } from './draw'
import { drawCerealCard } from './cereal'
import { drawGroupCard } from './group'
import { drawYouCard } from './you'

export type { CardArt } from './draw'
export type CardKind = 'group' | 'you' | 'cereal'

const DRAW: Record<CardKind, (ctx: Ctx, art: CardArt) => void> = {
  group: drawGroupCard,
  you: drawYouCard,
  cereal: drawCerealCard,
}

// Not toBlob: browsers put that off until the page is idle, which can take seconds a card.
const toPng = (canvas: HTMLCanvasElement) => {
  const data = atob(canvas.toDataURL('image/png').split(',')[1] ?? '')
  return data && new Blob([Uint8Array.from(data, (letter) => letter.charCodeAt(0))], { type: 'image/png' })
}

export const drawCard = async (kind: CardKind, art: CardArt) => {
  // Lets the page take a breath between cards.
  await new Promise((resolve) => setTimeout(resolve))
  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const ctx = canvas.getContext('2d')
  if (ctx) DRAW[kind](ctx, art)
  const picture = ctx && toPng(canvas)
  // Phones only allow so much canvas at once.
  canvas.width = 0
  if (!picture) throw new Error('This browser could not draw the cards.')
  return picture
}

export const loadImage = (url: string) =>
  new Promise<HTMLImageElement | undefined>((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(undefined)
    image.src = url
  })

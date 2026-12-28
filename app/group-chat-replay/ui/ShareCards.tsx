'use client'

import { memo, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { detectorsWithin, faceSpan } from '../attachments/coverDetect'
import { WrappedStats } from '../stats/types'
import { StorySection } from '../story/slides'
import { CardArt, CardKind, drawCard, loadImage } from '../share/cards'
import { canCopy, canShare, cardFile, copyFile, saveFiles, shareFiles } from '../share/send'
import { defaultLooks, Looks } from './people'
import { ReactionGlyph } from './ReactionGlyph'
import { SectionHead } from './RecapSections'
import { Packing, PackRecap, SaveRecap } from './SaveRecap'
import { useDialogFocus } from './useDialogFocus'
import { useLinger } from './useLinger'
import { useNear } from './useNear'

const TAPBACKS = ['loved', 'laughed', 'emphasized', 'questioned']

const LABELS: Record<CardKind, string> = {
  group: 'The whole chat',
  you: 'Your card',
  cereal: 'The cereal box',
}

type Card = { file: File; url: string }
type Ways = 'phone' | 'share-copy' | 'share' | 'copy' | 'save'

// How this device can send a picture. A phone's share sheet already has copy and save in it.
const waysToSend = (): Ways => {
  const copy = canCopy()
  if (canShare()) {
    if (window.matchMedia('(pointer: coarse)').matches) return 'phone'
    return copy ? 'share-copy' : 'share'
  }
  return copy ? 'copy' : 'save'
}

// The first of someone's photos with a face in it, and where the faces are. A photo of a whiteboard
// can be loved too, but nobody wants it on their card.
const pickPictures = async (
  cover: HTMLImageElement | undefined,
  yours: Array<HTMLImageElement | undefined>
): Promise<Pick<CardArt, 'cover' | 'yours'>> => {
  if (!cover && !yours.length) return {}
  if (!(await detectorsWithin(4000))) return { cover: cover && { image: cover } }
  const look = (image: HTMLImageElement) => faceSpan(image).catch(() => null)
  const group = cover && { image: cover, faces: await look(cover) }
  for (const image of yours) {
    const faces = image ? await look(image) : null
    if (image && faces) return { cover: group, yours: { image, faces } }
  }
  return { cover: group }
}

const never = () => () => undefined

// The tapbacks are drawn as SVG on the page. Canvas needs them as pictures.
const pictureOf = (svg: SVGElement) => {
  const copy = svg.cloneNode(true) as SVGElement
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('width', '160')
  copy.setAttribute('height', '160')
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`)
}

export const ShareCards = memo(function ShareCards({
  section,
  stats,
  photoUrls,
  chatTitle,
  sent,
  onPack,
  onReset,
}: {
  section: StorySection
  stats: WrappedStats
  photoUrls: Record<string, string>
  chatTitle: string
  // Somebody else made this one, and it came as a file.
  sent: boolean
  onPack: PackRecap
  onReset: () => void
}) {
  const [recap, setRecap] = useState<Packing>(null)
  const looks = useContext(Looks)
  const rowRef = useRef<HTMLDivElement>(null)
  const glyphRef = useRef<HTMLDivElement>(null)
  const near = useNear(rowRef, true)
  const [cards, setCards] = useState<Partial<Record<CardKind, Card>>>({})
  const [failed, setFailed] = useState(false)

  const hasYou = Boolean(stats.cards.you && stats.user)
  const kinds = useMemo<CardKind[]>(() => (hasYou ? ['group', 'you', 'cereal'] : ['group', 'cereal']), [hasYou])
  const cover = stats.introPhotoPath ? photoUrls[stats.introPhotoPath] : undefined
  // One string, so photos that land elsewhere in the recap don't redraw the cards.
  const yours = (stats.cards.you?.photoPaths ?? []).flatMap((path) => photoUrls[path] ?? []).join('\n')

  // Drawn a slide early, so the pictures are ready to send the moment anyone gets here.
  useEffect(() => {
    if (!near) return
    let stale = false
    const made: string[] = []
    const draw = async () => {
      const body = getComputedStyle(rowRef.current!).fontFamily
      const fonts = { body, hand: 'Caveat, cursive', loud: `Poppins, 'Arial Black', ${body}` }
      const drawings = [...(glyphRef.current?.children ?? [])].map(async (node) => {
        const svg = node.querySelector('svg')
        const picture = svg && (await pictureOf(svg))
        return [(node as HTMLElement).dataset.value!, picture] as const
      })
      const [coverImage, yourImages, glyphs] = await Promise.all([
        cover ? loadImage(cover) : undefined,
        Promise.all(yours.split('\n').filter(Boolean).map(loadImage)),
        Promise.all(drawings),
        ...[`600 40px ${body}`, `700 40px ${body}`, '700 40px Caveat', '700 40px Poppins'].map((font) =>
          document.fonts.load(font).catch(() => undefined)
        ),
      ])
      const spare = defaultLooks(['?'])['?']
      const art: CardArt = {
        stats,
        title: chatTitle,
        lookOf: (name) => looks.get(name) ?? spare,
        fonts,
        ...(await pickPictures(coverImage, yourImages)),
        glyphs: new Map(glyphs.flatMap(([value, picture]) => (picture ? [[value, picture] as const] : []))),
      }
      for (const kind of kinds) {
        if (stale) return
        const file = cardFile(await drawCard(kind, art), chatTitle, kind)
        if (stale) return
        const url = URL.createObjectURL(file)
        made.push(url)
        setCards((current) => ({ ...current, [kind]: { file, url } }))
      }
    }
    draw().catch(() => !stale && setFailed(true))
    return () => {
      stale = true
      made.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [chatTitle, cover, kinds, looks, near, stats, yours])
  const [open, setOpen] = useState<CardKind | null>(null)
  const [copied, setCopied] = useState<CardKind | null>(null)
  const ways = useSyncExternalStore(never, waysToSend, () => 'save' as const)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(null), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  const copy = (kind: CardKind, file: File) =>
    copyFile(file)
      .then(() => setCopied(kind))
      .catch(() => saveFiles([file]))

  const buttons = (kind: CardKind) => {
    const file = cards[kind]?.file
    const shares = ways === 'phone' || ways === 'share-copy' || ways === 'share'
    const copies = ways === 'share-copy' || ways === 'copy'
    return (
      <div className="gcw-card-actions">
        {shares && (
          <button type="button" className="gcw-btn" disabled={!file} onClick={() => file && void shareFiles([file])}>
            Share
          </button>
        )}
        {copies && (
          <button
            type="button"
            className={`gcw-btn ${shares ? 'gcw-btn-secondary' : ''}`}
            disabled={!file}
            onClick={() => file && void copy(kind, file)}
          >
            {copied === kind ? 'Copied' : 'Copy'}
          </button>
        )}
        {ways !== 'phone' && (
          <button
            type="button"
            className={`gcw-btn ${ways === 'save' ? '' : 'gcw-btn-secondary'}`}
            disabled={!file}
            onClick={() => file && saveFiles([file])}
          >
            Save
          </button>
        )}
      </div>
    )
  }

  const { shown: focus, leaving } = useLinger(open, 160)
  const focusRef = useRef<HTMLDivElement>(null)
  useDialogFocus(focusRef, open !== null)
  const shown = focus && cards[focus]

  return (
    <>
      <SectionHead section={section} />
      <div className="gcw-glyph-source" ref={glyphRef} aria-hidden="true">
        {TAPBACKS.map((value) => (
          <span key={value} data-value={value}>
            <ReactionGlyph value={value} />
          </span>
        ))}
      </div>
      <div className="gcw-cards" ref={rowRef} style={{ '--cards': kinds.length } as React.CSSProperties}>
        <div className="gcw-cards-row">
          {kinds.map((kind) => (
            <figure key={kind} className="gcw-card">
              <button
                type="button"
                className="gcw-card-picture"
                disabled={!cards[kind]}
                aria-label={`See ${LABELS[kind].toLowerCase()} bigger`}
                onClick={() => setOpen(kind)}
              >
                {cards[kind] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cards[kind].url} alt={LABELS[kind]} />
                )}
              </button>
              {/* A phone's share sheet has every choice in it. Elsewhere they come with the big picture. */}
              <button
                type="button"
                className="gcw-btn gcw-btn-secondary gcw-card-share"
                disabled={!cards[kind]}
                onClick={() => (ways === 'phone' ? void shareFiles([cards[kind]!.file]) : setOpen(kind))}
              >
                Share
              </button>
            </figure>
          ))}
        </div>
      </div>
      {failed && <p className="gcw-error">This browser could not draw the cards.</p>}
      {/* One thing to do. Whoever made it sends it, and whoever was sent it makes their own. */}
      <div className="gcw-row gcw-cards-foot">
        {sent && (
          <button type="button" className="gcw-btn" onClick={onReset}>
            Make one for another chat
          </button>
        )}
        <SaveRecap pack={onPack} secondary={sent} onReady={setRecap} />
        {!sent && (
          <button type="button" className="gcw-link" onClick={onReset}>
            Replay another chat
          </button>
        )}
      </div>
      <div className="gcw-recap-note">
        <p role="status">
          {recap?.at === 'saved'
            ? 'It’s in your downloads, ready to send. Everyone can open it themselves.'
            : recap?.at === 'ready'
              ? 'It’s ready to share'
              : recap?.at === 'failed'
                ? 'That didn’t work. Try again.'
                : sent
                  ? ''
                  : 'Everyone can open it and watch it themselves'}
        </p>
        {recap?.at === 'ready' && (
          <button type="button" className="gcw-link" onClick={() => saveFiles([recap.file])}>
            Save it instead
          </button>
        )}
      </div>
      {focus && shown
        ? createPortal(
            <div
              className={`gcw gcw-card-focus ${leaving ? 'is-closing' : ''}`}
              inert={leaving}
              ref={focusRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label={LABELS[focus]}
            >
              <button type="button" className="gcw-card-focus-back" aria-label="Close" onClick={() => setOpen(null)} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shown.url} alt={LABELS[focus]} onClick={() => setOpen(null)} />
              {buttons(focus)}
            </div>,
            document.body
          )
        : null}
    </>
  )
})

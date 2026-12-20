'use client'

import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from 'react'
import { useIsMobile } from '../utils/useIsMobile'
import { fileLooksLikeCameraPhoto } from './attachments/cameraPhoto'
import { pickCoverPhoto } from './attachments/coverDetect'
import { filesFromList, findLocalFile, loadPhotoUrls, LocalAttachmentMap } from './attachments/localFiles'
import { processTranscriptInWorker } from './parse/run'
import { NormalizedChat, ParseProgress } from './parse/types'
import { collectPhotoPaths } from './stats/engine'
import { applyDisplayNames } from './stats/rename'
import { WrappedStats } from './stats/types'
import { pickLiveShares } from './share/availability'
import { downloadAllCards, downloadCard } from './share/exportCard'
import { Carousel } from './ui/Carousel'
import { RecapPage } from './ui/RecapPage'
import { SHARE_POSTERS, SharePosterKind } from './ui/SharePoster'
import './styles.css'

type Step =
  | 'landing'
  | 'upload'
  | 'processing'
  | 'selfName'
  | 'names'
  | 'loading'
  | 'cover'
  | 'story'

const defaultNames = (participants: string[], deducedSelfName?: string) =>
  Object.fromEntries(
    participants.map((name) => [name, name === 'Me' ? deducedSelfName ?? '' : name])
  )

export default function GroupChatWrapped() {
  const isMobile = useIsMobile(550)
  const htmlInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const attachmentsRef = useRef<LocalAttachmentMap>(new Map())
  const createdUrlsRef = useRef<string[]>([])
  const posterRefs = useRef<Array<HTMLDivElement | null>>([])

  const [step, setStep] = useState<Step>('landing')
  const [showInstructions, setShowInstructions] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<ParseProgress>({ stage: 'Waiting', pct: 0 })
  const [htmlFile, setHtmlFile] = useState<File | null>(null)
  const [attachments, setAttachments] = useState<LocalAttachmentMap>(new Map())
  const [chat, setChat] = useState<NormalizedChat | null>(null)
  const [stats, setStats] = useState<WrappedStats | null>(null)
  const [chatTitle, setChatTitle] = useState('The group chat')
  const [names, setNames] = useState<Record<string, string>>({})
  const [yourName, setYourName] = useState('')
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})
  const [photoProgress, setPhotoProgress] = useState({ loaded: 0, total: 0 })
  const [coverPhotoPath, setCoverPhotoPath] = useState<string | undefined>()
  const [coverChoices, setCoverChoices] = useState<string[]>([])
  const [loadingStage, setLoadingStage] = useState<'cover' | 'photos' | 'shares'>('photos')
  const [liveShareIds, setLiveShareIds] = useState<string[] | null>(null)
  const [saving, setSaving] = useState(false)

  const displayStats = useMemo(() => {
    if (!stats) return null
    const named = applyDisplayNames(stats, names)
    const withCover = coverPhotoPath ? { ...named, introPhotoPath: coverPhotoPath } : named
    if (!withCover.shareStats || !liveShareIds) return withCover
    const live = new Set(liveShareIds)
    return {
      ...withCover,
      shareStats: {
        ...withCover.shareStats,
        funniest: withCover.shareStats.funniest.filter((item) => live.has(item.snippet.id)),
      },
    }
  }, [stats, names, coverPhotoPath, liveShareIds])

  const reset = () => {
    setStep('landing')
    setError(null)
    setChat(null)
    setStats(null)
    setHtmlFile(null)
    setPhotoUrls({})
    setPhotoProgress({ loaded: 0, total: 0 })
    setCoverPhotoPath(undefined)
    setCoverChoices([])
    setYourName('')
    setLiveShareIds(null)
    setLoadingStage('photos')
    createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    createdUrlsRef.current = []
    attachmentsRef.current = new Map()
    setAttachments(new Map())
  }

  const runProcess = async () => {
    if (!htmlFile) {
      setError('Choose a transcript HTML file to continue.')
      return
    }
    setError(null)
    setStep('processing')
    setProgress({ stage: 'Reading file', pct: 2 })
    try {
      const html = await htmlFile.text()
      const result = await processTranscriptInWorker(html, htmlFile.name, setProgress)
      setChat(result.chat)
      setStats(result.stats)
      setChatTitle(result.chat.titleHint || 'The group chat')
      setNames(defaultNames(result.chat.participants, result.chat.deducedSelfName))
      setYourName(result.chat.deducedSelfName ?? '')
      setStep('selfName')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process that file.')
      setStep('upload')
    }
  }

  const onHtmlInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) setHtmlFile(file)
    event.target.value = ''
  }

  const onFolderInput = (event: ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files?.length) return
    const map = filesFromList(event.target.files)
    attachmentsRef.current = map
    setAttachments(map)
    event.target.value = ''
  }

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    const file = [...event.dataTransfer.files].find((item) =>
      item.name.toLowerCase().match(/\.html?$/)
    )
    if (file) setHtmlFile(file)
  }

  const confirmSelfName = () => {
    const trimmed = yourName.trim()
    if (!trimmed) {
      setError('Enter your name to continue.')
      return
    }
    setError(null)
    setNames((current) => ({
      ...current,
      ...(chat?.participants.includes('Me') ? { Me: trimmed } : {}),
    }))
    setStep('names')
  }

  const startLoading = () => {
    const cleaned = Object.fromEntries(
      Object.entries(names).map(([original, value]) => [
        original,
        value.trim() || (original === 'Me' ? yourName.trim() : original),
      ])
    )
    setNames(cleaned)
    setError(null)
    if (!attachments.size && !stats?.shareStats?.funniest.length) {
      setStep('story')
      window.scrollTo({ top: 0 })
      return
    }
    setStep('loading')
  }

  useEffect(
    () => () => {
      createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
      createdUrlsRef.current = []
    },
    []
  )

  useEffect(() => {
    if (step !== 'loading' || !stats) return
    const signal = { cancelled: false }
    createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    createdUrlsRef.current = []
    const created = createdUrlsRef.current
    setPhotoUrls({})
    setCoverPhotoPath(undefined)
    setLiveShareIds(null)
    setLoadingStage(attachments.size ? (stats.coverCandidates.length ? 'cover' : 'photos') : 'shares')
    setPhotoProgress({
      loaded: 0,
      total: stats.coverCandidates.length || collectPhotoPaths(stats).length,
    })

    const run = async () => {
      let chosen = stats.introPhotoPath
      let urls: Record<string, string> = {}
      const choices = [
        ...stats.coverCandidates.map((candidate) => candidate.path),
        ...stats.photosByPersonStandouts.flatMap((person) => person.photos.map((photo) => photo.path)),
        ...stats.featuredPhotoPaths.map((photo) => photo.path),
      ].filter((path, index, list) => list.indexOf(path) === index)

      if (attachments.size && stats.coverCandidates.length) {
        chosen = await pickCoverPhoto(
          attachments,
          stats.coverCandidates,
          stats.participantCount,
          stats.introPhotoPath,
          signal,
          (loaded, total) => {
            if (!signal.cancelled) setPhotoProgress({ loaded, total })
          }
        )
        if (signal.cancelled) return
      }

      if (attachments.size) {
        const photoPaths = [
          ...collectPhotoPaths({ ...stats, introPhotoPath: chosen }),
          ...choices,
        ]
        setLoadingStage('photos')
        setPhotoProgress({ loaded: 0, total: photoPaths.length })
        urls = await loadPhotoUrls(
          attachments,
          photoPaths,
          (next) => {
            if (!signal.cancelled) setPhotoUrls(next)
          },
          signal,
          created,
          (loaded, total) => {
            if (!signal.cancelled) setPhotoProgress({ loaded, total })
          }
        )
        if (signal.cancelled) return
      }

      setLoadingStage('shares')
      const shareCandidates = stats.shareStats?.funniest ?? []
      setPhotoProgress({ loaded: 0, total: shareCandidates.length })
      const nextLiveShares = shareCandidates.length
        ? await pickLiveShares(shareCandidates, urls, (loaded, total) => {
            if (!signal.cancelled) setPhotoProgress({ loaded, total })
          })
        : []
      if (signal.cancelled) return
      setLiveShareIds(nextLiveShares.map((item) => item.snippet.id))

      if (!attachments.size) {
        setStep('story')
        window.scrollTo({ top: 0 })
        return
      }

      const loadedChoices = choices.filter((path) => urls[path])
      const cameraChoices: string[] = []
      for (const path of loadedChoices) {
        const file = findLocalFile(attachments, path)
        if (file && (await fileLooksLikeCameraPhoto(file, path))) cameraChoices.push(path)
      }
      const visibleChoices = cameraChoices.length ? cameraChoices : loadedChoices
      const cameraChosen =
        chosen && visibleChoices.includes(chosen)
          ? chosen
          : visibleChoices[0] || chosen
      setCoverChoices(visibleChoices)
      setCoverPhotoPath(cameraChosen)
      setStep(visibleChoices.length ? 'cover' : 'story')
      window.scrollTo({ top: 0 })
    }

    void run()
    return () => {
      signal.cancelled = true
    }
  }, [attachments, stats, step])

  const posterNode = (kind: SharePosterKind) => {
    const index = SHARE_POSTERS.findIndex((poster) => poster.kind === kind)
    return posterRefs.current[index]?.querySelector('.gcw-poster') as HTMLElement | null
  }

  const savePoster = async (kind: SharePosterKind) => {
    const node = posterNode(kind)
    if (!node) return
    setSaving(true)
    setError(null)
    try {
      await downloadCard(node, `${chatTitle}-${kind}.png`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save that card.')
    } finally {
      setSaving(false)
    }
  }

  const saveAll = async () => {
    const nodes = SHARE_POSTERS.map((poster) => posterNode(poster.kind)).filter(
      (node): node is HTMLElement => Boolean(node)
    )
    if (!nodes.length) return
    setSaving(true)
    setError(null)
    try {
      await downloadAllCards(nodes, chatTitle)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save those cards.')
    } finally {
      setSaving(false)
    }
  }

  const otherParticipants = (chat?.participants ?? []).filter((name) => name !== 'Me')

  return (
    <div className={`gcw ${isMobile ? 'gcw-mobile' : ''} ${step === 'story' ? 'is-story' : ''} ${step === 'cover' ? 'is-cover' : ''}`}>
      <header className="gcw-top">
        <p className="gcw-brand">Group Chat Wrapped</p>
        {step === 'landing' && (
          <p className="gcw-privacy">Stays on this device. Nothing is uploaded.</p>
        )}
        {step === 'story' && <p className="gcw-privacy">{chatTitle}</p>}
      </header>

      {step === 'landing' && (
        <main className="gcw-panel">
          <p className="gcw-kicker">Your chat, the Wrapped treatment</p>
          <h1>See the lore hiding in the group chat.</h1>
          <p className="gcw-lead">
            Turn an iMessage export into a scrolling recap. Everything stays on this device.
          </p>
          <button type="button" className="gcw-btn" onClick={() => setStep('upload')}>
            Start
          </button>
          <p className="gcw-disclaimer">
            Your transcript never leaves this machine. Group Chat Wrapped does not upload, store, or
            send chat contents anywhere. Close the tab and it is gone. Link previews may load public
            posts from X, Instagram, TikTok, and YouTube using only the shared link.
          </p>
          <button type="button" className="gcw-link" onClick={() => setShowInstructions((open) => !open)}>
            {showInstructions ? 'Hide export instructions' : 'How do I get my transcript?'}
          </button>
          {showInstructions && (
            <section className="gcw-instructions">
              <h2>Export from a Mac</h2>
              <ol>
                <li>Turn on Messages in iCloud and let the chat finish syncing to the Mac.</li>
                <li>
                  Give Terminal Full Disk Access in System Settings → Privacy & Security → Full Disk
                  Access.
                </li>
                <li>
                  Install the exporter: <code>brew install imessage-exporter</code>
                </li>
                <li>
                  Export HTML: <code>imessage-exporter -f html</code>. HEIC photos are converted on
                  this device so they can show in the recap.
                </li>
                <li>
                  Open the export folder, pick the group chat <code>.html</code> file, and optionally
                  select the matching <code>attachments</code> folder so photos can appear in the
                  Wrapped.
                </li>
              </ol>
              <p>
                This currently needs a Mac. The Wrapped itself can be viewed on a phone after the
                file is exported.
              </p>
            </section>
          )}
        </main>
      )}

      {step === 'upload' && (
        <main className="gcw-panel">
          <p className="gcw-kicker">Upload</p>
          <h1>Add the chat, then submit.</h1>
          <p className="gcw-lead">
            Choose the transcript first. Add the attachments folder if you want photos in the recap.
          </p>
          <label className="gcw-drop" onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
            <input
              ref={htmlInputRef}
              type="file"
              accept=".html,.htm,text/html"
              onChange={onHtmlInput}
            />
            <strong>{htmlFile ? htmlFile.name : 'Choose transcript HTML'}</strong>
            <span>or drop the file here</span>
          </label>
          <div className="gcw-row">
            <button type="button" className="gcw-btn gcw-btn-secondary" onClick={() => folderInputRef.current?.click()}>
              {attachments.size ? 'Photos added' : 'Optional: add attachments folder'}
            </button>
            <button type="button" className="gcw-btn gcw-btn-secondary" onClick={() => photoInputRef.current?.click()}>
              Or choose photo files
            </button>
            <input
              ref={(node) => {
                folderInputRef.current = node
                if (node) {
                  node.setAttribute('webkitdirectory', '')
                  node.setAttribute('directory', '')
                }
              }}
              type="file"
              multiple
              onChange={onFolderInput}
            />
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*,.heic,.heif,.heics,image/heic,image/heif"
              multiple
              onChange={onFolderInput}
            />
          </div>
          {error && <p className="gcw-error">{error}</p>}
          <div className="gcw-row">
            <button type="button" className="gcw-btn" onClick={() => void runProcess()} disabled={!htmlFile}>
              Submit
            </button>
            <button type="button" className="gcw-btn gcw-btn-secondary" onClick={() => setStep('landing')}>
              Back
            </button>
          </div>
        </main>
      )}

      {step === 'processing' && (
        <main className="gcw-panel gcw-center">
          <p className="gcw-kicker">Cooking the lore</p>
          <h1>{progress.stage}</h1>
          <div className="gcw-progress">
            <div style={{ width: `${progress.pct}%` }} />
          </div>
          <p className="gcw-note">{progress.pct}%</p>
        </main>
      )}

      {step === 'selfName' && (
        <main className="gcw-panel">
          <p className="gcw-kicker">You</p>
          <h1>Enter your name</h1>
          <label className="gcw-field">
            Your name
            <input
              value={yourName}
              placeholder="Required"
              required
              onChange={(event) => setYourName(event.target.value)}
            />
          </label>
          {error && <p className="gcw-error">{error}</p>}
          <button type="button" className="gcw-btn" onClick={confirmSelfName} disabled={!yourName.trim()}>
            Continue
          </button>
        </main>
      )}

      {step === 'names' && chat && (
        <main className="gcw-panel">
          <p className="gcw-kicker">Names</p>
          <h1>Optional name edits</h1>
          <label className="gcw-field">
            Chat title
            <input value={chatTitle} onChange={(event) => setChatTitle(event.target.value)} />
          </label>
          <div className="gcw-names">
            {otherParticipants.map((participant) => (
              <label key={participant} className="gcw-field">
                {participant}
                <input
                  value={names[participant] ?? ''}
                  placeholder={participant}
                  onChange={(event) =>
                    setNames((current) => ({ ...current, [participant]: event.target.value }))
                  }
                />
              </label>
            ))}
          </div>
          <button type="button" className="gcw-btn" onClick={startLoading}>
            Continue
          </button>
        </main>
      )}

      {step === 'loading' && (
        <main className="gcw-panel gcw-center">
          <p className="gcw-kicker">
            {loadingStage === 'cover'
              ? 'Choosing a cover'
              : loadingStage === 'shares'
                ? 'Checking shared links'
                : 'Loading photos'}
          </p>
          <h1>
            {loadingStage === 'cover'
              ? 'Finding a photo of the group'
              : loadingStage === 'shares'
                ? 'Keeping the posts that are still up'
                : 'Bringing the pictures in'}
          </h1>
          <div className="gcw-progress">
            <div
              style={{
                width: `${photoProgress.total ? Math.round((photoProgress.loaded / photoProgress.total) * 100) : 8}%`,
              }}
            />
          </div>
          <p className="gcw-note">
            {photoProgress.loaded.toLocaleString()} / {photoProgress.total.toLocaleString()}
          </p>
        </main>
      )}

      {step === 'cover' && (
        <main className="gcw-panel gcw-cover-panel">
          <p className="gcw-kicker">Cover photo</p>
          <h1>This is the photo we found for you</h1>
          <p className="gcw-lead">Swipe the other options if you want a different cover.</p>
          {coverPhotoPath && photoUrls[coverPhotoPath] && (
            <figure className="gcw-cover-hero">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrls[coverPhotoPath]} alt="Suggested cover photo" />
            </figure>
          )}
          <Carousel label="cover photos" compact={isMobile}>
            {coverChoices.map((path) => (
              <button
                key={path}
                type="button"
                className={`gcw-cover-choice ${coverPhotoPath === path ? 'is-active' : ''}`}
                onClick={() => setCoverPhotoPath(path)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrls[path]} alt="Cover photo option" />
              </button>
            ))}
          </Carousel>
          <button
            type="button"
            className="gcw-btn"
            onClick={() => {
              setStep('story')
              window.scrollTo({ top: 0 })
            }}
          >
            Use this cover
          </button>
        </main>
      )}

      {step === 'story' && displayStats && (
        <main className="gcw-story">
          <RecapPage
            stats={displayStats}
            photoUrls={photoUrls}
            chatTitle={chatTitle}
            photosExpected={attachments.size > 0}
            compact={isMobile}
            saving={saving}
            posterRefs={posterRefs}
            onSavePoster={(kind) => void savePoster(kind)}
            onSaveAll={() => void saveAll()}
            onReset={reset}
          />
          {error && <p className="gcw-error">{error}</p>}
        </main>
      )}
    </div>
  )
}

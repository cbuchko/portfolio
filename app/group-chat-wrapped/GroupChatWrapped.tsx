'use client'

import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from 'react'
import { useIsMobile } from '../utils/useIsMobile'
import { fileLooksLikeScreenshot } from './attachments/cameraPhoto'
import { rankCoverPhotos, warmCoverDetectors } from './attachments/coverDetect'
import {
  filesFromList,
  findLocalFile,
  loadPhotoUrls,
  LocalAttachmentMap,
  warmHeicPool,
} from './attachments/localFiles'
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

const COVER_CHOICE_LIMIT = 12

const defaultNames = (participants: string[], deducedSelfName?: string) =>
  Object.fromEntries(
    participants.map((name) => [name, name === 'Me' ? deducedSelfName ?? '' : name])
  )

const uniquePaths = (paths: Array<string | undefined>) =>
  [...new Set(paths.filter((path): path is string => Boolean(path)))]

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
  const [coverReady, setCoverReady] = useState(false)
  const [mediaReady, setMediaReady] = useState(false)
  const [finishThen, setFinishThen] = useState<'cover' | 'story' | null>(null)
  const [liveShareIds, setLiveShareIds] = useState<string[] | null>(null)
  const [memePaths, setMemePaths] = useState<string[] | null>(null)
  const [saving, setSaving] = useState(false)
  const [recapProgress, setRecapProgress] = useState('')

  const displayStats = useMemo(() => {
    if (!stats) return null
    const named = applyDisplayNames(stats, names)
    const withCover = coverPhotoPath ? { ...named, introPhotoPath: coverPhotoPath } : named
    const withMemes =
      memePaths === null
        ? withCover
        : {
            ...withCover,
            memeHits: withCover.memeHits.filter((item) => memePaths.includes(item.path)),
          }
    if (!withMemes.shareStats || !liveShareIds) return withMemes
    const live = new Set(liveShareIds)
    return {
      ...withMemes,
      shareStats: {
        ...withMemes.shareStats,
        funniest: withMemes.shareStats.funniest.filter((item) => live.has(item.snippet.id)),
      },
    }
  }, [stats, names, coverPhotoPath, liveShareIds, memePaths])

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
    setCoverReady(false)
    setMediaReady(false)
    setFinishThen(null)
    setYourName('')
    setLiveShareIds(null)
    setMemePaths(null)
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
    warmHeicPool()
    warmCoverDetectors()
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

  const confirmNames = () => {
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
    if (attachments.size && !coverReady) {
      setFinishThen('cover')
      setStep('loading')
      return
    }
    if (attachments.size && coverChoices.length) {
      setStep('cover')
      window.scrollTo({ top: 0 })
      return
    }
    if (!mediaReady) {
      setFinishThen('story')
      setStep('loading')
      return
    }
    setStep('story')
    window.scrollTo({ top: 0 })
  }

  const finishCover = () => {
    if (!mediaReady) {
      setFinishThen('story')
      setStep('loading')
      return
    }
    setStep('story')
    window.scrollTo({ top: 0 })
  }

  useEffect(
    () => () => {
      createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
      createdUrlsRef.current = []
    },
    []
  )

  useEffect(() => {
    if (!stats) return
    const signal = { cancelled: false }
    createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    createdUrlsRef.current = []
    const created = createdUrlsRef.current
    setPhotoUrls({})
    setCoverPhotoPath(undefined)
    setCoverChoices([])
    setCoverReady(!attachments.size)
    setMediaReady(false)
    setLiveShareIds(null)
    setMemePaths(null)
    setPhotoProgress({
      loaded: 0,
      total: attachments.size
        ? collectPhotoPaths(stats).length
        : stats.shareStats?.funniest.length ?? 0,
    })

    const run = async () => {
      let urls: Record<string, string> = {}
      const mergeUrls = (next: Record<string, string>) => {
        urls = { ...urls, ...next }
        if (!signal.cancelled) setPhotoUrls({ ...urls })
      }

      if (attachments.size) {
        warmHeicPool()
        warmCoverDetectors()
        const coverPaths = uniquePaths([
          ...stats.coverCandidates.map((candidate) => candidate.path),
          stats.introPhotoPath,
        ])
        const photoPaths = uniquePaths([...coverPaths, ...collectPhotoPaths(stats)])
        setPhotoProgress({ loaded: 0, total: photoPaths.length })

        if (coverPaths.length) {
          await loadPhotoUrls(
            attachments,
            coverPaths,
            mergeUrls,
            signal,
            created,
            (loaded, total) => {
              if (!signal.cancelled) setPhotoProgress({ loaded, total: photoPaths.length })
            }
          )
          if (signal.cancelled) return
        }

        const remaining = photoPaths.filter((path) => !coverPaths.includes(path))
        const already = photoPaths.length - remaining.length
        const remainingTask = remaining.length
          ? loadPhotoUrls(
              attachments,
              remaining,
              mergeUrls,
              signal,
              created,
              (loaded, total) => {
                if (!signal.cancelled) {
                  setPhotoProgress({ loaded: already + loaded, total: already + total })
                }
              }
            )
          : Promise.resolve({})

        const ranked = stats.coverCandidates.length
          ? await rankCoverPhotos(
              attachments,
              stats.coverCandidates,
              stats.participantCount,
              stats.introPhotoPath,
              signal,
              (loaded, total) => {
                if (!signal.cancelled) setPhotoProgress({ loaded, total })
              },
              urls
            )
          : uniquePaths([stats.introPhotoPath]).filter((path) => urls[path])
        if (signal.cancelled) return

        const visibleChoices = ranked.filter((path) => urls[path]).slice(0, COVER_CHOICE_LIMIT)
        setCoverChoices(visibleChoices)
        setCoverPhotoPath(visibleChoices[0] || stats.introPhotoPath)
        setCoverReady(true)

        await remainingTask
        if (signal.cancelled) return
      }

      if (attachments.size) {
        const kept: string[] = []
        for (const item of stats.memeHits ?? []) {
          const lower = item.path.toLowerCase()
          if (/\.(gif|webp|bmp)$/.test(lower)) {
            kept.push(item.path)
            continue
          }
          if (!/\.png$/.test(lower)) continue
          const file = findLocalFile(attachments, item.path)
          if (file && (await fileLooksLikeScreenshot(file))) kept.push(item.path)
        }
        if (!signal.cancelled) setMemePaths(kept)
      } else if (!signal.cancelled) {
        setMemePaths([])
      }

      const shareCandidates = stats.shareStats?.funniest ?? []
      if (shareCandidates.length) {
        const live = await pickLiveShares(shareCandidates, urls, (loaded, total) => {
          if (!signal.cancelled) setPhotoProgress({ loaded, total })
        })
        if (signal.cancelled) return
        setLiveShareIds(live.map((item) => item.snippet.id))
      } else {
        setLiveShareIds([])
      }
      if (!signal.cancelled) setMediaReady(true)
    }

    void run()
    return () => {
      signal.cancelled = true
    }
  }, [attachments, stats])

  useEffect(() => {
    if (step !== 'loading' || !finishThen) return
    if (finishThen === 'cover') {
      if (!coverReady) return
      if (coverChoices.length) {
        setFinishThen(null)
        setStep('cover')
        window.scrollTo({ top: 0 })
        return
      }
      if (!mediaReady) {
        setFinishThen('story')
        return
      }
      setFinishThen(null)
      setStep('story')
      window.scrollTo({ top: 0 })
      return
    }
    if (mediaReady) {
      setFinishThen(null)
      setStep('story')
      window.scrollTo({ top: 0 })
    }
  }, [coverChoices.length, coverReady, finishThen, mediaReady, step])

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
        {step === 'story' && (
          <p className="gcw-privacy">
            {chatTitle}
            {recapProgress ? ` · ${recapProgress}` : ''}
          </p>
        )}
      </header>

      {step === 'landing' && (
        <main className="gcw-panel gcw-landing">
          <div className="gcw-landing-copy">
            <h1>See the lore hiding in the group chat.</h1>
            <p className="gcw-lead">Turn an iMessage export into a scrolling recap.</p>
            <button type="button" className="gcw-btn" onClick={() => setStep('upload')}>
              Start recap
            </button>
            <p className="gcw-disclaimer">
              The transcript stays on this device. Link previews may load public posts using only the
              shared link.
            </p>
            <button type="button" className="gcw-link" onClick={() => setShowInstructions((open) => !open)}>
              {showInstructions ? 'Hide export instructions' : 'Export instructions'}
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
                  Exporting needs a Mac. After that, the recap can be opened on a phone.
                </p>
              </section>
            )}
          </div>
          <aside className="gcw-landing-aside">
            <h2>The recap includes</h2>
            <ul>
              <li>Message totals and who talked most</li>
              <li>Every day in the chat</li>
              <li>Photos, reactions, and shared links</li>
              <li>Cards you can save</li>
            </ul>
          </aside>
        </main>
      )}

      {step === 'upload' && (
        <main className="gcw-panel gcw-flow">
          <h1>Choose the transcript</h1>
          <p className="gcw-lead">
            Use the HTML file from imessage-exporter. Photos are optional.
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
              Build recap
            </button>
            <button type="button" className="gcw-btn gcw-btn-secondary" onClick={() => setStep('landing')}>
              Back
            </button>
          </div>
        </main>
      )}

      {step === 'processing' && (
        <main className="gcw-panel gcw-center">
          <h1>{progress.stage}</h1>
          <div className="gcw-progress">
            <div style={{ width: `${progress.pct}%` }} />
          </div>
          <p className="gcw-note">{progress.pct}%</p>
        </main>
      )}

      {step === 'selfName' && (
        <main className="gcw-panel gcw-flow">
          <h1>What should the recap call you?</h1>
          <p className="gcw-lead">Your messages are labeled with this name.</p>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              confirmSelfName()
            }}
          >
            <label className="gcw-field">
              Your name
              <input
                value={yourName}
                autoComplete="name"
                enterKeyHint="next"
                required
                onChange={(event) => setYourName(event.target.value)}
              />
            </label>
            {error && <p className="gcw-error">{error}</p>}
            <div className="gcw-row">
              <button type="submit" className="gcw-btn" disabled={!yourName.trim()}>
                Continue
              </button>
              <button type="button" className="gcw-btn gcw-btn-secondary" onClick={() => setStep('upload')}>
                Back
              </button>
            </div>
          </form>
        </main>
      )}

      {step === 'names' && chat && (
        <main className="gcw-panel gcw-flow">
          <h1>Check the names</h1>
          <p className="gcw-lead">Edit a name if the export used a phone number or a nickname.</p>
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
          <div className="gcw-row">
            <button type="button" className="gcw-btn" onClick={confirmNames}>
              Use these names
            </button>
            <button type="button" className="gcw-btn gcw-btn-secondary" onClick={() => setStep('selfName')}>
              Back
            </button>
          </div>
        </main>
      )}

      {step === 'loading' && (
        <main className="gcw-panel gcw-center">
          <h1>Finishing processing</h1>
          <div className="gcw-progress">
            <div
              style={{
                width: `${photoProgress.total ? Math.round((photoProgress.loaded / photoProgress.total) * 100) : 8}%`,
              }}
            />
          </div>
        </main>
      )}

      {step === 'cover' && (
        <main className="gcw-panel gcw-cover-panel">
          <h1>Pick a cover photo</h1>
          <p className="gcw-lead">Swipe to see the other options.</p>
          {coverPhotoPath && photoUrls[coverPhotoPath] && (
            <figure className="gcw-cover-hero">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrls[coverPhotoPath]} alt="Selected cover photo" />
            </figure>
          )}
          <Carousel label="cover photos" compact={isMobile} variant="thumbs">
            {coverChoices.map((path, index) => (
              <button
                key={path}
                type="button"
                className={`gcw-cover-choice ${coverPhotoPath === path ? 'is-active' : ''}`}
                onClick={() => setCoverPhotoPath(path)}
                aria-pressed={coverPhotoPath === path}
                aria-label={`Cover photo ${index + 1} of ${coverChoices.length}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrls[path]} alt="" />
              </button>
            ))}
          </Carousel>
          <button type="button" className="gcw-btn" onClick={finishCover}>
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
            onProgress={setRecapProgress}
          />
          {error && <p className="gcw-error">{error}</p>}
        </main>
      )}
    </div>
  )
}

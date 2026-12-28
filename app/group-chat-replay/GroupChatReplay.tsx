'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useIsMobile } from '../utils/useIsMobile'
import {
  detectorsWithin,
  facesInTheRoom,
  loadImage,
  warmCoverDetectors,
} from './attachments/coverDetect'
import { scanCovers, warmCoverScan } from './attachments/coverScan'
import { candidateRank } from './stats/cover'
import { isLightDevice } from './attachments/lightDevice'
import {
  findLocalFile,
  loadPhotosNow,
  loadPhotoUrls,
  LocalAttachmentMap,
  warmPhotoPool,
} from './attachments/localFiles'
import { filterMemeHits } from './attachments/memeFilter'
import { readOrigins, onlyTaken } from './attachments/takenPhotos'
import { resetVideoMedia } from './attachments/videoMedia'
import type { ProcessResult } from './parse/process'
import { ChatMessage, ChatSummary, ParseProgress } from './parse/types'
import { collectPhotoPaths } from './stats/engine'
import { applyDisplayNames } from './stats/rename'
import { WrappedStats } from './stats/types'
import { Brought, isPartOfBackup, newestReplay } from './backup/brought'
import { isReplayFile, openRecap, packRecap } from './share/recapFile'
import { replayUrl } from './share/send'
import { pickLiveShares } from './share/availability'
import { useAwake } from './ui/useAwake'
import { useBigScreen } from './ui/bigScreen'
import { BringMessages, isWindows } from './ui/BringMessages'
import { CastPage } from './ui/CastPage'
import { CoverPicker } from './ui/CoverPicker'
import { useLinger } from './ui/useLinger'
import { useBlinking } from './ui/gaze'
import { LoadingPage } from './ui/LoadingPage'
import { Mascot } from './ui/Mascot'
import { OpeningPage } from './ui/OpeningPage'
import { defaultLooks, Look } from './ui/people'
import { RecapPage } from './ui/RecapPage'
import { PackRecap } from './ui/SaveRecap'
import { SentPage } from './ui/SentPage'
import { useMessages } from './ui/useMessages'
import './styles.css'
import './moments.css'
import './games.css'
import './setup.css'
import './bigScreen.css'

type Step = 'landing' | 'sent' | 'upload' | 'cast' | 'loading' | 'story'

const COVER_CHOICE_LIMIT = 12
const COVER_LEAVE_MS = 160
// The longest anyone looks at the loading screen. After that, photos fill in as they arrive.
const WAIT_LIMIT_MS = 5000
// And the longest a save waits for memes and links to be sorted out.
const SORTING_LIMIT_MS = 60_000
// Unless there are still group photos to find for the cover, which is worth a little longer, and
// longer again when there isn't one yet.
const COVER_LIMIT_MS = 10000
const FIRST_COVER_LIMIT_MS = 15000
// More than are shown, since a few turn out to be photos of a screen.
const COVER_FINALISTS = COVER_CHOICE_LIMIT + 8

const defaultNames = (participants: string[]) =>
  Object.fromEntries(participants.map((name) => [name, name === 'Me' ? '' : name]))

// `sent` is for the link that goes to the chat with a replay.
export default function GroupChatReplay({ sent = false }: { sent?: boolean }) {
  const isMobile = useIsMobile(550)
  useBigScreen()
  useBlinking()
  const attachmentsRef = useRef<LocalAttachmentMap>(new Map())
  const createdUrlsRef = useRef<string[]>([])
  const mediaSignalRef = useRef({ cancelled: false })
  const hurryCoverRef = useRef<() => void>(() => undefined)
  // Goes up whenever another chat is picked, so a slow one can't replace it.
  const pickRef = useRef(0)
  const brought = useMessages()

  const [step, setStep] = useState<Step>(sent ? 'sent' : 'landing')
  const [fromLink, setFromLink] = useState(sent)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<ParseProgress>({ stage: 'Waiting', pct: 0 })
  const [waiting, setWaiting] = useState(false)
  const [attachments, setAttachments] = useState<LocalAttachmentMap>(new Map())
  const [chat, setChat] = useState<ChatSummary | null>(null)
  const [stats, setStats] = useState<WrappedStats | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [chatTitle, setChatTitle] = useState('The group chat')
  const [names, setNames] = useState<Record<string, string>>({})
  const [looks, setLooks] = useState<Record<string, Look>>({})
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})
  const [photoProgress, setPhotoProgress] = useState({ loaded: 0, total: 0 })
  const [coverPhotoPath, setCoverPhotoPath] = useState<string | undefined>()
  const [coverChoices, setCoverChoices] = useState<string[]>([])
  // The one that came with a replay's file.
  const [sentEnding, setSentEnding] = useState<string | undefined>()
  const [coverReady, setCoverReady] = useState(false)
  const [coverChosen, setCoverChosen] = useState(false)
  // The best covers once every photo has been looked at, if that took longer than the wait.
  const [lateCovers, setLateCovers] = useState<string[] | null>(null)
  // Changing the cover, over the first slide.
  const [pickingCover, setPickingCover] = useState<true | null>(null)
  const covers = useLinger(pickingCover, COVER_LEAVE_MS)
  // What the slides open with is ready. Photos behind filters and inside threads can follow.
  const [mediaReady, setMediaReady] = useState(false)
  const [threadsReady, setThreadsReady] = useState(false)
  const [outOfTime, setOutOfTime] = useState(false)
  const [finishThen, setFinishThen] = useState<'cover' | 'story' | null>(null)
  const [liveShareIds, setLiveShareIds] = useState<string[] | null>(null)
  const [memePaths, setMemePaths] = useState<string[] | null>(null)
  const [origins, setOrigins] = useState<Awaited<ReturnType<typeof readOrigins>> | null>(null)
  const [recapProgress, setRecapProgress] = useState('')
  // The file this recap was opened from, when somebody else made it. Everything in it is ready.
  const [sentFile, setSentFile] = useState<File | null>(null)
  // It is their own, saved for later.
  const [sentIsKept, setSentIsKept] = useState(false)
  const [savedForLater, setSavedForLater] = useState(false)
  const [opening, setOpening] = useState(false)
  const [recapError, setRecapError] = useState<string | null>(null)

  const displayStats = useMemo(() => {
    if (!stats) return null
    const named = applyDisplayNames(origins ? onlyTaken(stats, origins) : stats, names)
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
  }, [stats, names, coverPhotoPath, liveShareIds, memePaths, origins])

  // The show ends on another photo of everybody, if there is one.
  const endingPhotoPath =
    sentEnding ?? coverChoices.find((path) => path !== coverPhotoPath) ?? displayStats?.introPhotoPath

  // The slides know people by the names on screen.
  const looksByName = useMemo(
    () => new Map(Object.entries(looks).map(([original, look]) => [names[original] ?? original, look])),
    [looks, names]
  )

  const showChat = (result: ProcessResult) => {
    setChat(result.chat)
    setStats(result.stats)
    setMessages(result.messages)
    setChatTitle(result.chat.titleHint || 'The group chat')
    setNames(defaultNames(result.chat.participants))
    setLooks(
      defaultLooks([
        ...new Set([
          ...result.stats.messagesByPerson.map((person) => person.name),
          ...result.chat.participants,
        ]),
      ])
    )
  }

  const takePhotos = (map: LocalAttachmentMap) => {
    attachmentsRef.current = map
    setAttachments(map)
    if (!map.size) return
    warmPhotoPool()
    warmCoverScan()
    warmCoverDetectors()
  }

  const chooseChat = async (id: number) => {
    const session = brought.session.current
    if (!session) return
    pickRef.current += 1
    const pick = pickRef.current
    setError(null)
    setStats(null)
    setChat(null)
    setProgress({ stage: 'Waiting', pct: 0 })
    setWaiting(true)
    try {
      const { result, attachments: photos } = await session.read(id, (part) => {
        if (pickRef.current === pick) setProgress(part)
      })
      if (pickRef.current !== pick) return
      takePhotos(photos)
      showChat(result)
    } catch (err) {
      if (pickRef.current !== pick) return
      setError(err instanceof Error ? err.message : 'Could not read that chat.')
      setWaiting(false)
    }
  }

  // A photo that already has a URL keeps it, so nothing on screen reloads.
  const addPhotoUrls = useCallback((urls: Record<string, string>) => {
    setPhotoUrls((current) => ({ ...urls, ...current }))
  }, [])

  const loadPhotos = useCallback(
    (paths: string[], onPhoto: (path: string, url: string) => void) =>
      loadPhotosNow(attachments, paths, mediaSignalRef.current, createdUrlsRef.current, onPhoto),
    [attachments]
  )

  const openSent = async (file: File) => {
    setRecapError(null)
    setOpening(true)
    try {
      const recap = await openRecap(file)
      pickRef.current += 1
      mediaSignalRef.current.cancelled = true
      createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
      resetVideoMedia()
      const urls = Object.fromEntries(
        recap.photos.map(({ path, blob }) => [path, URL.createObjectURL(blob)])
      )
      createdUrlsRef.current = Object.values(urls)
      attachmentsRef.current = recap.attachments
      setError(null)
      setSentFile(file)
      setSentIsKept(Boolean(recap.kept))
      setAttachments(recap.attachments)
      setPhotoUrls(urls)
      setStats(recap.stats)
      setMessages(recap.messages)
      setChatTitle(recap.title)
      setNames(recap.names)
      setLooks(recap.looks)
      setCoverPhotoPath(recap.coverPath)
      setSentEnding(recap.endingPath)
      // Only its own cover came with it.
      setCoverChoices([])
      setLateCovers(null)
      setMemePaths(recap.memePaths)
      setLiveShareIds(recap.liveShareIds)
      setOrigins(null)
      setCoverReady(true)
      setMediaReady(true)
      setThreadsReady(true)
      setStep('story')
    } catch (err) {
      setRecapError(err instanceof Error ? err.message : 'Could not open that replay.')
    } finally {
      setOpening(false)
    }
  }

  // They are making one of their own now, so refreshing shouldn't ask for the file they were sent.
  const leaveLink = () => {
    if (!fromLink) return
    window.history.replaceState(null, '', replayUrl())
    setFromLink(false)
  }

  // Goes by what it turns out to be, not by which screen they were on.
  const bring = async (things: Brought, windows: boolean) => {
    if (opening) return
    setError(null)
    setRecapError(null)
    const [first] = things.loose
    const replay = await newestReplay(things.loose)
    if (replay) return openSent(replay)
    // It says what is wrong with the file.
    if (things.loose.length === 1 && isReplayFile(first)) return openSent(first)

    const openInside = async () => {
      const inside = await things.findReplay()
      if (inside) await openSent(inside)
      return inside && 'handled'
    }
    if (things.wanted === 'backup') {
      return brought.open(async () => (await things.findFolder()) ?? openInside(), windows)
    }
    setOpening(true)
    const folder = await things.findFolder()
    const piece = things.loose.some(isPartOfBackup)
    if (folder || piece) {
      setOpening(false)
      leaveLink()
      setStep('upload')
      if (folder) return brought.open(async () => folder, windows)
      setRecapError('That’s only one file from a backup. Bring the whole folder it was in.')
      return
    }
    if (await openInside()) return
    setOpening(false)
    setRecapError('That isn’t a replay. Choose the PDF you were sent')
  }

  useAwake(step === 'story')

  // The first slide can be up before the photos and links are sorted out.
  const sorted =
    sentFile !== null || (memePaths !== null && liveShareIds !== null && (origins !== null || !attachments.size))
  const recapNow = {
    title: chatTitle,
    stats: stats && origins ? onlyTaken(stats, origins) : stats,
    messages,
    names,
    looks,
    coverPath: coverPhotoPath,
    endingPath: endingPhotoPath,
    memePaths,
    liveShareIds,
  }
  const latestRef = useRef({ sorted, recap: recapNow })
  useEffect(() => {
    latestRef.current = { sorted, recap: recapNow }
  })

  const packAs = useCallback(
    async (kept: boolean, ...[signal, onPart]: Parameters<PackRecap>) => {
      const until = performance.now() + SORTING_LIMIT_MS
      while (!latestRef.current.sorted && !signal.cancelled && performance.now() < until) {
        await new Promise((resolve) => window.setTimeout(resolve, 200))
      }
      const { stats: latest, ...rest } = latestRef.current.recap
      if (!latest || signal.cancelled) return null
      return packRecap({ ...rest, stats: latest }, attachments, signal, onPart, kept)
    },
    [attachments]
  )
  // One saved for later is too big to send, so sending makes a smaller one from it.
  const pack = useCallback<PackRecap>(
    async (...how) => (sentFile && !sentIsKept ? sentFile : packAs(false, ...how)),
    [packAs, sentFile, sentIsKept]
  )
  const packForLater = useCallback<PackRecap>((...how) => packAs(true, ...how), [packAs])

  const reset = () => {
    setSentFile(null)
    setSentIsKept(false)
    setSavedForLater(false)
    setRecapError(null)
    leaveLink()
    pickRef.current += 1
    setStep('upload')
    setPickingCover(null)
    setWaiting(false)
    setError(null)
    setChat(null)
    setStats(null)
    setMessages([])
    setPhotoUrls({})
    setPhotoProgress({ loaded: 0, total: 0 })
    setCoverPhotoPath(undefined)
    setSentEnding(undefined)
    setCoverChoices([])
    setCoverChosen(false)
    setLateCovers(null)
    setCoverReady(false)
    setMediaReady(false)
    setThreadsReady(false)
    setFinishThen(null)
    setLiveShareIds(null)
    setMemePaths(null)
    setOrigins(null)
    createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    createdUrlsRef.current = []
    resetVideoMedia()
    attachmentsRef.current = new Map()
    setAttachments(new Map())
  }

  const confirmNames = () => {
    const cleaned = Object.fromEntries(
      Object.entries(names).map(([original, value]) => [
        original,
        value.trim() || original,
      ])
    )
    setNames(cleaned)
    setChatTitle((title) => title.trim() || 'The group chat')
    if (mediaReady) {
      setStep('story')
      return
    }
    setFinishThen(attachments.size && !coverReady ? 'cover' : 'story')
    setStep('loading')
  }

  const closeCovers = useCallback(() => setPickingCover(null), [])

  useEffect(
    () => () => {
      createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
      createdUrlsRef.current = []
      resetVideoMedia()
    },
    []
  )

  useEffect(() => {
    if (!stats || sentFile) return
    const signal = { cancelled: false }
    mediaSignalRef.current = signal
    createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    createdUrlsRef.current = []
    resetVideoMedia()
    const created = createdUrlsRef.current
    setPhotoUrls({})
    setCoverPhotoPath(undefined)
    setSentEnding(undefined)
    setCoverChoices([])
    setCoverChosen(false)
    setLateCovers(null)
    setCoverReady(!attachments.size)
    setMediaReady(false)
    setThreadsReady(false)
    setLiveShareIds(null)
    setMemePaths(null)
    setOrigins(null)
    setOutOfTime(false)

    // Deleted posts drop out as the answers come in. The recap never waits for other websites.
    const checkLinks = async () => {
      const candidates = stats.shareStats?.funniest ?? []
      const gifs = candidates.flatMap((item) => item.snippet.photoPath ?? [])
      const present = Object.fromEntries(
        gifs.filter((path) => findLocalFile(attachments, path)).map((path) => [path, path])
      )
      const live = await pickLiveShares(candidates, present)
      if (!signal.cancelled) setLiveShareIds(live.map((item) => item.snippet.id))
    }

    const loadMedia = async () => {
      if (!attachments.size) {
        setMemePaths([])
        setMediaReady(true)
        setThreadsReady(true)
        return
      }
      const reading = readOrigins(attachments, stats)
      const memeHits = stats.memeHits ?? []

      // First the covers, then everything the slides open with. Each has a bar of its own.
      let total = stats.coverCandidates.length
      let loaded = 0
      const tick = (count = 1) => {
        loaded += count
        if (!signal.cancelled) setPhotoProgress({ loaded, total })
      }
      setPhotoProgress({ loaded, total })
      // Shows photos in batches while the rest load, in case the recap is already open.
      const load = async (paths: string[], every: number, onLoaded?: () => void) => {
        const urls: Record<string, string> = {}
        let shown = 0
        const show = () => {
          const count = Object.keys(urls).length
          if (signal.cancelled || count === shown) return
          shown = count
          addPhotoUrls(urls)
        }
        const timer = window.setInterval(show, every)
        await loadPhotoUrls(attachments, paths, signal, created, onLoaded, urls)
        window.clearInterval(timer)
        show()
      }

      // Every photo someone took is looked at for faces while the names are filled in.
      const choosing = { cancelled: false }
      let enough: () => void = () => undefined
      const stopped = new Promise<void>((resolve) => {
        enough = resolve
      })
      let hurriedAt = 0
      const stopIfLate = () => {
        if (!hurriedAt) return
        const waited = performance.now() - hurriedAt + WAIT_LIMIT_MS
        const found = scan.groups()
        if (found >= COVER_CHOICE_LIMIT || waited >= (found ? COVER_LIMIT_MS : FIRST_COVER_LIMIT_MS)) {
          enough()
        }
      }
      const scan = scanCovers(
        attachments,
        stats.coverCandidates,
        stats.participantCount,
        {
          get cancelled() {
            return signal.cancelled || (choosing.cancelled && isLightDevice())
          },
        },
        () => {
          if (choosing.cancelled) return
          tick()
          stopIfLate()
        }
      )
      void scan.total.then((count) => {
        if (choosing.cancelled) return
        total = count
        tick(0)
      })
      hurryCoverRef.current = () => {
        hurriedAt = performance.now()
        stopIfLate()
        window.setTimeout(stopIfLate, COVER_LIMIT_MS - WAIT_LIMIT_MS + 50)
        window.setTimeout(enough, FIRST_COVER_LIMIT_MS - WAIT_LIMIT_MS)
      }
      let scanned = false
      const finished = scan.done.then(() => {
        scanned = true
      })
      await Promise.race([finished, stopped])
      choosing.cancelled = true
      if (signal.cancelled) return

      const coverUrls: Record<string, string> = {}
      const chooseCovers = async () => {
        // With nobody in any of them, the photos people reacted to most, from a camera if there are any.
        const ranked = scan.ranked()
        const taken = ranked.length ? ranked : await scan.taken
        const liked = () =>
          [...stats.coverCandidates]
            .sort((a, b) => candidateRank(b) - candidateRank(a))
            .map((candidate) => candidate.path)
        const finalists = (taken.length ? taken : liked()).slice(0, COVER_FINALISTS)
        await loadPhotoUrls(
          attachments,
          finalists.filter((path) => !coverUrls[path]),
          signal,
          created,
          undefined,
          coverUrls
        )
        const canCheck = await detectorsWithin(3000)
        const choices: string[] = []
        for (const path of finalists) {
          if (signal.cancelled) return []
          if (choices.length === COVER_CHOICE_LIMIT) break
          if (!coverUrls[path]) continue
          const faces = canCheck ? scan.look(path)?.faces : undefined
          const inTheRoom = faces?.length
            ? await loadImage(coverUrls[path])
                .then((image) => facesInTheRoom(image, faces))
                .catch(() => faces)
            : null
          if (!faces?.length || !inTheRoom || inTheRoom.length > faces.length / 2) choices.push(path)
        }
        return choices
      }
      const early = !scanned
      const choices = await chooseCovers()
      if (signal.cancelled) return
      addPhotoUrls(coverUrls)
      setCoverChoices(choices)
      setCoverPhotoPath(choices[0] || stats.introPhotoPath)
      setCoverReady(true)
      if (early && !isLightDevice()) {
        void finished.then(chooseCovers).then((better) => {
          if (signal.cancelled || !better.length) return
          addPhotoUrls(coverUrls)
          setLateCovers(better)
        })
      }

      const found = await reading
      if (signal.cancelled) return
      setOrigins(found)
      const { opening, filters, threads } = collectPhotoPaths(onlyTaken(stats, found))
      const slides = opening.filter((path) => !coverUrls[path])
      loaded = 0
      total = slides.length + memeHits.length
      tick(0)
      const slidesLoaded = load(slides, 1500, tick)
      const memesFiltered = filterMemeHits(attachments, memeHits, coverUrls, signal, tick).then(
        (kept) => {
          if (!signal.cancelled) setMemePaths(kept)
        }
      )
      void Promise.all([slidesLoaded, memesFiltered]).then(() => {
        if (!signal.cancelled) setMediaReady(true)
      })

      // The rest would slow the memes down, so it waits for them, unless the detector is stuck.
      await slidesLoaded
      await Promise.race([
        memesFiltered,
        new Promise((resolve) => window.setTimeout(resolve, WAIT_LIMIT_MS)),
      ])
      if (signal.cancelled) return
      await load(filters, 5000)
      // A thread loads its own photos when it is opened, which is all a phone has room for.
      if (signal.cancelled || isLightDevice()) return
      await load(threads, 10000)
      if (!signal.cancelled) setThreadsReady(true)
    }

    void checkLinks()
    void loadMedia()
    return () => {
      signal.cancelled = true
    }
  }, [addPhotoUrls, attachments, sentFile, stats])

  useEffect(() => {
    if (step !== 'loading') return
    const timer = window.setTimeout(() => {
      hurryCoverRef.current()
      setOutOfTime(true)
    }, WAIT_LIMIT_MS)
    return () => window.clearTimeout(timer)
  }, [finishThen, step])

  useEffect(() => {
    if (step !== 'loading' || !finishThen) return
    if (finishThen === 'cover') {
      if (!coverReady) return
      // The rest gets a wait of its own.
      setOutOfTime(false)
      setFinishThen('story')
      return
    }
    if (mediaReady || outOfTime) {
      setFinishThen(null)
      setStep('story')
    }
  }, [coverReady, finishThen, mediaReady, outOfTime, step])

  // Refreshing would mean starting again, unless they saved it.
  const started = step !== 'landing' && step !== 'sent' && step !== 'upload' && !savedForLater
  useEffect(() => {
    if (!started) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [started])

  if (waiting && stats) {
    setWaiting(false)
    setStep('cast')
  }

  // Nothing changes while somebody is looking at it: the choices wait for them to be closed, and the
  // cover for the next slide.
  if (lateCovers && !covers.shown) {
    const keep = coverChosen || (step === 'story' && /^(1 |$)/.test(recapProgress))
    const choices =
      keep && coverPhotoPath && !lateCovers.includes(coverPhotoPath)
        ? [coverPhotoPath, ...lateCovers].slice(0, COVER_CHOICE_LIMIT)
        : lateCovers
    if (choices.join() !== coverChoices.join()) setCoverChoices(choices)
    if (!keep) setCoverPhotoPath(lateCovers[0])
    if (!keep || coverChosen) setLateCovers(null)
  }

  // You come first, then everyone by name.
  const participants = [...(chat?.participants ?? [])].sort(
    (a, b) => Number(b === 'Me') - Number(a === 'Me')
  )

  const loadedPart = photoProgress.total ? photoProgress.loaded / photoProgress.total : 0

  return (
    <div className={`gcw is-app ${isMobile ? 'gcw-mobile' : ''}`}>
      <header className="gcw-top">
        <p className="gcw-brand">
          <Mascot size="small" />
          Group Chat Replay
        </p>
        {step === 'story' && (
          <p className="gcw-privacy">
            {/* The count comes first, so a long name is what goes when there isn't room for both. */}
            {recapProgress && <span>{recapProgress}</span>}
            <span>
              {chatTitle}
              {recapProgress ? ' ·' : ''}
            </span>
          </p>
        )}
      </header>

      {step === 'landing' && <OpeningPage onStart={() => setStep('upload')} />}

      {step === 'sent' && (
        <SentPage
          opening={opening}
          error={recapError}
          onBring={(things) => void bring(things, isWindows())}
          onBack={
            fromLink
              ? undefined
              : () => {
                  setRecapError(null)
                  setStep('upload')
                }
          }
        />
      )}

      {step === 'upload' && !waiting && (
        <BringMessages
          state={brought.state}
          error={error ?? brought.error ?? recapError}
          opening={opening}
          onBring={(things, windows) => void bring(things, windows)}
          onUnlock={(password) => void brought.unlock(password)}
          onChoose={(id) => void chooseChat(id)}
          onClose={() => {
            setError(null)
            brought.close()
          }}
          onSent={() => {
            setRecapError(null)
            setStep('sent')
          }}
          onBack={() => setStep('landing')}
        />
      )}

      {step === 'cast' && stats && (
        <CastPage
          participants={participants}
          names={names}
          looks={looks}
          title={chatTitle}
          compact={isMobile}
          onTitle={setChatTitle}
          onName={(participant, value) =>
            setNames((current) => ({ ...current, [participant]: value }))
          }
          onLooks={(changed) => setLooks((current) => ({ ...current, ...changed }))}
          onNext={confirmNames}
          onBack={() => setStep('upload')}
        />
      )}

      {step === 'upload' && waiting && (
        <LoadingPage label="Reading the chat" part={progress.pct / 100} />
      )}

      {step === 'loading' && (
        <LoadingPage
          key={finishThen}
          label={finishThen === 'cover' ? 'Finding the group photos' : 'Getting the replay ready'}
          part={loadedPart}
          limitMs={finishThen === 'cover' ? COVER_LIMIT_MS : WAIT_LIMIT_MS}
        />
      )}

      {step === 'story' && displayStats && (
        <main className="gcw-story" inert={pickingCover !== null}>
          <RecapPage
            stats={displayStats}
            messages={messages}
            names={names}
            looks={looksByName}
            photoUrls={photoUrls}
            attachments={attachments}
            chatTitle={chatTitle}
            endingPhotoPath={endingPhotoPath}
            photosExpected={attachments.size > 0}
            photosReady={threadsReady}
            memesReady={memePaths !== null}
            loadPhotos={loadPhotos}
            compact={isMobile}
            onPack={pack}
            sent={sentFile !== null && !sentIsKept}
            onPackForLater={sentFile ? undefined : packForLater}
            onSaved={() => setSavedForLater(true)}
            onChangePhoto={coverChoices.length > 1 ? () => setPickingCover(true) : undefined}
            onReset={reset}
            onProgress={setRecapProgress}
          />
        </main>
      )}

      {step === 'story' && covers.shown && (
        <CoverPicker
          choices={coverChoices}
          photoUrls={photoUrls}
          chosen={coverPhotoPath}
          compact={isMobile}
          leaving={covers.leaving}
          onChoose={(path) => {
            setCoverChosen(true)
            setCoverPhotoPath(path)
          }}
          onClose={closeCovers}
        />
      )}
    </div>
  )
}

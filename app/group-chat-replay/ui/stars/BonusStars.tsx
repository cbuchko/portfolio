'use client'

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Award } from '../../stats/types'
import { FitScale } from '../FitScale'
import { MessageThread } from '../MessageThread'
import { Particles } from './particles'
import { usePersonColor } from '../people'
import { Person } from '../Avatar'
import { lookAt, middleOf } from '../gaze'
import { StageSound } from './sound'
import { FlatStar, SolidStar } from './StarShape'
import { bigness, boxOf } from '../bigScreen'
import { useRemote } from '../remote'

/*
 * The ceremony. For each star:
 *   announce  the star drops in and its title lands
 *   suspense  drum roll while a spotlight searches the people still without a star
 *   reveal    the star flies to the winner, and everything else lands with it
 * It then waits, so there is time to read. The last star would be no surprise, since only one
 * person is left, so that round shows the person first and keeps the star a secret.
 */
type Phase = 'intro' | 'announce' | 'suspense' | 'reveal' | 'finale'

const CURTAIN_MS = 1000
const TITLE_LANDS_MS = 750
const FLIGHT_MS = 620

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The spotlight starts quick and slows down, ending on the winner.
const planSearch = (candidates: number[], winner: number, duration: number) => {
  const others = candidates.filter((index) => index !== winner)
  if (!others.length) return [{ at: 0, index: winner }]
  const hops = 13
  const stops = Array.from({ length: hops }, (_, hop) => ({ at: duration * 0.88 * (hop / (hops - 1)) ** 1.7, index: winner }))
  for (let hop = hops - 2; hop >= 0; hop -= 1) {
    const choices = candidates.filter((index) => index !== stops[hop + 1].index)
    stops[hop].index = choices[Math.floor(Math.random() * choices.length)]
  }
  return stops
}

export const BonusStars = memo(function BonusStars({
  title,
  awards,
  photoUrls,
  photosExpected,
  compact,
}: {
  title: string
  awards: Award[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) {
  const colorOf = usePersonColor()
  const [phase, setPhase] = useState<Phase>('intro')
  const [round, setRound] = useState(0)
  const [landed, setLanded] = useState(false)
  const [lit, setLit] = useState<number | null>(null)
  const [muted, setMuted] = useState(false)
  const [visible, setVisible] = useState(false)

  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const shakeRef = useRef<HTMLDivElement>(null)
  const starRef = useRef<HTMLDivElement>(null)
  const beamRef = useRef<HTMLDivElement>(null)
  const castRef = useRef<HTMLDivElement>(null)
  const personRefs = useRef<Array<HTMLDivElement | null>>([])
  const particles = useRef<Particles | null>(null)
  const sound = useRef<StageSound | null>(null)

  // Lined up by name, so the order gives nothing away.
  const cast = useMemo(() => awards.map((award) => award.winner).sort((a, b) => a.localeCompare(b)), [awards])
  const award = awards[round]
  const winner = cast.indexOf(award.winner)
  const isLast = round === awards.length - 1 && awards.length > 1
  const secret = isLast && phase !== 'reveal'
  const lift = Math.min(7, Math.round((round / Math.max(1, awards.length - 1)) * 7))
  const starredUpTo = phase === 'finale' ? awards.length : round + (phase === 'reveal' && landed ? 1 : 0)
  const starred = useMemo(
    () => new Set(awards.slice(0, starredUpTo).map((item) => item.winner)),
    [awards, starredUpTo]
  )

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return
    const dots = new Particles(canvas)
    particles.current = dots
    const resizer = new ResizeObserver(() => dots.resize())
    resizer.observe(canvas)
    const watcher = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio > 0.5), {
      threshold: [0, 0.5, 0.6],
    })
    watcher.observe(stage)
    return () => {
      resizer.disconnect()
      watcher.disconnect()
      dots.clear()
      sound.current?.close()
      sound.current = null
    }
  }, [])

  // Runs one phase. Leaving the slide, skipping or replaying cancels whatever is still pending,
  // and coming back plays the current phase again from its start.
  useEffect(() => {
    if (!visible) return
    const still = reducedMotion()
    const timers: number[] = []
    const animations: Animation[] = []
    const later = (run: () => void, ms: number) => timers.push(window.setTimeout(run, ms))
    if (!still && phase !== 'intro') particles.current?.dust(true)

    if (phase === 'announce') {
      const curtain = round === 0 && !still ? CURTAIN_MS : 0
      const length = still ? 1800 : curtain + (round === 0 ? 3000 : isLast ? 3200 : 2400)
      later(() => sound.current?.announce(lift, still ? 0 : TITLE_LANDS_MS / 1000), curtain)
      later(() => setPhase(still ? 'reveal' : 'suspense'), length)
    }

    if (phase === 'suspense') {
      const length = isLast ? 2600 : round === 0 ? 3000 : 2300
      const candidates = cast.flatMap((_, index) => (starred.has(cast[index]) ? [] : [index]))
      sound.current?.drumroll(length / 1000)
      planSearch(candidates, winner, length).forEach((stop) => later(() => setLit(stop.index), stop.at))
      later(() => setPhase('reveal'), length)
    }

    if (phase === 'reveal' && !landed) {
      const flight = still ? 0 : FLIGHT_MS
      sound.current?.fanfare(lift, flight / 1000)
      const star = starRef.current
      const figure = personRefs.current[winner]?.querySelector('.gcw-person-figure')
      const target = figure && boxOf(figure)
      const stage = stageRef.current && boxOf(stageRef.current)
      if (!still && star && target && stage) {
        const from = boxOf(star)
        const x = target.left + target.width / 2 - (from.left + from.width / 2)
        const y = target.top - (from.top + from.height / 2)
        animations.push(
          star.animate(
            [
              { transform: 'translate(0, 0) scale(1)', easing: 'cubic-bezier(0.3, 0, 0.6, 1)' },
              { transform: 'translate(0, -34px) scale(1.18)', offset: 0.38, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
              { transform: `translate(${x}px, ${y}px) scale(0.2)` },
            ],
            { duration: flight, fill: 'forwards' }
          )
        )
      }
      later(() => {
        setLit(winner)
        setLanded(true)
        if (still || !target || !stage) return
        particles.current?.burst(
          target.left + target.width / 2 - stage.left,
          target.top - stage.top,
          isLast ? 280 : 180,
          getComputedStyle(personRefs.current[winner] as Element).getPropertyValue('--person')
        )
        if (isLast) particles.current?.cannons(90)
        shakeRef.current?.animate(
          [0, -9, 8, -6, 4, -2, 0].map((shift, index) => ({
            transform: `translate(${shift}px, ${index % 2 ? shift : -shift}px)`,
          })),
          { duration: 420, easing: 'linear' }
        )
      }, flight)
    }

    if (phase === 'finale' && !still) {
      ;[0, 700, 1500, 2600].forEach((ms) => later(() => particles.current?.cannons(70), ms))
    }

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      animations.forEach((animation) => animation.cancel())
    }
    // `starred` and `landed` change inside a phase and must not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, round, visible])

  useEffect(() => {
    if (phase === 'finale') sound.current?.finale()
  }, [phase])

  useEffect(() => {
    if (visible) return
    sound.current?.stop()
    particles.current?.clear()
  }, [visible])

  // Aim the spotlight, and point everybody's eyes at whatever matters right now.
  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage || phase === 'intro' || phase === 'finale') return
    const aim = () => {
      const box = stage.getBoundingClientRect()
      const focus = isLast ? winner : lit
      const target = focus == null ? null : personRefs.current[focus]?.querySelector('.gcw-person-figure')
      const spot = target?.getBoundingClientRect()
      if (beamRef.current) {
        beamRef.current.style.opacity = spot ? '1' : '0'
        if (spot) {
          const size = bigness()
          beamRef.current.style.height = `${(spot.bottom - box.top) / size + 10}px`
          beamRef.current.style.transform = `translateX(${(spot.left + spot.width / 2 - box.left) / size}px)`
        }
      }
      const look =
        spot && phase !== 'announce'
          ? middleOf(target)
          : { x: box.left + box.width / 2, y: box.top + box.height * 0.3 }
      if (castRef.current) lookAt(castRef.current, look)
    }
    aim()
    const observer = new ResizeObserver(aim)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [phase, lit, round, isLast, winner])

  const begin = useCallback((next: number) => {
    setLit(null)
    setLanded(false)
    setRound(next)
    setPhase('announce')
  }, [])

  const start = () => {
    sound.current ??= new StageSound()
    sound.current.setMuted(muted)
    sound.current.unlock()
    begin(0)
  }

  const advance = () => {
    if (phase === 'intro' || phase === 'finale') start()
    else if (phase !== 'reveal') setPhase('reveal')
    else if (round < awards.length - 1) begin(round + 1)
    else setPhase('finale')
  }

  useRemote(stageRef, {
    step: (direction) => {
      if (direction < 0 || phase === 'finale') return false
      advance()
      return true
    },
  })

  const toggleSound = () => {
    sound.current?.setMuted(!muted)
    setMuted(!muted)
  }

  const label =
    phase === 'intro'
      ? 'Start the ceremony'
      : phase === 'finale'
        ? 'Watch again'
        : phase !== 'reveal'
          ? 'Reveal'
          : isLast || awards.length === 1
            ? 'See every star'
            : round === awards.length - 2
              ? 'Last star'
              : 'Next star'
  const onStage = phase !== 'intro' && phase !== 'finale'

  return (
    <div
      ref={stageRef}
      className={`gcw-bonus is-${phase} ${landed ? 'has-landed' : ''} ${isLast ? 'is-last' : ''} ${round === 0 ? 'is-first' : ''}`}
      style={{ ['--winner' as string]: colorOf(cast[winner]) }}
    >
      <div className="gcw-bonus-rays" aria-hidden="true" />
      <div className="gcw-bonus-beam" ref={beamRef} aria-hidden="true" />

      <div className="gcw-bonus-shake" ref={shakeRef}>
        {phase === 'finale' ? (
          <div className="gcw-bonus-finale">
            <h2>{title}</h2>
            <ol style={{ ['--columns' as string]: Math.min(6, awards.length <= 5 ? awards.length : Math.ceil(awards.length / 2)) }}>
              {[...awards].reverse().map((item, index) => (
                <li key={`${item.winner}-${item.title}`} style={{ ['--turn' as string]: index }}>
                  <Person name={item.winner} unnamed starred />
                  <div>
                    <strong>{item.winner}</strong>
                    <span>
                      <i>{item.emblem}</i>
                      {item.title}
                    </span>
                    <em>{item.detail}</em>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <>
            <div className="gcw-bonus-center">
              {onStage && (
                <p className="gcw-bonus-count">
                  {round + 1} / {awards.length}
                </p>
              )}
              {onStage && !landed && (
                <div key={`star-${round}`} className="gcw-bonus-announce">
                  <div className="gcw-bonus-star" ref={starRef}>
                    <div className="gcw-bonus-drop">
                      <SolidStar emblem={secret ? '❔' : award.emblem} />
                    </div>
                  </div>
                  <div className="gcw-bonus-titles">
                    <h2>{isLast ? 'One star left' : award.title}</h2>
                    <p>{isLast ? `What did ${award.winner} win?` : award.reason}</p>
                  </div>
                </div>
              )}
              {onStage && landed && (
                <FitScale key={`winner-${round}`}>
                  <div className={`gcw-bonus-winner ${award.evidence ? 'has-quote' : ''}`}>
                    <div className="gcw-bonus-words">
                      <p className="gcw-bonus-won">
                        <i>{award.emblem}</i>
                        {award.title}
                      </p>
                      <h2 style={{ ['--letters' as string]: Math.max(4, award.winner.length) }}>{award.winner}</h2>
                      <p className="gcw-bonus-why">
                        {award.reason} · {award.detail}
                      </p>
                    </div>
                    {award.evidence && (
                      <div className="gcw-bonus-quote">
                        <MessageThread
                          message={award.evidence}
                          before={award.before}
                          photoUrls={photoUrls}
                          photosExpected={photosExpected}
                          compact={compact}
                        />
                      </div>
                    )}
                  </div>
                </FitScale>
              )}
            </div>
            <div
              className="gcw-bonus-cast"
              ref={castRef}
              style={{
                ['--people' as string]: cast.length,
                // Even rows on a phone, six at most.
                ['--per-row' as string]: Math.ceil(cast.length / Math.ceil(cast.length / 6)),
              }}
            >
              {cast.map((name, index) => (
                <Person
                  key={name}
                  ref={(node) => {
                    personRefs.current[index] = node
                  }}
                  name={name}
                  starred={starred.has(name)}
                  mood={
                    phase === 'reveal' && landed
                      ? index === winner
                        ? 'winner'
                        : undefined
                      : phase === 'suspense' && lit === index
                        ? 'lit'
                        : undefined
                  }
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="gcw-bonus-curtain" aria-hidden="true">
        <i />
        <i />
      </div>
      {landed && phase === 'reveal' && <div key={`flash-${round}`} className="gcw-bonus-flash" aria-hidden="true" />}
      <canvas ref={canvasRef} className="gcw-bonus-canvas" aria-hidden="true" />

      {phase === 'intro' && (
        <div className="gcw-bonus-intro">
          <FlatStar />
          <h2>{title}</h2>
        </div>
      )}

      <div className="gcw-bonus-controls">
        <button type="button" className="gcw-btn" onClick={advance}>
          {label}
        </button>
        {onStage && !(isLast && phase === 'reveal') && (
          <button
            type="button"
            className="gcw-btn gcw-btn-secondary"
            onClick={() => {
              setLanded(true)
              setPhase('finale')
            }}
          >
            Skip to the end
          </button>
        )}
      </div>
      <button
        type="button"
        className="gcw-bonus-sound"
        aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
        onClick={toggleSound}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor" stroke="none" />
          {muted ? <path d="m16 9.5 5 5m0-5-5 5" /> : <path d="M15.5 9a4.5 4.5 0 0 1 0 6m2.5-8.5a8 8 0 0 1 0 11" />}
        </svg>
      </button>
      <p className="gcw-sr" aria-live="polite">
        {onStage && landed ? `${award.winner} won ${award.title}. ${award.reason}. ${award.detail}.` : ''}
      </p>
    </div>
  )
})

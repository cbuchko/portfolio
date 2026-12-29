'use client'

import { CSSProperties, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import styles from './clickerPanel.module.css'
import { Panel } from './Panel'

// Buying one does to this panel what it says. Most of them are from the game.
const UPGRADES = [
  { title: 'Centered page', cost: 5 },
  { title: 'Body text', cost: 25 },
  { title: 'Coloured button', cost: 50 },
  { title: 'Proper typeface', cost: 100 },
  { title: 'Colour scheme', cost: 250 },
]
// What a click is worth with that many upgrades bought: about five clicks to the next one.
const POWER = [1, 4, 5, 10, 30, 40]
const DONE = UPGRADES.length
const CLICK_MS = 380
// Once it is built, the clicking slows down and the page earns a little on its own, up to the cap.
const IDLE_CLICK_MS = 800
const PER_SECOND = 30
const CAP = 1000

/** The game leaves this behind once somebody's got to the end of it. */
const ENDED = 'portfolio-clicker-finished'
// On its own domain it can't leave anything here, so its way out says so in the address instead.
const sentBack = () => new URLSearchParams(location.search).get('blank') === 'intentionally'
const hasEnded = () => {
  try {
    if (sentBack()) return true
    return localStorage.getItem(ENDED) !== null
  } catch {
    return false
  }
}
const onStorage = (changed: () => void) => {
  window.addEventListener('storage', changed)
  return () => window.removeEventListener('storage', changed)
}

type Play = { clicks: number; score: number; bought: number }

const START: Play = { clicks: 0, score: 0, bought: 0 }
// What people see without scripts, or with motion turned off.
const FINISHED: Play = { clicks: 0, score: CAP, bought: DONE }

const click = ({ clicks, score, bought }: Play): Play => {
  const next = Math.min(score + POWER[bought], CAP)
  return {
    clicks: clicks + 1,
    score: next,
    bought: bought < DONE && next >= UPGRADES[bought].cost ? bought + 1 : bought,
  }
}

/**
 * The game in one panel: it starts as a bare web page and gets clicked into shape. Once it's done,
 * the raccoon whose page it is comes up from the bottom, with the number on his head.
 */
export const ClickerPanel = () => {
  const art = useRef<HTMLDivElement>(null)
  const pointer = useRef<HTMLSpanElement>(null)
  const [play, setPlay] = useState(FINISHED)
  const [playing, setPlaying] = useState(false)
  const { clicks, score, bought } = play
  const upgrade = UPGRADES[bought]
  const ended = useSyncExternalStore(onStorage, hasEnded, () => false)

  useEffect(() => {
    if (!sentBack()) return
    try {
      localStorage.setItem(ENDED, '1')
      history.replaceState(history.state, '', location.pathname)
    } catch {
      // It still says so until they reload.
    }
  }, [])

  // It waits, unbuilt, until it reaches the middle of the screen, however small that is.
  useEffect(() => {
    const panel = art.current?.closest('a')
    if (!panel || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let ready = false
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!ready) setPlay(START)
        ready = true
        setPlaying(entry.isIntersecting)
      },
      { rootMargin: '-50% 0px' }
    )
    watch.observe(panel)
    return () => watch.disconnect()
  }, [])

  const built = bought === DONE
  const capped = score === CAP

  useEffect(() => {
    if (!playing || capped) return
    const clicking = setInterval(() => setPlay(click), built ? IDLE_CLICK_MS : CLICK_MS)
    return () => clearInterval(clicking)
  }, [playing, capped, built])

  useEffect(() => {
    if (!playing || capped || !built) return
    const earning = setInterval(
      () => setPlay((now) => ({ ...now, score: Math.min(now.score + PER_SECOND, CAP) })),
      1000
    )
    return () => clearInterval(earning)
  }, [playing, capped, built])

  useEffect(() => {
    if (!clicks) return
    pointer.current?.parentElement?.animate([{ scale: 0.94 }, { scale: 1 }], 160)
  }, [clicks])

  const count = score.toLocaleString('en-US')

  return (
    <Panel
      look="clicker"
      stage={bought}
      title={
        ended ? (
          <>
            This Page Is <span className={styles.sticker}>Intentionally</span> Blank
          </>
        ) : (
          'This Page Is Blank'
        )
      }
      line="An idle game where every upgrade builds the page you’re on."
      href="/this-page-is-blank"
      button={
        <>
          Start clicking
          <span ref={pointer} className={styles.pointer} aria-hidden>
            {[clicks - 2, clicks - 1, clicks]
              .filter((id) => id > 0)
              .map((id) => (
                <b key={id}>+{POWER[bought]}</b>
              ))}
            <svg viewBox="0 0 24 34">
              <path
                d="M2 2v25l6-6 4 10 5-2-4-10h9z"
                fill="#000"
                stroke="#fff"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </>
      }
    >
      <div
        ref={art}
        className={styles.score}
        data-built={built || undefined}
        style={{ '--digits': Math.max(count.length, 6) } as CSSProperties}
        aria-hidden
      >
        <span
          className={styles.upgrade}
          style={{ '--paid': upgrade ? Math.min(score / upgrade.cost, 1) : 0 } as CSSProperties}
        >
          {upgrade ? (
            <>
              {upgrade.title} <b>{upgrade.cost}</b>
            </>
          ) : (
            (capped && 'Your turn') || `${PER_SECOND} per second`
          )}
        </span>
        <strong>{count}</strong>
        <span className={styles.rummage} />
      </div>
    </Panel>
  )
}

'use client'

import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { formatDay } from '../../stats/helpers'
import { ReplayStats } from '../../stats/types'
import { StorySection } from '../../story/slides'
import { MessageBubble } from '../MessageBubble'
import {
  inOrder,
  nextOnTimeline,
  readSeconds,
  reducedMotion,
  useFrames,
  useOnScreen,
} from './hooks'
import { SectionHead } from '../RecapSections'
import { Timeline } from './Timeline'

// Seconds of empty screen before the first message.
const LEAD = 0.8
const THREAD_RADIUS = 12

const clockParts = (ms: number) => {
  const [time, period] = new Date(ms)
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })
    .split(/\s/)
  return { time, period }
}

export const InstantReplay = memo(function InstantReplay({
  section,
  replay,
  photoUrls,
  photosExpected,
}: {
  section: StorySection
  replay: ReplayStats
  photoUrls: Record<string, string>
  photosExpected?: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const screenRef = useRef<HTMLDivElement>(null)
  const onScreen = useOnScreen(hostRef)
  const beats = useMemo(() => {
    const times = inOrder(
      replay.messages.map((message) => message.timestampMs - replay.startMs),
      1
    )
    return replay.messages.map((message, index) => ({
      at: times[index],
      seconds: readSeconds(message),
    }))
  }, [replay])
  const length = Math.max(replay.endMs - replay.startMs, beats[beats.length - 1].at)
  // How far into the real ten minutes the replay is.
  const [at, setAt] = useState(-1)
  const [speed, setSpeed] = useState(1)
  const [paused, setPaused] = useState(false)
  const ended = at >= length
  const now = replay.startMs + Math.max(0, Math.min(length, at))
  const messages = useMemo(
    () =>
      replay.messages.map((message, index) => ({
        ...message,
        thread: replay.messages.slice(
          Math.max(0, index - THREAD_RADIUS),
          index + THREAD_RADIUS + 1
        ),
      })),
    [replay.messages]
  )
  const shown = ended ? messages.length : beats.filter((beat) => beat.at <= at).length

  useFrames(
    onScreen && !paused && !ended,
    useCallback(
      (seconds) =>
        setAt((current) =>
          reducedMotion()
            ? length
            : current < 0
              ? Math.min(0, current + (seconds * speed) / LEAD)
              : nextOnTimeline(current, seconds * speed, beats, length, LEAD)
        ),
      [beats, length, speed]
    )
  )

  // The newest message is always in view, the way a phone does it. When one arrives, the whole
  // chat slides up by its height, so nothing jumps and nothing moves back down.
  const before = useRef(0)
  const slide = useRef<Animation | null>(null)
  useLayoutEffect(() => {
    const screen = screenRef.current
    if (!screen) return
    const list = screen.firstElementChild as HTMLElement
    // Not scrollHeight, which grows while the chat is still sliding.
    const pin = () => screen.scrollTo({ top: list.offsetHeight - screen.clientHeight })
    const arrived = shown === before.current + 1
    before.current = shown
    // Still sliding from the last one: carry on from there.
    const left = slide.current?.playState === 'running' ? new DOMMatrix(getComputedStyle(list).transform).m42 : 0
    slide.current?.cancel()
    pin()
    const newest = list.lastElementChild as HTMLElement | null
    if (arrived && newest && !reducedMotion()) {
      slide.current = list.animate(
        [{ transform: `translateY(${left + newest.offsetHeight}px)` }, { transform: 'none' }],
        { duration: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      )
    }
    const observer = new ResizeObserver(pin)
    observer.observe(list)
    const stop = window.setTimeout(() => observer.disconnect(), 900)
    return () => {
      window.clearTimeout(stop)
      observer.disconnect()
    }
  }, [shown])

  const { time, period } = clockParts(now)
  const minutes = Math.max(1, Math.round(length / 60000))

  return (
    <>
      <SectionHead section={{ ...section, body: `${section.body} · ${formatDay(replay.startMs)}` }} />
      <div className={`gcw-replay ${ended ? 'is-ended' : ''}`} ref={hostRef}>
        <div className="gcw-replay-info">
          <p className="gcw-replay-clock">
            {time}
            <small>{period}</small>
          </p>
          <p className="gcw-replay-count">
            <strong key={shown}>{shown}</strong> {shown === 1 ? 'message' : 'messages'}
            {ended && ` in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`}
          </p>
          <Timeline
            state={ended ? 'ended' : paused ? 'paused' : 'playing'}
            onPlay={() => {
              if (ended) {
                setAt(-1)
                setPaused(false)
              } else setPaused((current) => !current)
            }}
            value={Math.max(0, Math.min(length, at))}
            max={length}
            step={100}
            label="Time"
            valueText={`${time} ${period}`}
            onSeek={(value) => {
              setPaused(true)
              setAt(value)
            }}
            speed={speed}
            onSpeed={setSpeed}
            marks={messages.map((message) => (
              <b
                key={message.id}
                style={{ ['--at' as string]: (message.timestampMs - replay.startMs) / length }}
              />
            ))}
          />
        </div>
        <div className="gcw-replay-phone">
          <div
            className="gcw-replay-screen"
            ref={screenRef}
            tabIndex={ended ? 0 : -1}
            aria-label="Messages"
          >
            <div className="gcw-replay-list">
              {messages.slice(0, shown).map((message) => (
                <div
                  key={message.id}
                  className={`gcw-replay-message ${message.reactions.length ? 'has-taps' : ''}`}
                >
                  <div>
                    <MessageBubble
                      message={message}
                      photoUrls={photoUrls}
                      photosExpected={photosExpected}
                      compact
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
})

'use client'

import {
  CSSProperties,
  memo,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { ChatSnippet, DayStory } from '../../stats/types'
import { StorySection } from '../../story/slides'
import { FilterControl } from '../FilterControl'
import { beside, useRemote } from '../remote'
import { MessageBubble } from '../MessageBubble'
import { Person } from '../Avatar'
import { lookAt, middleOf } from '../gaze'
import {
  inOrder,
  nextOnTimeline,
  readSeconds,
  reducedMotion,
  useFrames,
  useOnScreen,
  useSize,
} from './hooks'
import { Timeline } from './Timeline'

const DAY = 1440
// Someone quiet for this long has gone to bed, or at least put their phone down.
const DOZE = 100
const TALKING = 9
// Extra seconds for each hour nobody says anything, and the most a lull can add.
const LULL = 0.7
const LONGEST_LULL = 2.4
const DAWN = 2.6
const LATEST = 4
// Choosing another day winds the sun back to midnight while the hills change shape.
const REWIND_SECONDS = 0.7
const HILL_STEPS = 96
// Who stands on the hill when more people than this were talking.
const MOST_PEOPLE = 14

const ease = (part: number) => (part < 0.5 ? 2 * part * part : 1 - (2 - 2 * part) ** 2 / 2)

// How high the land is at each step of the day, from 0 to 1.
const hillsOf = (minutes: number[]) => {
  const levels = Array.from({ length: HILL_STEPS + 1 }, (_, step) => {
    const at = (step / HILL_STEPS) * DAY
    return minutes.reduce((sum, value) => sum + Math.exp(-(((value - at) / 26) ** 2)), 0)
  })
  const most = Math.max(...levels, 1)
  return levels.map((level) => Math.sqrt(level / most))
}

const between = (from: number[], to: number[], part: number) =>
  part >= 1 ? to : to.map((level, index) => from[index] + (level - from[index]) * ease(part))

// Top of the sky, and the glow above the hills, through the day.
const SKY: Array<{ at: number; top: number[]; low: number[]; stars: number }> = [
  { at: 0, top: [7, 8, 24], low: [22, 22, 58], stars: 1 },
  { at: 290, top: [12, 13, 38], low: [48, 36, 88], stars: 0.9 },
  { at: 380, top: [30, 30, 72], low: [176, 88, 104], stars: 0.25 },
  { at: 470, top: [28, 58, 104], low: [172, 126, 112], stars: 0 },
  { at: 720, top: [22, 62, 116], low: [82, 128, 166], stars: 0 },
  { at: 1000, top: [26, 58, 108], low: [116, 128, 152], stars: 0 },
  { at: 1130, top: [42, 34, 86], low: [192, 100, 78], stars: 0.05 },
  { at: 1215, top: [22, 18, 52], low: [130, 50, 94], stars: 0.5 },
  { at: 1310, top: [10, 11, 32], low: [36, 28, 74], stars: 1 },
  { at: DAY, top: [7, 8, 24], low: [22, 22, 58], stars: 1 },
]

const skyAt = (minute: number) => {
  const next = Math.max(
    1,
    SKY.findIndex((stop) => stop.at >= minute)
  )
  const from = SKY[next - 1]
  const to = SKY[next]
  const mix = (minute - from.at) / (to.at - from.at)
  const blend = (a: number[], b: number[]) =>
    `rgb(${a.map((value, index) => Math.round(value + (b[index] - value) * mix)).join(' ')})`
  return {
    top: blend(from.top, to.top),
    low: blend(from.low, to.low),
    stars: from.stars + (to.stars - from.stars) * mix,
  }
}

const STARS = Array.from({ length: 70 }, (_, index) => ({
  x: (index * 61.8034) % 100,
  y: (index * 37.7) % 62,
  size: 1 + ((index * 7) % 5) * 0.35,
}))

const minuteOf = (ms: number) => {
  const date = new Date(ms)
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60
}

const clock = (minute: number) => {
  const whole = Math.min(DAY - 1, Math.floor(minute))
  const hour = Math.floor(whole / 60)
  return {
    time: `${hour % 12 || 12}:${String(whole % 60).padStart(2, '0')}`,
    period: hour >= 12 ? 'PM' : 'AM',
  }
}

const lastAtOrBefore = (minutes: number[], minute: number) => {
  let found: number | null = null
  for (const value of minutes) {
    if (value > minute) break
    found = value
  }
  return found
}

// The last few messages, dropping the oldest whenever they would not fit whole.
const LatestMessages = memo(function LatestMessages({
  messages,
  photoUrls,
  photosExpected,
}: {
  messages: ChatSnippet[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) return
    const fit = () => {
      const rows = [...host.children] as HTMLElement[]
      let room = host.clientHeight
      rows.reverse().forEach((row, index) => {
        room -= row.offsetHeight
        const scale = index === 0 && room < 0 ? host.clientHeight / row.offsetHeight : 1
        row.style.zoom = String(scale)
        row.classList.toggle('is-out', index > 0 && room < 0)
      })
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(host)
    ;[...host.children].forEach((row) => observer.observe(row))
    return () => observer.disconnect()
  }, [messages])

  return (
    <div className="gcw-day-messages" ref={hostRef}>
      {messages.map((message) => (
        <div key={message.id} className="gcw-day-message">
          <MessageBubble
            message={message}
            photoUrls={photoUrls}
            photosExpected={photosExpected}
          />
        </div>
      ))}
    </div>
  )
})

const Cast = memo(function Cast({
  names,
  moods,
  talker,
  compact,
}: {
  names: string[]
  moods: string
  talker: number
  compact?: boolean
}) {
  // Everyone awake looks at whoever spoke last.
  const castRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const cast = castRef.current
    if (!cast) return
    const aim = () => lookAt(cast, middleOf(cast.children[talker]?.querySelector('.gcw-avatar')))
    aim()
    const observer = new ResizeObserver(aim)
    observer.observe(cast)
    return () => observer.disconnect()
  }, [talker, names, moods])
  return (
    <div
      className="gcw-cast"
      ref={castRef}
      style={
        {
          '--people': names.length,
          '--per-row': compact && names.length > 6 ? Math.ceil(names.length / 2) : names.length,
        } as CSSProperties
      }
    >
      {names.map((name, index) => (
        <div key={name} className="gcw-cast-seat">
          <Person
            name={name}
            mood={moods[index] === 'z' ? 'asleep' : index === talker ? 'talking' : undefined}
          />
        </div>
      ))}
    </div>
  )
})

function Day({
  day,
  photoUrls,
  photosExpected,
  compact,
}: {
  day: DayStory
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const { width, height } = useSize(stageRef)
  const onScreen = useOnScreen(stageRef)
  const [playedTo, setMinute] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const land = useMemo(() => hillsOf(day.posts.flatMap((row) => row.minutes)), [day])
  const [shownDay, setShownDay] = useState(day)
  // Where the last day was left, and how far along the change to this one is.
  const [turn, setTurn] = useState({ from: land, target: land, minute: 0, part: 1 })
  const rewinding = turn.part < 1
  const minute = rewinding ? turn.minute * (1 - ease(turn.part)) : playedTo
  if (day !== shownDay) {
    setShownDay(day)
    setTurn({ from: between(turn.from, turn.target, turn.part), target: land, minute, part: 0 })
    setMinute(0)
    setPlaying(true)
  }
  useFrames(
    rewinding,
    useCallback(
      (seconds) =>
        setTurn((now) => ({
          ...now,
          part: reducedMotion() ? 1 : Math.min(1, now.part + seconds / REWIND_SECONDS),
        })),
      []
    )
  )

  const dragging = useRef(false)
  const pressedAt = useRef<number | null>(null)

  const posts = useMemo(() => day.posts.filter((row) => row.minutes.length), [day])
  // Those who said the most that day, still in the chat's own order.
  const cast = useMemo(() => {
    const most = [...posts].sort((a, b) => b.minutes.length - a.minutes.length).slice(0, MOST_PEOPLE)
    return posts.filter((row) => most.includes(row))
  }, [posts])
  const names = useMemo(() => cast.map((row) => row.name), [cast])
  const every = useMemo(() => posts.flatMap((row) => row.minutes).sort((a, b) => a - b), [posts])
  const samples = useMemo(() => {
    const times = inOrder(
      day.sampleMessages.map((message) => minuteOf(message.timestampMs)),
      0.001
    )
    return day.sampleMessages.map((message, index) => ({ message, at: times[index] }))
  }, [day])
  const beats = useMemo(
    () =>
      samples.map(({ message, at }, index) => {
        const quietHours = ((samples[index + 1]?.at ?? DAY) - at) / 60
        return { at, seconds: readSeconds(message) + Math.min(LONGEST_LULL, quietHours * LULL) }
      }),
    [samples]
  )

  useFrames(
    onScreen && playing && !rewinding && minute < DAY,
    useCallback(
      (seconds) =>
        setMinute((current) => {
          if (dragging.current) return current
          if (reducedMotion()) return DAY
          return nextOnTimeline(current, seconds * speed, beats, DAY, DAWN)
        }),
      [beats, speed]
    )
  )

  // The land is the day itself: the more messages, the higher the hill.
  const hills = useMemo(() => {
    if (!width || !height) return ''
    const base = height * 0.16
    const tall = height * 0.3
    const points = between(turn.from, turn.target, turn.part).map((level, step) => [
      (step / HILL_STEPS) * width,
      height - base - level * tall,
    ])
    return `M0 ${height}L${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}L${width} ${height}Z`
  }, [turn, width, height])

  const said = every.filter((value) => value <= minute).length
  const moods = cast
    .map((row) => {
      const before = lastAtOrBefore(row.minutes, minute)
      const after = row.minutes.find((value) => value > minute)
      if (before != null && minute - before <= TALKING) return 't'
      if (before != null && minute - before <= DOZE) return 'a'
      return after != null && after - minute <= 20 ? 'a' : 'z'
    })
    .join('')
  const lastSaid = cast.map((row) => lastAtOrBefore(row.minutes, minute) ?? -1)
  const latestSaid = Math.max(...lastSaid)
  const talker =
    latestSaid >= 0 && minute - latestSaid <= TALKING ? lastSaid.indexOf(latestSaid) : -1
  const reached = samples.filter((sample) => sample.at <= minute).length
  // Nobody has said anything for a while, so the sky clears.
  const quiet = reached > 0 && minute < DAY && minute - samples[reached - 1].at > 60
  const latest = useMemo(
    () =>
      (rewinding ? [] : samples)
        .slice(Math.max(0, reached - LATEST), reached)
        .filter((sample) => !quiet && samples[reached - 1].at - sample.at < 60)
        .map((sample) => sample.message),
    [samples, reached, quiet, rewinding]
  )

  const seek = (event: ReactPointerEvent<HTMLElement>) => {
    const box = stageRef.current?.getBoundingClientRect()
    if (!box || rewinding) return
    setMinute(Math.max(0, Math.min(DAY, ((event.clientX - box.left) / box.width) * DAY)))
  }
  const grab = (event: ReactPointerEvent<HTMLElement>) => {
    dragging.current = true
    setPlaying(false)
    event.currentTarget.setPointerCapture(event.pointerId)
    seek(event)
  }
  const release = () => {
    dragging.current = false
    pressedAt.current = null
  }

  const sky = skyAt(minute)
  const { time, period } = clock(minute)
  const sunny = minute >= 340 && minute < 1190
  const arc = Math.sin((minute / DAY) * Math.PI)

  return (
    <div
      className="gcw-day"
      ref={stageRef}
      style={{ '--sky-top': sky.top, '--sky-low': sky.low, '--stars': sky.stars } as CSSProperties}
      onPointerDown={(event) => {
        const target = event.target as HTMLElement
        if (target.closest('button, a, input, video, .gcw-video')) return
        // A message opens when tapped, so it only moves the day once it is dragged.
        if (target.closest('.is-tappable')) pressedAt.current = event.clientX
        else grab(event)
      }}
      onPointerMove={(event) => {
        if (dragging.current) seek(event)
        else if (pressedAt.current !== null && !event.buttons) pressedAt.current = null
        else if (pressedAt.current !== null && Math.abs(event.clientX - pressedAt.current) > 6) grab(event)
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div className="gcw-day-stars" aria-hidden="true">
        {STARS.map((star, index) => (
          <i
            key={index}
            style={{ left: `${star.x}%`, top: `${star.y}%`, width: star.size, height: star.size }}
          />
        ))}
      </div>
      <div
        className={`gcw-day-orb ${sunny ? 'is-sun' : 'is-moon'}`}
        aria-hidden="true"
        style={{
          transform: `translate(${(minute / DAY) * width}px, ${height * (0.62 - arc * (compact ? 0.3 : 0.33))}px)`,
        }}
      >
        <i />
      </div>
      {width > 0 && (
        <svg className="gcw-day-hills" width={width} height={height} aria-hidden="true">
          <defs>
            <clipPath id="gcw-day-past">
              <rect width={(minute / DAY) * width} height={height} />
            </clipPath>
          </defs>
          <path d={hills} />
          <path d={hills} className="is-past" clipPath="url(#gcw-day-past)" />
        </svg>
      )}

      <div className="gcw-day-now">
        <p className="gcw-day-clock">
          {time}
          <small>{period}</small>
        </p>
        <p>
          <strong>{said.toLocaleString()}</strong> {said === 1 ? 'message' : 'messages'}
        </p>
      </div>
      <LatestMessages messages={latest} photoUrls={photoUrls} photosExpected={photosExpected} />
      <Cast names={names} moods={moods} talker={talker} compact={compact} />
      <Timeline
        state={minute >= DAY ? 'ended' : playing ? 'playing' : 'paused'}
        onPlay={() => {
          if (rewinding) return
          if (minute >= DAY) {
            setMinute(0)
            setPlaying(true)
          } else setPlaying((current) => !current)
        }}
        value={minute}
        max={DAY}
        step={0.5}
        label="Time of day"
        valueText={`${time} ${period}`}
        onSeek={(value) => {
          if (rewinding) return
          setPlaying(false)
          setMinute(value)
        }}
        speed={speed}
        onSpeed={setSpeed}
      />
    </div>
  )
}

const dayLabel = (isoDate: string) => {
  const [year, month, date] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, date).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export const DaySky = memo(function DaySky({
  section,
  days,
  photoUrls,
  photosExpected,
  compact,
}: {
  section: StorySection
  days: DayStory[]
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) {
  const [selected, setSelected] = useState(0)
  const options = useMemo(
    () => days.map((day, index) => ({ value: String(index), label: dayLabel(day.isoDate) })),
    [days]
  )
  const day = days[selected] ?? days[0]
  useRemote(section.id, {
    step: (direction) => {
      const next = beside(days, day, direction)
      if (next) setSelected(days.indexOf(next))
      return Boolean(next)
    },
  })

  return (
    <>
      <div className="gcw-day-top">
        <div className="gcw-section-head">
          <h2>{section.title}</h2>
          <p className="gcw-body">
            {day.label} · {day.count.toLocaleString()} {day.count === 1 ? 'message' : 'messages'}
          </p>
        </div>
        {days.length > 1 && (
          <div className="gcw-controls">
            <FilterControl
              label="Day"
              value={String(selected)}
              onChange={(value) => setSelected(Number(value))}
              options={options}
            />
          </div>
        )}
      </div>
      <Day
        day={day}
        photoUrls={photoUrls}
        photosExpected={photosExpected}
        compact={compact}
      />
    </>
  )
})

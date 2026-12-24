'use client'

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { OrbitStats } from '../../stats/types'
import { StorySection } from '../../story/slides'
import { Avatar } from '../Avatar'
import { gaze } from '../gaze'
import { useLook } from '../people'
import { reducedMotion, useFrames, useOnScreen, useSize } from './hooks'
import { OrbitBoard } from './OrbitBoard'
import { Timeline } from './Timeline'

const SECONDS_PER_MONTH = 1.7
const SPIN = 0.055

type Body = { x: number; y: number; r: number; w: number; h: number; shown: number; gx: number; gy: number }

const monthLabel = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

export const Orbit = memo(function Orbit({
  section,
  orbit,
  compact,
}: {
  section: StorySection
  orbit: OrbitStats
  compact?: boolean
}) {
  const { people, months } = orbit
  const total = people.length
  const lookOf = useLook()
  const fieldRef = useRef<HTMLDivElement>(null)
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([])
  const lineRefs = useRef<Array<SVGLineElement | null>>([])
  const bodies = useRef<Body[]>([])
  const { width, height } = useSize(fieldRef)
  const onScreen = useOnScreen(fieldRef)
  // Past the last month is everything together.
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [hovered, setHovered] = useState<number | null>(null)
  const [pinned, setPinned] = useState<number | null>(null)
  const chosen = pinned ?? hovered
  const whole = at >= months.length
  const month = Math.min(months.length - 1, Math.floor(at))

  const pairs = useMemo(
    () =>
      people.flatMap((_, from) =>
        people.slice(from + 1).map((__, offset) => ({ from, to: from + offset + 1 }))
      ),
    [people]
  )

  // How many conversations each pair shared next to the closest pair, and how much each person sent.
  const forces = useMemo(() => {
    const ties = new Array<number>(total * total).fill(0)
    const sent = new Array<number>(total).fill(0)
    months.forEach((entry, index) => {
      // Each month fades into the next, so people drift instead of jumping.
      const weight = whole ? 1 : Math.max(0, 1 - Math.abs(index + 0.5 - at))
      if (!weight) return
      entry.together.forEach((value, cell) => {
        if (cell % (total + 1)) ties[cell] += value * weight
      })
      entry.sent.forEach((value, person) => (sent[person] += value * weight))
    })
    const strongest = Math.max(...ties, 0.5)
    const busiest = Math.max(...sent, 1)
    return {
      pull: ties.map((value) => value / strongest),
      size: sent.map((value) => Math.sqrt(value / busiest)),
    }
  }, [at, months, total, whole])

  const shared = useMemo(() => {
    const table = new Array<number>(total * total).fill(0)
    ;(whole ? months : [months[month]]).forEach((entry) =>
      entry.together.forEach((value, cell) => (table[cell] += value))
    )
    return table
  }, [month, months, total, whole])

  const closest = useMemo(() => {
    const options =
      chosen == null ? pairs : pairs.filter((pair) => pair.from === chosen || pair.to === chosen)
    const best = options.reduce<(typeof pairs)[number] | null>((top, pair) => {
      const value = shared[pair.from * total + pair.to]
      return value > 0 && (!top || value > shared[top.from * total + top.to]) ? pair : top
    }, null)
    if (!best) return null
    const [first, second] = chosen === best.to ? [best.to, best.from] : [best.from, best.to]
    return { first, second, count: shared[first * total + second] }
  }, [chosen, shared, pairs, total])

  const latest = useRef({ forces, width, height, closest, chosen, pinned })
  useEffect(() => {
    latest.current = { forces, width, height, closest, chosen, pinned }
  }, [forces, width, height, closest, chosen, pinned])

  // Start on a ring, each person already the right size.
  useEffect(() => {
    if (!width || !height) return
    bodies.current = people.map((_, index) => {
      const old = bodies.current[index]
      const label = nodeRefs.current[index]?.querySelector('span')
      const angle = (index / total) * Math.PI * 2 - Math.PI / 2
      return {
        x: old?.x ?? Math.cos(angle) * width * 0.36,
        y: old?.y ?? Math.sin(angle) * height * 0.36,
        r: old?.r ?? 10,
        w: label?.offsetWidth ?? 60,
        h: label?.offsetHeight ?? 16,
        shown: old?.shown ?? 0,
        gx: old?.gx ?? 0,
        gy: old?.gy ?? 0,
      }
    })
  }, [people, total, width, height])

  const move = useCallback(
    (seconds: number) => {
      const {
        forces: force,
        width: wide,
        height: tall,
        closest: near,
        chosen: focus,
        pinned: centre,
      } = latest.current
      const all = bodies.current
      if (!wide || all.length !== total) return
      const halfWide = wide / 2
      const halfTall = tall / 2
      const reach = Math.min(halfWide * 1.15, halfTall * 1.5)
      const least = compact ? 9 : 13
      const most = compact ? 25 : 40
      const push = all.map(() => ({ x: 0, y: 0 }))

      all.forEach((body, index) => {
        const ease = 1 - Math.exp(-seconds * 4)
        body.r += (least + (most - least) * force.size[index] - body.r) * ease
        body.shown += ((force.size[index] > 0.02 ? 1 : 0.22) - body.shown) * ease
        // The whole system turns slowly, on an oval that suits the screen.
        if (focus == null) {
          push[index].x += (-body.y / halfTall) * halfWide * SPIN
          push[index].y += (body.x / halfWide) * halfTall * SPIN
        }
        // Whoever is picked takes the middle, and the rest settle around them.
        const home = centre == null ? 0.25 : centre === index ? 3 : 0
        push[index].x -= body.x * home
        push[index].y -= body.y * home
      })

      pairs.forEach(({ from, to }) => {
        const a = all[from]
        const b = all[to]
        const pull = force.pull[from * total + to]
        const dx = b.x - a.x || 0.01
        const dy = b.y - a.y || 0.01
        const distance = Math.hypot(dx, dy)
        const wanted = a.r + b.r + 18 + (1 - pull) ** 1.4 * reach
        const strength =
          centre == null ? 0.25 + pull * 1.5 : centre === from || centre === to ? 2.6 : 0
        const force1 = ((distance - wanted) / distance) * strength
        if (from !== centre) {
          push[from].x += dx * force1
          push[from].y += dy * force1
        }
        if (to !== centre) {
          push[to].x -= dx * force1
          push[to].y -= dy * force1
        }
      })

      all.forEach((body, index) => {
        const side = Math.max(body.r, body.w / 2) + 6
        body.x = Math.max(
          side - halfWide,
          Math.min(halfWide - side, body.x + push[index].x * seconds)
        )
        body.y = Math.max(
          body.r + 6 - halfTall,
          Math.min(halfTall - body.r - body.h - 8, body.y + push[index].y * seconds)
        )
      })

      // Names and planets never sit on top of each other.
      for (let pass = 0; pass < 6; pass += 1) {
        pairs.forEach(({ from, to }) => {
          const a = all[from]
          const b = all[to]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const gapX = Math.max(a.r, a.w / 2) + Math.max(b.r, b.w / 2) + 6 - Math.abs(dx)
          const gapY = dy > 0 ? a.r + a.h + 8 + b.r - dy : b.r + b.h + 8 + a.r + dy
          if (gapX <= 0 || gapY <= 0) return
          if (gapX < gapY) {
            const shift = ((dx < 0 ? -1 : 1) * gapX) / 2
            a.x -= shift
            b.x += shift
          } else {
            const shift = ((dy < 0 ? -1 : 1) * gapY) / 2
            a.y -= shift
            b.y += shift
          }
        })
        all.forEach((body) => {
          const side = Math.max(body.r, body.w / 2) + 6
          body.x = Math.max(side - halfWide, Math.min(halfWide - side, body.x))
          body.y = Math.max(body.r + 6 - halfTall, Math.min(halfTall - body.r - body.h - 8, body.y))
        })
      }

      all.forEach((body, index) => {
        const node = nodeRefs.current[index]
        if (!node) return
        node.style.transform = `translate(${body.x.toFixed(2)}px, ${body.y.toFixed(2)}px)`
        node.style.setProperty('--r', `${body.r.toFixed(2)}px`)
        node.style.opacity = body.shown.toFixed(2)
        // The smaller the face, the bigger its eyes. The very smallest have none.
        node.style.setProperty(
          '--eye',
          body.r < 7 ? '0' : Math.min(1.4, Math.max(1, 1.55 - body.r / 40)).toFixed(2)
        )
        // Everyone looks at the person they talk to most.
        let friend = -1
        all.forEach((_, other) => {
          const pull = other === index ? 0 : force.pull[index * total + other]
          if (pull > (friend < 0 ? 0 : force.pull[index * total + friend])) friend = other
        })
        const avatar = node.querySelector<SVGElement>('.gcw-avatar')
        const goal =
          friend < 0
            ? { x: 0, y: 0 }
            : gaze(Number(avatar?.dataset.eyes ?? 0), all[friend].x - body.x, all[friend].y - body.y)
        const turn = 1 - Math.exp(-seconds * 7)
        body.gx += (goal.x - body.gx) * turn
        body.gy += (goal.y - body.gy) * turn
        node.style.setProperty('--gaze-x', `${body.gx.toFixed(2)}px`)
        node.style.setProperty('--gaze-y', `${body.gy.toFixed(2)}px`)
      })
      pairs.forEach(({ from, to }, index) => {
        const line = lineRefs.current[index]
        if (!line) return
        const a = all[from]
        const b = all[to]
        const pull = force.pull[from * total + to]
        const involved = focus == null || from === focus || to === focus
        const best =
          near &&
          ((near.first === from && near.second === to) ||
            (near.first === to && near.second === from))
        line.setAttribute('x1', a.x.toFixed(1))
        line.setAttribute('y1', a.y.toFixed(1))
        line.setAttribute('x2', b.x.toFixed(1))
        line.setAttribute('y2', b.y.toFixed(1))
        line.style.strokeWidth = String(0.6 + pull * (best ? 5 : 3.4))
        line.style.opacity = String(
          involved ? (best ? 0.95 : pull ** 2 * (focus == null ? 0.42 : 0.8)) : 0.03
        )
        line.classList.toggle('is-best', Boolean(best))
      })
    },
    [compact, pairs, total]
  )

  useFrames(onScreen && width > 0, move)
  useFrames(
    onScreen && playing && !whole,
    useCallback(
      (seconds) =>
        setAt((current) =>
          reducedMotion()
            ? months.length
            : Math.min(months.length, current + (seconds * speed) / SECONDS_PER_MONTH)
        ),
      [months.length, speed]
    )
  )

  return (
    <div className={`gcw-orbit ${chosen == null ? '' : 'has-focus'}`}>
      <div className="gcw-section-head">
        <h2>{section.title}</h2>
        <p className="gcw-body" aria-live={playing ? 'off' : 'polite'}>
          {closest ? (
            <>
              {chosen == null ? (
                <>
                  Closest: <strong>{people[closest.first]}</strong> and{' '}
                  <strong>{people[closest.second]}</strong>
                </>
              ) : (
                <>
                  <strong>{people[closest.first]}</strong> is closest to{' '}
                  <strong>{people[closest.second]}</strong>
                </>
              )}
              , in {closest.count.toLocaleString()}{' '}
              {closest.count === 1 ? 'conversation' : 'conversations'} together
            </>
          ) : chosen == null ? (
            'No conversations'
          ) : (
            <>
              <strong>{people[chosen]}</strong> wasn&apos;t in any conversations
            </>
          )}
        </p>
      </div>
      <div className="gcw-orbit-main">
        <div className="gcw-orbit-field" ref={fieldRef} onClick={() => setPinned(null)}>
          <svg
            width={width}
            height={height}
            viewBox={`${-width / 2} ${-height / 2} ${width || 1} ${height || 1}`}
            aria-hidden="true"
          >
            {pairs.map(({ from, to }, index) => (
              <line
                key={`${from}-${to}`}
                ref={(node) => {
                  lineRefs.current[index] = node
                }}
              />
            ))}
          </svg>
          {people.map((name, index) => (
            <button
              key={name}
              type="button"
              ref={(node) => {
                nodeRefs.current[index] = node
              }}
              className={`gcw-planet ${
                chosen == null
                  ? ''
                  : chosen === index
                    ? 'is-chosen'
                    : closest && (closest.first === index || closest.second === index)
                      ? 'is-near'
                      : 'is-far'
              }`}
              aria-pressed={pinned === index}
              onPointerEnter={(event) => event.pointerType === 'mouse' && setHovered(index)}
              onPointerLeave={() => setHovered(null)}
              onClick={(event) => {
                event.stopPropagation()
                setPinned((current) => (current === index ? null : index))
              }}
            >
              <Avatar look={lookOf(name)} />
              {chosen != null && chosen !== index && (
                <b>{shared[chosen * total + index].toLocaleString()}</b>
              )}
              <span>{name}</span>
            </button>
          ))}
        </div>
        <OrbitBoard orbit={orbit} at={at} chosen={chosen} compact={compact} />
      </div>
      <ul className="gcw-orbit-key">
        <li>
          <svg viewBox="0 0 44 20" aria-hidden="true">
            <path d="M13 10h18" />
            <path d="M9 3.5a6.5 6.5 0 1 1 0 13H2.5V10A6.5 6.5 0 0 1 9 3.5Z" />
            <path d="M35 3.5a6.5 6.5 0 1 1 0 13h-6.5V10A6.5 6.5 0 0 1 35 3.5Z" />
          </svg>
          Closer = in more conversations together
        </li>
        <li>
          <svg viewBox="0 0 44 20" aria-hidden="true">
            <path d="M9 6a4 4 0 1 1 0 8H5v-4a4 4 0 0 1 4-4Z" />
            <path d="M31 1a9 9 0 1 1 0 18h-9v-9a9 9 0 0 1 9-9Z" />
          </svg>
          Bigger = more messages
        </li>
        <li>Tap someone to see who they talk with</li>
      </ul>
      <Timeline
        state={whole ? 'ended' : playing ? 'playing' : 'paused'}
        onPlay={() => {
          if (whole) {
            setAt(0)
            setPlaying(true)
          } else setPlaying((current) => !current)
        }}
        value={at}
        max={months.length}
        step={0.02}
        label="Month"
        valueText={whole ? 'All time' : monthLabel(months[month].startMs)}
        output={whole ? 'All time' : monthLabel(months[month].startMs)}
        onSeek={(value) => {
          setPlaying(false)
          setAt(value)
        }}
        speed={speed}
        onSpeed={setSpeed}
      />
    </div>
  )
})

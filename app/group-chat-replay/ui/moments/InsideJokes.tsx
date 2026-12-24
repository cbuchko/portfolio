'use client'

import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { formatShortDate } from '../../stats/helpers'
import { InsideJoke, JokeStats } from '../../stats/types'
import { StorySection } from '../../story/slides'
import { MessageBubble } from '../MessageBubble'
import { INKS } from '../people'
import { beside, useRemote } from '../remote'
import { useThreadOpen } from '../threadFocusContext'
import { reducedMotion, useOnScreen, useSize } from './hooks'

const DAY_MS = 24 * 60 * 60 * 1000
const DRAW_MS = 8000

const monthYear = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })

const lifespan = (joke: InsideJoke) => {
  const days = Math.max(1, Math.round((joke.lastMs - joke.bornMs) / DAY_MS))
  if (days < 60) return `${days} days`
  const months = Math.round(days / 30.4)
  if (months < 24) return `${months} months`
  return `${(days / 365).toFixed(1).replace(/\.0$/, '')} years`
}

export const InsideJokes = memo(function InsideJokes({
  section,
  stats,
  photoUrls,
  photosExpected,
  compact,
}: {
  section: StorySection
  stats: JokeStats
  photoUrls: Record<string, string>
  photosExpected?: boolean
  compact?: boolean
}) {
  const { jokes, startMs, endMs } = stats
  const chartRef = useRef<HTMLDivElement>(null)
  const { width, height } = useSize(chartRef)
  const onScreen = useOnScreen(chartRef)
  const [drawn, setDrawn] = useState(false)
  const biggest = jokes.reduce(
    (best, joke, index) => (joke.count > jokes[best].count ? index : best),
    0
  )
  const [selected, setSelected] = useState(biggest)
  const joke = jokes[selected] ?? jokes[0]
  useRemote(section.id, {
    step: (direction) => {
      // The biggest one is up first, then the rest from the top.
      const order = [biggest, ...jokes.keys()].filter((item, at, all) => all.indexOf(item) === at)
      const next = beside(order, selected, direction)
      if (next === undefined) return false
      setSelected(next)
      return true
    },
  })

  useEffect(() => {
    if (!onScreen) return
    const timer = window.setTimeout(() => setDrawn(true), 60)
    return () => window.clearTimeout(timer)
  }, [onScreen])

  // The drawing-in waits while a thread is open.
  const threadOpen = useThreadOpen()
  useEffect(() => {
    if (!threadOpen) return
    const paused = (chartRef.current?.getAnimations({ subtree: true }) ?? []).filter(
      (animation) => animation.playState === 'running'
    )
    paused.forEach((animation) => animation.pause())
    return () => paused.forEach((animation) => animation.play())
  }, [threadOpen])

  const axis = compact ? 20 : 26
  const row = Math.max(0, (height - axis) / jokes.length)
  const labelRoom = compact ? 21 : 30
  const x = (ms: number) => 10 + ((ms - startMs) / (endMs - startMs)) * (width - 20)

  const years = useMemo(() => {
    const first = new Date(startMs).getFullYear()
    const last = new Date(endMs).getFullYear()
    return Array.from({ length: last - first + 1 }, (_, index) => ({
      year: first + index,
      ms: Math.max(startMs, new Date(first + index, 0, 1).getTime()),
    }))
  }, [startMs, endMs])

  const ridges = useMemo(() => {
    if (!width || !row) return []
    const span = endMs - startMs
    const spread = span / 62
    const steps = Math.min(220, Math.round(width / 4))
    const curves = jokes.map((item) =>
      Array.from({ length: steps + 1 }, (_, step) => {
        const ms = startMs + (step / steps) * span
        return item.times.reduce((sum, time) => sum + Math.exp(-(((time - ms) / spread) ** 2)), 0)
      })
    )
    // Each joke is measured against its own best month, or the small ones would be flat.
    return curves.map((curve, index) => {
      const top = Math.max(...curve)
      const base = (index + 1) * row
      const tall = Math.max(8, row - labelRoom - 4)
      const points = curve.map((value, step) => {
        const px = 10 + (step / steps) * (width - 20)
        return `${px.toFixed(1)} ${(base - (value / top) * tall).toFixed(1)}`
      })
      return {
        line: `M${points.join('L')}`,
        area: `M10 ${base}L${points.join('L')}L${width - 10} ${base}Z`,
        base,
      }
    })
  }, [jokes, width, row, startMs, endMs, labelRoom])

  return (
    <div className="gcw-jokes">
      <div className="gcw-section-head">
        <h2>{section.title}</h2>
        <p className="gcw-body">{section.body}</p>
      </div>
      <div className="gcw-jokes-body">
        <div
          className={`gcw-jokes-chart ${drawn ? 'is-drawn' : ''}`}
          ref={chartRef}
          style={{ ['--draw' as string]: `${reducedMotion() ? 0 : DRAW_MS}ms` }}
        >
          {width > 0 && (
            <>
              <svg width={width} height={height} aria-hidden="true">
                {years.map(({ year, ms }) => (
                  <g key={year}>
                    <line
                      x1={x(ms)}
                      x2={x(ms)}
                      y1={0}
                      y2={height - axis}
                      className="gcw-jokes-year"
                    />
                    <text x={x(ms) + 5} y={height - 6}>
                      {year}
                    </text>
                  </g>
                ))}
                {ridges.map((ridge, index) => (
                  <g
                    key={jokes[index].phrase}
                    className={`gcw-ridge ${selected === index ? 'is-on' : ''}`}
                    style={{ color: INKS[index % INKS.length] }}
                  >
                    <path d={ridge.area} className="gcw-ridge-area" />
                    <path d={ridge.line} className="gcw-ridge-line" />
                    <line
                      x1={x(jokes[index].bornMs)}
                      x2={x(jokes[index].lastMs)}
                      y1={ridge.base}
                      y2={ridge.base}
                      className="gcw-ridge-life"
                    />
                    <circle cx={x(jokes[index].bornMs)} cy={ridge.base} r={4} />
                    {jokes[index].alive ? (
                      <circle
                        cx={x(jokes[index].lastMs)}
                        cy={ridge.base}
                        r={4}
                        className="gcw-ridge-alive"
                      />
                    ) : (
                      <path
                        d={`M${x(jokes[index].lastMs) - 4} ${ridge.base - 4}l8 8m0 -8l-8 8`}
                        className="gcw-ridge-end"
                      />
                    )}
                  </g>
                ))}
              </svg>
              {jokes.map((item, index) => {
                const born = x(item.bornMs)
                const right = born > width * 0.55
                return (
                  <button
                    key={item.phrase}
                    type="button"
                    className={`gcw-joke ${selected === index ? 'is-on' : ''} ${right ? 'is-right' : ''}`}
                    aria-pressed={selected === index}
                    onClick={() => setSelected(index)}
                    style={{
                      top: index * row,
                      height: row,
                      color: INKS[index % INKS.length],
                      ['--from' as string]: `${right ? width - x(item.lastMs) - 4 : Math.max(0, born - 6)}px`,
                      ['--born' as string]: (item.bornMs - startMs) / (endMs - startMs),
                    }}
                  >
                    <span>
                      {item.phrase}
                      <small>
                        {monthYear(item.bornMs)} – {item.alive ? 'now' : monthYear(item.lastMs)}
                      </small>
                    </span>
                  </button>
                )
              })}
            </>
          )}
        </div>

        <aside
          className="gcw-joke-story"
          key={joke.phrase}
          style={{ color: INKS[selected % INKS.length] }}
        >
          <h3>{joke.phrase}</h3>
          <p className="gcw-body">
            {joke.count.toLocaleString()} times ·{' '}
            {joke.alive ? `${lifespan(joke)} and counting` : `lived ${lifespan(joke)}`}
          </p>
          <div>
            <p>First said {formatShortDate(joke.bornMs)}</p>
            <MessageBubble
              message={joke.first}
              photoUrls={photoUrls}
              photosExpected={photosExpected}
              compact={compact}
            />
          </div>
          <div>
            <p>
              {joke.alive ? 'Latest' : 'Last said'} {formatShortDate(joke.lastMs)}
            </p>
            <MessageBubble
              message={joke.last}
              photoUrls={photoUrls}
              photosExpected={photosExpected}
              compact={compact}
            />
          </div>
        </aside>
      </div>
    </div>
  )
})

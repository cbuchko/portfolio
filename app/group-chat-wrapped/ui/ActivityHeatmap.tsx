'use client'

import { useState } from 'react'
import { DayActivity } from '../stats/types'

const weekday = (isoDate: string) => {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day).getDay()
}

const levelFor = (count: number, max: number) => {
  if (count <= 0) return 0
  const ratio = count / max
  if (ratio > 0.88) return 6
  if (ratio > 0.7) return 5
  if (ratio > 0.52) return 4
  if (ratio > 0.34) return 3
  if (ratio > 0.18) return 2
  return 1
}

const formatDayLabel = (isoDate: string) => {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function ActivityHeatmap({ days }: { days: DayActivity[] }) {
  const [active, setActive] = useState<DayActivity | null>(null)
  if (!days.length) return null
  const years = [...new Set(days.map((day) => day.isoDate.slice(0, 4)))]
  const peak = days.reduce((best, day) => (day.count > best.count ? day : best), days[0])
  const quiet = days.filter((day) => day.count === 0).length

  return (
    <div className="gcw-heatmap">
      {years.map((year) => {
        const yearDays = days.filter((day) => day.isoDate.startsWith(year))
        const yearMax = Math.max(...yearDays.map((day) => day.count), 1)
        const pad = weekday(yearDays[0].isoDate)
        const cells = [
          ...Array.from({ length: pad }, (_, index) => ({
            isoDate: `pad-${year}-${index}`,
            count: -1,
            samples: [],
          })),
          ...yearDays,
        ]
        return (
          <div key={year} className="gcw-heatmap-year">
            <p className="gcw-heatmap-label">{year}</p>
            <div className="gcw-heatmap-grid" role="grid" aria-label={`${year} message activity`}>
              {cells.map((cell) =>
                cell.count < 0 ? (
                  <span key={cell.isoDate} className="gcw-heatmap-cell is-pad" />
                ) : (
                  <button
                    key={cell.isoDate}
                    type="button"
                    className={`gcw-heatmap-cell is-${levelFor(cell.count, yearMax)} ${
                      active?.isoDate === cell.isoDate ? 'is-active' : ''
                    }`}
                    aria-label={`${formatDayLabel(cell.isoDate)}, ${cell.count.toLocaleString()} messages`}
                    onMouseEnter={() => setActive(cell)}
                    onFocus={() => setActive(cell)}
                    onClick={() => setActive(cell)}
                  />
                )
              )}
            </div>
          </div>
        )
      })}
      <div className="gcw-heatmap-legend">
        <span>Valley · quiet days</span>
        {[0, 1, 2, 3, 4, 5, 6].map((level) => (
          <span key={level} className={`gcw-heatmap-cell is-${level}`} />
        ))}
        <span>Peak · busiest days</span>
      </div>
      <p className="gcw-heatmap-copy">
        Dark teal squares are valleys with little or no chat. Gold and pink squares are peaks.
        {peak ? ` The hottest day was ${formatDayLabel(peak.isoDate)} with ${peak.count.toLocaleString()} messages.` : ''}
        {quiet ? ` ${quiet.toLocaleString()} days were completely quiet.` : ''} Hover or tap a square to read that day’s messages.
      </p>
      <div className="gcw-heatmap-hover" aria-live="polite">
        {active ? (
          <>
            <p className="gcw-heatmap-hover-title">
              {formatDayLabel(active.isoDate)} · {active.count.toLocaleString()}{' '}
              {active.count === 1 ? 'message' : 'messages'}
            </p>
            {active.samples?.length ? (
              <ul>
                {active.samples.map((sample) => (
                  <li key={sample.id}>
                    <strong>{sample.sender}</strong>
                    <span>{sample.text || (sample.hasPhoto ? 'a photo' : 'a message')}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="gcw-note">
                {active.count ? 'No sample messages were kept for this day.' : 'The chat was quiet this day.'}
              </p>
            )}
          </>
        ) : (
          <p className="gcw-note">Hover or tap a square to see that day’s messages.</p>
        )}
      </div>
    </div>
  )
}

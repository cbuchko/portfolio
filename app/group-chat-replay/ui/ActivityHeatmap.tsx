'use client'

import { useRef, useState } from 'react'
import { DayActivity } from '../stats/types'
import { boxOf } from './bigScreen'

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

type Tip = {
  isoDate: string
  count: number
  x: number
  y: number
}

// Past this many, each year goes next to its days to save height.
const MANY_YEARS = 8

export function ActivityHeatmap({ days }: { days: DayActivity[]; compact?: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState<(Tip & { side: 'above' | 'below' }) | null>(null)
  if (!days.length) return null
  const years = [...new Set(days.map((day) => day.isoDate.slice(0, 4)))]

  const showTip = (cell: DayActivity, node: HTMLElement) => {
    const host = hostRef.current
    if (!host) return
    const hostBox = boxOf(host)
    const box = boxOf(node)
    const above = box.top - hostBox.top > 56
    setTip({
      isoDate: cell.isoDate,
      count: cell.count,
      x: Math.min(hostBox.width - 72, Math.max(72, box.left - hostBox.left + box.width / 2)),
      y: above ? box.top - hostBox.top : box.bottom - hostBox.top,
      side: above ? 'above' : 'below',
    })
  }

  return (
    <div className={`gcw-heatmap ${years.length > MANY_YEARS ? 'is-many' : ''}`} ref={hostRef} style={{ ['--years' as string]: years.length, ['--half' as string]: Math.ceil(years.length / 2) }} onMouseLeave={() => setTip(null)}>
      {years.map((year) => {
        const yearDays = days.filter((day) => day.isoDate.startsWith(year))
        const yearMax = Math.max(...yearDays.map((day) => day.count), 1)
        const pad = weekday(yearDays[0].isoDate)
        const cells = [
          ...Array.from({ length: pad }, (_, index) => ({
            isoDate: `pad-${year}-${index}`,
            count: -1,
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
                      tip?.isoDate === cell.isoDate ? 'is-active' : ''
                    }`}
                    aria-label={`${formatDayLabel(cell.isoDate)}, ${cell.count.toLocaleString()} ${
                      cell.count === 1 ? 'message' : 'messages'
                    }`}
                    onMouseEnter={(event) => showTip(cell, event.currentTarget)}
                    onFocus={(event) => showTip(cell, event.currentTarget)}
                    onClick={(event) => showTip(cell, event.currentTarget)}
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
      {tip && (
        <div
          className={`gcw-heatmap-tip is-${tip.side}`}
          role="tooltip"
          style={{ left: tip.x, top: tip.y }}
        >
          <strong>
            {tip.count.toLocaleString()} {tip.count === 1 ? 'message' : 'messages'}
          </strong>
          <span>{formatDayLabel(tip.isoDate)}</span>
        </div>
      )}
    </div>
  )
}

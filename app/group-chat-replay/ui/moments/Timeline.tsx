import { CSSProperties, ReactNode, useRef } from 'react'
import { useRemote } from '../remote'
import { PlayButton, SpeedButton } from './PlayButton'

// The one set of controls for every slide that plays through time.
export function Timeline({
  state,
  onPlay,
  value,
  max,
  step,
  label,
  valueText,
  onSeek,
  speed,
  onSpeed,
  marks,
  output,
}: {
  state: 'playing' | 'paused' | 'ended'
  onPlay: () => void
  value: number
  max: number
  step: number
  label: string
  valueText: string
  onSeek: (value: number) => void
  speed: number
  onSpeed: (speed: number) => void
  marks?: ReactNode
  output?: string
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  useRemote(hostRef, {
    play: () => {
      onPlay()
      return true
    },
  })
  return (
    <div className="gcw-timeline" ref={hostRef}>
      <PlayButton state={state} onClick={onPlay} />
      <div
        className="gcw-track"
        style={
          { ['--done' as string]: max ? Math.max(0, Math.min(1, value / max)) : 0 } as CSSProperties
        }
      >
        {marks}
        <input
          type="range"
          min={0}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          aria-valuetext={valueText}
          onChange={(event) => onSeek(Number(event.target.value))}
        />
      </div>
      {output && <output>{output}</output>}
      <SpeedButton speed={speed} onChange={onSpeed} />
    </div>
  )
}

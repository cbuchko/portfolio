type PlayButtonProps = { state: 'playing' | 'paused' | 'ended'; onClick: () => void }

const LABEL = { playing: 'Pause', paused: 'Play', ended: 'Play again' }

export function PlayButton({ state, onClick }: PlayButtonProps) {
  return (
    <button type="button" className="gcw-play" aria-label={LABEL[state]} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {state === 'playing' ? (
          <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />
        ) : state === 'paused' ? (
          <path d="M8 4.8v14.4L19.4 12z" />
        ) : (
          <path d="M12 5a7 7 0 1 0 6.7 9h-2.4A4.7 4.7 0 1 1 12 7.3c1.2 0 2.3.5 3.1 1.2L12.6 11H19V4.6l-2.2 2.2A7 7 0 0 0 12 5z" />
        )}
      </svg>
    </button>
  )
}

export function SpeedButton({
  speed,
  onChange,
}: {
  speed: number
  onChange: (speed: number) => void
}) {
  return (
    <button
      type="button"
      className="gcw-speed"
      aria-label={`Speed ${speed}×`}
      onClick={() => onChange(speed === 1 ? 2 : 1)}
    >
      {speed}×
    </button>
  )
}

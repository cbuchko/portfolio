import { CSSProperties, forwardRef } from 'react'
import { EYES, Eye, HEAD, Look, useLook } from './people'
import { FlatStar } from './stars/StarShape'

const INK = '#0b0b0d'

const EyeShape = ({ eye: [x, y, width, height, turn] }: { eye: Eye }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn === 'lid' ? 0 : turn})`}>
    <g
      className="gcw-eye"
      style={{ '--shut': Math.min(1, 2 / height).toFixed(2) } as CSSProperties}
    >
      {turn === 'lid' ? (
        <path
          d={`M${-width / 2} ${-height / 2}h${width}v.4a${width / 2} ${width / 2} 0 0 1 ${-width} 0Z`}
        />
      ) : (
        <rect
          x={-width / 2}
          y={-height / 2}
          width={width}
          height={height}
          rx={Math.min(width, height) / 2}
        />
      )}
    </g>
  </g>
)

// A face is a message bubble with two eyes. Nothing else. It is 40 wide, for use inside a drawing.
export const Face = ({ look }: { look: Look }) => (
  <g className="gcw-avatar-head">
    <path d={HEAD} fill={look.color} />
    <g className="gcw-avatar-eyes" fill={INK}>
      {EYES[look.eyes].map((eye, index) => (
        <EyeShape key={index} eye={eye} />
      ))}
    </g>
  </g>
)

// Small ones get bigger eyes, so they still read.
export function Avatar({
  look,
  size,
  mood,
}: {
  look: Look
  size?: 'small' | 'tiny'
  mood?: 'talking' | 'asleep' | 'winner'
}) {
  return (
    <svg
      className={`gcw-avatar ${size ? `is-${size}` : ''} ${mood ? `is-${mood}` : ''}`}
      viewBox="0 0 40 40"
      data-eyes={look.eyes}
      aria-hidden="true"
    >
      <Face look={look} />
    </svg>
  )
}

// Someone standing on a slide, with their name underneath.
export const Person = forwardRef<
  HTMLDivElement,
  { name: string; mood?: 'talking' | 'asleep' | 'winner' | 'lit'; starred?: boolean; unnamed?: boolean }
>(function Person({ name, mood, starred, unnamed }, ref) {
  const look = useLook()(name)
  return (
    <div
      ref={ref}
      className={`gcw-person ${mood ? `is-${mood}` : ''}`}
      style={{ '--person': look.color } as CSSProperties}
    >
      <div className="gcw-person-figure">
        {starred && <FlatStar className="gcw-person-star" />}
        <Avatar look={look} mood={mood === 'lit' ? undefined : mood} />
      </div>
      {!unnamed && <span className="gcw-person-name">{name}</span>}
    </div>
  )
})

const CENTER = 100
const point = (radius: number, step: number) => {
  const angle = (step * Math.PI) / 5 - Math.PI / 2
  return [CENTER + Math.cos(angle) * radius, CENTER + Math.sin(angle) * radius].map((n) => Number(n.toFixed(2)))
}
const CORNERS = Array.from({ length: 10 }, (_, step) => point(step % 2 ? 46 : 94, step))
const OUTLINE = CORNERS.map((corner) => corner.join(',')).join(' ')
// Light comes from the top left, so each cut face gets its own gold.
const FACES = ['#ffe680', '#f7a90a', '#ffcf3a', '#e08a00', '#f9b418', '#d97f00', '#ffc42b', '#ffe06a', '#ffd84d', '#fff2b3']

// The star is 200 wide, for use inside a drawing.
export const StarArt = () => (
  <>
    <polygon points={OUTLINE} fill="#c97a00" stroke="#c97a00" strokeWidth="12" strokeLinejoin="round" />
    {CORNERS.map((corner, index) => (
      <polygon
        key={index}
        points={`${CENTER},${CENTER} ${corner.join(',')} ${CORNERS[(index + 1) % 10].join(',')}`}
        fill={FACES[index]}
        stroke={FACES[index]}
        strokeWidth="0.8"
      />
    ))}
  </>
)

export const FlatStar = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 200 200" aria-hidden="true">
    <StarArt />
  </svg>
)

const LAYERS = [-10, -6, -2, 2, 6]

// A solid star: stacked slices give it a real edge when it turns.
export const SolidStar = ({ emblem }: { emblem: string }) => (
  <div className="gcw-bonus-solid" aria-hidden="true">
    {LAYERS.map((depth) => (
      <svg key={depth} viewBox="0 0 200 200" style={{ transform: `translateZ(${depth}px)` }}>
        <polygon points={OUTLINE} fill="#b96c00" stroke="#b96c00" strokeWidth="12" strokeLinejoin="round" />
      </svg>
    ))}
    <div className="gcw-bonus-face is-back">
      <FlatStar />
    </div>
    <div className="gcw-bonus-face">
      <FlatStar />
      <span>{emblem}</span>
    </div>
  </div>
)

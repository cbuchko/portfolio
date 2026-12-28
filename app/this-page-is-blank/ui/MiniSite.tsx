import type { ReactNode } from 'react'
import { combined, website, type Motif, type Website } from '../game/websites'

/**
 * Somebody else's website, from far enough away to see all of it. They're made with about as much
 * care as his was to begin with, and somebody loves every one of them.
 */

const MOTIFS: Record<Motif, (ink: string, pop: string) => ReactNode> = {
  duck: (ink, pop) => (
    <>
      <path
        d="M8 27c2-8 12-9 16-6 2-4 0-7 1-11 1-5 11-5 11 2 0 4-3 6-3 11 0 9-6 13-13 13S7 34 8 27z"
        fill={pop}
      />
      <path d="M36 11l7 2-7 3z" fill="#e0702a" />
      <circle cx="31" cy="10" r="1.500" fill={ink} />
      <path d="M4 38h40" stroke={ink} strokeWidth="1.600" strokeDasharray="7 3" />
    </>
  ),
  cloud: (ink, pop) => (
    <>
      <path
        d="M12 32c-8 0-8-11 0-11 0-10 14-12 17-4 8-3 13 4 9 8 5 2 3 7-1 7z"
        fill={pop}
        stroke={ink}
        strokeWidth="1.500"
      />
    </>
  ),
  door: (ink, pop) => (
    <>
      <path d="M13 39V11c0-9 22-9 22 0v28z" fill={pop} stroke={ink} strokeWidth="1.800" />
      <path
        d="M17 24h14v11H17zM17 13c1-4 13-4 14 0v7H17z"
        fill="none"
        stroke={ink}
        strokeWidth="1.200"
      />
      <circle cx="32" cy="25" r="1.500" fill={ink} />
    </>
  ),
  cat: (ink, pop) => (
    <>
      <path d="M12 38V13l6 5h12l6-5v25z" fill={pop} />
      <circle cx="19" cy="25" r="2" fill="#fff" />
      <circle cx="29" cy="25" r="2" fill="#fff" />
      <path d="M22 30h4l-2 2zM8 29l7 1M40 29l-7 1" fill={ink} stroke={ink} strokeWidth="1.200" />
    </>
  ),
  sun: (ink, pop) => (
    <>
      <circle cx="24" cy="22" r="9" fill="#ffb52e" />
      <path
        d="M24 5v5M24 34v5M7 22h5M36 22h5M12 10l3.500 3.500M36 10l-3.500 3.500M12 34l3.500-3.500M36 34l-3.500-3.500"
        stroke={pop}
        strokeWidth="2.400"
        strokeLinecap="round"
      />
      <path d="M20 23c1 4 7 4 8 0" fill="none" stroke={ink} strokeWidth="1.400" />
    </>
  ),
  boat: (ink, pop) => (
    <>
      <path d="M7 28h34l-6 9H13z" fill={pop} />
      <path d="M23 5v21M23 6l13 17H23z" fill="#fff" stroke={ink} strokeWidth="1.600" />
      <path
        d="M3 39c4-3 6 2 10 0s6-2 10 0 6 2 10 0 7-2 11 0"
        fill="none"
        stroke={ink}
        strokeWidth="1.500"
      />
    </>
  ),
  hat: (ink, pop) => (
    <>
      <path d="M14 29c0-22 20-22 20 0z" fill={pop} />
      <path d="M13 24h22v5H13z" fill={ink} />
      <ellipse cx="24" cy="31" rx="20" ry="4.500" fill={pop} />
    </>
  ),
  jumper: (ink, pop) => (
    <>
      <path d="M17 7c3 4 11 4 14 0l11 9-6 8-3-3v18H15V21l-3 3-6-8z" fill={pop} />
      <path
        d="M15 27l3-3 3 3 3-3 3 3 3-3 3 3M15 32h18"
        fill="none"
        stroke={ink}
        strokeWidth="1.500"
      />
    </>
  ),
  spoon: (ink, pop) => (
    <>
      <ellipse
        cx="16"
        cy="14"
        rx="7"
        ry="9"
        transform="rotate(-38 16 14)"
        fill={pop}
        stroke={ink}
        strokeWidth="1.400"
      />
      <path d="M20 20l17 17" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <path d="M20 20l17 17" stroke={pop} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  bus: (ink, pop) => (
    <>
      <rect x="6" y="9" width="36" height="24" rx="3" fill={pop} />
      <path d="M9 13h7v7H9zM18 13h7v7h-7zM27 13h7v7h-7zM36 13h4v14h-4z" fill="#fff" />
      <circle cx="15" cy="34" r="4" fill={ink} />
      <circle cx="33" cy="34" r="4" fill={ink} />
    </>
  ),
  plate: (ink, pop) => (
    <>
      <circle cx="24" cy="23" r="14" fill="#fff" stroke={ink} strokeWidth="1.500" />
      <path d="M17 24c0-7 8-7 8-1 5-1 7 6 1 7s-9-1-9-6z" fill={pop} />
      <circle cx="30" cy="18" r="2" fill="#7aa845" />
      <circle cx="26" cy="15" r="2" fill="#7aa845" />
      <path d="M5 10v26M43 10v26" stroke={ink} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  leaf: (ink, pop) => (
    <>
      <path d="M24 24C9 23 9 9 9 9s15 0 15 15zM24 20C39 19 39 6 39 6S24 6 24 20z" fill="#7aa845" />
      <path d="M24 34V17" stroke={ink} strokeWidth="1.800" />
      <path d="M14 29h20l-3 10H17z" fill={pop} />
    </>
  ),
  moon: (ink, pop) => (
    <>
      <circle cx="24" cy="22" r="14" fill={pop} />
      <g fill={ink} opacity="0.180">
        <circle cx="19" cy="17" r="4" />
        <circle cx="29" cy="25" r="5" />
        <circle cx="18" cy="28" r="2.200" />
      </g>
      <g fill={ink}>
        <circle cx="5" cy="9" r="1" />
        <circle cx="43" cy="12" r="1.300" />
        <circle cx="41" cy="36" r="1" />
      </g>
    </>
  ),
  ring: (ink, pop) => (
    <>
      <circle cx="18" cy="26" r="10" fill="none" stroke={pop} strokeWidth="4" />
      <circle cx="30" cy="26" r="10" fill="none" stroke={pop} strokeWidth="4" />
      <path d="M13 11l5-6 5 6-5 5z" fill="#cfeaf5" stroke={ink} strokeWidth="1.300" />
    </>
  ),
  paper: (ink, pop) => (
    <>
      <path d="M8 6h28v32H8zM36 14h6v20q0 4-4 4h-2z" fill="#fff" stroke={ink} strokeWidth="1.600" />
      <path d="M12 11h20v5H12z" fill={pop} />
      <path d="M12 21h9v10h-9zM24 21h8M24 25h8M24 29h8M12 34h20" fill={ink} stroke={ink} />
    </>
  ),
  globe: (ink, pop) => (
    <>
      <circle cx="24" cy="22" r="15" fill={pop} />
      <path
        d="M9 22h30M24 7v30M24 7c-10 9-10 21 0 30M24 7c10 9 10 21 0 30M11 14h26M11 30h26"
        fill="none"
        stroke="#fff"
        strokeWidth="1.300"
      />
      <circle cx="24" cy="22" r="15" fill="none" stroke={ink} strokeWidth="1.800" />
    </>
  ),
  sofa: (ink, pop) => (
    <>
      <path d="M9 11h30q3 0 3 4v14H6V15q0-4 3-4z" fill={pop} />
      <path
        d="M3 21q0-4 4-4t4 4v5h26v-5q0-4 4-4t4 4v13H3z"
        fill={pop}
        stroke={ink}
        strokeWidth="1.500"
      />
      <path d="M8 34v4M40 34v4M24 12v14" stroke={ink} strokeWidth="1.800" />
    </>
  ),
  parcel: (ink, pop) => (
    <>
      <path d="M8 14l16-7 16 7v19l-16 7-16-7z" fill={pop} />
      <path d="M8 14l16 7 16-7M24 21v19" fill="none" stroke={ink} strokeWidth="1.600" />
      <path d="M15 11l16 7v6" fill="none" stroke="#fff" strokeWidth="3" />
    </>
  ),
  hall: (ink, pop) => (
    <>
      <path d="M5 16L24 5l19 11z" fill={pop} stroke={ink} strokeWidth="1.500" />
      <path
        d="M9 18h5v15H9zM18 18h5v15h-5zM26 18h5v15h-5zM35 18h5v15h-5z"
        fill="#fff"
        stroke={ink}
      />
      <path d="M5 34h38v4H5z" fill={ink} />
    </>
  ),
  pot: (ink, pop) => (
    <>
      <path d="M12 16h22q4 9-2 19H14q-6-10-2-19z" fill={pop} />
      <path
        d="M34 20q8-2 8 5t-10 7M12 22q-7-1-9-8"
        fill="none"
        stroke={pop}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M15 16q8-7 16 0z" fill={ink} />
      <circle cx="23" cy="10" r="2.200" fill={ink} />
    </>
  ),
}

/** His face, as a sticker. It goes on everything he owns. */
const Sticker = ({
  size,
  x,
  y,
  turn = 0,
}: {
  size: number
  x: number
  y: number
  turn?: number
}) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size / 40})`}>
    <circle r="21" fill="#fff" />
    <path d="M-15-6l-1-11 10 5zM15-6l1-11-10 5z" fill="#4a414b" />
    <ellipse rx="16" ry="14" fill="#a39a9c" />
    <path d="M-16 2c4-8 11-7 16-3 5-4 12-5 16 3-4 6-12 6-16 2-4 4-12 4-16-2z" fill="#4a414b" />
    <ellipse cy="8" rx="6.500" ry="5" fill="#f6eee3" />
    <ellipse cy="5.500" rx="2.600" ry="1.900" fill="#241b26" />
    <circle cx="-7" cy="1" r="2.300" fill="#fff" />
    <circle cx="7" cy="1" r="2.300" fill="#fff" />
    <circle cx="-6.500" cy="1.300" r="1.200" fill="#241b26" />
    <circle cx="7.500" cy="1.300" r="1.200" fill="#241b26" />
  </g>
)

/** Two of them, taped together down the middle, with the one name across the both of them. */
export const Mashed = ({ a, b }: { a: number; b: number }) => {
  const name = combined(a, b)
  return (
    <span className="mashed" aria-hidden>
      <MiniSite site={a - (a % 3)} of={{ ...website(a), name }} />
      <MiniSite site={b - (b % 3)} of={{ ...website(b), name }} />
      <i />
    </span>
  )
}

export const MiniSite = ({
  site,
  of = website(site),
  state,
}: {
  site: number
  of?: Website
  /** Whether it's ours yet, and if it is, whether there's anything left of it. */
  state?: 'kept' | 'shut'
}) => {
  const [page, ink, pop] = of.colours
  const size = Math.min(11, 150 / of.name.length)
  // No two of them have put things in the same place.
  const left = site % 3 === 1
  return (
    <svg className="mini-site" viewBox="0 0 120 80" data-state={state} aria-hidden>
      <g className="mini-site-page">
        <rect width="120" height="80" fill={page} />
        {site % 3 === 2 && <rect width="120" height="20" fill={ink} />}
        <text
          x={left ? 8 : 60}
          y="14"
          textAnchor={left ? 'start' : 'middle'}
          fontSize={size}
          fontWeight="700"
          fontFamily={site % 2 ? 'Georgia, serif' : 'Verdana, sans-serif'}
          fill={site % 3 === 2 ? page : ink}
        >
          {of.name}
        </text>
        <g transform={left ? 'translate(4 22) scale(1.050)' : 'translate(36 21)'}>
          {MOTIFS[of.motif](ink, pop === '#ffffff' && of.motif !== 'cloud' ? ink : pop)}
        </g>
        <g fill={ink} opacity="0.500">
          {left
            ? [28, 35, 42, 49].map((y) => (
                <rect key={y} x="60" y={y} width={y % 2 ? 46 : 38} height="2.600" />
              ))
            : [66, 72].map((y) => (
                <rect key={y} x={y % 4 ? 26 : 34} y={y} width={y % 4 ? 68 : 52} height="2.600" />
              ))}
        </g>
      </g>
      {state === 'kept' && <Sticker size={22} x={106} y={67} turn={12} />}
      {state === 'shut' && (
        <>
          <rect width="120" height="80" fill="#0c0a0a" opacity="0.720" />
          <Sticker size={38} x={60} y={33} turn={-5} />
          <text
            x="60"
            y="69"
            textAnchor="middle"
            fontSize="7.200"
            fontWeight="700"
            fill="#fff"
            fontFamily="Verdana, sans-serif"
          >
            We’ve moved to Rummage
          </text>
        </>
      )}
    </svg>
  )
}

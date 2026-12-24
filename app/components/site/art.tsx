import styles from './art.module.css'

// Everything here is flat shapes that stand on the bottom edge of a panel, like the crowd does.
const STANDING = { preserveAspectRatio: 'xMidYMax meet', 'aria-hidden': true } as const

const Torch = ({ x, top, out }: { x: number; top: number; out?: boolean }) => (
  <g transform={`translate(${x} ${top})`}>
    <path d="M-9 60H9V500H-9Z" fill="#e3b07a" />
    <path d="M-12 118H12V126H-12ZM-12 214H12V222H-12Z" fill="#b87f49" />
    <path d="M-24 40H24L15 88H-15Z" fill="#5a2c22" />
    {out ? (
      <path
        d="M0 28C-16 10 14-2 0-20S10-46 2-60"
        fill="none"
        stroke="#d9b3d5"
        strokeWidth="9"
        strokeLinecap="round"
      />
    ) : (
      <g>
        <path
          d="M4-62C8-36 34-24 34 10C34 32 18 44 0 44S-34 32-34 10C-34-8-22-16-18-34C-12-28-8-24-7-18C2-28 6-44 4-62Z"
          fill="#ff8126"
        />
        <path
          d="M1-10C4 2 17 8 17 23C17 36 9 44 0 44S-17 36-17 23C-17 8-3 4 1-10Z"
          fill="#ffd54d"
        />
      </g>
    )}
  </g>
)

const BARS = ['#fff', '#ffd84d', '#6cc4ff', '#5fd07f', '#ff4fa3', '#ff6f61', '#8b6cff']

const Television = ({ x, top }: { x: number; top: number }) => (
  <g transform={`translate(${x} ${top})`}>
    <path d="M0 74L-62 4M0 74L62 4" stroke="#2b1029" strokeWidth="9" strokeLinecap="round" />
    <rect x="-170" y="66" width="340" height="230" rx="34" fill="#2b1029" />
    <path d="M-110 290H-78L-92 340H-124ZM110 290H78L92 340H124Z" fill="#2b1029" />
    <clipPath id="screen">
      <rect x="-144" y="92" width="226" height="178" rx="20" />
    </clipPath>
    <g clipPath="url(#screen)">
      {BARS.map((color, index) => (
        <rect key={color} x={-144 + index * 32.4} y="92" width="33" height="178" fill={color} />
      ))}
    </g>
    <circle cx="126" cy="126" r="20" fill="#e3b07a" />
    <circle cx="126" cy="178" r="20" fill="#e3b07a" />
    <path d="M108 226H144M108 244H144" stroke="#e3b07a" strokeWidth="7" strokeLinecap="round" />
  </g>
)

/** The blog: tiki torches for Survivor, a television for everything else. */
export const BlogArt = ({ about }: { about: 'survivor' | 'tv' }) => (
  <svg
    className={styles.art}
    viewBox={about === 'survivor' ? '40 0 680 236' : '0 0 760 320'}
    {...STANDING}
  >
    {about === 'survivor' ? (
      <>
        <Torch x={80} top={150} />
        <Torch x={200} top={96} />
        <Torch x={320} top={132} />
        <Torch x={440} top={70} />
        <Torch x={560} top={120} out />
        <Torch x={680} top={160} />
      </>
    ) : (
      <Television x={380} top={2} />
    )}
  </svg>
)

/** The same two, small enough to sit beside a title in a list. */
export const PostIcon = ({ category }: { category: string }) => (
  <svg className={styles.icon} viewBox="0 0 48 48" aria-hidden="true">
    <rect width="48" height="48" rx="12" fill="#9b5094" />
    {category === 'survivor' ? (
      <>
        <path d="M22 30H26V48H22Z" fill="#e3b07a" />
        <path d="M17 26H31L28 35H20Z" fill="#3a1836" />
        <path
          d="M25 6C26 13 33 15 33 21C33 25 29 27 24 27S15 25 15 21C15 17 18 15 19 12C21 13 22 14 22 15C24 13 25 10 25 6Z"
          fill="#ffb03b"
        />
      </>
    ) : (
      <>
        <path d="M24 17L17 9M24 17L31 9" stroke="#3a1836" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="9" y="16" width="30" height="22" rx="5" fill="#3a1836" />
        <rect x="13" y="20" width="16" height="14" rx="2.5" fill="#6cc4ff" />
        <circle cx="34" cy="24" r="2" fill="#e3b07a" />
        <circle cx="34" cy="30" r="2" fill="#e3b07a" />
      </>
    )}
  </svg>
)

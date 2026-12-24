import { Face } from './Avatar'
import { Mascot } from './Mascot'
import { defaultLooks } from './people'
import { StarArt } from './stars/StarShape'

/*
 * One screen: what this is, the button, and a few small pictures of what a recap looks like. They
 * are drawn like the real slides, with faces and numbers only. Made-up messages would be somebody
 * else's jokes.
 */

const FACES = Object.values(defaultLooks(Array.from({ length: 8 }, (_, index) => String(index))))
const WIDTH = 240
const HEIGHT = 300

const At = ({ who, x, y, size }: { who: number; x: number; y: number; size: number }) => (
  <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 40})`}>
    <Face look={FACES[who]} />
  </g>
)

const Title = ({ lines, y = 40, size = 20 }: { lines: string[]; y?: number; size?: number }) => (
  <text
    x={WIDTH / 2}
    textAnchor="middle"
    fill="#fff"
    fontFamily="Poppins, sans-serif"
    fontSize={size}
    fontWeight="600"
    letterSpacing="-0.4"
  >
    {lines.map((line, index) => (
      <tspan key={line} x={WIDTH / 2} y={y + index * size * 1.2}>
        {line}
      </tspan>
    ))}
  </text>
)

const FRIENDS = [
  { who: 0, x: 104, y: 168, size: 62 },
  { who: 1, x: 158, y: 200, size: 52 },
  { who: 4, x: 50, y: 118, size: 36 },
  { who: 3, x: 192, y: 118, size: 40 },
  { who: 2, x: 58, y: 244, size: 42 },
  { who: 5, x: 200, y: 262, size: 30 },
]

const BestFriends = () => (
  <>
    <rect width={WIDTH} height={HEIGHT} fill="#131317" />
    {FRIENDS.slice(2).map(({ who, x, y }) => (
      <path key={who} d={`M${x} ${y}L104 168`} stroke="#fff" strokeWidth="1.6" opacity="0.2" />
    ))}
    <path d="M104 168L158 200" stroke="#ff4fa3" strokeWidth="5" />
    <Title lines={['Who’s secretly', 'best friends?']} />
    {FRIENDS.map((friend) => (
      <At key={friend.who} {...friend} />
    ))}
  </>
)

const BiggestDay = () => (
  <>
    <defs>
      <linearGradient id="gcw-dusk" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1d1a44" />
        <stop offset="0.75" stopColor="#c0644e" />
      </linearGradient>
    </defs>
    <rect width={WIDTH} height={HEIGHT} fill="url(#gcw-dusk)" />
    <circle cx="172" cy="150" r="26" fill="#ffd98a" />
    <path
      d="M0 214C24 206 34 188 52 190S82 172 98 150s20 10 34 14 18-24 34-20 22 34 38 40 24 6 36 14V300H0Z"
      fill="#0d0c18"
    />
    <Title lines={['The day nobody', 'put their phone down']} size={18.5} />
    <text x={WIDTH / 2} y="92" textAnchor="middle" fill="#fff" opacity="0.85" fontSize="12.5">
      1,204 messages
    </text>
    {[2, 0, 4, 1, 6].map((who, index) => (
      <At key={who} who={who} x={36 + index * 42} y={262} size={34} />
    ))}
  </>
)

const RAYS = Array.from({ length: 18 }, (_, index) => index * 20)
const PAPER = ['#ff4fa3', '#ffd23f', '#4cc3ff', '#5fd07f', '#a98bff']
// None of it lands on the words.
const CONFETTI = Array.from({ length: 34 }, (_, index) => ({
  x: 34 + ((index * 67) % 172),
  y: 14 + ((index * 101) % 225),
  turn: index * 47,
  color: PAPER[index % PAPER.length],
})).filter(({ x, y }) => y > 114 || x < 56 || x > 184)
const CROWD = [1, 2, 3, 4, 5]

// The ceremony as it looks when a star lands on someone.
const Awards = () => (
  <>
    <defs>
      <radialGradient id="gcw-stage" cx="0.5" cy="0.2" r="0.9">
        <stop stopColor="#3a2878" />
        <stop offset="0.6" stopColor="#1a1140" />
        <stop offset="1" stopColor="#4a1f6b" />
      </radialGradient>
      <radialGradient id="gcw-ray-fade" gradientUnits="userSpaceOnUse" cx="120" cy="170" r="190">
        <stop stopColor="#ffd23f" stopOpacity="0.42" />
        <stop offset="1" stopColor="#ffd23f" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="gcw-drape" gradientUnits="userSpaceOnUse" x2="13" spreadMethod="repeat">
        <stop stopColor="#5d0a35" />
        <stop offset="0.55" stopColor="#d62f80" />
        <stop offset="1" stopColor="#5d0a35" />
      </linearGradient>
    </defs>
    <rect width={WIDTH} height={HEIGHT} fill="url(#gcw-stage)" />
    {RAYS.map((turn) => (
      <path
        key={turn}
        d="M120 170L105 -60H135Z"
        fill="url(#gcw-ray-fade)"
        transform={`rotate(${turn} 120 170)`}
      />
    ))}
    {CONFETTI.map(({ x, y, turn, color }) => (
      <rect
        key={turn}
        x={x - 2}
        y={y - 3.5}
        width="4"
        height="7"
        rx="1"
        fill={color}
        transform={`rotate(${turn} ${x} ${y})`}
      />
    ))}
    <path d="M0 0H30C28 110 22 200 12 300H0Z" fill="url(#gcw-drape)" />
    <path d="M240 0H210C212 110 218 200 228 300H240Z" fill="url(#gcw-drape)" />
    <g textAnchor="middle" fontWeight="700">
      <text x="120" y="38" fill="#ffd23f" fontSize="17">
        🤡 Class Clown
      </text>
      <text
        x="120"
        y="85.5"
        fill={FACES[0].color}
        fontSize="48"
        fontFamily="Poppins, sans-serif"
        letterSpacing="-1"
      >
        Theo
      </text>
      <text
        x="120"
        y="82"
        fill="#fff"
        fontSize="48"
        fontFamily="Poppins, sans-serif"
        letterSpacing="-1"
      >
        Theo
      </text>
      <text x="120" y="103" fill="#fff" fontSize="12" fontWeight="500">
        Got the most laughs
      </text>
    </g>
    <At who={0} x={120} y={194} size={78} />
    <g transform="translate(93 112) scale(0.27)">
      <StarArt />
    </g>
    {CROWD.map((who, index) => (
      <At key={who} who={who} x={44 + index * 38} y={267} size={29} />
    ))}
  </>
)

const NUMBERS = [
  ['4,812', 'Messages'],
  ['962', 'Laughs earned'],
  ['3,140', 'Reactions'],
  ['341', 'Days active'],
]
const RANKS = [
  { place: '1st', color: '#ffd23f', label: 'photos sent' },
  { place: '2nd', color: '#d5dae3', label: 'laughs earned' },
  { place: '3rd', color: '#e39a5b', label: 'words written' },
]
const CIRCLE = [
  { who: 0, name: 'Theo', gave: 212, got: 187 },
  { who: 4, name: 'Priya', gave: 164, got: 171 },
]
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)

// The personal card, piece for piece, with a drawing where the photo goes.
const YourCard = () => (
  <g fill="#fff" fontWeight="700">
    <defs>
      <linearGradient id="gcw-sky" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#4a86b8" />
        <stop offset="1" stopColor="#f2b98a" />
      </linearGradient>
      <linearGradient id="gcw-card-shade" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#0b0b0d" stopOpacity="0.6" />
        <stop offset="0.25" stopColor="#0b0b0d" stopOpacity="0.05" />
        <stop offset="0.5" stopColor="#0b0b0d" stopOpacity="0.15" />
        <stop offset="0.8" stopColor="#0b0b0d" stopOpacity="0.82" />
        <stop offset="1" stopColor="#0b0b0d" />
      </linearGradient>
      {RANKS.map(({ place, color }) => (
        <linearGradient key={place} id={`gcw-medal-${place}`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={color} stopOpacity="0.32" />
          <stop offset="0.75" stopColor={color} stopOpacity="0" />
        </linearGradient>
      ))}
    </defs>
    <rect width={WIDTH} height={HEIGHT} fill="#0b0b0d" />
    <rect width={WIDTH} height="128" fill="url(#gcw-sky)" />
    <path d="M0 78L44 42 82 74 128 34 184 76 214 54 240 72V128H0Z" fill="#3f5f78" />
    <path d="M0 92Q60 76 120 90T240 86V128H0Z" fill="#2f4a3f" />
    {[4, 0, 1, 2, 3].map((who, index) => (
      <At key={who} who={who} x={52 + index * 34} y={index % 2 ? 43 : 47} size={32} />
    ))}
    <rect width={WIDTH} height="129" fill="url(#gcw-card-shade)" />

    <g transform="translate(10 8) scale(0.27)">
      <Face look={{ ...FACES[1], eyes: 0 }} />
    </g>
    <text x="24" y="17" fontSize="8.5">
      Group Chat Replay
    </text>
    <text x="230" y="17" fontSize="8" textAnchor="end">
      Jan – Dec 2025
    </text>

    <At who={1} x={34} y={94} size={46} />
    <text x="63" y="80" fontSize="8.5">
      2nd most talkative of 8
    </text>
    <text x="62" y="102" fontSize="26" letterSpacing="-0.4">
      Maya
    </text>
    <text x="63" y="116" fontSize="9.5">
      💅 Tastemaker
    </text>

    {NUMBERS.map(([value, label], index) => (
      <g key={label} transform={`translate(${10 + index * 55.7} 124)`}>
        <rect width="53" height="30" rx="5" fill="#1c1c22" />
        <rect x="5" width="11" height="1.8" rx="0.9" fill={FACES[1].color} />
        <text x="5" y="16" fontSize="13">
          {value}
        </text>
        <text x="5" y="25" fontSize="6.6" fill="#c9c9d4">
          {label}
        </text>
      </g>
    ))}

    <text x="10" y="170" fontSize="10.5">
      Rankings
    </text>
    <text x="230" y="170" fontSize="7.5" fill="#c9c9d4" textAnchor="end">
      out of 8
    </text>
    {RANKS.map(({ place, color, label }, index) => (
      <g key={place} transform={`translate(${10 + index * 74.2} 175)`}>
        <rect width="71.6" height="35" rx="5" fillOpacity="0.07" />
        <rect width="71.6" height="35" rx="5" fill={`url(#gcw-medal-${place})`} />
        <text x="6" y="20" fontSize="19" fill={color}>
          {place}
        </text>
        <text x="6" y="30" fontSize="7.5" fill="#c9c9d4">
          {label}
        </text>
      </g>
    ))}

    <text x="10" y="226" fontSize="10.5">
      Inner circle
    </text>
    <text x="230" y="226" fontSize="7.5" fill="#c9c9d4" textAnchor="end">
      Reactions traded
    </text>
    {CIRCLE.map(({ who, name, gave, got }, index) => (
      <g key={name} transform={`translate(${10 + index * 111.3} 231)`}>
        <rect width="108.7" height="26" rx="5" fill={FACES[who].color} fillOpacity="0.2" />
        <At who={who} x={15} y={13} size={18} />
        <text x="29" y="16.5" fontSize="10">
          {name}
        </text>
        <g fontSize="7.5">
          <text x="67" y="11">
            Gave
          </text>
          <text x="67" y="21">
            Got
          </text>
          <text x="103" y="11" textAnchor="end">
            {gave}
          </text>
          <text x="103" y="21" textAnchor="end">
            {got}
          </text>
        </g>
      </g>
    ))}

    <rect x="10" y="261" width="220" height="33" rx="5" fillOpacity="0.07" />
    <text x="15" y="270" fontSize="7">
      When the texts happen
    </text>
    {[0, 1, 2].map((day) =>
      HOURS.map((hour) => (
        <rect
          key={`${day}-${hour}`}
          x={15 + hour * 8.8}
          y={273.5 + day * 6}
          width="7.6"
          height="5"
          rx="1.4"
          fill={FACES[1].color}
          fillOpacity={hour < 8 ? 0.1 : 0.2 + ((hour * 7 + day * 5) % 9) * 0.09}
        />
      ))
    )}
  </g>
)

const GLIMPSES = [
  { label: 'Who’s secretly best friends?', Picture: BestFriends },
  { label: 'The day nobody put their phone down', Picture: BiggestDay },
  { label: 'An awards ceremony: Theo wins Class Clown', Picture: Awards },
  { label: 'A card about you, to send the chat', Picture: YourCard },
]

// Also for the friends who were sent one, since it is the first they see of this.
export const Glimpses = () => (
  <div className="gcw-glimpses">
    <ul aria-label="What you’ll get">
      {GLIMPSES.map(({ label, Picture }) => (
        <li key={label}>
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
            <Picture />
          </svg>
        </li>
      ))}
    </ul>
  </div>
)

export const OpeningPage = ({ onStart }: { onStart: () => void }) => (
  <main className="gcw-step gcw-open">
    <div className="gcw-open-words">
      <Mascot />
      <h1>The best of your group chat</h1>
      <p>The funniest messages, the biggest days and a celebration of your friendship</p>
      <button type="button" className="gcw-btn gcw-btn-big" onClick={onStart}>
        Replay your chat
      </button>
      <p className="gcw-open-note">It never leaves your device</p>
    </div>
    <Glimpses />
  </main>
)

import { ReactNode } from 'react'
import type { Computer } from './BackupGuide'

/*
 * What to click, drawn. The pink numbers are the same ones as in the words beside each picture.
 */

const INK = '#ececf1'
const SOFT = '#9d9daa'
const PINK = '#ff4fa3'

const Badge = ({ x, y, n }: { x: number; y: number; n: number }) => (
  <g>
    <circle cx={x} cy={y} r="11" fill={PINK} />
    <text x={x} y={y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#0b0b0d">
      {n}
    </text>
  </g>
)

const Ring = (props: { x: number; y: number; width: number; height: number }) => (
  <rect {...props} rx="7" fill="rgba(255,79,163,.16)" stroke={PINK} strokeWidth="2" />
)

const Phone = ({ x, y, children }: { x: number; y: number; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width="96" height="176" rx="17" fill="#101014" stroke="#6b6b78" strokeWidth="3" />
    <rect x="34" y="9" width="28" height="7" rx="3.5" fill="#6b6b78" />
    {children}
  </g>
)

const Window = ({ title, children }: { title: string; children: ReactNode }) => (
  <g>
    <rect x="6" y="6" width="388" height="248" rx="13" fill="#232329" stroke="#4a4a55" />
    <path d="M6 34H394" stroke="#4a4a55" />
    {['#ff5f57', '#febc2e', '#28c840'].map((color, index) => (
      <circle key={color} cx={22 + index * 15} cy="20" r="4.5" fill={color} />
    ))}
    <text x="200" y="24.5" textAnchor="middle" fontSize="12" fontWeight="600" fill={INK}>
      {title}
    </text>
    {children}
  </g>
)

// The Mac's Finder, as people know it from the bottom of the screen.
export const FinderFace = () => (
  <g>
    <rect width="58" height="58" rx="13" fill="#e9f4ff" />
    <path
      d="M13 0H33C26 12 25 24 25 33H34C33 42 34 50 37 58H13A13 13 0 0 1 0 45V13A13 13 0 0 1 13 0Z"
      fill="#2f9bf4"
    />
    <path
      d="M15 17V24M43 17V24M12 39Q29 51 46 39"
      fill="none"
      stroke="#17324d"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M33 1C26 12 25 24 25 33H34C33 42 34 50 37 57"
      fill="none"
      stroke="#17324d"
      strokeWidth="2"
    />
  </g>
)

// The cable, the phone asking, and what to click on the computer.
const Connect = ({ computer }: { computer: Computer }) => {
  const mac = computer === 'mac'
  return (
    <>
      <rect
        x="10"
        y="10"
        width="252"
        height="188"
        rx="11"
        fill="#101014"
        stroke="#6b6b78"
        strokeWidth="3"
      />
      <rect x="20" y="20" width="232" height="168" rx="4" fill="#2b2b33" />
      <path d="M0 206H272L260 218H12Z" fill="#6b6b78" />
      <rect x="34" y="30" width="204" height="106" rx="8" fill="#1b1b20" stroke="#4a4a55" />
      <text x="136" y="45" textAnchor="middle" fontSize="11" fontWeight="600" fill={INK}>
        {mac ? 'Finder' : 'Apple Devices'}
      </text>
      <path d="M34 52H238M128 52V136" stroke="#4a4a55" />
      {mac && (
        <>
          <text x="46" y="70" fontSize="11.5" fill={INK}>
            Downloads
          </text>
          <text x="46" y="91" fontSize="11.5" fill={SOFT}>
            Locations
          </text>
        </>
      )}
      <Ring x={40} y={mac ? 100 : 60} width={82} height={26} />
      <text x="50" y={mac ? 117 : 77} fontSize="12" fontWeight="700" fill={INK}>
        iPhone
      </text>
      <Badge x={122} y={mac ? 100 : 60} n={4} />
      <rect x="60" y="146" width="152" height="38" rx="9" fill="#3a3a44" />
      <g transform="translate(121 150) scale(.52)">
        {mac ? (
          <FinderFace />
        ) : (
          <>
            <rect width="58" height="58" rx="13" fill="#e9f4ff" />
            <rect
              x="19"
              y="10"
              width="20"
              height="38"
              rx="5"
              fill="none"
              stroke="#17324d"
              strokeWidth="3"
            />
          </>
        )}
      </g>
      {[78, 176].map((x) => (
        <rect key={x} x={x} y="153" width="24" height="24" rx="6" fill="#55555f" />
      ))}
      <Badge x={155} y={150} n={3} />
      <path
        d="M272 212C300 212 290 246 318 246S344 234 344 214"
        fill="none"
        stroke={PINK}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <Badge x={296} y={226} n={1} />
      <Phone x={296} y={34}>
        <rect x="8" y="50" width="80" height="72" rx="10" fill="#33333c" />
        <text x="48" y="69" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={INK}>
          Trust This
        </text>
        <text x="48" y="81" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={INK}>
          Computer?
        </text>
        <Ring x={16} y={92} width={64} height={22} />
        <text x="48" y="107" textAnchor="middle" fontSize="11" fontWeight="700" fill={INK}>
          Trust
        </text>
      </Phone>
      <Badge x={386} y={137} n={2} />
    </>
  )
}

const Tabs = () => (
  <>
    <text x="28" y="60" fontSize="16" fontWeight="700" fill={INK}>
      iPhone
    </text>
    <rect x="22" y="70" width="62" height="22" rx="6" fill="#44444f" />
    {['General', 'Music', 'Movies', 'Photos'].map((tab, index) => (
      <text
        key={tab}
        x={53 + index * 66}
        y="85"
        textAnchor="middle"
        fontSize="11.5"
        fontWeight={index ? 400 : 700}
        fill={index ? SOFT : INK}
      >
        {tab}
      </text>
    ))}
    <path d="M22 100H378" stroke="#4a4a55" />
  </>
)

const BackUp = ({ computer }: { computer: Computer }) => (
  <Window title={computer === 'mac' ? 'Finder' : 'Apple Devices'}>
    <Tabs />
    <text x="28" y="122" fontSize="12" fontWeight="700" fill={INK}>
      Backups:
    </text>
    <circle cx="38" cy="140" r="6" fill="none" stroke={SOFT} strokeWidth="1.5" />
    <text x="52" y="144" fontSize="11.5" fill={SOFT}>
      Back up your most important data to iCloud
    </text>
    <Ring x={24} y={153} width={336} height={25} />
    <circle cx="38" cy="165.5" r="6" fill={PINK} />
    <circle cx="38" cy="165.5" r="2.2" fill="#fff" />
    <text x="52" y="169.5" fontSize="11.5" fontWeight="700" fill={INK}>
      Back up all of the data on your iPhone to this {computer === 'mac' ? 'Mac' : 'computer'}
    </text>
    <Badge x={362} y={153} n={1} />
    <Ring x={24} y={200} width={108} height={30} />
    <text x="78" y="219.5" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={INK}>
      Back Up Now
    </text>
    <Badge x={133} y={200} n={2} />
    <text x="160" y="219.5" fontSize="11.5" fill={SOFT}>
      Last backup: Today, 4:15 PM
    </text>
    <Badge x={320} y={215} n={3} />
  </Window>
)

const Manage = ({ computer }: { computer: Computer }) => (
  <Window title={computer === 'mac' ? 'Finder' : 'Apple Devices'}>
    <Ring x={24} y={46} width={132} height={29} />
    <text x="90" y="65" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={INK}>
      Manage Backups…
    </text>
    <Badge x={157} y={46} n={1} />
    <path d="M22 88H378" stroke="#4a4a55" />
    <Ring x={24} y={98} width={350} height={30} />
    <text x="36" y="118" fontSize="12.5" fontWeight="700" fill={INK}>
      iPhone
    </text>
    <text x="352" y="118" textAnchor="end" fontSize="12" fill={INK}>
      Today, 4:15 PM
    </text>
    <Badge x={374} y={98} n={2} />
    <rect x="150" y="136" width="164" height="104" rx="9" fill="#3a3a44" stroke="#5c5c69" />
    {['Delete', 'Archive'].map((item, index) => (
      <text key={item} x="166" y={160 + index * 26} fontSize="12.5" fill={SOFT}>
        {item}
      </text>
    ))}
    <Ring x={156} y={201} width={152} height={29} />
    <text x="166" y="220" fontSize="12.5" fontWeight="700" fill={INK}>
      {computer === 'mac' ? 'Show in Finder' : 'Show in Explorer'}
    </text>
    <Badge x={309} y={201} n={3} />
  </Window>
)

export const YellowFolder = () => (
  <g>
    <path
      d="M2 14a5 5 0 0 1 5-5h15l6 7h23a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5Z"
      fill="#e0a526"
    />
    <path d="M2 24h54v23a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5Z" fill="#ffd25e" />
  </g>
)

// Going straight to the folder, with no iPhone plugged in.
const GoTo = ({ computer }: { computer: Computer }) =>
  computer === 'mac' ? (
    <g>
      <rect x="6" y="6" width="388" height="28" rx="8" fill="#33333c" />
      {['Finder', 'File', 'Edit', 'View'].map((item, index) => (
        <text
          key={item}
          x={[20, 72, 108, 146][index]}
          y="24.5"
          fontSize="12.5"
          fontWeight={index ? 400 : 700}
          fill={SOFT}
        >
          {item}
        </text>
      ))}
      <Ring x={184} y={9} width={36} height={22} />
      <text x="202" y="24.5" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={INK}>
        Go
      </text>
      <rect x="184" y="38" width="176" height="86" rx="9" fill="#3a3a44" stroke="#5c5c69" />
      <text x="200" y="60" fontSize="12.5" fill={SOFT}>
        Home
      </text>
      <text x="200" y="81" fontSize="12.5" fill={SOFT}>
        Downloads
      </text>
      <Ring x={190} y={90} width={164} height={28} />
      <text x="200" y="108.5" fontSize="12.5" fontWeight="700" fill={INK}>
        Go to Folder…
      </text>
      <Badge x={355} y={90} n={2} />
      <rect x="60" y="138" width="280" height="42" rx="11" fill="#232329" stroke="#4a4a55" />
      <Ring x={68} y={146} width={264} height={26} />
      <text x="80" y="163.5" fontSize="12.5" fill={INK}>
        ~/Library/…/Backup
      </text>
      <Badge x={333} y={146} n={3} />
      <g transform="translate(171 194)">
        <FinderFace />
      </g>
      <Badge x={230} y={198} n={1} />
    </g>
  ) : (
    <g>
      <g transform="translate(0 -4)">
        <rect x="6" y="6" width="388" height="180" rx="13" fill="#232329" stroke="#4a4a55" />
        <text x="22" y="28" fontSize="12" fontWeight="600" fill={INK}>
          File Explorer
        </text>
        <Ring x={22} y={42} width={352} height={30} />
        <text x="34" y="62" fontSize="12.5" fill={INK}>
          {'%USERPROFILE%\\Apple\\…'}
        </text>
        <Badge x={330} y={42} n={2} />
        <Badge x={360} y={42} n={3} />
        {[0, 1, 2].map((row) => (
          <rect
            key={row}
            x="22"
            y={92 + row * 28}
            width={[210, 260, 180][row]}
            height="12"
            rx="6"
            fill="#3a3a44"
          />
        ))}
      </g>
      <rect x="6" y="194" width="388" height="60" rx="10" fill="#33333c" />
      <g transform="translate(171 195)">
        <YellowFolder />
      </g>
      <Badge x={232} y={206} n={1} />
    </g>
  )

const PICTURES = { connect: Connect, backUp: BackUp, manage: Manage, goTo: GoTo }

export type PictureName = keyof typeof PICTURES

export function BackupPicture({ name, computer }: { name: PictureName; computer: Computer }) {
  const Drawing = PICTURES[name]
  return (
    <svg className="gcw-guide-picture" viewBox="0 0 400 260" aria-hidden="true">
      <Drawing computer={computer} />
    </svg>
  )
}

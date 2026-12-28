import { memo, type CSSProperties } from 'react'
import * as table from '../game/jobs/table'
import { money } from '../game/numbers'
import { TABLE } from '../game/story'
import { useGame, useRunner } from './runner'

/**
 * The most visited website in the world. It's a picture of a kitchen, with everybody in it, and they
 * get up and go one at a time until there's only her.
 */

const SEATS = 22
/** Everybody who has breakfast there. Not one of them's the same colour as whoever's next to them. */
const COATS = ['#c4703f', '#7c8b5a', '#5b7a94', '#b5543c', '#8a6aa0', '#caa24a', '#4f8577']

const Guest = memo(function Guest({ at, here }: { at: number; here: boolean }) {
  const back = at % 2 === 0
  const row = Math.floor(at / 2)
  const x = 42 + row * 28.5
  const y = back ? 61 : 103
  const ears = at % 3
  return (
    <g
      className="guest"
      data-gone={!here || undefined}
      style={{ '--at': `${(at * 7) % 5}`, color: COATS[(at * 3) % COATS.length] } as CSSProperties}
    >
      <g transform={`translate(${x} ${y})`} fill="currentColor">
        <path d="M-9 14c0-19 18-19 18 0z" />
        {ears === 0 && <path d="M-6-8l1-8 5 5zM6-8l-1-8-5 5z" />}
        {ears === 1 && (
          <>
            <ellipse cx="-3" cy="-13" rx="2" ry="6" />
            <ellipse cx="3.500" cy="-13" rx="2" ry="6" />
          </>
        )}
        {ears === 2 && (
          <>
            <circle cx="-5.500" cy="-9" r="2.800" />
            <circle cx="5.500" cy="-9" r="2.800" />
          </>
        )}
        <circle cy="-4" r="7.500" />
        {back && (
          <g fill="#231a14">
            <circle cx="-2.600" cy="-4.500" r="1" />
            <circle cx="2.600" cy="-4.500" r="1" />
          </g>
        )}
      </g>
    </g>
  )
})

/** Her. She's got her glasses on. */
const Nan = () => (
  <g className="nan">
    <ellipse cx="386" cy="92" rx="24" ry="21" fill="#6f7f45" />
    <path
      d="M368 88l10-11 14-1 13 8M378 77l4 15 13 1 6-9M382 92l-7 14M395 93l5 15"
      fill="none"
      stroke="#4c5a2d"
      strokeWidth="2.200"
    />
    <ellipse cx="360" cy="74" rx="10" ry="9" fill="#a5b572" />
    <path d="M364 82c3 7 6 9 11 10" fill="none" stroke="#a5b572" strokeWidth="8" />
    <circle cx="354.500" cy="73" r="4" fill="#fff8" stroke="#3a2b1c" strokeWidth="1.200" />
    <circle cx="363.500" cy="73" r="4" fill="#fff8" stroke="#3a2b1c" strokeWidth="1.200" />
    <circle cx="354" cy="73.500" r="1.200" fill="#231a14" />
    <circle cx="363" cy="73.500" r="1.200" fill="#231a14" />
    <path d="M355 79c2 1.600 4 1.600 6 0" fill="none" stroke="#3a2b1c" strokeWidth="1.200" />
  </g>
)

const Kitchen = ({ left, boiling }: { left: number; boiling: boolean }) => (
  <svg className="kitchen" viewBox="0 0 420 150" aria-hidden>
    <rect width="420" height="150" fill="#f3dfb8" />
    <path d="M0 112h420v38H0z" fill="#c98f5c" />
    <path d="M0 122h420M0 136h420" stroke="#b57c4b" />
    <rect
      x="152"
      y="8"
      width="58"
      height="36"
      rx="2"
      fill="#bfe0ea"
      stroke="#fff9ea"
      strokeWidth="4"
    />
    <path d="M181 8v36M152 26h58" stroke="#fff9ea" strokeWidth="2.500" />
    <path
      d="M148 6c4 14 4 24-1 40 9-6 13-20 12-40zM214 6c-4 14-4 24 1 40-9-6-13-20-12-40z"
      fill="#d5694f"
    />
    <path d="M250 40h88" stroke="#8d5a34" strokeWidth="4" />
    {[258, 274, 290, 306, 322].map((x, at) => (
      <rect
        key={x}
        x={x}
        y={at % 2 ? 26 : 24}
        width="10"
        height={at % 2 ? 12 : 14}
        rx="2"
        fill={COATS[at]}
      />
    ))}
    <g className="kettle" data-on={boiling || undefined}>
      <path d="M352 38c0-15 26-15 26 0z" fill="#d5694f" />
      <path d="M377 30l9-7M356 24c3-9 15-9 18 0" fill="none" stroke="#7c3527" strokeWidth="2.500" />
      <path d="M346 40h38" stroke="#4a3526" strokeWidth="3" />
      <g className="steam" fill="#fff">
        <circle cx="389" cy="18" r="4" />
        <circle cx="395" cy="11" r="5.500" />
        <circle cx="403" cy="4" r="7" />
      </g>
    </g>
    {Array.from({ length: SEATS / 2 }, (_, at) => (
      <Guest key={at} at={at * 2} here={at * 2 < left} />
    ))}
    <path d="M22 76h330l14 18H8z" fill="#fbf4e2" />
    <path d="M8 94h358v7H8z" fill="#e4d3ac" />
    <path d="M28 101v34M346 101v34" stroke="#8d5a34" strokeWidth="6" />
    {Array.from({ length: SEATS / 2 }, (_, at) => (
      <g key={at} transform={`translate(${42 + at * 28.5} 84)`}>
        <ellipse rx="9" ry="3.200" fill="#5b7a94" />
        <ellipse cy="-0.600" rx="6.500" ry="2" fill="#d98a3d" />
      </g>
    ))}
    <Nan />
    {Array.from({ length: SEATS / 2 }, (_, at) => (
      <Guest key={at} at={at * 2 + 1} here={at * 2 + 1 < left} />
    ))}
  </svg>
)

const Go = ({ move, chain }: { move: table.Move; chain: number }) => {
  const { act } = useRunner()
  const { id, title, does, cost = 0, waits, pulls } = move
  const wait = useGame(({ state }) => Math.ceil((state.rivals.table?.waits[id] ?? 0) * 5) / 5)
  const rich = useGame(({ state }) => state.money >= cost)
  const can = !wait && rich
  return (
    <button
      className="table-go"
      aria-disabled={!can}
      style={{ '--part': wait / waits } as CSSProperties}
      onClick={() => can && act((game) => table.push(game, id))}
    >
      <b>{title}</b>
      <span>{cost ? money(cost) : does}</span>
      <strong>{wait ? `${Math.ceil(wait)}s` : `+${(pulls * 100 * chain).toFixed(1)}%`}</strong>
    </button>
  )
}

export const Table = () => {
  const on = useGame(({ state }) => !!state.rivals.table)
  return on ? <Fight /> : null
}

const Fight = () => {
  const share = useGame(({ state }) => Math.round((state.rivals.table?.share ?? 0) * 1000) / 10)
  const list = useGame((game) => JSON.stringify(table.moves(game)))
  const boiling = useGame(({ state }) => !!state.rivals.table && table.boiling(state.rivals.table))
  const said = useGame(({ state }) => state.rivals.table?.said ?? 0)
  const over = useGame(({ state }) => (state.rivals.table?.over ?? 0) > 0)
  const chain = useGame(({ state }) => {
    const now = state.rivals.table
    return now && now.chainLeft > 0 ? now.chain : 0
  })
  const left = useGame(({ state }) => Math.ceil((state.rivals.table?.chainLeft ?? 0) * 5) / 5)
  const says = over ? TABLE.empty : said ? TABLE.kind[(said - 1) % TABLE.kind.length] : TABLE.hello
  const next = table.times(chain + 1) * (boiling ? 2 : 1)
  return (
    <section
      className="table"
      aria-label="The most visited website in the world"
      data-over={over || undefined}
    >
      <header>
        <b>{TABLE.name}</b>
        <span>The most visited website in the world</span>
      </header>
      <div className="table-room">
        <Kitchen left={Math.ceil((share / 100) * SEATS)} boiling={boiling} />
        <p className="table-says" key={says}>
          <b>Nan</b> {says}
        </p>
      </div>
      <div
        className="tug"
        role="img"
        aria-label={`Rummage has ${Math.round(100 - share)}% of everybody`}
        style={{ '--ours': `${100 - share}%` } as CSSProperties}
      >
        <b>Rummage {Math.round(100 - share)}%</b>
        <b>Nan {Math.round(share)}%</b>
      </div>
      {!over && (
        <>
          <p className="table-now" data-boiling={boiling || undefined}>
            {boiling ? (
              <b>The kettle’s on, and she can’t hear a thing. Everything ×2!</b>
            ) : chain > 0 ? (
              <>
                <b>{chain} in a row.</b> Another one now brings ×{table.times(chain + 1).toFixed(2)}
                <i style={{ '--part': left / table.CHAIN } as CSSProperties} />
              </>
            ) : (
              'Get everybody to come here instead. Do things one after another and each brings more.'
            )}
          </p>
          <div className="table-do">
            {(JSON.parse(list) as table.Move[]).map((move) => (
              <Go key={move.id} move={move} chain={next} />
            ))}
          </div>
        </>
      )}
    </section>
  )
}

import { type CSSProperties, type ReactNode } from 'react'
import * as friends from '../game/jobs/friends'
import * as queue from '../game/jobs/queue'
import * as sponsors from '../game/jobs/sponsors'
import * as world from '../game/jobs/world'
import { money, short } from '../game/numbers'
import { CAUSES, SPEECHES } from '../game/story'
import type { Wants } from '../game/types'
import { TEMPERS } from '../game/words'
import { company, Logo } from './parts'
import { useGame, useRunner } from './runner'
import { end } from './late'

/**
 * Everything that wants an answer, one at a time. Each of them is a different object, so it's plain
 * which one it is before anything on it has been read: a phone, an auction room, some placards, and a
 * stage with a microphone on it.
 */

const Left = ({ part }: { part: number }) => (
  <i className="left" style={{ '--part': Math.max(0, part) } as CSSProperties} />
)

// ————————————————————————————————————————————————— the phone

const PhoneCall = () => {
  const { act } = useRunner()
  const call = useGame(({ state }) => state.sponsors.call)
  const now = useGame((game) =>
    game.state.sponsors.call ? money(sponsors.upfront(game, game.state.sponsors.call.offer)) : ''
  )
  const later = useGame((game) =>
    game.state.sponsors.call ? money(sponsors.retainer(game, game.state.sponsors.call.offer)) : ''
  )
  const reads = useGame((game) => game.has('patter'))
  const first = useGame((game) => sponsors.first(game))
  const holds = useGame((game) => friends.perk(game, 'namedrop'))
  const selling = useGame(
    (game) => !!game.state.friends.parrot && !game.state.friends.parrot.asleep
  )
  const rival = useGame(({ state }) => {
    const { signed, call: on } = state.sponsors
    return signed.length ? company(signed[on ? on.id % signed.length : 0]) : 'Pepsi'
  })
  const risks = useGame((game) => {
    const { call: on } = game.state.sponsors
    return on
      ? (['ask', 'bluff'] as const)
          .map((move) => Math.round(sponsors.risk(game, on, move) * 100))
          .join()
      : '0,0'
  }).split(',')
  if (!call) return null
  const risk = (move: 'ask' | 'bluff') =>
    reads ? (
      <small>
        {risks[+(move === 'bluff')]}% {holds ? 'final offer' : 'hang up'}
      </small>
    ) : null
  return (
    <div className="phone" role="dialog" aria-label="Phone call">
      <div className="phone-screen">
        <p className="phone-top">
          Sponsor calling
          {!first && <Left part={call.left / 40} />}
        </p>
        {first && (
          <p className="phone-lesson">
            Your first sponsor! Accept, or push for more. Push too far and they’ll hang up.
          </p>
        )}
        <div className="phone-who">
          <Logo brand={call.brand} />
          <p>
            <b>{company(call.brand)}</b>
            <small>{TEMPERS[call.temper].name}</small>
          </p>
        </div>
        <p className="phone-says">{call.reply}</p>
        <p className="offer">
          <b>{now}</b> now
          <span>and {later} every second</span>
        </p>
        <p className="patience">
          <span>Patience</span>
          <i style={{ '--part': call.patience } as CSSProperties} />
        </p>
        {selling && <p className="helping">Sal’s got this one, unless you want it</p>}
        <div className="phone-moves">
          <button disabled={call.final} onClick={() => act((game) => sponsors.haggle(game, 'ask'))}>
            Ask for more {call.final ? <small>Final offer</small> : risk('ask')}
          </button>
          <button onClick={() => act((game) => sponsors.haggle(game, 'flatter'))}>
            Flatter them
          </button>
          <button
            disabled={call.final}
            onClick={() => act((game) => sponsors.haggle(game, 'bluff'))}
          >
            Say {rival} offered more {call.final ? <small>Final offer</small> : risk('bluff')}
          </button>
        </div>
        <div className="phone-ends">
          <button className="hang" onClick={() => act((game) => sponsors.hangUp(game))}>
            <Handset /> Hang up
          </button>
          <button className="take" onClick={() => act((game) => sponsors.sign(game))}>
            <Handset /> Accept
          </button>
        </div>
      </div>
    </div>
  )
}

const Handset = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M6.600 3.200c.6-.3 1.300-.1 1.700.5l1.900 3c.4.6.3 1.300-.2 1.800L8.600 9.900c1 2.200 3.300 4.500 5.500 5.500l1.400-1.400c.5-.5 1.200-.6 1.800-.2l3 1.900c.6.400.8 1.100.5 1.700-.8 1.900-2.300 3.300-4.200 3.200C10 20.300 3.700 14 3.400 7.400c-.1-1.900 1.300-3.400 3.200-4.200z" />
  </svg>
)

// ————————————————————————————————————————————————— a speech

const Speech = () => {
  const { act } = useRunner()
  const speech = useGame(({ state }) => state.world.speech)
  const learning = useGame(({ state }) => state.world.speeches < 3)
  const votes = useGame((game) =>
    [0, 1, 2].map((option) => short(world.votesFor(game, option))).join()
  ).split(',')
  if (!speech) return null
  const { crowd, options } = SPEECHES[speech.crowd]
  return (
    <div className="podium" role="dialog" aria-label="A speech">
      <svg className="bunting" viewBox="0 0 600 34" preserveAspectRatio="none" aria-hidden>
        <path d="M0 3 Q150 16 300 5 T600 3" />
        {Array.from({ length: 15 }, (_, at) => (
          <path
            key={at}
            data-odd={at % 2 || undefined}
            d={`M${at * 40 + 6} ${6 + Math.sin(at * 0.8) * 3} h28 l-14 24z`}
          />
        ))}
      </svg>
      <p className="podium-top">
        <b>{crowd}</b>
        <span>
          {learning
            ? 'What are you going to promise them? The bigger it is, the crosser they’ll be later.'
            : 'They’re waiting for a promise.'}
        </span>
        <Left part={speech.left / world.SPEECH_STAYS} />
      </p>
      <div className="cues">
        {speech.options.map((option) => (
          <button key={option} onClick={() => act((game) => world.speak(game, option))}>
            <b>“{options[option]}”</b>
            <span>
              <em>+{votes[option]} votes</em>
              {['No trouble', 'Some unrest', 'Lots of unrest'][option]}
            </span>
          </button>
        ))}
      </div>
      <svg className="lectern" viewBox="0 0 220 64" aria-hidden>
        <path d="M96 30 C96 12 84 10 76 4 M124 30 C124 12 136 10 144 4" className="wire" />
        <circle cx="75" cy="4" r="4.500" className="mic" />
        <circle cx="145" cy="4" r="4.500" className="mic" />
        <path d="M58 26 H162 L156 38 H64z" className="ledge" />
        <path d="M68 38 H152 L146 64 H74z" className="stand" />
        <circle cx="110" cy="53" r="9" className="seal" />
        <path d="M107 58 v-9 h4 a2.500 2.500 0 0 1 0 5 h-4 m4 0 l3 4" className="letter" />
      </svg>
    </div>
  )
}

// ————————————————————————————————————————————————— a protest

/** How many different times they all nod at. */
const BEATS = 7
const HEADS = Array.from({ length: 26 }, (_, at) => ({
  x: at * 24 + ((at * 37) % 11),
  y: 30 + ((at * 53) % 14),
  r: 8.5 + ((at * 29) % 4),
}))

const Placard = ({
  children,
  bad,
  off,
  onClick,
}: {
  children: ReactNode
  bad?: boolean
  off?: boolean
  onClick: () => void
}) => (
  <button className="placard" data-bad={bad || undefined} aria-disabled={off} onClick={onClick}>
    <span className="card-board">{children}</span>
  </button>
)

const Protest = () => {
  const { act } = useRunner()
  const protest = useGame(({ state }) => state.world.protest)
  const cost = useGame((game) => (protest ? world.listenCost(game, protest.about) : 0))
  const learning = useGame(({ state }) => state.world.listened + state.world.crushed < 2)
  const can = useGame(({ state }) => state.money >= cost)
  if (!protest) return null
  const { what, listen, crush, about } = CAUSES[protest.about]
  return (
    <div className="march" role="dialog" aria-label="A protest">
      <div className="sheet">
        <p>{what}</p>
        {learning && <small>If you do nothing, they’ll go home crosser than they came.</small>}
        <Left part={protest.left / world.PROTEST_STAYS} />
      </div>
      <div className="placards">
        <Placard off={!can} onClick={() => act((game) => world.settle(game, true))}>
          <b>{listen}</b>
          <span>
            <em>Costs {money(cost)}</em> Ends the unrest about: {about.toLowerCase()}
          </span>
        </Placard>
        <Placard bad onClick={() => act((game) => world.settle(game, false))}>
          <b>{crush}</b>
          <span>
            <em>Pays visits</em> Causes more unrest
          </span>
        </Placard>
      </div>
      <div className="heads" aria-hidden>
        {Array.from({ length: BEATS }, (_, beat) => (
          <i key={beat} style={{ animationDelay: `${beat * -0.19}s` }}>
            <svg viewBox="0 0 620 60" preserveAspectRatio="none">
              {HEADS.map(
                ({ x, y, r }, at) =>
                  at % BEATS === beat && (
                    <g key={at} fill={at % 3 === 2 ? '#241d17' : undefined}>
                      <circle cx={x} cy={y} r={r} />
                      <path
                        d={`M${x - r * 1.7} 64 Q${x - r * 1.6} ${y + r} ${x} ${y + r} T${x + r * 1.7} 64z`}
                      />
                    </g>
                  )
              )}
            </svg>
          </i>
        ))}
      </div>
    </div>
  )
}

// ————————————————————————————————————————————————— the line

const SIGNS: Record<Wants, { says: string; draws: ReactNode }> = {
  call: { says: 'Phone', draws: <Handset /> },
  auction: {
    says: 'Auction',
    draws: (
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M13.500 3.500l7 7-2 2-7-7zM8 9l7 7-2 2-7-7zM10.500 8.500l3-3M15.500 13.500l3-3M10 13l-7 7 1.500 1.500 7-7" />
      </svg>
    ),
  },
  speech: {
    says: 'Speech',
    draws: (
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5.500 11a6.500 6.500 0 0 0 13 0h-2a4.500 4.500 0 0 1-9 0zM11 17h2v5h-2z" />
      </svg>
    ),
  },
  protest: {
    says: 'Protest',
    draws: (
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M3 3h18v11H13v8h-2v-8H3z" />
      </svg>
    ),
  },
}

const Waiting = () => {
  const { act } = useRunner()
  const line = useGame(({ state }) => state.wants.line.slice(1).join(' '))
  if (!line) return null
  return (
    <p className="waiting">
      Next
      {(line.split(' ') as Wants[]).map((one) => (
        <button
          key={one}
          data-kind={one}
          title="Deal with this now"
          onClick={() => act((game) => queue.bring(game, one))}
        >
          {SIGNS[one].draws}
          {SIGNS[one].says}
        </button>
      ))}
    </p>
  )
}

const Bidding = end.part((all) => all.Bidding)
const Table = end.part((all) => all.Table)

export const Wanted = () => {
  const what = useGame((game) => queue.front(game))
  return (
    <>
      <Waiting />
      {what === 'call' && <PhoneCall />}
      {what === 'speech' && <Speech />}
      {what === 'protest' && <Protest />}
      {what === 'auction' && <Bidding />}
      {!what && <Table />}
    </>
  )
}

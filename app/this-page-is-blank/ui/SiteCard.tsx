import type { CSSProperties, PointerEvent, ReactNode } from 'react'
import { grade, power, traitsOf } from '../game/jobs/rivals'
import type { Card } from '../game/types'
import {
  combined,
  comboOf,
  COMBOS,
  KINDS,
  RARITIES,
  website,
  WEBSITES,
  type Kind,
} from '../game/websites'
import { Mashed, MiniSite } from './MiniSite'

/** One website, printed on a card. The edge says how good it is from right across the room. */

const SIGNS: Record<Kind, ReactNode> = {
  pictures: <path d="M2 4h16v12H2zM4 14l4-5 3 3 2-2 3 4z" fillRule="evenodd" />,
  news: <path d="M3 3h14v14H3zM5 5v3h10V5zM5 10h10v1.500H5zM5 13h7v1.500H5z" fillRule="evenodd" />,
  shops: <path d="M4 7h12l1 11H3zM7 7a3 3 0 0 1 6 0h-1.600a1.400 1.400 0 0 0-2.800 0z" />,
  town: <path d="M2 18V9l4-4 4 4v9zM11 18V2h7v16zM13 5v2h3V5zM13 9v2h3V9z" fillRule="evenodd" />,
}
export const Sign = ({ kind }: { kind: Kind }) => (
  <svg viewBox="0 0 20 20" className="kind-sign" aria-hidden>
    {SIGNS[kind]}
  </svg>
)

/** One, two, three or a crown. */
const MARKS: ReactNode[] = [
  <circle key="0" cx="10" cy="10" r="6" />,
  <path key="1" d="M10 2l8 8-8 8-8-8z" />,
  <path
    key="2"
    d="M10 1l2.700 6.200 6.700.600-5 4.500 1.500 6.600L10 15.400 4.100 18.900l1.500-6.600-5-4.500 6.700-.600z"
  />,
  <path key="3" d="M2 16V5l4.500 4L10 2l3.500 7L18 5v11z" />,
]
export const Mark = ({ rank }: { rank: number }) => (
  <svg viewBox="0 0 20 20" className="mark" data-rank={rank} aria-hidden>
    {MARKS[rank]}
  </svg>
)

/** The light runs across it, and it leans, the way anybody would hold one up to have a look. */
const tilt = ({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) => {
  const { left, top, width, height } = currentTarget.getBoundingClientRect()
  currentTarget.style.setProperty('--x', ((clientX - left) / width - 0.5).toFixed(2))
  currentTarget.style.setProperty('--y', ((clientY - top) / height - 0.5).toFixed(2))
}
const level = ({ currentTarget }: PointerEvent<HTMLElement>) => {
  currentTarget.style.setProperty('--x', '0')
  currentTarget.style.setProperty('--y', '0')
}

export const rarity = (rank: number) => RARITIES[rank][0].toUpperCase() + RARITIES[rank].slice(1)
export const percent = (by: number) =>
  `+${by < 0.1 ? +(by * 100).toFixed(1) : Math.round(by * 100)}%`

export const nameOf = ({ site, with: other }: Pick<Card, 'site' | 'with'>) =>
  other === undefined ? website(site).name : combined(site, other)

export const SiteCard = ({
  card,
  small,
  shut,
  times = 1,
}: {
  card: Card
  /** Only as much of it as can be read at that size. */
  small?: boolean
  shut?: boolean
  /** What everything of ours is multiplied by. */
  times?: number
}) => {
  const { site, with: other } = card
  const { kind, about } = website(site)
  const rank = grade(card)
  const combo = other !== undefined && COMBOS[comboOf(kind, website(other).kind)]
  const does = traitsOf(card)
  const pace = small ? {} : { onPointerMove: tilt, onPointerLeave: level }
  return (
    <span
      className="card"
      data-rank={rank}
      data-kind={kind}
      data-small={small || undefined}
      data-shut={shut || undefined}
      {...pace}
    >
      <span className="card-in">
        <span className="card-top">
          <b>{nameOf(card)}</b>
          <em>{percent(power(card) * times)}</em>
        </span>
        <span className="card-art">
          {other === undefined ? (
            <MiniSite site={site} state={shut ? 'shut' : undefined} />
          ) : (
            <Mashed a={site} b={other} />
          )}
        </span>
        <span className="card-kind">
          <Sign kind={kind} />
          {other === undefined ? (
            !small && KINDS[kind].name
          ) : (
            <>
              <Sign kind={website(other).kind} />
              {!small && combo && combo.name}
            </>
          )}
          {card.level > 1 && <i>Level {card.level}</i>}
          {small && <Mark rank={rank} />}
        </span>
        {!small && (
          <span className="card-says">
            {does.length ? (
              does.map((one, at) => <strong key={at}>{one.does}</strong>)
            ) : (
              <span>{about}</span>
            )}
          </span>
        )}
        {!small && (
          <span className="card-foot">
            <span>
              {other === undefined ? `No. ${site + 1} of ${WEBSITES.length}` : 'One of a kind'}
            </span>
            <span>
              {rarity(rank)} <Mark rank={rank} />
            </span>
          </span>
        )}
      </span>
    </span>
  )
}

const PAW =
  'M32 34c-8 0-15 7-15 14 0 5 4 7 8 6 3-1 4-2 7-2s4 1 7 2c4 1 8-1 8-6 0-7-7-14-15-14zM12 26c-4 1-5 6-4 10s5 7 8 6 4-6 3-10-4-7-7-6zM52 26c4 1 5 6 4 10s-5 7-8 6-4-6-3-10 4-7 7-6zM24 10c-4 0-7 5-6 10s4 9 8 8 6-5 5-10-3-8-7-8zM40 10c4 0 7 5 6 10s-4 9-8 8-6-5-5-10 3-8 7-8z'

/** Nobody can see what it is from this side, but anything good can't help shining a bit. */
export const CardBack = () => (
  <span className="card-back">
    <svg viewBox="0 0 64 64" aria-hidden>
      <path d={PAW} />
    </svg>
  </span>
)

/** What they come in. */
export const Box = () => (
  <span className="box" aria-hidden>
    <i className="box-flap" />
    <i className="box-flap" />
    <span className="box-front">
      <svg viewBox="0 0 64 64">
        <path d={PAW} />
      </svg>
      <b>Assorted websites</b>
    </span>
  </span>
)

export const at = (index: number) => ({ '--at': index }) as CSSProperties

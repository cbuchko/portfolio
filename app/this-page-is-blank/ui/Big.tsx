import { useCallback, useEffect, type CSSProperties, type ReactNode } from 'react'
import { cropPicture } from '../fx/crops'
import { drawCrown, type Crown } from '../fx/crown'
import { sound } from '../fx/sound'
import { money, short } from '../game/numbers'
import type { Purse, Who } from '../game/types'
import { isBig, UPGRADE } from '../game/upgrades'
import { Friendly } from './parts'
import { useGame, useGameEvent, useRunner } from './runner'
import { at, CardBack, SiteCard } from './SiteCard'
import town from './town.webp'

/**
 * The ones that change everything. There's only a handful of them all game, so each one has a picture
 * of what's on the other side of it. It's in the dark to begin with, and the lights go on across it as
 * the money comes in.
 */

// ————————————————————————————————————————————————— what's in the pictures

const Popup = ({ look, title, says, pays }: Record<'look' | 'title' | 'says' | 'pays', string>) => (
  <span className={`popup popup-${look}`}>
    <span className="popup-bar">
      <span>{title}</span>
      <b>{pays} ×</b>
    </span>
    <span className="popup-body">{says}</span>
  </span>
)

const Business = () => (
  <>
    <Popup look="pink" title="Lonely?" says="There are ducks in your area." pays="$40" />
    <Popup look="grey" title="Tired of ads?" says="Try our ad blocker. It’s this ad." pays="$75" />
    <Popup look="flash" title="WINNER" says="You are visitor one million!" pays="$250" />
    <Popup look="warn" title="WARNING" says="This box is worth money." pays="$900" />
  </>
)

/** Along the front of the field, with the small ones where they can be seen. */
const ROW = ['corn', 'radish', 'tomato', 'pumpkin', 'sunflower', 'carrot', 'wheat', 'berry']
const Crop = ({ id }: { id: string }) => {
  const draw = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return
      canvas.width = canvas.height = 160
      canvas.getContext('2d')!.drawImage(cropPicture(id, 3, false, 160), 0, 0)
    },
    [id]
  )
  return <canvas ref={draw} />
}
const Field = () => (
  <>
    <i className="big-sun" />
    <i className="big-hill" />
    {[0, 1].map((row) => (
      <span key={row} className="big-row">
        {(row ? ROW : ROW.toReversed()).map((id, index) => (
          <span key={id} style={at(index)}>
            <Crop id={id} />
          </span>
        ))}
      </span>
    ))}
  </>
)

/** The dog's the one who's coming. Nobody's been introduced to the rest of them yet. */
const WAITING: Who[] = ['owl', 'frog', 'goose', 'cat', 'dog', 'rabbit', 'parrot', 'mole', 'pigeon']
const Friends = () => (
  <>
    {WAITING.map((who, index) => (
      <span
        key={who}
        className="big-friend"
        data-first={who === 'dog' || undefined}
        style={at(index)}
      >
        <Friendly who={who} />
      </span>
    ))}
  </>
)

/** A few that are worth having, and some that could be anything. */
const FAN = [-1, 0, 26, 29, 24, 1, -1]
const Fan = () => (
  <>
    {FAN.map((site, index) => (
      <span key={index} className="big-card" style={at(index - (FAN.length - 1) / 2)}>
        {site < 0 ? <CardBack /> : <SiteCard card={{ site, level: 1, by: 0 }} small />}
      </span>
    ))}
  </>
)

const Town = () => (
  // eslint-disable-next-line @next/next/no-img-element -- it's one small picture, at one size
  <img src={town.src} width={town.width} height={town.height} alt="" draggable={false} />
)

const CROWN: Crown = { x: 50, y: 40, round: 33, dip: 9, turn: 0.2, lit: true }
const Gold = () => {
  const draw = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    canvas.width = 400
    canvas.height = 240
    const pen = canvas.getContext('2d')!
    pen.scale(4, 4)
    drawCrown(pen, 'back', CROWN)
    drawCrown(pen, 'front', CROWN)
  }, [])
  return (
    <>
      <i className="big-world" />
      <canvas ref={draw} />
    </>
  )
}

const PICTURES: Record<string, () => ReactNode> = {
  ads: Business,
  farm: Field,
  help: Friends,
  rivals: Fan,
  screen: Town,
  crown: Gold,
}

// ————————————————————————————————————————————————— the card

const UNIT: Record<Purse, string> = {
  visits: 'visits',
  cash: 'cash',
  votes: 'votes',
  mine: 'clicks',
}

/** About how long there is to go, in steps, so that it isn't always changing its mind. */
const about = (seconds: number) => {
  if (seconds > 3600) return ''
  if (seconds > 90) return `about ${Math.round(seconds / 60)} min to go`
  return `about ${Math.max(5, Math.ceil(seconds / 10) * 10)}s to go`
}

/** They're only announced the once, however many times somebody looks at another tab. */
const announced = new Set<string>()

export const Big = ({ id }: { id: string }) => {
  const { act } = useRunner()
  const one = UPGRADE[id]
  const can = useGame((game) => game.canAfford(one))
  const cost = useGame((game) => game.cost(one))
  const part = useGame((game) =>
    Math.min(1, Math.round((game.purse(one) / game.cost(one)) * 200) / 200)
  )
  const wait = useGame((game) => about(game.until(one)))
  const fresh = useGame((game) => !game.state.noticed[id])
  useEffect(() => {
    if (!fresh || announced.has(id)) return
    announced.add(id)
    sound.arrives()
    act((game) => game.notice(id))
  }, [act, fresh, id])
  const Inside = PICTURES[id]
  return (
    <li className="big-in">
      <button
        className="big"
        data-big={id}
        data-can={can || undefined}
        aria-disabled={!can}
        style={{ '--part': part } as CSSProperties}
        onClick={() => act((game) => game.buy(id))}
      >
        <span className="big-picture" aria-hidden>
          <span className="big-scene">
            <Inside />
          </span>
          <i className="big-dark" />
        </span>
        <span className="big-words">
          <i>{one.opens ? `Unlocks ${one.opens}` : 'There’s only one'}</i>
          <b>{one.title}</b>
          <span>{one.does}</span>
        </span>
        <span className="big-price" data-purse={one.purse}>
          <b>
            {one.purse === 'cash' ? money(cost) : short(cost)} <small>{UNIT[one.purse]}</small>
          </b>
          <small>{can ? 'Get it' : wait}</small>
        </span>
      </button>
    </li>
  )
}

// ————————————————————————————————————————————————— getting one

const FLIES = 720

/** A copy of something, drawings and all, for when the real one's about to go. */
const copy = (from: HTMLElement) => {
  const to = from.cloneNode(true) as HTMLElement
  const drawn = from.querySelectorAll('canvas')
  for (const [index, canvas] of to.querySelectorAll('canvas').entries()) {
    const { width, height } = drawn[index]
    if (width && height) canvas.getContext('2d')?.drawImage(drawn[index], 0, 0)
  }
  return to
}

/** What was in the picture goes up to the top of the list, and that's what the new tab is. */
export const useLanding = (landed: (id: string) => void) =>
  useGameEvent((event) => {
    if (event.type !== 'bought' || !event.first || !UPGRADE[event.id]) return
    if (!isBig(UPGRADE[event.id])) return
    const { id } = event
    const from = document.querySelector<HTMLElement>(`[data-big='${id}'] .big-picture`)
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!from || still || !UPGRADE[id].opens) return landed(id)
    const start = from.getBoundingClientRect()
    const flying = copy(from)
    flying.classList.add('big-flying')
    flying.dataset.big = id
    Object.assign(flying.style, {
      left: `${start.left}px`,
      top: `${start.top}px`,
      width: `${start.width}px`,
      height: `${start.height}px`,
    })
    from.closest('.pc')!.append(flying)
    // The tab isn't there to go to until the list's caught up.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const tab = document.querySelector(`.tabs [data-opens='${id}']`)
        const end = (tab ?? from).getBoundingClientRect()
        const x = end.left + end.width / 2 - start.left - start.width / 2
        const y = end.top + end.height / 2 - start.top - start.height / 2
        const scale = Math.max(0.12, end.width / start.width)
        flying.animate(
          [
            { transform: 'none', easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' },
            {
              transform: 'translateY(-10px) scale(1.06)',
              offset: 0.32,
              easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)',
            },
            { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 1, offset: 0.97 },
            { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 0 },
          ],
          { duration: FLIES, fill: 'forwards' }
        ).onfinish = () => {
          flying.remove()
          landed(id)
        }
      })
    )
  })

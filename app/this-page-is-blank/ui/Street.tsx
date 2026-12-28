import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { at as place } from '../fx/scene/land'
import * as streets from '../game/jobs/streets'
import * as world from '../game/jobs/world'
import { money, short } from '../game/numbers'
import { CAUSES, FRIEND_NAMES } from '../game/story'
import { AREAS, GATHERS, PLACED, STEPS, type Spot } from '../game/streets'
import type { Mark } from './gaze'
import { useGame, useGameEvent, useRunner } from './runner'

/**
 * Everything that's written in the town itself. Each thing's pinned to a spot out there, and goes
 * along with it when the camera moves. If the spot's off the side it waits at the edge, so nothing
 * that matters can be missed by looking the other way.
 */

const Pin = ({
  spot: { angle, far },
  high,
  edge,
  className,
  children,
}: {
  spot: Spot
  /** How far off the ground. */
  high: number
  edge?: boolean
  className: string
  children: ReactNode
}) => {
  const { gaze } = useRunner()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const [x, z] = place(angle, far)
    const mark = { box: box.current!, x, y: high, z, edge }
    gaze.marks.add(mark)
    gaze.wake()
    return () => void gaze.marks.delete(mark)
  }, [gaze, angle, far, high, edge])
  return (
    <div ref={box} className={`pin ${className}`}>
      {children}
    </div>
  )
}

const Left = ({ part }: { part: number }) => (
  <i className="left" style={{ '--part': Math.max(0, part) } as CSSProperties} />
)

// ————————————————————————————————————————————————— people with signs

const Protest = () => {
  const { act, gaze } = useRunner()
  const about = useGame(({ state }) => state.world.protest?.about ?? '')
  const met = useGame(({ state }) => !!state.world.protest?.met)
  const left = useGame(
    ({ state }) => Math.ceil(((state.world.protest?.left ?? 0) / world.PROTEST_STAYS) * 60) / 60
  )
  const minder = useGame((game) => world.minder(game))
  // However it ended, there's a moment to see what they all do about it.
  useGameEvent((event) => {
    if (event.type === 'settled') gaze.hold(false)
  })
  if (!about || met) return null
  return (
    <Pin spot={GATHERS[about]} high={4.2} edge className="protest-pin">
      <button
        onClick={() => {
          gaze.goTo(GATHERS[about], 25, 0.27)
          gaze.hold(true)
          act((game) => world.meet(game, true))
        }}
      >
        <b>Protest</b>
        <span>{minder ? `${FRIEND_NAMES[minder]}’s talking to them` : CAUSES[about].about}</span>
        <Left part={left} />
      </button>
    </Pin>
  )
}

// ————————————————————————————————————————————————— where things go

const Placing = () => {
  const { act, gaze } = useRunner()
  const id = useGame(({ state }) => state.town.placing[0] ?? '')
  const busy = useGame((game) => !game.far() || !!game.state.world.protest?.met)
  if (!id || busy) return null
  const { asks, choices } = PLACED[id]
  return (
    <>
      <p className="asks-where" role="status">
        {asks}
      </p>
      {choices.map((one, at) => (
        <Pin key={`${id}${at}`} spot={one} high={1.2} edge className="place-pin">
          <button
            onClick={() => {
              act((game) => streets.put(game, at))
              gaze.goTo(one, 34)
            }}
          >
            <b>{one.name}</b>
            <span>{one.does}</span>
            {one.upsets && <small>Causes unrest</small>}
          </button>
        </Pin>
      ))}
    </>
  )
}

// ————————————————————————————————————————————————— neighbourhoods

/** How to get the next bit of one. It's the same in the list as it is out there. */
export const WinIt = ({ area }: { area: number }) => {
  const { act, gaze } = useRunner()
  const steps = useGame((game) => streets.stepsIn(game, area))
  const asks = useGame(({ state }) => state.town.asks[area])
  const can = useGame(({ state }) =>
    asks ? `${+(state.votes >= asks.votes)}${+(state.money >= asks.cash)}` : '00'
  )
  if (steps >= STEPS.length || !asks) return null
  const win = (bought: boolean) => {
    if (can[+bought] !== '1') return
    act((game) => streets.win(game, area, bought))
    gaze.goTo({ angle: AREAS[area].angle, far: 21 }, 40)
  }
  return (
    <div className="win-it">
      <button className="mini" aria-disabled={can[0] !== '1'} onClick={() => win(false)}>
        <b>Win it</b>
        {short(asks.votes)} votes
      </button>
      <button className="mini" aria-disabled={can[1] !== '1'} onClick={() => win(true)}>
        <b>Buy it</b>
        {money(asks.cash)}
        <small>Causes unrest</small>
      </button>
    </div>
  )
}
export const Bars = ({ area }: { area: number }) => {
  const steps = useGame((game) => streets.stepsIn(game, area))
  return (
    <span className="area-bars" role="img" aria-label={`${steps} of ${STEPS.length} his`}>
      {STEPS.map((_, at) => (
        <i key={at} data-on={at < steps || undefined} />
      ))}
    </span>
  )
}
/** What there is to get, or what's been got. */
export const useNext = (area: number) => {
  const steps = useGame((game) => streets.stepsIn(game, area))
  const minder = useGame((game) => streets.minders(game)[area])
  if (steps < STEPS.length) return `${STEPS[steps].wins}: visits +${streets.LIFTS * 100}%`
  return minder ? `All his. ${FRIEND_NAMES[minder]} looks after it` : 'All his'
}

const Card = ({ area }: { area: number }) => {
  const { act, gaze } = useRunner()
  const next = useNext(area)
  return (
    <Pin spot={{ angle: AREAS[area].angle, far: 18 }} high={3.5} edge className="area-pin">
      <div className="area-card" role="dialog" aria-label={AREAS[area].name}>
        <button className="shut" aria-label="Close" onClick={() => act(() => gaze.home())}>
          ×
        </button>
        <b>{AREAS[area].name}</b>
        <Bars area={area} />
        <p>{next}</p>
        <WinIt area={area} />
      </div>
    </Pin>
  )
}

// ————————————————————————————————————————————————— all of it

/** Seconds that anybody goes on for. */
const TALKS = 2.1

export const Street = () => {
  const { act, gaze } = useRunner()
  const there = useGame(({ state }) => state.stage === 'world')
  const area = useGame(() => gaze.area)
  const away = useGame(() => gaze.away)
  const met = useGame(({ state }) => !!state.world.protest?.met)
  const says = useRef<HTMLParagraphElement>(null)
  const words = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    let mark: Parameters<typeof gaze.marks.add>[0] | null = null
    let timer = 0
    const stop = () => {
      if (mark) gaze.marks.delete(mark)
      if (says.current) delete says.current.dataset.on
    }
    gaze.tells((text, x, y, z) => {
      if (!says.current || !words.current) return
      stop()
      clearTimeout(timer)
      words.current.textContent = text
      mark = { box: says.current, x, y, z }
      gaze.marks.add(mark)
      says.current.dataset.on = ''
      gaze.wake()
      timer = window.setTimeout(stop, TALKS * 1000)
    })
    return () => {
      clearTimeout(timer)
      stop()
      gaze.tells(() => {})
    }
  }, [gaze])
  // Nothing's waiting for them there once it's been dealt with.
  useEffect(() => {
    if (!there) gaze.home()
  }, [gaze, there])
  return (
    <div className="street">
      <p ref={says} className="pin says" aria-hidden>
        <span ref={words} />
      </p>
      {there && (
        <>
          <Protest />
          <Placing />
          {area >= 0 && !met && <Card key={area} area={area} />}
          {away && !met && (
            <button className="look-back" onClick={() => act(() => gaze.home())}>
              Back to the website
            </button>
          )}
        </>
      )}
    </div>
  )
}

type Box = { left: number; top: number; wide: number; high: number }
const sizes = new WeakMap<HTMLElement, { wide: number; high: number }>()
const measured = (box: HTMLElement) => {
  const inside = box.firstElementChild as HTMLElement | null
  const size = { wide: inside?.offsetWidth ?? 0, high: inside?.offsetHeight ?? 0 }
  if (size.wide) sizes.set(box, size)
  return size
}
const taken: Box[] = []

/** Puts everything that's pinned where it goes. It's called for every frame that the camera moves. */
export const pinUp = (
  marks: Iterable<Mark>,
  see: (x: number, y: number, z: number) => { x: number; y: number; w: number },
  { wide, tall, low }: { wide: number; tall: number; low: number }
) => {
  taken.length = 0
  for (const { box, x, y, z, edge } of marks) {
    const seen = see(x, y, z)
    let across = ((seen.x + 1) * wide) / 2
    let down = ((1 - seen.y) * tall) / 2
    let off = ''
    if (edge) {
      // It has to fit on, whatever size it is. That's kept, because asking means laying it all out.
      const size = sizes.get(box) ?? measured(box)
      const room = size.wide / 2 + 10
      // Below whatever's being asked, and above whoever's standing on his box.
      const [over, below] = wide > 760 ? [130, 84] : [104, 60]
      const least = size.high + over
      const most = Math.max(least + 2, tall - low - below)
      if (seen.w < 0) across = seen.x < 0 ? -1e4 : 1e4
      const [a, b] = [across, down]
      across = Math.max(room, Math.min(wide - room, across))
      down = Math.max(least, Math.min(most, seen.w < 0 ? most : down))
      // No two of them can be in the same place. The second one goes underneath, or over the top.
      for (const one of taken) {
        const left = across - size.wide / 2
        const beside = left > one.left + one.wide || left + size.wide < one.left
        if (beside || down - size.high > one.top + one.high || down < one.top) continue
        const under = one.top + one.high + size.high + 8
        down = under < most ? under : one.top - 8
      }
      taken.push({
        left: across - size.wide / 2 - 5,
        top: down - size.high,
        wide: size.wide + 10,
        high: size.high,
      })
      const sideways = Math.abs(a - across) > 30
      if (sideways) off = a < across ? 'left' : 'right'
      else if (Math.abs(b - down) > 60) off = 'far'
    }
    const hide = !edge && (seen.w < 0 || Math.abs(seen.x) > 1.1 || Math.abs(seen.y) > 1.1)
    const to = hide
      ? 'translate(-999px, 0)'
      : `translate(${across.toFixed(1)}px, ${down.toFixed(1)}px)`
    if (box.style.transform !== to) box.style.transform = to
    if ((box.dataset.off ?? '') !== off) {
      if (off) box.dataset.off = off
      else delete box.dataset.off
    }
  }
}

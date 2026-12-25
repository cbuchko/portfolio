import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { LAST_PULLS, START_LEFT } from '../game/engine'
import { LAST_WEBSITE, WEBSITES } from '../game/words'
import { makePlanet, type Paints, type PlanetLook } from '../fx/planet'
import type { Stage } from '../fx/stage'
import { Feed } from './Jobs'
import { Logo, Portrait } from './parts'
import { Counter, Rate, Refresh, Says } from './Site'
import { siteBox } from './Roamers'
import { useFrame, useGame, useGameEvent, useRunner } from './runner'

/** What colour the air is, from the look the last version had. */
const AIR: [number, number, number][] = [
  [0.35, 0.95, 0.65],
  [1, 0.45, 0.75],
  [1, 0.55, 0.3],
]

/** Whatever the page was painted when it went round. */
const paintsOf = (element: Element): Paints => {
  const style = getComputedStyle(element.closest('.pc')!)
  const get = (name: string) => style.getPropertyValue(name).trim()
  return {
    ground: get('--ground') || '#ff5a3c',
    dark: get('--black') || '#120f0e',
    boxes: ['--t1', '--t2', '--t3', '--t4', '--t5'].map(get).filter(Boolean),
  }
}

const Drifter = ({
  id,
  name,
  weight,
  spots,
}: {
  id: number
  name: number
  weight: number
  spots: RefObject<Map<number, HTMLElement>>
}) => {
  const { act } = useRunner()
  const linked = useGame(({ state }) => state.space.list.find((one) => one.id === id)?.linked)
  const broken = useGame(({ state }) => state.space.list.find((one) => one.id === id)?.broken)
  return (
    <button
      ref={(element) => {
        if (!element) return
        const map = spots.current
        map.set(id, element)
        return () => void map.delete(id)
      }}
      className="drifter"
      data-weight={weight}
      data-linked={linked || undefined}
      data-broken={broken || undefined}
      onPointerDown={() => act((game) => game.link(id))}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') act((game) => game.link(id))
      }}
    >
      <i>
        <b />
        <b />
        <b />
      </i>
      <span>{broken ? 'Come loose! Click it' : WEBSITES[Math.floor(name / 100)][name % 100]}</span>
    </button>
  )
}

/** The site, once it has got too heavy to be flat, and then too heavy to be anything. */
export const Space = ({ stageRef }: { stageRef: RefObject<Stage | null> }) => {
  const { game, act } = useRunner()
  const canvas = useRef<HTMLCanvasElement>(null)
  const planet = useRef<ReturnType<typeof makePlanet>>(null)
  const last = useRef<HTMLDivElement>(null)
  const spots = useRef(new Map<number, HTMLElement>())
  const look = useRef<PlanetLook>({
    air: 0,
    night: 0.15,
    ring: 0,
    hole: game.state.era === 8 ? 1 : 0,
    bump: 0,
    tint: AIR[game.state.looks[6] ?? 0],
  })
  const cities = useRef(-1)
  const hole = useGame(({ state }) => state.era === 8)
  const drifters = useGame(({ state }) => state.space.list)
  const orbit = useGame((now) => now.has('orbit'))
  const busy = useGame(({ state }) => state.space.list.filter(({ linked }) => linked).length)
  const cables = useGame((now) => now.cables())
  const ending = useGame(({ state }) => state.space.last)
  const left = useGame(({ state }) =>
    state.space.last >= 0 || state.era === 8 ? 1 : Math.max(2, Math.floor(10 ** state.space.left))
  )
  const box = useRef({ at: -1, left: 0, top: 0, width: 0, height: 0 })

  useEffect(() => {
    planet.current = canvas.current && makePlanet(canvas.current, paintsOf(canvas.current))
  }, [])
  useGameEvent((event) => {
    if (event.type === 'swallowed') look.current.bump = 1
  })
  useFrame((dt, now) => {
    const { state } = game
    const want = {
      air: game.has('air') ? 1 : 0,
      night: game.has('lights') ? 1 : 0.15,
      ring: game.has('ring') ? 1 : 0,
      hole: state.era === 8 ? 1 : 0,
    }
    const now_ = look.current
    const ease = Math.min(1, dt * 0.9)
    now_.air += (want.air - now_.air) * ease
    now_.night += (want.night - now_.night) * ease
    now_.ring += (want.ring - now_.ring) * ease
    now_.hole = Math.min(1, want.hole ? now_.hole + dt * 0.42 : 0)
    now_.bump *= Math.max(0, 1 - dt * 6)
    // Its cities are drawn again every few, not every one.
    const lamps = Math.floor((state.owned.city ?? 0) / 8) * 8
    if (lamps !== cities.current && planet.current) {
      cities.current = lamps
      if (lamps) planet.current.settle(lamps)
    }
    planet.current?.draw(now, now_)

    if (box.current.at < 0 || now - box.current.at > 800) box.current = { at: now, ...siteBox() }
    const { left: x, top: y, width, height } = box.current
    const middle = { x: x + width / 2, y: y + height / 2, r: Math.min(width, height) * 0.25 }
    if (!stageRef.current) return
    stageRef.current.planet = now_.hole
      ? { ...middle, r: middle.r * Math.max(0.05, 1 - now_.hole) }
      : middle
    const reach = { x: width / 2 - Math.min(70, width * 0.13), y: height / 2 - 74 }
    const tethers: Stage['tethers'] = []
    const at = (angle: number, distance: number) => ({
      x: middle.x + Math.cos(angle) * (middle.r * 0.9 + (reach.x - middle.r * 0.9) * distance),
      y: middle.y + Math.sin(angle) * (middle.r * 0.9 + (reach.y - middle.r * 0.9) * distance),
    })
    for (const { id, angle, distance, linked, broken } of state.space.list) {
      const element = spots.current.get(id)
      if (!element) continue
      const spot = at(angle, Math.max(0, distance))
      const size = 0.45 + 0.55 * Math.min(1, Math.max(0, distance) * 2.2)
      element.style.transform = `translate(${spot.x - x}px, ${spot.y - y}px) translate(-50%, -50%) scale(${size})`
      if (linked) tethers.push({ ...spot, broken, pull: 0.12 })
    }
    if (state.space.last >= 0 && state.era === 7 && last.current) {
      const pulled = state.space.last / LAST_PULLS
      const spot = at(-0.72 + Math.sin(now / 2400) * 0.04, 0.95 * (1 - pulled))
      last.current.style.transform = `translate(${spot.x - x}px, ${spot.y - y}px) translate(-50%, -50%) rotate(${Math.sin(now / 60) * pulled * 5}deg) scale(${1 - pulled * 0.45})`
      tethers.push({ ...spot, broken: false, pull: 0 })
    }
    stageRef.current.tethers = tethers
  })

  return (
    <div className="space" data-hole={hole || undefined}>
      <canvas ref={canvas} className="planet-canvas" />
      <button
        className="planet"
        aria-label="Refresh. It pulls on every cable."
        onClick={() => act((now) => now.refresh())}
      />
      {!hole &&
        drifters.map(({ id, name, weight }) => (
          <Drifter key={id} id={id} name={name} weight={weight} spots={spots} />
        ))}
      {!hole && ending >= 0 && (
        <div ref={last} className="drifter last" data-linked>
          <i>
            <b />
            <b />
            <b />
          </i>
          <span>{LAST_WEBSITE}</span>
        </div>
      )}
      <div className="space-top">
        {!hole && <Portrait bare sharp={160} />}
        <Says />
      </div>
      <div className="space-count">
        <Counter />
        <Rate />
        {!hole && (
          <p
            className="left"
            style={{ '--left': 1 - Math.log10(left) / START_LEFT } as CSSProperties}
          >
            <span>
              Other websites left: <b>{left.toLocaleString('en-US')}</b>
            </span>
            <i />
            {ending < 0 ? (
              <small>
                {busy} of {cables} {cables === 1 ? 'cable' : 'cables'} in use. Click a website to
                link it, click the planet to pull.
              </small>
            ) : (
              <small>Click the planet. Pull.</small>
            )}
          </p>
        )}
        {hole && <Refresh />}
      </div>
      {!hole && ending < 0 && (
        <div className="space-mods">
          <Feed />
        </div>
      )}
      {!hole && orbit && <Satellites />}
      {/* It's still in there. */}
      {hole && (
        <div className="shine" aria-hidden>
          <i />
          <i />
        </div>
      )}
    </div>
  )
}

/** They paid extra to go round. */
const Satellites = () => {
  const signed = useGame(({ state }) => state.sponsors.signed)
  return (
    <div className="satellites" aria-hidden>
      {signed.map((brand, index) => (
        <span key={brand} style={{ '--at': index / signed.length } as CSSProperties}>
          <Logo brand={brand} />
        </span>
      ))}
    </div>
  )
}

import { useEffect, useRef, type ReactNode } from 'react'
import type { Landmark } from '../fx/landmarks'
import { makePlanet, type Ground } from '../fx/planet'
import { makeSkyline, type Built } from '../fx/skyline'
import { makeWorld, screenAt, type WorldLook } from '../fx/world'
import type { Game } from '../game/engine'
import * as world from '../game/jobs/world'
import { MEDDLES } from '../game/story'
import { UNDOING } from '../game/upgrades'
import { ADS } from '../game/words'
import { Logo, Portrait } from './parts'
import { useFrame, useGame, useRunner } from './runner'

/** How big the site's drawn, for how far back the camera is. */
export const scaleFor = (zoom: number) => (zoom ? Math.exp(-2.3 * zoom - 0.9 * zoom ** 3) : 1)

const lookFor = (game: Game): WorldLook => {
  const on = (id: string) => +game.shows(id)
  const wells = game.many('well')
  const bad = game.visiting < 0 ? game.state.world.unrest : 0.6 * on('president')
  return {
    scale: scaleFor(game.zoom()),
    smog: Math.min(
      1,
      on('techco') * 0.08 +
        on('oil') * 0.2 +
        Math.min(0.3, wells * 0.025) +
        on('compulsory') * 0.14 +
        on('forest') * 0.14 +
        on('neighbours') * 0.22
    ),
    fire: on('president') * Math.min(1, bad * 0.8 + on('neighbours') * 0.35),
    town: Math.min(
      1,
      0.1 + on('techco') * 0.25 + on('oil') * 0.2 + on('president') * 0.3 + on('election') * 0.15
    ),
    forest: on('forest'),
    tech: on('techco'),
    works: Math.min(1, on('overseas') * 0.3 + on('oil') * 0.35 + on('compulsory') * 0.35),
    army: on('neighbours'),
    drones: on('drones'),
    banners: on('president'),
    crowd: Math.min(
      1,
      (game.state.world.protest ? 0.7 : 0) +
        (game.state.world.speech ? 0.35 : 0) +
        on('compulsory') * 0.45 +
        Math.min(0.4, (game.many('rally') + game.many('parade')) * 0.04)
    ),
    wells,
    statues: game.many('statue'),
    name: on('rename'),
    hall: on('mayor'),
    bank: on('treasury'),
    island: on('island'),
    lunch: on('lunch'),
    papers: on('papers'),
    school: on('schoolbooks'),
    loud: on('compulsory'),
    judges: on('judges'),
    weather: on('weather'),
    locked: on('election'),
    selling: on('selloff'),
    sold: on('selloff') * game.state.town.sold,
    taxes: game.many('tax'),
    envelopes: game.many('envelope'),
    ballots: game.many('ballots'),
    balloons: game.many('parade'),
    holidays: game.many('holiday'),
  }
}

/** What he bought that's still standing. Each thing that's put right takes some of it down. */
const builtBy = (game: Game): Built[] => {
  const built: Built[] = []
  const put = (what: Landmark, by: string, until: string, most = 1) => {
    if (!game.owns(by) || game.shows(until)) return
    const many = Math.max(1, game.count(by))
    built.push({ what, many, times: Math.min(most, many) })
  }
  put('hall', 'mayor', 'u-election')
  put('bank', 'tax', 'u-election')
  put('tower', 'techco', 'u-sponsors', 1)
  put('envelopes', 'envelope', 'u-sponsors', 3)
  put('island', 'island', 'u-sponsors')
  put('factory', 'overseas', 'u-wells', 1)
  put('well', 'well', 'u-wells', 9)
  put('board', 'selloff', 'u-sites')
  put('lobster', 'lunch', 'u-sponsors')
  put('ballots', 'ballots', 'u-election', 2)
  put('papers', 'papers', 'u-posts')
  put('school', 'schoolbooks', 'u-posts')
  put('loud', 'compulsory', 'u-ads')
  put('court', 'judges', 'u-election')
  put('cloud', 'weather', 'u-wells')
  put('drone', 'drones', 'u-friends')
  put('tank', 'neighbours', 'u-friends')
  put('locked', 'election', 'u-election')
  put('balloon', 'parade', 'u-photos', 4)
  put('statue', 'statue', 'u-photos', 9)
  return built
}

const groundFor = (game: Game, paints: Ground['paints']): Ground => {
  const left = 1 - game.undone() / UNDOING.length
  return {
    // The photos are what's covering most of it, and they're the last to go.
    pages: game.shows('u-photos') ? 0 : 0.35 + left * 0.65,
    lamps: 0.35 + left * 0.65,
    oil: game.shows('u-wells') ? 0 : 1,
    name: game.owns('rename') && !game.shows('u-election') ? 'RUMMAGETON' : '',
    paints,
  }
}

const paintsOf = (element: Element): Ground['paints'] => {
  const style = getComputedStyle(element)
  const get = (name: string, or: string) => style.getPropertyValue(name).trim() || or
  return [get('--ground', '#0d0b0a'), get('--ink', '#f4efe6'), get('--pop', '#e8a33d')]
}

/** Everybody who paid to be seen with him, going round and round. */
const Satellites = () => {
  const ring = useRef<HTMLDivElement>(null)
  const signed = useGame(({ state }) => state.sponsors.signed.slice(-16).join())
  const gone = useGame((game) => game.shows('u-sponsors'))
  const ads = useGame((game) => !game.shows('u-ads'))
  useFrame((_, now) => {
    const box = ring.current
    if (!box) return
    const r = Math.min(box.clientWidth, box.clientHeight) * 0.28
    const all = [...box.children] as HTMLElement[]
    all.forEach((one, at) => {
      const angle = now / 16000 + (at / all.length) * Math.PI * 2
      const far = gone ? 6 : 1.95 + (at % 3) * 0.14
      const depth = Math.sin(angle)
      const x = Math.cos(angle) * r * far
      const y = depth * r * far * 0.42 - Math.cos(angle) * r * 0.5
      const behind = depth < 0 && Math.hypot(x, y) < r * 1.02
      one.style.transform = `translate(${x}px, ${y}px) scale(${0.8 + depth * 0.3})`
      one.style.opacity = behind ? '0' : gone ? '0' : '1'
    })
  })
  return (
    <div className="satellites" ref={ring} aria-hidden>
      {signed
        .split(',')
        .filter(Boolean)
        .map((brand, at) => (
          <span key={at}>
            <Logo brand={+brand} />
          </span>
        ))}
      {ads &&
        [3, 11, 19, 26].map((ad) => (
          <span key={`ad-${ad}`} className="orbit-ad">
            <b>{ADS[ad % ADS.length].title}</b>
            {ADS[ad % ADS.length].button}
          </span>
        ))}
    </div>
  )
}

/** Him, coming in from the side to put something back. Press until he lets go. */
const Meddling = () => {
  const { act } = useRunner()
  const meddle = useGame(({ state }) => state.planet.meddle)
  if (!meddle) return null
  return (
    <button
      className="meddle"
      data-from={meddle.what}
      style={
        {
          '--left': meddle.pushes / world.PUSHES,
          '--time': meddle.left / world.MEDDLE_LASTS,
        } as React.CSSProperties
      }
      onClick={() => act((game) => world.push(game))}
      key={meddle.id}
    >
      <span className="meddle-face">
        <Portrait bare sharp={320} />
      </span>
      <span className="meddle-says">
        {MEDDLES[meddle.line]}
        <b>Push him off: {meddle.pushes} more</b>
        <i />
      </span>
    </button>
  )
}

/**
 * The website, and whatever's round it. To begin with that's nothing at all, because the website is
 * the whole view. As the camera goes back it turns out to be one screen on one hill, and it never
 * cuts: it's the same page, getting smaller, all the way up.
 */
export const World = ({ children }: { children: ReactNode }) => {
  const { game } = useRunner()
  const land = useRef<HTMLCanvasElement>(null)
  const space = useRef<HTMLCanvasElement>(null)
  const tops = useRef<HTMLCanvasElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const painter = useRef<ReturnType<typeof makeWorld> | null>(null)
  const planet = useRef<ReturnType<typeof makePlanet> | null>(null)
  const skyline = useRef<ReturnType<typeof makeSkyline> | null>(null)
  const now = useRef<WorldLook | null>(null)
  const sky = useRef({ up: 0, near: 1, air: 0, smoke: 1, ring: 1, bump: 0, lean: 0, to: 0 })
  const up = useGame((one) => one.shows('crown') && one.state.stage !== 'blank')
  const undone = useGame((one) => UNDOING.map((id) => +one.shows(id)).join(''))

  useEffect(() => {
    const move = ({ clientX }: PointerEvent) => {
      sky.current.to = (clientX / innerWidth) * 2 - 1
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  // The ground's drawn again whenever something comes off it.
  useEffect(() => {
    if (!up || !space.current || !screen.current) return
    const ground = groundFor(game, paintsOf(screen.current))
    if (planet.current) planet.current.settle(ground)
    else planet.current = makePlanet(space.current, ground)
  }, [up, undone, game])

  useFrame((dt, time) => {
    const to = lookFor(game)
    now.current ??= { ...to }
    const look = now.current
    const fast = game.state.stage === 'ending' ? 2.6 : 0.55
    const ease = 1 - Math.exp(-dt * fast)
    for (const key in to) {
      const name = key as keyof WorldLook
      // The camera goes by how much smaller things are, not by how many pixels.
      if (name === 'scale')
        look.scale = Math.exp(
          Math.log(look.scale) + (Math.log(to.scale) - Math.log(look.scale)) * ease
        )
      else look[name] += (to[name] - look[name]) * ease
    }
    if (to.scale === 1 && look.scale > 0.998) look.scale = 1
    const air = sky.current
    air.lean += (air.to - air.lean) * Math.min(1, dt * 2)
    air.up += ((up ? 1 : 0) - air.up) * Math.min(1, dt * (up ? 0.8 : 3))
    air.near += ((up ? 0 : 1) - air.near) * Math.min(1, dt * (up ? 0.45 : 2))

    if (screen.current) {
      const view = screen.current.parentElement!
      const { x, y } = screenAt(look.scale, view.clientWidth, view.clientHeight)
      screen.current.style.transform =
        look.scale === 1 ? '' : `translate(${x}px, ${y}px) scale(${look.scale})`
      screen.current.style.opacity = String(1 - Math.min(1, air.up * 1.6))
      screen.current.style.visibility = air.up > 0.7 ? 'hidden' : ''
    }
    if (land.current && look.scale < 1 && air.up < 0.98) {
      painter.current ??= makeWorld(land.current)
      painter.current.draw(time, look, air.lean)
    }
    if (space.current) {
      space.current.style.opacity = String(Math.min(1, air.up * 1.3))
      if (tops.current) tops.current.style.opacity = space.current.style.opacity
      if (up || air.up > 0.02) {
        const left = 1 - game.undone() / UNDOING.length
        const soft = Math.min(1, dt * 0.7)
        air.smoke += ((game.shows('u-wells') ? 0 : 1) - air.smoke) * soft
        air.ring += ((game.shows('u-photos') ? 0 : 1) - air.ring) * soft
        air.bump = Math.max(0, air.bump - dt * 5)
        planet.current?.draw(time, {
          air: 1,
          night: 0.4 + left * 0.8,
          ring: air.ring,
          smoke: air.smoke,
          bump: 0,
          near: Math.max(0, air.near),
          tint: [0.36 + air.smoke * 0.5, 0.62 - air.smoke * 0.2, 1 - air.smoke * 0.7],
        })
        if (tops.current) {
          skyline.current ??= makeSkyline(tops.current)
          skyline.current(time, dt, Math.max(0, air.near), up ? builtBy(game) : [])
        }
      }
    }
  })

  return (
    <>
      <canvas className="land" ref={land} aria-hidden />
      <div className="screen" ref={screen}>
        {children}
      </div>
      <canvas className="space" ref={space} aria-hidden data-up={up || undefined} />
      <canvas className="space tops" ref={tops} aria-hidden data-up={up || undefined} />
      {up && <Satellites />}
      <Meddling />
    </>
  )
}

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { makeScene, pageAt, type Scene, type Sight } from '../fx/scene'
import { makePlain } from '../fx/scene/plain'
import type { Look, Owned } from '../fx/scene/town'
import type { Game } from '../game/engine'
import * as world from '../game/jobs/world'
import { MEDDLES } from '../game/story'
import { UNDOING, UPGRADE, WORLDLY } from '../game/upgrades'
import { Portrait } from './parts'
import { useFrame, useGame, useRunner } from './runner'

/** How big the site's drawn, for how far back the camera is. */
export const scaleFor = (zoom: number) => (zoom ? Math.exp(-2.3 * zoom - 0.9 * zoom ** 3) : 1)

/** What gets taken down with each thing that's put right. */
const GOES_WITH: Record<string, string[]> = {
  'u-ads': ['compulsory', 'mast', 'morebars', 'horns', 'rally'],
  'u-wells': ['oil', 'well', 'overseas', 'weather', 'forest'],
  'u-sponsors': ['techco', 'envelope', 'island', 'lunch', 'satellite', 'spaceads', 'beams'],
  'u-friends': ['drones', 'neighbours', 'holiday'],
  'u-posts': ['papers', 'schoolbooks', 'park', 'coaster', 'nightshow'],
  'u-sites': ['selloff', 'president'],
  'u-election': ['mayor', 'treasury', 'tax', 'ballots', 'judges', 'election', 'rename'],
  'u-photos': ['statue', 'goldplate', 'plinths', 'parade'],
}

const SPREAD = WORLDLY.filter((id) => !UPGRADE[id].boosts).length + 4

/** Everything that's out there, going by what he's bought and hasn't had taken off him. */
const lookFor = (game: Game): Look => {
  const gone = new Set(UNDOING.filter((id) => game.shows(id)).flatMap((id) => GOES_WITH[id] ?? []))
  const owned: Owned = {}
  let had = 0
  let extra = 0
  for (const id of WORLDLY) {
    if (!game.shows(id)) continue
    const many = UPGRADE[id].grows ? game.many(id) : 1
    if (gone.has(id)) continue
    owned[id] = many
    // Making something better doesn't make the town any bigger.
    if (UPGRADE[id].boosts) continue
    had += 1
    extra += Math.min(12, many - 1)
  }
  const left = 1 - UNDOING.filter((id) => game.shows(id)).length / UNDOING.length
  const on = (id: string) => +game.shows(id)
  const { protest, speech } = game.state.world
  return {
    owned,
    growth: +(Math.min(1, (had + extra * 0.12) / SPREAD) * (0.25 + 0.75 * left)).toFixed(3),
    takeover: +(
      (on('overseas') * 0.12 +
        on('holiday') * 0.05 +
        on('president') * 0.13 +
        on('satellite') * 0.1 +
        on('judges') * 0.08 +
        on('neighbours') * 0.24 +
        on('election') * 0.16 +
        on('crown') * 0.12) *
      left
    ).toFixed(3),
    crowd: Math.min(
      1,
      on('mayor') * 0.12 +
        (protest ? 0.5 : 0) +
        (speech ? 0.3 : 0) +
        (owned.compulsory ? 0.6 : 0) +
        Math.min(0.3, (game.many('rally') + game.many('parade')) * 0.04)
    ),
    sold: game.state.town.sold,
  }
}

/** The things that change a bit at a time, rather than being there or not. */
const airFor = (owned: Owned) => ({
  smog: Math.min(
    1,
    (owned.techco ? 0.06 : 0) +
      (owned.overseas ? 0.1 : 0) +
      (owned.oil ? 0.16 : 0) +
      Math.min(0.24, (owned.well ?? 0) * 0.02) +
      (owned.forest ? 0.14 : 0) +
      (owned.neighbours ? 0.2 : 0)
  ),
  bare: owned.forest ? 1 : 0,
  oil: owned.oil ? 1 : 0,
})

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
        } as CSSProperties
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

/** Below this the page is only a picture of the page. Nobody could tell, and it's a lot less to draw. */
const PAGE_TO = 0.17
const PAGE_FROM = 0.11

/**
 * The website, and whatever's round it. To begin with that's nothing at all, because the website is
 * the whole view. As the camera goes back it turns out to be one screen on one hill, and it never
 * cuts: it's the same page and the same world, getting smaller, until you can see all of it.
 */
export const World = ({ children }: { children: ReactNode }) => {
  const { game } = useRunner()
  const land = useRef<HTMLCanvasElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | ReturnType<typeof makePlain> | null>(null)
  const at = useRef({ zoom: -1, speed: 0, lean: 0, to: 0, smog: 0, bare: 0, oil: 0, checked: 0 })
  // It's all made ready a bit before it's wanted, while there's nothing much else going on.
  const soon = useGame((one) => one.has('screen') || one.has('sequence') || one.has('dark'))

  useEffect(() => {
    const move = ({ clientX }: PointerEvent) => {
      at.current.to = (clientX / innerWidth) * 2 - 1
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  useEffect(() => {
    if (!soon || !land.current) return
    let waiting = 0
    const more = () => {
      if (!land.current) return
      scene.current ??= makeScene(land.current) ?? makePlain(land.current)
      if (!scene.current.ready()) waiting = window.setTimeout(more, 90)
    }
    waiting = window.setTimeout(more, 600)
    return () => clearTimeout(waiting)
  }, [soon])
  useEffect(() => () => scene.current?.stop(), [])

  useFrame((dt, now) => {
    const { current } = at
    const { current: canvas } = land
    const { current: box } = page
    if (!canvas || !box) return
    const to = game.zoom()
    if (current.zoom < 0) current.zoom = to
    // It gets going slowly and it stops slowly. There's never a moment when it sets off.
    const step = Math.min(dt, 0.05)
    const keen = game.state.stage === 'ending' ? 2.4 : 0.95
    current.speed += ((to - current.zoom) * keen * keen - 2 * keen * current.speed) * step
    current.zoom = Math.max(0, Math.min(1, current.zoom + current.speed * step))
    if (Math.abs(to - current.zoom) < 1e-4 && Math.abs(current.speed) < 1e-4) {
      current.zoom = to
      current.speed = 0
    }
    current.lean += (current.to - current.lean) * Math.min(1, dt * 1.6)

    if (!current.zoom) {
      if (box.style.transform) box.style.transform = box.style.visibility = box.style.opacity = ''
      canvas.style.visibility = 'hidden'
      return
    }
    canvas.style.visibility = ''
    scene.current ??= makeScene(canvas) ?? makePlain(canvas)
    if (process.env.NODE_ENV === 'development') Object.assign(window, { scene: scene.current })

    const seconds = now / 1000
    if (seconds > current.checked) {
      current.checked = seconds + 0.2
      scene.current.settle(lookFor(game), seconds)
    }
    const air = airFor(lookFor(game).owned)
    const ease = 1 - Math.exp(-dt * 0.7)
    for (const key of ['smog', 'bare', 'oil'] as const)
      current[key] += (air[key] - current[key]) * ease

    const scale = scaleFor(current.zoom)
    const shown = Math.max(0, Math.min(1, (scale - PAGE_FROM) / (PAGE_TO - PAGE_FROM)))
    const sight: Sight = { ...current, scale, page: shown < 1 ? 1 : 0 }
    const camera = scene.current.draw(seconds, dt, sight)
    if (!camera) return
    box.style.visibility = shown ? '' : 'hidden'
    box.style.opacity = shown < 1 ? String(shown) : ''
    if (shown) box.style.transform = pageAt(camera, canvas.clientWidth, canvas.clientHeight)
  })

  return (
    <>
      <canvas className="land" ref={land} aria-hidden />
      <div className="screen" ref={page}>
        {children}
      </div>
      <Meddling />
    </>
  )
}

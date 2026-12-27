import { useEffect, useRef, type ReactNode } from 'react'
import { makeScene, pageAt, type Scene, type Sight } from '../fx/scene'
import { makePlain } from '../fx/scene/plain'
import type { Look, Owned } from '../fx/scene/town'
import { pictureOf, type Giant } from '../fx/scene/giant'
import type { Game } from '../game/engine'
import { UNDOING } from '../game/fight'
import type { GameState, Mood } from '../game/types'
import { UPGRADE, WORLDLY } from '../game/upgrades'
import { useFrame, useGame, useGameEvent, useRunner } from './runner'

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
  'u-election': ['mayor', 'treasury', 'tax', 'ballots', 'judges', 'election', 'rename', 'crown'],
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

/** How far down the planet goes, to leave room for him over the top of it. */
const LOW = -0.2
const towards = (from: number, to: number, part: number) => from + (to - from) * part

/** How he'd be if nothing took any time. */
const giantFor = ({ planet, stage }: GameState, undone: number): Giant => {
  // On the way back it's only how much of it there is that counts.
  if (stage === 'ending')
    planet = {
      ...planet,
      phase: undone < UNDOING.length ? 'on' : 'beaten',
      attack: null,
      reeling: 0,
    }
  const { attack, phase, time } = planet
  const left = 1 - undone / UNDOING.length
  const beaten = phase === 'beaten'
  const loose = planet.reeling > 0
  const mood: Mood = beaten
    ? 'cross'
    : loose
      ? 'rest'
      : attack && attack.sort !== 'swipe' && attack.sort !== 'windows'
        ? 'cross'
        : 'smile'
  return {
    mood,
    wears: undone < 7 ? 'crown' : 'tie',
    sly: 1,
    size: beaten ? 0.42 : 1.05 + 1.15 * left + (attack?.sort === 'size' ? attack.at * 1.5 : 0),
    up: phase === 'rising' ? Math.max(0, Math.min(1, (time - 0.9) / 4.5)) : 1,
    sits: beaten ? 1 : 0,
    grip: beaten || loose || (phase === 'rising' && time < 5.3) ? 0 : 1,
    swipe: attack?.sort === 'swipe' ? 1 - attack.left / attack.lasts : -1,
    shake: attack && mood === 'cross' ? 0.55 : 0,
    near: 1,
  }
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
  const runner = useRunner()
  const { game } = runner
  const land = useRef<HTMLCanvasElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | ReturnType<typeof makePlain> | null>(null)
  const at = useRef({ zoom: -1, speed: 0, lean: 0, to: 0, smog: 0, bare: 0, oil: 0, checked: 0 })
  const him = useRef<{ giant: Giant | null; nudge: [number, number, number]; low: number }>({
    giant: null,
    nudge: [0, 0, 0],
    low: 0,
  })
  const jolt = useRef(0)
  const clock = useRef(0)
  const drift = useRef(0)
  const calm = useRef(false)
  const town = useRef<Look | null>(null)
  /** Whatever's been stopped on the page until it's near enough to see. */
  const waiting = useRef<Animation[]>([])
  const wake = () => {
    for (const one of waiting.current) one.play()
    waiting.current = []
  }
  useEffect(() => {
    calm.current = matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])
  useGameEvent((event) => {
    if (event.type !== 'boss' || calm.current) return
    if (event.what === 'landed' || event.what === 'slipped') jolt.current = 1
    if (event.what === 'undone') jolt.current = 0.7
  })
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

  /** Him, getting to wherever he's going. Nothing about him changes all at once except his face. */
  const pose = (dt: number) => {
    const { current: one } = him
    const { stage, planet } = game.state
    const back = stage === 'ending'
    if (back && one.giant && !game.shows('crown') && one.giant.up > 0) {
      // Down he goes, the way he came up.
      one.giant = { ...one.giant, up: Math.max(0, one.giant.up - dt * 0.7), grip: 0 }
      one.low = towards(one.low, 0, Math.min(1, dt * 1.2))
      return
    }
    if (stage !== 'planet' && !(back && game.shows('crown'))) {
      one.giant = null
      one.nudge = [0, 0, 0]
      one.low = towards(one.low, 0, Math.min(1, dt * 1.2))
      return
    }
    // Everything on this side of the screen's been paused, and that means him.
    if (!back && planet.frozen > 0) return
    const undone = UNDOING.filter((id) => game.shows(id)).length
    const to = giantFor(game.state, undone)
    const { giant: was } = one
    const part = 1 - Math.exp(-dt * 3.4)
    one.low = towards(one.low, to.sits ? -0.05 : LOW, 1 - Math.exp(-dt * 0.8))
    if (was) {
      to.size = towards(was.size, to.size, part)
      to.sits = towards(was.sits, to.sits, 1 - Math.exp(-dt * 1.3))
      to.grip = towards(was.grip, to.grip, part)
      to.shake = towards(was.shake, to.shake, part)
      // His arm goes back the way it came.
      if (to.swipe < 0 && was.swipe >= 0) to.swipe = was.swipe > 0.05 ? was.swipe - dt * 1.7 : -1
    }
    if (calm.current) to.shake = 0
    one.giant = to
    jolt.current = Math.max(0, jolt.current - dt * 1.7)
    const { attack } = planet
    const [x, y, turn] = attack?.sort === 'shove' ? [attack.x, attack.y, attack.turn] : [0, 0, 0]
    const quick = 1 - Math.exp(-dt * 12)
    const rattle = jolt.current ** 2 * 0.045
    const wobble = (rate: number) => Math.sin(clock.current * rate) * rattle
    const [a, b, c] = one.nudge
    one.nudge = [
      towards(a, x * 2, quick) + wobble(71),
      towards(b, -y * 2, quick) + wobble(83),
      towards(c, (-turn * Math.PI) / 180, quick),
    ]
  }

  useFrame((dt) => {
    const { current } = at
    const { current: canvas } = land
    const { current: box } = page
    if (!canvas || !box) return
    const back = game.state.stage === 'ending'
    const to = game.zoom()
    if (current.zoom < 0) current.zoom = to
    // It gets going slowly and it stops slowly. There's never a moment when it sets off.
    const step = Math.min(dt, 0.05)
    const keen = back ? 1.9 : 0.95
    current.speed += ((to - current.zoom) * keen * keen - 2 * keen * current.speed) * step
    current.zoom = Math.max(0, Math.min(1, current.zoom + current.speed * step))
    if (Math.abs(to - current.zoom) < 1e-4 && Math.abs(current.speed) < 1e-4) {
      current.zoom = to
      current.speed = 0
    }
    current.lean += (current.to - current.lean) * Math.min(1, dt * 1.6)

    if (!current.zoom) {
      if (box.style.transform) box.style.transform = box.style.opacity = ''
      if (box.dataset.far) {
        delete box.dataset.far
        wake()
      }
      runner.rest = 0
      canvas.style.visibility = 'hidden'
      return
    }
    canvas.style.visibility = ''
    scene.current ??= makeScene(canvas) ?? makePlain(canvas)
    if (process.env.NODE_ENV === 'development') Object.assign(window, { scene: scene.current })

    pose(dt)
    // Everything out there goes by this, so that it can be stopped.
    if (!(game.state.stage === 'planet' && game.state.planet.frozen > 0)) clock.current += dt
    // Whatever's going anywhere goes there backwards.
    if (back) drift.current -= dt * 5
    const seconds = clock.current
    if (seconds > current.checked) {
      current.checked = seconds + 0.2
      town.current = lookFor(game)
      scene.current.settle(town.current, seconds)
      // His other faces, before he needs them.
      const { giant } = him.current
      if (giant)
        for (const mood of ['smile', 'cross', 'rest'] as const)
          scene.current.pose(pictureOf({ ...giant, mood }))
    }
    const air = airFor((town.current ??= lookFor(game)).owned)
    const ease = 1 - Math.exp(-dt * 0.7)
    for (const key of ['smog', 'bare', 'oil'] as const)
      current[key] += (air[key] - current[key]) * ease

    const scale = scaleFor(current.zoom)
    const shown = Math.max(0, Math.min(1, (scale - PAGE_FROM) / (PAGE_TO - PAGE_FROM)))
    const sight: Sight = {
      ...current,
      scale,
      page: shown < 1 ? 1 : 0,
      drift: drift.current,
      ...him.current,
    }
    const camera = scene.current.draw(seconds, dt, sight)
    if (!camera) return
    // It's all still there, but nothing on it gets worked out unless somebody can see it.
    const far = !shown ? 'gone' : scale < 0.72 ? 'off' : undefined
    runner.rest = far === 'gone' ? Infinity : far ? 0.16 : 0
    if (box.dataset.far !== far) {
      if (far) box.dataset.far = far
      else delete box.dataset.far
      // From a long way off there's no telling whether anything on it's moving. Whatever goes on for
      // ever can wait. Things that only happen the once still do.
      if (!far) wake()
      else if (!waiting.current.length) {
        waiting.current = box
          .getAnimations({ subtree: true })
          .filter(({ effect }) => effect?.getTiming().iterations === Infinity)
        for (const one of waiting.current) one.pause()
      }
    }
    box.style.opacity = shown < 1 ? String(shown) : ''
    if (shown) box.style.transform = pageAt(camera, canvas.clientWidth, canvas.clientHeight)
  })

  return (
    <>
      <canvas className="land" ref={land} aria-hidden />
      <div className="screen" ref={page}>
        {children}
      </div>
    </>
  )
}

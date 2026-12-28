import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react'
import {
  cameraAt,
  groundAt,
  HALF,
  pageAt,
  pageFrom,
  pickedOut,
  START,
  type Camera,
  type Sight,
} from '../fx/scene/camera'
import { smooth } from '../fx/scene/land'
import type { Look, Owned, Thing } from '../fx/scene/town'
import type { Giant } from '../fx/scene/giant'
import type { World as Scene } from '../fx/scene/world'
import * as boss from '../game/jobs/boss'
import * as streets from '../game/jobs/streets'
import * as townsfolk from '../game/jobs/world'
import { sound } from '../fx/sound'
import { AREAS, FINDS, GATHERS, SAID_BY } from '../game/streets'
import type { makeProwl } from '../fx/scene/prowl'
import type { Game } from '../game/engine'
import { UNDOING } from '../game/fight'
import type { GameState } from '../game/types'
import { UPGRADE, WORLDLY } from '../game/upgrades'
import { scene as made } from './late'
import { WOBBLE } from './gaze'
import { pinUp, Street } from './Street'
import { settle, useFrame, useGame, useGameEvent, usePointer, useRunner } from './runner'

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
const lookFor = (game: Game, bows: boolean): Look => {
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
  const { town } = game.state
  const his = !gone.has('mayor')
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
    sold: town.sold,
    areas: AREAS.map((_, area) => (his ? streets.stepsIn(game, area) : 0)),
    minders: streets.minders(game),
    placed: his ? town.placed : {},
    cross: protest?.about ?? '',
    speaking: !!speech || bows,
    found: town.found && { sort: town.found.sort, spot: town.found.spot },
    sly: Math.round(game.greed() * 4) / 4,
  }
}

/** Which lot of things to say goes with what. */
const SPEAKS: Partial<Record<Thing['model'], keyof typeof SAID_BY>> = {
  ...{
    green_coat: 'people',
    red_coat: 'people',
    blue_coat: 'people',
    cross: 'cross',
    marcher: 'cross',
  },
  ...{ cottage: 'homes', terrace: 'homes', cabin: 'homes', flat: 'homes', bakery: 'homes' },
  ...{ lowrise: 'towers', office: 'towers', glassy: 'towers', campus: 'towers', bank: 'towers' },
  ...{ red: 'cars', blue: 'cars', cream: 'cars', black: 'cars' },
  ...{ statue: 'him', golden: 'him', portrait: 'him', hoarding: 'him', balloon: 'him' },
  ...{ oak: 'trees', pine: 'trees', duck: 'ducks' },
}
/** Seconds between any of them saying anything, or pressing quickly would be a lot to read. */
const HUSH = 1.1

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

/** The ones that are always on the move, and what to look out for. */
const CHASED: Record<string, string> = {
  drones: 'drone',
  neighbours: 'tank',
  satellite: 'satellite',
  spaceads: 'spacead',
  beams: 'beam',
  coaster: 'coaster',
  overseas: 'ship',
}
/** Seconds that whatever's just gone up gets pointed at. */
const POINTS = 2.2

/** About as fast as anything out there goes, and how many dots it can move before anybody'd notice. */
const FASTEST = 8
const JUMPS = 1
/**
 * Seconds until anything will have moved enough to see. From right up in space that's hardly ever, so
 * there's no sense in drawing it all again for every frame. It's never less than thirty a second.
 */
const restFor = (far: number, tall: number) => {
  const rest = (JUMPS * 2 * HALF * far) / (tall * FASTEST)
  return rest < 0.024 ? 0 : Math.min(0.0333, rest)
}

/** How far down the planet goes, to leave room for him over the top of it. */
const LOW = -0.2
const towards = (from: number, to: number, part: number) => from + (to - from) * part

/** How he'd be if nothing took any time. */
const giantFor = (
  { planet, stage }: GameState,
  { phase, time }: ReturnType<Game['fight']>,
  undone: number,
  lurch: (turned: number) => number
): Omit<Giant, 'mood' | 'act'> => {
  // On the way back it's only how much of it there is that counts.
  const back = stage === 'ending'
  const attack = back ? null : planet.attack
  const left = 1 - undone / UNDOING.length
  const loose = phase === 'beaten' || (!back && planet.reeling > 0)
  const turned = boss.turned({ phase, time })
  const loud = attack && ['rant', 'shove', 'size'].includes(attack.sort)
  return {
    wears: undone < 7 ? 'crown' : 'tie',
    turned,
    size: (1.05 + 1.15 * left) * lurch(turned) + (attack?.sort === 'size' ? attack.at * 1.5 : 0),
    // He's up before he's started, so everybody gets a last look at him.
    up: phase === 'rising' ? Math.max(0, Math.min(1, (time - 0.5) / 2.6)) : 1,
    grip: loose || turned < 1 ? 0 : 1,
    swipe: attack?.sort === 'swipe' ? 1 - attack.left / attack.lasts : -1,
    shake: turned > 0 && turned < 0.95 ? 0.5 : loud ? 0.55 : 0,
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
  const { game, gaze } = runner
  const land = useRef<HTMLCanvasElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene>(null)
  const at = useRef({
    zoom: -1,
    speed: 0,
    lean: 0,
    to: 0,
    smog: 0,
    bare: 0,
    oil: 0,
    checked: 0,
    where: '',
    faint: '',
    rest: 0,
    low: 0,
  })
  const him = useRef<{ giant: Giant | null; nudge: [number, number, number]; low: number }>({
    giant: null,
    nudge: [0, 0, 0],
    low: 0,
  })
  const prowl = useRef<ReturnType<typeof makeProwl>>(null)
  const seen = useRef([0, 0])
  const jolt = useRef(0)
  /** One of their extensions has him down as part of the page, which he is. */
  const inspect = useRef<HTMLDivElement>(null)
  const inspects = useGame((one) => one.state.stage === 'planet' && one.many('m-extension') > 0)
  /** What's just been bought out there, so that it can have a box put round it. */
  const mark = useRef<HTMLDivElement>(null)
  const latest = useRef<{ id: string; left: number; things: Thing[] }>({
    id: '',
    left: 0,
    things: [],
  })
  const clock = useRef(0)
  const drift = useRef(0)
  const calm = useRef(false)
  /** How big it is on the screen. It's told, because asking means laying the whole page out. */
  const size = useRef({ wide: 0, tall: 0 })
  const town = useRef<Look | null>(null)
  /** Whatever's been stopped on the page until it's near enough to see. */
  const waiting = useRef<Animation[]>([])
  const restart = () => {
    for (const one of waiting.current) one.play()
    waiting.current = []
  }
  useEffect(() => {
    calm.current = matchMedia('(prefers-reduced-motion: reduce)').matches
    const canvas = land.current!
    const measure = () => {
      size.current = { wide: canvas.clientWidth, tall: canvas.clientHeight }
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(canvas)
    return () => watch.disconnect()
  }, [])
  useEffect(() => {
    const box = page.current!
    const gone = (event: Event) => {
      if ((event as ContentVisibilityAutoStateChangeEvent).skipped) settle(event.target as Element)
    }
    const began = ({ target }: Event) => {
      if (!(target as Element).checkVisibility({ contentVisibilityAuto: true }))
        settle(target as Element)
    }
    box.addEventListener('contentvisibilityautostatechange', gone)
    box.addEventListener('animationstart', began)
    return () => {
      box.removeEventListener('contentvisibilityautostatechange', gone)
      box.removeEventListener('animationstart', began)
    }
  }, [])
  /** The last camera anybody saw anything with, for working out what's been pressed. */
  const camera = useRef<Camera>(null)
  /** How much of the bottom of the view's got his box in front of it. */
  const foot = useRef(140)
  /** When he's to get down off the stage, and when anybody last said anything. */
  const bows = useRef(0)
  const spoke = useRef(0)

  /** What anybody out there does about being pressed. */
  const prod = (x: number, y: number) => {
    const { wide, tall } = size.current
    if (!camera.current || !scene.current || game.state.stage !== 'world') return
    const seconds = clock.current
    const thing = scene.current.prod(
      camera.current,
      wide,
      tall,
      (x / wide) * 2 - 1,
      1 - (y / tall) * 2,
      seconds
    )
    if (!thing) return
    const say = (lines: readonly string[]) => {
      if (seconds - spoke.current < HUSH) return false
      spoke.current = seconds
      gaze.say(lines[Math.floor(Math.random() * lines.length)], thing.x, thing.y + 0.5, thing.z)
      return true
    }
    if ('who' in thing) {
      if (thing.who === 'rummage') return void say(['I’m in the middle of something, partner!'])
      const { says } = AREAS.find(({ who }) => who === thing.who)!
      return void say(says)
    }
    const { model } = thing
    const { found } = game.state.town
    if (found && (model === found.sort || model === 'glint')) {
      const [first] = FINDS[found.sort].says
      const { says } = FINDS[found.sort]
      gaze.say(
        game.state.town.finds ? says[game.state.town.finds % says.length] : first,
        thing.x,
        thing.y + 1,
        thing.z
      )
      spoke.current = seconds
      return runner.act(streets.pickUp)
    }
    if (model === 'name') {
      const area = made.now()!.areaOf(thing)
      if (area >= 0 && streets.open(game)) {
        runner.act(() => gaze.visit(area, AREAS[area].angle))
      }
      return
    }
    const { protest } = game.state.world
    if (model === 'marcher' && protest && !protest.met && !thing.still) {
      gaze.goTo(GATHERS[protest.about], 25, 0.27)
      gaze.hold(true)
      return runner.act((now) => townsfolk.meet(now, true))
    }
    const lines = SPEAKS[model]
    if (!lines) return
    // The further it goes, the less anybody wants to be seen talking.
    const when = game.has('compulsory') ? 2 : game.has('president') ? 1 : 0
    if (!say(SAID_BY[lines][when])) return
    if (lines === 'cars') sound.beep()
    else if (lines === 'ducks') sound.quack()
    if (when === 2 && lines === 'people') scene.current.hide(thing, seconds)
  }

  /** Fingers on the glass, or a mouse with its button down. One turns it, and two bring it nearer. */
  const fingers = useRef(new Map<number, { x: number; y: number }>())
  const drag = useRef({ far: 0, vx: 0, vy: 0, at: 0, two: 0 })
  const prodding = useEffectEvent(prod)
  useEffect(() => {
    const view = land.current!.parentElement!
    const pressable = (target: EventTarget | null) =>
      target === land.current && game.state.stage === 'world' && game.zoom() > 0
    const down = (event: PointerEvent) => {
      if (!pressable(event.target) || event.button) return
      fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
      drag.current = {
        far: fingers.current.size > 1 ? 99 : 0,
        vx: 0,
        vy: 0,
        at: event.timeStamp,
        two: 0,
      }
      land.current!.setPointerCapture(event.pointerId)
    }
    const move = (event: PointerEvent) => {
      const was = fingers.current.get(event.pointerId)
      if (!was) return
      const { current: one } = drag
      const [dx, dy] = [event.clientX - was.x, event.clientY - was.y]
      was.x = event.clientX
      was.y = event.clientY
      one.far += Math.hypot(dx, dy)
      if (one.far < WOBBLE) return
      const all = [...fingers.current.values()]
      if (all.length > 1) {
        const apart = Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y)
        if (one.two) gaze.closer(apart / one.two, underneath(all))
        one.two = apart
        return gaze.drag(dx / 2, 0)
      }
      gaze.drag(dx, dy)
      const time = Math.max(4, event.timeStamp - one.at) / 1000
      one.at = event.timeStamp
      one.vx += (dx / time - one.vx) * 0.4
      one.vy += (dy / time - one.vy) * 0.4
    }
    const up = (event: PointerEvent) => {
      if (!fingers.current.delete(event.pointerId)) return
      const { current: one } = drag
      one.two = 0
      if (fingers.current.size || event.type === 'pointercancel') return
      if (one.far >= WOBBLE) {
        if (one.at && event.timeStamp - one.at < 60) gaze.fling(one.vx, one.vy)
        return
      }
      const box = land.current!.getBoundingClientRect()
      if (view.dataset.small !== undefined) runner.act((now) => now.press())
      prodding(event.clientX - box.left, event.clientY - box.top)
    }
    const underneath = (all: { x: number; y: number }[]) => {
      const box = land.current!.getBoundingClientRect()
      const x = all.reduce((sum, one) => sum + one.x, 0) / all.length - box.left
      const y = all.reduce((sum, one) => sum + one.y, 0) / all.length - box.top
      const { wide, tall } = size.current
      if (!camera.current) return
      return groundAt(camera.current, wide / tall, (x / wide) * 2 - 1, 1 - (y / tall) * 2)
    }
    const wheel = (event: WheelEvent) => {
      if (!pressable(event.target)) return
      event.preventDefault()
      const lines = event.deltaMode ? 24 : 1
      // A trackpad says it's a wheel with a key held down when it's really two fingers.
      const by = event.deltaY * lines * (event.ctrlKey ? 5 : 1)
      gaze.wheel(by, underneath([{ x: event.clientX, y: event.clientY }]))
    }
    const key = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (game.state.stage !== 'world' || !game.far()) return
      if ((event.target as HTMLElement).closest?.('.panel, input, textarea, [role=dialog]')) return
      const way = { ArrowLeft: [46, 0], ArrowRight: [-46, 0] }[event.key]
      if (way) gaze.drag(way[0], way[1])
      else if (event.key === 'ArrowUp') gaze.closer(1.22)
      else if (event.key === 'ArrowDown') gaze.closer(1 / 1.22)
      else if (event.key === 'Escape' && gaze.away) runner.act(() => gaze.home())
      else return
      event.preventDefault()
    }
    view.addEventListener('pointerdown', down)
    view.addEventListener('pointermove', move)
    view.addEventListener('pointerup', up)
    view.addEventListener('pointercancel', up)
    view.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    const box = view.querySelector('.lower')
    const watch = new ResizeObserver(([one]) => {
      foot.current = one.contentRect.height + 14
      gaze.wake()
    })
    if (box) watch.observe(box)
    return () => {
      view.removeEventListener('pointerdown', down)
      view.removeEventListener('pointermove', move)
      view.removeEventListener('pointerup', up)
      view.removeEventListener('pointercancel', up)
      view.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
      watch.disconnect()
    }
  }, [game, gaze, runner])

  useGameEvent((event) => {
    if (event.type === 'cheered' && scene.current) {
      bows.current = clock.current + 2.4
      // The smaller the promise, the fewer of them jump about.
      scene.current.cheer([0.35, 0.7, 1][event.option], clock.current)
    }
    if (event.type === 'bought' && event.first)
      latest.current = { id: event.id, left: POINTS, things: [] }
    if (event.type !== 'boss' || calm.current) return
    if (event.what === 'landed' || event.what === 'slipped') jolt.current = 1
    if (event.what === 'undone') jolt.current = 0.7
  })
  // It's all made ready a bit before it's wanted, while there's nothing much else going on.
  const soon = useGame((one) => one.has('screen') || one.has('sequence') || one.has('dark'))

  usePointer((x, y) => {
    at.current.to = (x / innerWidth) * 2 - 1
    seen.current = [at.current.to, (y / innerHeight) * 2 - 1]
  })

  useEffect(() => {
    if (!soon || !land.current) return
    let waiting = 0
    const more = () => {
      if (!land.current) return
      const all = made.now()
      if (!all) void made.load()
      else scene.current ??= all.makeWorld(land.current)
      if (!scene.current?.ready()) waiting = window.setTimeout(more, 90)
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
    const fight = game.fight()
    const to = giantFor(game.state, fight, undone, made.now()!.lurch)
    const { giant: was } = one
    const part = 1 - Math.exp(-dt * 3.4)
    one.low = towards(one.low, LOW, 1 - Math.exp(-dt * 0.8))
    if (was) {
      // It's all at once while he's changing, and it shakes everything.
      const changing = to.turned > 0 && to.turned < 1
      if (changing && Math.abs(to.size - was.size) > 0.12 && jolt.current < 0.2 && !calm.current)
        jolt.current = 0.9
      to.size = towards(was.size, to.size, changing ? 1 - Math.exp(-dt * 14) : part)
      to.grip = towards(was.grip, to.grip, part)
      to.shake = towards(was.shake, to.shake, part)
      // His arm goes back the way it came.
      if (to.swipe < 0 && was.swipe >= 0) to.swipe = was.swipe > 0.05 ? was.swipe - dt * 1.7 : -1
    }
    if (calm.current) to.shake = 0
    const { attack } = planet
    prowl.current ??= made.now()!.makeProwl()
    const { face, slams, act } = prowl.current.step(
      dt,
      {
        ...fight,
        turned: to.turned,
        sort: back ? null : (attack?.sort ?? null),
        part: attack ? 1 - attack.left / attack.lasts : 0,
        pull: attack ? Math.sign(attack.x) : 0,
        reeling: !back && planet.reeling > 0,
        worry: undone / UNDOING.length,
        x: seen.current[0],
        y: seen.current[1],
      },
      // He's only himself on the way back while he's changing.
      calm.current || (back && fight.phase !== 'rising')
    )
    one.giant = { ...to, mood: face, act }
    jolt.current = Math.max(0, jolt.current - dt * 1.7)
    if (slams) {
      jolt.current = 0.6
    }
    const [x, y, turn] = attack?.sort === 'shove' ? [attack.x, attack.y, attack.turn] : [0, 0, 0]
    const quick = 1 - Math.exp(-dt * 12)
    const rattle = jolt.current ** 2 * 0.045
    const wobble = (rate: number) => Math.sin(clock.current * rate) * rattle
    const [a, b, c] = one.nudge
    one.nudge = [
      towards(a, x * 2, quick) + wobble(71),
      towards(b, -y * 2, quick) + wobble(83),
      towards(c, (-turn * Math.PI) / 180 + act.twist, quick),
    ]
  }

  const point = (dt: number, camera: Camera) => {
    const { current: one } = latest
    const { current: box } = mark
    if (one.left <= 0 || !box || !scene.current) return
    one.left -= dt
    const { wide, tall } = size.current
    const chased = CHASED[one.id] && scene.current.chase(CHASED[one.id])
    let best: { x: number; y: number; size: number } | null = null
    for (const thing of chased ? [chased] : one.things) {
      const there = scene.current.where(camera, wide, tall, thing)
      if (there && (!best || there.size > best.size)) best = there
    }
    if (one.left <= 0) scene.current.chase('')
    if (!best) return void (box.style.width = '0')
    const across = Math.max(44, Math.min(tall * 0.7, best.size * tall))
    box.style.width = box.style.height = `${across}px`
    box.style.transform = `translate(${((best.x + 1) * wide - across) / 2}px, ${((1 - best.y) * tall - across) / 2}px)`
  }

  const wake = useFrame((dt) => {
    const { current } = at
    const { current: canvas } = land
    const { current: box } = page
    if (!canvas || !box) return
    const back = game.state.stage === 'ending'
    const to = game.zoom()
    const all = made.now()
    // It stays where it is until there's a world for it to be in.
    if (!all) {
      if (to) void made.load()
      return 0.1
    }
    if (current.zoom < 0) current.zoom = to
    // It gets going slowly and it stops slowly. There's never a moment when it sets off.
    const step = Math.min(dt, 0.05)
    const keen = back ? 1.9 : 0.95
    current.speed += ((to - current.zoom) * keen * keen - 2 * keen * current.speed) * step
    current.zoom = Math.max(0, Math.min(1, current.zoom + current.speed * step))
    // The last hundredth of an inch of it isn't worth waiting for when there's more to go back through.
    const near = back ? 8e-4 : 1e-4
    if (Math.abs(to - current.zoom) < near && Math.abs(current.speed) < near * 2) {
      current.zoom = to
      current.speed = 0
    }
    current.lean += (current.to - current.lean) * Math.min(1, dt * 1.6)
    // Once it's as good as there it's there, and then the page doesn't have to be moved any more.
    if (Math.abs(current.to - current.lean) < 5e-4) current.lean = current.to

    if (!current.zoom) {
      if (current.where)
        box.style.transform = box.style.opacity = current.where = current.faint = ''
      if (box.dataset.far) {
        delete box.dataset.far
        restart()
      }
      runner.settle(0)
      if (canvas.style.visibility !== 'hidden') canvas.style.visibility = 'hidden'
      // There's no world yet, so all there is to do is keep an eye out for one.
      return to ? 0 : 0.1
    }
    if (canvas.style.visibility) canvas.style.visibility = ''
    scene.current ??= all.makeWorld(canvas)
    if (process.env.NODE_ENV === 'development') Object.assign(window, { scene: scene.current })

    pose(dt)
    // Everything out there goes by this, so that it can be stopped.
    if (!(game.state.stage === 'planet' && game.state.planet.frozen > 0)) clock.current += dt
    // Whatever's going anywhere goes there backwards.
    if (back) drift.current -= dt * 5
    const seconds = clock.current
    if (seconds > current.checked) {
      current.checked = seconds + 0.2
      town.current = lookFor(game, seconds < bows.current)
      const arrived = scene.current.settle(town.current, seconds)
      if (arrived.length && latest.current.left > 0) latest.current.things = arrived
      // His other faces, before he needs them.
      const { giant } = him.current
      // One at a time, and what he'll have on next as well, so that none of it's waited for.
      if (giant) {
        const over = game.fight().phase === 'beaten'
        const next = over ? all.picturesOf({ ...giant, wears: 'crown', turned: 0 }) : []
        ;[...all.picturesOf(giant), ...all.picturesOf({ ...giant, wears: 'tie' }), ...next].some(
          (name) => scene.current!.pose(name)
        )
      }
    }
    const air = airFor((town.current ??= lookFor(game, false)).owned)
    const ease = 1 - Math.exp(-dt * 0.7)
    for (const key of ['smog', 'bare', 'oil'] as const)
      current[key] += (air[key] - current[key]) * ease

    const scale = scaleFor(current.zoom)
    const { zoom, lean, smog, bare, oil } = current
    const free = game.state.stage === 'world' && to > 0
    const turning = gaze.step(dt, START / scale, free, calm.current)
    const { wide, tall } = size.current
    const visible = (size: number) =>
      Math.max(0, Math.min(1, (size - PAGE_FROM) / (PAGE_TO - PAGE_FROM)))
    let shown = visible(scale)
    /** Whether it's only out of sight because they've gone for a look round. */
    let round = false
    if (gaze.away || turning) {
      const { low, nudge } = him.current
      const from = pageFrom(cameraAt(zoom, scale, wide / tall, lean, low, nudge, gaze.now))
      const { x, z } = gaze.now
      // There could be anything in front of it from there, so it's a picture of it that goes behind.
      const among = pickedOut(gaze.now) * smooth(4, 10, Math.hypot(x, z))
      const faces = smooth(0.4, 0.6, from.front) * (1 - smooth(0.25, 0.7, among))
      shown = Math.min(visible(from.scale), faces)
      round = visible(scale) > 0
    }
    const sight: Sight = {
      zoom,
      lean,
      smog,
      bare,
      oil,
      flag: Math.max(0, game.picked('flag')),
      scale,
      page: shown < 1 ? 1 : 0,
      drift: drift.current,
      gaze: gaze.now,
      ...him.current,
    }
    const eye = scene.current.draw(
      seconds,
      dt - Math.max(0, current.rest - 1 / 60),
      sight,
      wide,
      tall
    )
    if (!eye) return
    camera.current = eye
    if (gaze.marks.size)
      pinUp(gaze.marks, (x, y, z) => scene.current!.at(eye, x, y, z), {
        wide,
        tall,
        low: foot.current,
      })
    point(dt, eye)
    if (inspect.current) {
      // His face, without all the air there is round the outside of him.
      const { x, y, size: high } = scene.current.face()
      const [w, h] = [((high * tall) / 2) * 0.78, ((high * tall) / 2) * 0.62]
      const [left, top] = [((x + 1) * wide - w) / 2, ((1 - y) * tall - h * 1.62) / 2]
      inspect.current.style.width = `${w.toFixed(1)}px`
      inspect.current.style.height = `${h.toFixed(1)}px`
      inspect.current.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`
    }
    // It's all still there, but nothing on it gets worked out unless somebody can see it.
    const far = !shown && !round ? 'gone' : scale < 0.72 || round ? 'off' : undefined
    runner.settle(shown ? (far ? 0.16 : 0) : Infinity)
    // It hasn't gone far, so it's kept as it is. It's a lot of work to lay it all out again.
    const hides = !shown && round ? 'hidden' : ''
    if (box.style.visibility !== hides) box.style.visibility = hides
    if (box.dataset.far !== far) {
      if (far === 'gone') settle(box)
      if (far) box.dataset.far = far
      else delete box.dataset.far
      // From a long way off there's no telling whether anything on it's moving. Whatever goes on for
      // ever can wait. Things that only happen the once still do.
      if (!far) restart()
      else if (!waiting.current.length) {
        waiting.current = box
          .getAnimations({ subtree: true })
          .filter(({ effect }) => effect?.getTiming().iterations === Infinity)
        for (const one of waiting.current) one.pause()
      }
    }
    const faint = shown < 1 ? String(shown) : ''
    if (faint !== current.faint) box.style.opacity = current.faint = faint
    const where = shown ? pageAt(eye, wide, tall) : current.where
    if (where !== current.where) box.style.transform = current.where = where
    const { nudge, giant, low } = him.current
    const still =
      !current.speed &&
      !turning &&
      current.lean === current.to &&
      Math.abs(low - current.low) < 1e-5 &&
      !nudge.some((one) => Math.abs(one) > 1e-4) &&
      !(giant && (giant.shake > 0.01 || giant.swipe >= 0 || giant.up % 1)) &&
      latest.current.left <= 0 &&
      !scene.current.busy(seconds)
    current.low = low
    current.rest = still ? restFor(eye.far, tall) : 0
    return current.rest
  })
  useEffect(() => {
    gaze.wakes(wake)
  }, [gaze, wake])

  return (
    <>
      <canvas className="land" ref={land} aria-hidden />
      <div className="spot" ref={mark} aria-hidden />
      {inspects && (
        <div className="inspect" ref={inspect} aria-hidden>
          <b>raccoon.king</b>
        </div>
      )}
      <div className="screen" ref={page}>
        {children}
      </div>
      <Street />
    </>
  )
}

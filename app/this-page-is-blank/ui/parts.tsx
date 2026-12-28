import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Art } from '../fx/brush'
import { drawNightPortrait } from '../fx/night'
import {
  drawPortrait,
  friendKept,
  friendSoon,
  friendSprite,
  goods,
  goodsKept,
  goodsSoon,
  photo,
  photoKept,
  photoSoon,
  thumb,
} from '../fx/photos'
import { BRANDS } from '../game/brands'
import type { Game } from '../game/engine'
import { shot } from '../game/shots'
import type { Mood, Who } from '../game/types'
import {
  useFrame,
  useGame,
  useGameEvent,
  useSeenFrame,
  usePointer,
  useRunner,
  write,
} from './runner'

/** How many dots across his photo is, the better it's been looked after. */
const SHARP = [34, 34, 72, 320, 480, 640]
const SMOOTH = 3
const FULL = 320

/** How everybody's drawn, in steps, because there are a lot of photos to do again. */
export const useArt = (steps = 4): Art => {
  const level = useGame((game) => Math.max(SMOOTH, game.care().me))
  const sly = useGame((game) => Math.round(game.greed() * steps) / steps)
  return { level, sly }
}

/**
 * A picture that gets done again whenever he looks different. There can be dozens of them, so they
 * take turns, and until its turn comes round each one stays as it was.
 */
const useRedone = (
  key: string,
  kept: () => string | undefined,
  now: () => string,
  soon: (done: (link: string) => void) => () => void,
  /** Nobody could see it if it was done, so it isn't done until they can. */
  later = false
) => {
  const [shown, setShown] = useState(now)
  const ready = kept()
  const waiting = !ready && !later
  const start = useEffectEvent(() => soon(setShown))
  useEffect(() => {
    if (waiting) return start()
  }, [key, waiting])
  return ready ?? shown
}

/** What's there until there's been time to draw it. */
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

export const Photo = ({
  name,
  sharp = FULL,
  alt = '',
}: {
  name: string
  sharp?: number
  alt?: string
}) => {
  const { level, sly } = useArt(sharp < 100 ? 2 : 4)
  const rough = useGame((game) => game.care().me < 2)
  const size = rough ? Math.min(48, sharp) : Math.min(FULL, sharp)
  const how = { level, sly }
  // On the way back they go by too fast to stop for.
  const hurried = useGame(({ state }) => state.stage === 'ending')
  // From across town it's a speck, and a new one goes up every time somebody buys a camera.
  const far = useGame((game) => game.far())
  const link = useRedone(
    `${name}/${size}/${level}/${sly}`,
    () => photoKept(name, size, how),
    () => (hurried || far ? BLANK : photo(name, size, how)),
    (done) => photoSoon(name, size, how, done),
    far
  )
  return (
    // eslint-disable-next-line @next/next/no-img-element -- it's drawn in the browser, there's nothing to optimize
    <img
      className="photo"
      src={link}
      data-rough={size < 100 || undefined}
      width={100}
      height={125}
      alt={alt}
      draggable={false}
    />
  )
}

export const Shot = ({ index, sharp }: { index: number; sharp?: number }) => (
  <Photo name={`shot/${index}`} sharp={sharp} alt={shot(index).title} />
)

/** How long he stays pleased about being patted. */
const PLEASED = 550

/**
 * Rummage himself. He feels every press of the button. What he wears, and how he looks at people,
 * goes by how far things have got. `bare` is without anything behind him.
 */
export const Portrait = ({
  sharp,
  mood = 'smile',
  bare,
  still,
}: {
  sharp?: number
  mood?: Mood
  bare?: boolean
  /** The one on the page is a photo of him. It's only him if he's in the box. */
  still?: boolean
}) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const me = useRef({ press: 0, pleased: 0, drawn: '', turn: 0, tilt: 0, x: 0, y: 0 })
  const { level, sly } = useArt(20)
  const cared = useGame((game) => game.care().me)
  const dots = sharp ? Math.min(sharp, SHARP[cared] * (cared < 3 ? 1 : 2)) : SHARP[cared]
  const wears = useGame((game) =>
    game.shows('crown') && !game.shows('u-election')
      ? 'crown'
      : game.shows('giftshop') && game.shows('dark')
        ? 'tie'
        : 'scarf'
  )
  /** Out there he's stopped pretending. That's over once there's nothing left of it to pretend about. */
  const night = useGame((game) => !still && game.night)
  // Only his eyes at first, then his head as well. In the smallest photos there's nothing to turn.
  const follows = still || dots < 100 ? 0 : [0.3, 0.6, 1][level - SMOOTH]
  const wake = useSeenFrame((dt, now) => {
    const at = me.current
    const pen = canvas.current?.getContext('2d')
    if (!pen) return Infinity
    at.press = Math.max(0, at.press - dt * 6)
    // He's quick to begin with. Later on he takes his time.
    const ease = Math.min(1, dt * (9 - sly * 6))
    at.turn += (at.x - at.turn) * ease
    at.tilt += (at.y - at.tilt) * ease
    const pose = {
      mood: mood === 'smile' && now < at.pleased && dots >= 64 && sly < 0.7 ? 'glad' : mood,
      press: Math.round(at.press * 8) / 8,
      // He blinks less and less.
      blink: !still && now % (4300 + sly * 9000) > 4170 + sly * 9000,
      wears,
    } as const
    const turn = Math.round(at.turn * 24) / 24
    const tilt = Math.round(at.tilt * 24) / 24
    const looks = [dots, level, sly, turn, tilt, bare, night, ...Object.values(pose)].join()
    // Once he's looking where he's going to look, there's nothing to do until he blinks.
    const settled =
      !at.press &&
      now >= at.pleased &&
      Math.abs(at.x - at.turn) < 0.004 &&
      Math.abs(at.y - at.tilt) < 0.004
    const round = now % (4300 + sly * 9000)
    const blinks = 4170 + sly * 9000
    const rest = still
      ? Infinity
      : settled
        ? ((pose.blink ? blinks + 130 : blinks) - round) / 1000 + 0.014
        : 0
    if (looks === at.drawn) return rest
    at.drawn = looks
    const scale = pen.canvas.width / 100
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    pen.clearRect(0, 0, 100, 125)
    if (night) {
      drawNightPortrait(pen, { ...pose, turn, tilt })
      return rest
    }
    // With nothing behind him there's nothing to cut his tail off, so he's drawn a bit smaller.
    if (bare) pen.transform(0.86, 0, 0, 0.86, 4, 17.5)
    drawPortrait(pen, pose, { level, sly, turn, tilt }, bare)
    return rest
  }, canvas)
  const calm = useRef(false)
  useGameEvent((event) => {
    if (still || event.type !== 'click' || !event.byHand) return
    me.current.press = 1
    me.current.pleased = performance.now() + PLEASED
    wake()
  })
  useEffect(() => {
    calm.current = matchMedia('(prefers-reduced-motion: reduce)').matches
    me.current.x = 0
    me.current.y = 0
  }, [follows])
  usePointer((x, y) => {
    const box = canvas.current?.getBoundingClientRect()
    if (!box || calm.current) return
    const reach = (far: number) => (follows * far) / (180 + Math.abs(far))
    me.current.x = reach(x - box.left - box.width / 2)
    me.current.y = reach(y - box.top - box.height * 0.45)
    wake()
  }, follows > 0)
  useEffect(wake, [wake, dots, level, sly, mood, wears, bare, night])
  return (
    <canvas
      ref={canvas}
      className="photo"
      data-rough={dots < 100 || undefined}
      width={dots}
      height={Math.round(dots * 1.25)}
    />
  )
}

/** One of the friends, on their own, without anything behind them. */
export const Friendly = ({ who, sharp = 96 }: { who: Who; sharp?: number }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { level, sly } = useArt(6)
  const rough = useGame((game) => game.care().me < 3)
  const dots = rough ? 40 : sharp * 2
  useEffect(() => {
    const pen = canvas.current?.getContext('2d')
    if (!pen) return
    const put = (sprite: HTMLCanvasElement) => {
      pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height)
      pen.drawImage(sprite, 0, 0)
    }
    const how = { level, sly }
    if (friendKept(who, dots, how)) put(friendSprite(who, dots, how))
    else return friendSoon(who, dots, how, put)
  }, [who, dots, level, sly])
  return (
    <canvas
      ref={canvas}
      className="photo"
      data-rough={rough || undefined}
      width={dots}
      height={Math.round(dots * 1.25)}
    />
  )
}

export const Goods = ({ index, name }: { index: number; name: string }) => {
  const how = useArt()
  const link = useRedone(
    `${index}/${how.level}/${how.sly}`,
    () => goodsKept(index, how),
    () => goods(index, how),
    (done) => goodsSoon(index, how, done)
  )
  return (
    // eslint-disable-next-line @next/next/no-img-element -- drawn in the browser too
    <img className="goods" src={link} width={100} height={100} alt={name} draggable={false} />
  )
}

/**
 * Every last one of them, however many there are. They're all drawn on one canvas, a few at a time,
 * because a page can only stand so many pictures.
 */
export const ContactSheet = ({
  count,
  from = 0,
  label,
}: {
  count: number
  from?: number
  label: string
}) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const at = useRef({ next: 0, key: '' })
  const { level, sly } = useArt(2)
  const rough = useGame((game) => game.care().me < 2)
  const runner = useRunner()
  const wide = useRef(0)
  const some = count > 0
  const wake = useFrame(() => {
    const element = canvas.current
    // Once it's all drawn there's nothing to do until the page changes shape.
    if (runner.rest || !element || !wide.current || !count) return Infinity
    const each = Math.max(26, Math.min(64, Math.sqrt((wide.current * 420) / count / 1.25)))
    const columns = Math.max(1, Math.floor((wide.current + 3) / (each + 3)))
    const w = (wide.current - (columns - 1) * 3) / columns
    const h = w * 1.25
    const rows = Math.ceil(count / columns)
    const ratio = Math.min(devicePixelRatio || 1, 2)
    const key = [Math.round(wide.current), columns, level, sly, from, rough].join()
    const tall = Math.ceil(rows * (h + 3) - 3)
    const now = at.current
    const pen = element.getContext('2d')!
    if (now.key !== key || element.height !== Math.round(tall * ratio)) {
      element.width = Math.round(wide.current * ratio)
      element.height = Math.round(tall * ratio)
      element.style.height = `${tall}px`
      now.key = key
      now.next = 0
    }
    // Only a few fresh ones a frame. The rest are already drawn, and go straight on.
    const until = performance.now() + 4
    pen.imageSmoothingEnabled = !rough
    pen.imageSmoothingQuality = 'high'
    while (now.next < count && performance.now() < until) {
      const column = now.next % columns
      const row = Math.floor(now.next / columns)
      pen.drawImage(
        thumb(from + count - 1 - now.next, { level: Math.min(4, level), sly }, rough),
        column * (w + 3) * ratio,
        row * (h + 3) * ratio,
        w * ratio,
        h * ratio
      )
      now.next += 1
    }
    return now.next < count ? 0 : Infinity
  })
  useEffect(() => {
    const around = canvas.current?.parentElement
    if (!around) return
    const watch = new ResizeObserver(() => {
      wide.current = around.clientWidth
      wake()
    })
    watch.observe(around)
    return () => watch.disconnect()
  }, [wake, some])
  // A new one goes on the front, and moves all the others along.
  useEffect(() => {
    at.current.next = 0
    wake()
  }, [count, level, sly, from, rough, wake])
  if (!count) return null
  return (
    <canvas ref={canvas} className="sheet" role="img" aria-label={`${count} ${label}`} data-bit />
  )
}

/** A real company's real logo. Its name does if that won't load. */
export const Logo = ({ brand }: { brand: number }) => {
  const domain = BRANDS[brand]
  const link = `https://img.logo.dev/${domain}?token=pk_c7WqEA3OQN-C8z6J2BB-QQ&format=png`
  return (
    <span className="logo" title={domain}>
      <i>{domain[0].toUpperCase()}</i>
      {/* eslint-disable-next-line @next/next/no-img-element -- it comes from the logo service at the right size */}
      <img
        src={link}
        width={48}
        height={48}
        loading="lazy"
        alt={domain}
        draggable={false}
        onError={({ currentTarget }) => {
          currentTarget.hidden = true
        }}
      />
    </span>
  )
}

const COMPANIES: Record<string, string> = {
  'zoom.us': 'Zoom',
  'coca-cola.com': 'Coca-Cola',
  'mercedes-benz.com': 'Mercedes-Benz',
  'mcdonalds.com': 'McDonald’s',
  'wendys.com': 'Wendy’s',
  'lowes.com': 'Lowe’s',
  'kelloggs.com': 'Kellogg’s',
  'lays.com': 'Lay’s',
  'dominos.com': 'Domino’s',
  'drpepper.com': 'Dr Pepper',
  'burgerking.com': 'Burger King',
  'pizzahut.com': 'Pizza Hut',
  'timhortons.com': 'Tim Hortons',
  'homedepot.com': 'Home Depot',
  'bestbuy.com': 'Best Buy',
  'redbull.com': 'Red Bull',
  'newbalance.com': 'New Balance',
  'northface.com': 'The North Face',
  'underarmour.com': 'Under Armour',
  'fiveguys.com': 'Five Guys',
  'panerabread.com': 'Panera Bread',
  'dunkindonuts.com': 'Dunkin’',
  'monsterenergy.com': 'Monster Energy',
}
/** What a company's called when it isn't being a website. */
export const company = (brand: number) => {
  const domain = BRANDS[brand]
  const name = domain.split('.')[0]
  return (
    COMPANIES[domain] ??
    (name.length < 4 ? name.toUpperCase() : name[0].toUpperCase() + name.slice(1))
  )
}

const KINDS = ['tilt', 'mirror', 'scramble', 'slump']

/**
 * One section of the page. When something goes wrong with it you can tell: it's wonky, it's taped
 * off, and there's a sign on it saying what to do.
 */
export const Part = ({
  id,
  care,
  className,
  children,
}: {
  id: string
  care: number
  className?: string
  children: ReactNode
}) => {
  const bug = useGame(({ state }) => state.bugs.list.find(({ part }) => part === id))
  return (
    <section
      className={`part ${id} ${className ?? ''}`}
      id={`part-${id}`}
      data-care={care}
      data-broken={bug ? (bug.lucky ? 'lucky' : KINDS[bug.kind]) : undefined}
    >
      <div className="part-in">{children}</div>
      {bug && <Mend id={bug.id} lucky={bug.lucky} />}
    </section>
  )
}

const Mend = ({ id, lucky }: { id: number; lucky: boolean }) => {
  const mending = useGame(({ state }) =>
    state.friends.mole?.work?.id === id ? Math.round(state.friends.mole.work.done * 20) / 20 : 0
  )
  return (
    <button className="mend" data-bug={id} data-lucky={lucky || undefined}>
      <span>
        {lucky ? 'A lucky mistake!' : mending ? 'Doris is on it' : 'This bit’s broken'}
        <small>{lucky ? 'Click it for visits ×5' : 'Click to fix it'}</small>
        {mending > 0 && <i style={{ width: `${mending * 100}%` }} />}
      </span>
    </button>
  )
}

// ————————————————————————————————————————————————— numbers

/**
 * A number that's always moving. It's written straight onto the page, because going through React for
 * one that changes ten times a second has the whole page looked at again to see what else did.
 */
export const Live = ({
  read,
  as: Tag = 'span',
}: {
  read: (game: Game) => string
  as?: 'span' | 'dd'
}) => {
  const runner = useRunner()
  const at = useRef<HTMLElement>(null)
  const tell = useEffectEvent(() => write(at.current, read(runner.game)))
  useLayoutEffect(() => {
    tell()
    return runner.onDraw(() => tell())
  }, [runner])
  return <Tag ref={(element: HTMLElement | null) => void (at.current = element)} />
}

// ————————————————————————————————————————————————— what he's saying

const TYPES = 42

export const Words = () => {
  const { game } = useRunner()
  const text = useGame(({ state }) => state.line.text)
  const shown = useRef<HTMLSpanElement>(null)
  const rest = useRef<HTMLSpanElement>(null)
  const was = useRef({ text: '', at: -1 })
  useFrame(() => {
    if (!shown.current || !rest.current) return
    const { line, lineAge } = game.state
    const at = Math.min(line.text.length, Math.floor(lineAge * TYPES))
    if (was.current.at === at && was.current.text === line.text) return 0.1
    was.current = { text: line.text, at }
    // What's still to come takes up its room already, so the words don't jump about.
    write(shown.current, line.text.slice(0, at))
    write(rest.current, line.text.slice(at))
    return 0.032
  })
  return (
    <p className="words" aria-live="polite" aria-label={text}>
      <span ref={shown} aria-hidden />
      <span ref={rest} className="to-come" aria-hidden />
    </p>
  )
}

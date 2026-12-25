import { useEffect, useRef, type ReactNode } from 'react'
import { drawPortrait, goods, photo, type Mood, type Who } from '../fx/photos'
import { BRANDS } from '../game/brands'
import { shot } from '../game/shots'
import { useFrame, useGame, useGameEvent } from './runner'

/** How many dots across a photo is, the better it has been looked after. */
export const SHARP = [0, 32, 64, 320, 320, 480]
/** The most there's any use for, in something that isn't the big one. */
const FULL = 320
const SMOOTH = 3
export const useSharp = () => SHARP[useGame((game) => game.care().photo)]

/** How everybody's drawn, in steps. There are a lot of photos to do again. */
const useArt = (steps = 4) => {
  const level = useGame((game) => Math.max(SMOOTH, game.care().photo))
  const sly = useGame((game) => Math.round(game.greed() * steps) / steps)
  return { level, sly }
}

/** `name` is what it's drawn under in fx/photos. Everything is a photo, so everything is this. */
export const Photo = ({
  name,
  sharp = FULL,
  alt = '',
  className,
}: {
  name: string
  sharp?: number
  alt?: string
  className?: string
}) => {
  // Fur doesn't show on the small ones, and nor does much else.
  const small = sharp <= 64
  const art = useArt(small ? 2 : 4)
  const how = small ? { ...art, level: Math.min(4, art.level) } : art
  return (
    // eslint-disable-next-line @next/next/no-img-element -- it is drawn in the browser, there is nothing to optimize
    <img
      className={className ? `photo ${className}` : 'photo'}
      src={photo(name, Math.min(FULL, sharp), how)}
      data-rough={sharp < 100 || undefined}
      width={100}
      height={125}
      alt={alt}
      draggable={false}
    />
  )
}

/** How long it stays pleased about being patted. */
const PLEASED = 550

/**
 * The raccoon itself. It feels every press of the big button. What it wears, and how it looks at
 * people, goes by how far things have got. `bare` is without anything behind it.
 */
export const Portrait = ({
  sharp = SHARP[5],
  mood = 'smile',
  bare,
}: {
  sharp?: number
  mood?: Mood
  bare?: boolean
}) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const me = useRef({ press: 0, pleased: 0, drawn: '', turn: 0, tilt: 0, x: 0, y: 0 })
  const { level, sly } = useArt(20)
  const wears = useGame((game) =>
    game.shows('hero6') ? 'crown' : game.shows('type5') ? 'tie' : 'scarf'
  )
  // Only its eyes at first. Then its head as well. In the smallest photos there's nothing to turn.
  const follows = sharp < 100 ? 0 : [0.3, 0.6, 1][level - SMOOTH]
  const pat = () => {
    me.current.press = 1
    me.current.pleased = performance.now() + PLEASED
  }
  useGameEvent((event) => {
    if (event.type === 'click') pat()
  })
  useEffect(() => {
    const at = me.current
    at.turn = 0
    at.tilt = 0
    at.x = 0
    at.y = 0
    if (!follows || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const look = ({ clientX, clientY }: PointerEvent) => {
      const box = canvas.current?.getBoundingClientRect()
      if (!box) return
      const reach = (far: number) => (follows * far) / (180 + Math.abs(far))
      at.x = reach(clientX - box.left - box.width / 2)
      at.y = reach(clientY - box.top - box.height * 0.45)
    }
    window.addEventListener('pointermove', look, { passive: true })
    return () => window.removeEventListener('pointermove', look)
  }, [follows])
  useFrame((dt, now) => {
    const at = me.current
    const pen = canvas.current?.getContext('2d')
    if (!pen) return
    at.press = Math.max(0, at.press - dt * 6)
    // It's quick to begin with. Later on it takes its time.
    const ease = Math.min(1, dt * (9 - sly * 6))
    at.turn += (at.x - at.turn) * ease
    at.tilt += (at.y - at.tilt) * ease
    const pose = {
      // In the smallest photos, eyes shut with joy come out as a scowl.
      mood: mood === 'smile' && now < at.pleased && sharp >= 64 && sly < 0.8 ? 'glad' : mood,
      press: Math.round(at.press * 8) / 8,
      // It blinks less and less.
      blink: now % (4300 + sly * 9000) > 4170 + sly * 9000,
      wears,
    } as const
    const turn = Math.round(at.turn * 24) / 24
    const tilt = Math.round(at.tilt * 24) / 24
    const looks = [sharp, level, sly, turn, tilt, ...Object.values(pose)].join()
    if (looks === at.drawn) return
    at.drawn = looks
    const scale = pen.canvas.width / 100
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    pen.clearRect(0, 0, 100, 125)
    drawPortrait(pen, pose, { level, sly, turn, tilt }, bare)
  })
  return (
    <canvas
      ref={canvas}
      className="photo"
      data-rough={sharp < 100 || undefined}
      width={sharp}
      height={Math.round(sharp * 1.25)}
    />
  )
}

export const Shot = ({ index, sharp }: { index: number; sharp?: number }) => (
  <Photo name={`shot/${index}`} sharp={sharp} alt={shot(index).title} />
)

export const Goods = ({ index, name }: { index: number; name: string }) => {
  const art = useArt()
  return (
    // eslint-disable-next-line @next/next/no-img-element -- drawn in the browser too
    <img
      className="goods"
      src={goods(index, art)}
      width={100}
      height={100}
      alt={name}
      draggable={false}
    />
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
        alt={domain}
        draggable={false}
        onError={({ currentTarget }) => {
          currentTarget.hidden = true
        }}
      />
    </span>
  )
}

/** What a job pays right now, on the thing itself. */
export const Worth = ({ children }: { children: ReactNode }) => {
  // By the time it's all coming down, nothing pays.
  const over = useGame((game) => game.state.era > 7)
  return over ? null : <strong className="worth">{children}</strong>
}

export const Mod = ({
  id,
  title,
  helper,
  hint,
  worth,
  alert,
  children,
}: {
  id: string
  title: string
  /** Whoever has been hired to look after it. */
  helper?: { who: Who; does: string } | false
  hint?: string | false
  worth?: ReactNode
  alert?: boolean
  children: ReactNode
}) => (
  <section id={id} className={`mod mod-${id}`} data-alert={alert || undefined}>
    <header>
      <h2>{title}</h2>
      {worth}
    </header>
    {hint && <p className="mod-hint">{hint}</p>}
    <div className="mod-body">{children}</div>
    {helper && (
      <p className="helper">
        <Photo name={helper.who} sharp={90} /> {helper.does}
      </p>
    )}
  </section>
)

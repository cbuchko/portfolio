import { useRef, type ReactNode } from 'react'
import { drawCounter, drawPortrait, goods, photo, type Mood, type Who } from '../fx/photos'
import { BRANDS } from '../game/brands'
import { SHOTS } from '../game/shots'
import { useFrame, useGame, useGameEvent, useRunner } from './runner'

/** How many dots across a photo is, the better it has been looked after. */
export const SHARP = [0, 32, 44, 64, 320]
export const useSharp = () => SHARP[useGame((game) => game.care().photo)]

/** `name` is what it's drawn under in fx/photos. Everything is a photo, so everything is this. */
export const Photo = ({
  name,
  sharp = SHARP[4],
  alt = '',
  className,
}: {
  name: string
  sharp?: number
  alt?: string
  className?: string
}) => (
  // eslint-disable-next-line @next/next/no-img-element -- it is drawn in the browser, there is nothing to optimize
  <img
    className={className ? `photo ${className}` : 'photo'}
    src={photo(name, sharp)}
    data-rough={sharp < 100 || undefined}
    width={100}
    height={125}
    alt={alt}
    draggable={false}
  />
)

/** How long it stays pleased about being pressed. */
const PLEASED = 550

/**
 * The counter itself. Its button goes down with the big one, and its number is the real number, as
 * far as it has room for it. `bare` is without anything behind it.
 */
export const Portrait = ({
  sharp = SHARP[4],
  mood = 'smile',
  count,
  bare,
}: {
  sharp?: number
  mood?: Mood
  count?: number
  bare?: boolean
}) => {
  const { game } = useRunner()
  const canvas = useRef<HTMLCanvasElement>(null)
  const me = useRef({ press: 0, pleased: 0, shown: 0, next: 0, drawn: '' })
  const push = () => {
    me.current.press = 1
    me.current.pleased = performance.now() + PLEASED
  }
  useGameEvent((event) => {
    if (count === undefined && event.type === 'click') push()
  })
  useFrame((dt, now) => {
    const at = me.current
    const pen = canvas.current?.getContext('2d')
    if (!pen) return
    at.press = Math.max(0, at.press - dt * 6)
    if (now > at.next) {
      const { visits } = game.state
      at.next = now + 70
      // Past this the last few digits aren't kept, but they'd be going too fast to read.
      at.shown = count ?? (visits < 1e12 ? Math.floor(visits) % 1000 : Math.floor(now) % 1000)
    }
    const pose = {
      // In the smallest photos, eyes shut with joy come out as a scowl.
      mood: now < at.pleased && sharp >= SHARP[3] ? ('glad' as const) : mood,
      press: Math.round(at.press * 8) / 8,
      blink: now % 4300 > 4170,
      count: at.shown,
    }
    const looks = `${sharp} ${Object.values(pose).join()}`
    if (looks === at.drawn) return
    at.drawn = looks
    const scale = pen.canvas.width / 100
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    pen.clearRect(0, 0, 100, 125)
    if (bare) drawCounter(pen, pose)
    else drawPortrait(pen, pose)
  })
  return (
    <canvas
      ref={canvas}
      className="photo"
      data-rough={sharp < 100 || undefined}
      width={sharp}
      height={Math.round(sharp * 1.25)}
      onPointerDown={push}
    />
  )
}

export const Shot = ({ index, sharp }: { index: number; sharp?: number }) => (
  <Photo name={`shot/${index}`} sharp={sharp} alt={SHOTS[index].title} />
)

export const Goods = ({ index, name }: { index: number; name: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- drawn in the browser too
  <img className="goods" src={goods(index)} width={100} height={100} alt={name} draggable={false} />
)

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
export const Worth = ({ children }: { children: ReactNode }) => (
  <strong className="worth">{children}</strong>
)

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

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { adRipeness } from '../game/engine'
import { money } from '../game/numbers'
import { ADS, PUZZLES } from '../game/words'
import { Sprite } from './parts'
import { useFrame, useGame, useRunner } from './runner'

/** The part of the window the site is in, without the list. */
export const siteBox = () => {
  const box = document.querySelector('.pc .site')?.getBoundingClientRect()
  return {
    left: box?.left ?? 0,
    top: box?.top ?? 0,
    width: box?.width ?? innerWidth,
    height: box?.height ?? innerHeight,
  }
}

// ————————————————————————————————————————————————— bugs

/** What can go wrong, with what. Words can be the wrong words, and anything can come loose. */
const WORDY = '.name, .nav a, .mod h2, .works b, .count .label, .mission, .praise cite'
const LOOSE = '.pic, .mod, .say, .rule, .stickers, .tags, .sponsor, .sign, .award'
const WORD_KINDS = ['undefined', 'object', 'mirror', 'huge', 'nan']
const LOOSE_KINDS = ['hang', 'mirror', 'slip']

/** Which part of the page each bug is in. The stage asks when one is put right. */
export const broken = new Map<number, HTMLElement>()

export const Bugs = () => {
  const { game, act } = useRunner()
  const next = useRef(0)
  useEffect(() => {
    let fixing: HTMLElement | null = null
    const press = (event: PointerEvent) => {
      const element = (event.target as HTMLElement).closest?.<HTMLElement>('[data-bug]')
      fixing = element ?? null
      if (!element) return
      for (const [id, one] of broken) if (one === element) act((now) => now.fix(id))
    }
    // The press that fixes a link isn't also for following it.
    const click = (event: MouseEvent) => {
      if (!fixing?.contains(event.target as Node)) return
      fixing = null
      event.preventDefault()
      event.stopPropagation()
    }
    document.addEventListener('pointerdown', press, true)
    document.addEventListener('click', click, true)
    return () => {
      document.removeEventListener('pointerdown', press, true)
      document.removeEventListener('click', click, true)
      for (const element of broken.values()) mend(element)
      broken.clear()
    }
  }, [act])
  useFrame((_, now) => {
    if (now < next.current) return
    next.current = now + 160
    const { list } = game.state.bugs
    for (const [id, element] of broken) {
      if (element.isConnected && list.some((bug) => bug.id === id)) continue
      mend(element)
      broken.delete(id)
    }
    if (!list.length) return
    const { height, top } = siteBox()
    const spots = (from: string) =>
      [...document.querySelectorAll<HTMLElement>(from.replace(/(^|, )/g, '$1.pc .site '))].filter(
        (element) => {
          if (element.closest('[data-bug]') || element.querySelector('[data-bug]')) return false
          const box = element.getBoundingClientRect()
          return box.width > 20 && box.bottom > top + 20 && box.top < top + height * 1.4
        }
      )
    for (const { id, spot, kind, feature } of list) {
      if (broken.has(id)) continue
      const wordy = feature || kind % 5 < 3
      const places = spots(wordy ? WORDY : LOOSE)
      const element = places[Math.floor(spot * places.length)]
      if (!element) continue
      const kinds = wordy ? WORD_KINDS : LOOSE_KINDS
      element.style.setProperty('--was', getComputedStyle(element).fontSize)
      element.dataset.bug = feature ? 'feature' : kinds[kind % kinds.length]
      broken.set(id, element)
    }
  })
  return null
}

const mend = (element: HTMLElement) => {
  delete element.dataset.bug
  element.style.removeProperty('--was')
}

// ————————————————————————————————————————————————— ads

const place = (id: number, salt: number) =>
  (((Math.sin(id * 127.1 + salt * 311.7) * 43758.5453) % 1) + 1) % 1

const PopUp = ({ id, ad }: { id: number; ad: number }) => {
  const { act, game } = useRunner()
  const box = useRef<HTMLDivElement>(null)
  const { title, body, button, look } = ADS[ad]
  const worth = useGame((now) => {
    const age = now.state.ads.list.find((one) => one.id === id)?.age ?? 0
    return money(now.adPays(age))
  })
  const ripe = useGame((now) => (now.state.ads.list.find((one) => one.id === id)?.age ?? 0) >= 8)
  useFrame(() => {
    const age = game.state.ads.list.find((one) => one.id === id)?.age ?? 0
    box.current?.style.setProperty('--ripe', adRipeness(age).toFixed(3))
  })
  const close = () => act((now) => now.closeAd(id))
  return (
    <div
      ref={box}
      className="ad"
      data-ad={id}
      data-look={look}
      data-ripe={ripe || undefined}
      style={{ '--x': place(id, 1), '--y': place(id, 2) } as CSSProperties}
    >
      <div className="ad-bar">
        <span>{ripe ? 'Ready to close' : 'Loading more ad'}</span>
        <button onClick={close} aria-label={`Close the ad for ${worth}`}>
          ×
        </button>
      </div>
      <div className="ad-body">
        <b>{title}</b>
        <p>{body}</p>
        <button className="ad-button" onClick={close}>
          {button}
        </button>
      </div>
      <div className="ad-worth">
        <i />
        <span>Pays {worth}</span>
      </div>
    </div>
  )
}

export const PopUps = () => {
  const ads = useGame((game) => game.state.ads.list)
  const era = useGame((game) => game.state.era)
  if (era > 6) return null
  return ads.map(({ id, ad }) => <PopUp key={id} id={id} ad={ad} />)
}

// ————————————————————————————————————————————————— the form

const CELL = {
  square: 'square',
  circle: 'circle',
  john: 'john',
  cursor: 'cursor',
  server: 'server',
  bug: 'bug0',
  feature: 'feature',
  chart: 'chart',
  message: 'message',
  post: 'post',
  ad: 'ad',
} as const

const Grid = ({ puzzle }: { puzzle: number }) => {
  const { act } = useRunner()
  const [picked, setPicked] = useState<number[]>([])
  const { ask, cells } = PUZZLES[puzzle]
  return (
    <>
      <p className="ask">{ask}</p>
      <div className="cells">
        {cells.map((cell, index) => (
          <button
            key={index}
            aria-pressed={picked.includes(index)}
            aria-label={cell === 'blank' ? 'nothing' : cell}
            onClick={() =>
              setPicked((now) =>
                now.includes(index) ? now.filter((one) => one !== index) : [...now, index]
              )
            }
          >
            {cell !== 'blank' && <Sprite name={CELL[cell]} size={44} />}
          </button>
        ))}
      </div>
      <button
        className="btn yes"
        disabled={!picked.length}
        onClick={() => act((game) => game.answerCaptcha(picked))}
      >
        Verify
      </button>
    </>
  )
}

export const Captcha = () => {
  const open = useGame((game) => game.state.captcha.open)
  const puzzle = useGame((game) => game.state.captcha.puzzle)
  const late = useGame((game) => game.state.captcha.waiting > 25)
  const round = useGame((game) => game.state.captcha.solved)
  const [started, setStarted] = useState(-1)
  if (!open) return null
  return (
    <div className="captcha" role="group" aria-label="Human check">
      {started === round ? (
        <Grid key={puzzle} puzzle={puzzle} />
      ) : (
        <button className="robot" onClick={() => setStarted(round)}>
          <i aria-hidden />
          <span>
            I’m not a robot
            <small>{late ? 'The robots are getting in. Visits ×0.8.' : 'Pass for visits ×3'}</small>
          </span>
        </button>
      )}
    </div>
  )
}

import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { sound } from '../fx/sound'
import * as boss from '../game/jobs/boss'
import type { Sort } from '../game/types'
import { Portrait } from './parts'
import { useFrame, useGame, useGameEvent, useRunner } from './runner'

/**
 * The end of it. He's got the whole planet, and he can reach anything that's on the page. Whoever's
 * playing isn't on the page. What they buy now is for themselves, and none of it says what it's for,
 * because working that out is the good bit.
 */

/** Each of them's got a place round the planet, and they all press it in turn. */
const MOST = 26
const Cursors = () => {
  const many = useGame((game) => Math.min(MOST, game.count('m-cursor')))
  const quick = useGame((game) => game.has('m-pointer'))
  return (
    <div className="cursors" data-quick={quick || undefined} aria-hidden>
      {Array.from({ length: many }, (_, at) => {
        // Going round by this much every time never puts two in the same place.
        const turn = at * 2.39996 + 0.6
        return (
          <i
            key={at}
            style={
              {
                '--x': `${50 + Math.cos(turn) * (31 + (at % 3) * 5)}%`,
                '--y': `${56 + Math.sin(turn) * (25 + (at % 4) * 3)}%`,
                '--turn': `${(turn * 180) / Math.PI - 66}deg`,
                '--wait': `${-((at * 0.37) % 1.6)}s`,
              } as CSSProperties
            }
          >
            <b>
              <svg viewBox="0 0 14 20">
                <path d="M1 1v15.500l3.700-3.500 2.500 5.800 2.600-1.100-2.500-5.700h4.900z" />
              </svg>
            </b>
          </i>
        )
      })}
    </div>
  )
}

const MOODS = ['cross', 'grin', 'smile'] as const
/** His windows. They're all looking at whoever's playing, and there's no way of shutting them until there is. */
const Windows = () => {
  const { act } = useRunner()
  const windows = useGame(({ state }) => state.planet.attack?.windows)
  const shuts = useGame((game) => boss.has(game, 'windows'))
  return windows?.map(({ id, x, y, picture }) => (
    <div className="boss-window" key={id} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
      <p className="popup-bar">
        <span>{['Me', 'Also me', 'Look', 'Look at me', 'Still me'][picture % 5]}</span>
        {shuts && (
          <button onClick={() => act((game) => boss.shut(game, id))} aria-label="Close it">
            ×
          </button>
        )}
      </p>
      <Portrait mood={MOODS[picture % 3]} sharp={128} />
      <button className="boss-ok" onClick={() => act((game) => boss.fooled(game))}>
        {['OK', 'Yes', 'Thank you', 'More'][picture % 4]}
      </button>
    </div>
  ))
}

/** Somewhere to take hold of it all, for putting it back. */
const Handle = () => {
  const { act, game } = useRunner()
  const shoved = useGame(
    (one) => one.state.planet.attack?.sort === 'shove' && boss.has(one, 'shove')
  )
  const from = useRef<{ x: number; y: number; atX: number; atY: number } | null>(null)
  const frame = useRef<HTMLSpanElement>(null)
  useFrame(() => {
    const now = game.state.planet.attack
    if (!frame.current || !now) return 0.1
    frame.current.style.transform = `translate(${now.x * 100}%, ${now.y * 100}%) rotate(${now.turn}deg)`
  })
  if (!shoved) return null
  const down = (event: PointerEvent<HTMLDivElement>) => {
    const now = game.state.planet.attack
    if (!now) return
    event.currentTarget.setPointerCapture(event.pointerId)
    from.current = { x: event.clientX, y: event.clientY, atX: now.x, atY: now.y }
  }
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const start = from.current
    if (!start) return
    const { width, height } = event.currentTarget.getBoundingClientRect()
    act((now) =>
      boss.drag(
        now,
        start.atX + (event.clientX - start.x) / width,
        start.atY + (event.clientY - start.y) / height
      )
    )
  }
  const up = () => (from.current = null)
  return (
    <div
      className="boss-handle"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <span className="boss-frame" />
      <span className="boss-frame boss-frame-loose" ref={frame}>
        <Sign name="drag" />
      </span>
    </div>
  )
}

/**
 * What a press looks like from their side, once they've got more ways to do it: a menu that comes up
 * with the right one already picked, and the keys going down on their own.
 */
const Pressed = () => {
  const runner = useRunner()
  const right = useGame((game) => game.has('m-right'))
  const keys = useGame((game) => game.has('m-shortcut'))
  const menu = useRef<HTMLUListElement>(null)
  const cap = useRef<HTMLSpanElement>(null)
  const playing = useRef<(Animation | undefined)[]>([])
  useGameEvent((event) => {
    if (event.type !== 'click' || !event.byHand) return
    for (const one of playing.current) one?.cancel()
    const { x, y } = runner.pointer
    const box = menu.current?.offsetParent?.getBoundingClientRect()
    if (menu.current && box) {
      const scale = box.width / (menu.current.offsetParent as HTMLElement).offsetWidth
      menu.current.style.left = `${(x - box.left) / scale + 12}px`
      menu.current.style.top = `${(y - box.top) / scale - 96}px`
    }
    playing.current = [
      menu.current?.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], 420),
      cap.current?.animate([{ transform: 'translateY(5px)' }, { transform: 'none' }], {
        duration: 160,
        easing: 'ease-out',
      }),
    ]
  })
  return (
    <>
      {right && (
        <ul className="boss-menu" ref={menu} aria-hidden>
          <li>Back</li>
          <li data-on="">Refresh</li>
          <li>Save raccoon as…</li>
          <li>Inspect</li>
        </ul>
      )}
      {keys && (
        <p className="boss-keys" aria-hidden>
          <span>Ctrl</span>
          <span ref={cap}>R</span>
        </p>
      )}
    </>
  )
}

/** What goes over the top of the planet. */
export const BossView = () => {
  useControls()
  const frozen = useGame(({ state }) => state.planet.frozen > 0)
  const over = useGame(({ state }) => state.planet.phase === 'beaten')
  const shouting = useGame(({ state }) => state.planet.attack?.sort === 'rant')
  const turning = useGame(({ state }) => {
    const at = boss.turned(state.planet)
    return at > 0 && at < 1
  })
  return (
    <div className="boss">
      {turning && <span className="strike" aria-hidden />}
      {!over && <Cursors />}
      {!over && <Pressed />}
      {shouting && (
        <span className="boss-shout" aria-hidden>
          <i />
          <i />
          <i />
        </span>
      )}
      <Handle />
      <Windows />
      {frozen && (
        <span className="boss-big" aria-hidden>
          <i />
          <i />
        </span>
      )}
    </div>
  )
}

// ————————————————————————————————————————————————— what they've got

const SIGNS: Record<'mute' | 'pause' | 'close' | 'drag' | 'size', ReactNode> = {
  mute: <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9.500l5 5M20.500 9.500l-5 5" />,
  pause: <path d="M8 5.500v13M16 5.500v13" strokeWidth="3.4" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  drag: <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />,
  size: <path d="M13 4h7v7M20 4l-7 7M11 20H4v-7M4 20l7-7" />,
}
const Sign = ({ name }: { name: keyof typeof SIGNS }) => (
  <svg viewBox="0 0 24 24" className="sign-icon" aria-hidden>
    {SIGNS[name]}
  </svg>
)

const muteHim = (game: Parameters<typeof boss.mute>[0]) => {
  if (boss.mute(game)) sound.hush(0.9)
}
const pauseHim = (game: Parameters<typeof boss.pause>[0]) => {
  if (boss.pause(game)) sound.hush(2)
}

/** The keys, for anybody who'd rather. */
const useControls = () => {
  const { act, game } = useRunner()
  const planet = useGame(({ state }) => state.stage === 'planet')
  useEffect(() => {
    if (!planet) return
    const down = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return
      const key = event.key.toLowerCase()
      if (key === 'm') act(muteHim)
      if (key === 'p') act(pauseHim)
    }
    const nudge = (event: KeyboardEvent) => {
      const way = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }[event.key]
      const now = game.state.planet.attack
      if (!way || now?.sort !== 'shove') return
      event.preventDefault()
      act((one) => boss.drag(one, now.x + way[0] * 0.04, now.y + way[1] * 0.04))
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keydown', nudge)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keydown', nudge)
    }
  }, [act, game, planet])
}

const Slider = () => {
  const { act } = useRunner()
  const at = useGame(({ state: { planet } }) =>
    planet.attack?.sort === 'size' ? Math.round(planet.attack.at * 100) : -1
  )
  const rest = useGame((game) => Math.round(34 - game.undone() * 3))
  const hold = (to: number) => act((game) => boss.slide(game, to))
  return (
    <input
      type="range"
      min={0}
      max={100}
      step={5}
      disabled={at < 0}
      value={at < 0 ? rest : at}
      aria-label="Rummage’s size"
      onChange={(event) => hold(Number(event.target.value) / 100)}
      onPointerUp={() => hold(-1)}
      onPointerCancel={() => hold(-1)}
      onBlur={() => hold(-1)}
    />
  )
}

/** Whether something they've got would do some good right now, and whether they've got to do it. */
const useWanted = (sort: Sort) => ({
  has: useGame((game) => boss.has(game, sort)),
  always: useGame((game) => game.has(boss.TRICKS[sort].always)),
  now: useGame(({ state }) => state.planet.attack?.sort === sort),
  // Pointed out until it's been used the once.
  first: useGame(({ state }) => !state.planet.used.includes(sort)),
})

/** The ones that are pressed. The others are wherever the thing they're for is. */
export const Powers = () => {
  const { act } = useRunner()
  const mute = useWanted('rant')
  const pause = useWanted('swipe')
  const size = useWanted('size')
  const over = useGame(({ state }) => state.planet.phase === 'beaten')
  if (over || !(mute.has || pause.has || size.has)) return null
  const marks = ({ always, now, first }: ReturnType<typeof useWanted>) => ({
    'data-now': (now && !always) || undefined,
    'data-first': (now && first && !always) || undefined,
    'data-always': always || undefined,
  })
  return (
    <div className="powers">
      {mute.has && (
        <button className="power" {...marks(mute)} onClick={() => act(muteHim)}>
          <Sign name="mute" />
          <b>Mute</b>
          <kbd>M</kbd>
        </button>
      )}
      {pause.has && (
        <button className="power" {...marks(pause)} onClick={() => act(pauseHim)}>
          <Sign name="pause" />
          <b>Pause</b>
          <kbd>P</kbd>
        </button>
      )}
      {size.has && (
        <label className="power power-size" {...marks(size)}>
          <Sign name="size" />
          <Slider />
        </label>
      )}
    </div>
  )
}

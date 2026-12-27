import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { sound } from '../fx/sound'
import { CONTROLS, UNDOS } from '../game/fight'
import * as boss from '../game/jobs/boss'
import type { Control, Sort } from '../game/types'
import { Photo } from './parts'
import { useFrame, useGame, useRunner } from './runner'

/**
 * The end of it. He's got the whole planet, and he can reach anything that's on the page. Whoever's
 * playing isn't on the page, so what they fight him with is what they've always had: they can mute
 * it, stop it, shut it, drag it about and undo it.
 */

const UP_TO: Record<Sort, string> = {
  rant: 'He’s shouting!',
  swipe: 'He’s reaching for you!',
  windows: 'He’s opening windows!',
  shove: 'He’s moved everything!',
  size: 'He’s still growing!',
}

/** How much of him there is left, and what he's up to. */
const Bar = () => {
  const undone = useGame((game) => game.undone())
  const phase = useGame(({ state }) => state.planet.phase)
  const guard = useGame(({ state }) => state.planet.guard)
  const full = useGame((game) => boss.guardOf(game))
  const sort = useGame(({ state }) => state.planet.attack?.sort)
  const left = useGame(({ state: { planet } }) =>
    planet.attack ? Math.round((planet.attack.left / planet.attack.lasts) * 100) / 100 : 0
  )
  const more = useGame(({ state }) => state.planet.attack?.needs ?? 0)
  const windows = useGame(({ state }) => state.planet.attack?.windows.length ?? 0)
  if (phase === 'rising' || phase === 'beaten') return null
  return (
    <div className="boss-bar" role="status">
      <p className="boss-name">
        {undone < 7 ? 'King Rummage' : 'Rummage'}
        {full > 1 && phase !== 'undoing' && (
          <span className="boss-grip" aria-label={`Stop him ${guard} more times`}>
            {Array.from({ length: full }, (_, at) => (
              <i key={at} data-gone={at >= guard || undefined} />
            ))}
          </span>
        )}
      </p>
      <p className="boss-life" aria-label={`${UNDOS.length - undone} left of ${UNDOS.length}`}>
        {UNDOS.map(({ id }, at) => (
          <i key={id} data-gone={at >= UNDOS.length - undone || undefined} />
        ))}
      </p>
      {sort && (
        <p className="boss-now" key={sort}>
          <b>
            {UP_TO[sort]}
            {sort === 'windows' && ` ${windows} left`}
            {sort === 'rant' && more > 1 && ` ×${more}`}
          </b>
          {sort === 'swipe' ? (
            <span className="boss-when">
              <em
                style={{ left: `${boss.CATCH[0] * 100}%`, right: `${100 - boss.CATCH[1] * 100}%` }}
              >
                Now
              </em>
              <i style={{ left: `${(1 - left) * 100}%` }} />
            </span>
          ) : (
            <span className="boss-left" style={{ '--part': left } as CSSProperties}>
              <i />
            </span>
          )}
        </p>
      )}
      {phase === 'stunned' && (
        <p className="boss-now boss-open">
          <b>He’s let go! Undo something!</b>
        </p>
      )}
    </div>
  )
}

/** His windows. Only one thing on them shuts them, the same as ever. */
const Windows = () => {
  const { act } = useRunner()
  const windows = useGame(({ state }) => state.planet.attack?.windows)
  return windows?.map(({ id, x, y, picture }) => (
    <div className="boss-window" key={id} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
      <p className="popup-bar">
        <span>{['Me', 'Also me', 'Look', 'Untitled me', 'Still me'][picture % 5]}</span>
        <button onClick={() => act((game) => boss.shut(game, id))} aria-label="Close it">
          ×
        </button>
      </p>
      <Photo name={`shot/${picture}`} />
      <button className="boss-ok" onClick={() => act((game) => boss.fooled(game))}>
        {['OK', 'Close', 'Yes', 'More'][picture % 4]}
      </button>
    </div>
  ))
}

/** Somewhere to take hold of it all, for putting it back. */
const Handle = () => {
  const { act, game } = useRunner()
  const shoved = useGame(({ state }) => state.planet.attack?.sort === 'shove')
  const from = useRef<{ x: number; y: number; atX: number; atY: number } | null>(null)
  const frame = useRef<HTMLSpanElement>(null)
  useFrame(() => {
    const now = game.state.planet.attack
    if (frame.current && now)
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
      <span className="boss-frame">
        <b>Put it back here</b>
      </span>
      <span className="boss-frame boss-frame-loose" ref={frame} />
    </div>
  )
}

/** What goes over the top of the planet. */
export const BossView = () => {
  const ready = useGame((game) => game.ready())
  const frozen = useGame(({ state }) => state.planet.frozen > 0)
  const hushed = useGame(
    ({ state: { planet } }) => planet.attack?.sort === 'rant' && planet.attack.quiet > 0
  )
  return (
    <div className="boss">
      <Handle />
      <Windows />
      <Bar />
      {ready && <Everything />}
      {frozen && (
        <span className="boss-big" aria-hidden>
          <i />
          <i />
        </span>
      )}
      {hushed && (
        <span className="boss-hushed" aria-hidden>
          Muted
        </span>
      )}
    </div>
  )
}

// ————————————————————————————————————————————————— what they've got

const press = (control: Control) => (game: Parameters<typeof boss.mute>[0]) => {
  if (control === 'mute' && boss.mute(game)) sound.hush(0.9)
  if (control === 'pause' && boss.pause(game)) sound.hush(1.5)
  if (control === 'undo') boss.undo(game)
}

/** The keys, for anybody who'd rather. */
export const useControls = () => {
  const { act, game } = useRunner()
  const planet = useGame(({ state }) => state.stage === 'planet')
  useEffect(() => {
    if (!planet) return
    const down = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const control = ({ m: 'mute', p: 'pause', u: 'undo' } as const)[
        event.key.toLowerCase() as 'm'
      ]
      const has = boss.controls(game)
      if (control && has.includes(control) && !event.repeat) act(press(control))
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
    return () => window.removeEventListener('keydown', down)
  }, [act, game, planet])
}

const Slider = () => {
  const { act } = useRunner()
  const at = useGame(({ state: { planet } }) =>
    planet.attack?.sort === 'size' ? Math.round(planet.attack.at * 100) : -1
  )
  const rest = useGame((game) => Math.round(50 - game.undone() * 5))
  const hold = (to: number) => act((game) => boss.slide(game, to))
  return (
    <span className="boss-slider">
      <span>Small</span>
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
      <span>Huge</span>
    </span>
  )
}

const Icon = ({ control }: { control: Control }) => (
  <svg viewBox="0 0 24 24" aria-hidden>
    {control === 'mute' && (
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9.5l5 5M20.5 9.5l-5 5" />
    )}
    {control === 'pause' && <path d="M8 5.5v13M16 5.5v13" strokeWidth="3.4" />}
    {control === 'close' && <path d="M6 6l12 12M18 6L6 18" />}
    {control === 'drag' && (
      <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
    )}
    {control === 'settings' && <path d="M3 8h9M18 8h3M3 16h3M12 16h9M15 5.5v5M9 13.5v5" />}
    {control === 'undo' && <path d="M9 5L4.5 9.5 9 14M4.5 9.5H15a4.8 4.8 0 0 1 0 9.5h-4" />}
  </svg>
)

const Row = ({ control }: { control: Control }) => {
  const { act } = useRunner()
  const { name, key, does, new_ } = CONTROLS[control]
  const wanted = useGame(({ state: { planet } }) =>
    planet.attack
      ? boss.TRICKS[planet.attack.sort].control === control
      : control === 'undo' && planet.phase === 'stunned'
  )
  // Told once, the first time each of them's any use.
  const fresh = useGame((game) => {
    const { planet } = game.state
    if (control === 'undo') return planet.phase === 'stunned' && !game.undone()
    return !!planet.attack?.fresh && boss.TRICKS[planet.attack.sort].control === control
  })
  const next = useGame((game) => (control === 'undo' ? (boss.next(game)?.title ?? '') : ''))
  const wait = useGame(
    ({ state: { planet } }) => control === 'pause' && (planet.attack?.quiet ?? 0) > 0
  )
  const can = control === 'mute' || control === 'pause' || control === 'undo'
  const says = (
    <>
      <Icon control={control} />
      <span className="control-in">
        <b>
          {name}
          {control === 'undo' && wanted && ` ${next}`}
          {fresh && <em className="new">New</em>}
        </b>
        <span>{wait ? 'Too soon! Wait for his arm' : fresh ? new_ : does}</span>
        {control === 'settings' && <Slider />}
      </span>
      {key && <kbd>{key}</kbd>}
    </>
  )
  const marks = {
    'data-control': control,
    'data-fresh': fresh || undefined,
    'data-idle': !wanted || undefined,
    // Which one it is isn't given away once they've been shown it, except for this one.
    'data-open': (control === 'undo' && wanted) || undefined,
  }
  return can ? (
    <button
      className="control"
      {...marks}
      disabled={control === 'undo' && !wanted}
      onClick={() => act(press(control))}
    >
      {says}
    </button>
  ) : (
    <div className="control" {...marks}>
      {says}
    </div>
  )
}

/** One he's made himself. It looks nearly right. */
const Fake = ({ name, control }: { name: string; control: Control }) => {
  const { act } = useRunner()
  return (
    <button className="control" onClick={() => act((game) => boss.copied(game))}>
      <Icon control={control} />
      <span className="control-in">
        <b>{name}</b>
        <span>{CONTROLS[control].does}</span>
      </span>
      <kbd>{CONTROLS[control].key}</kbd>
    </button>
  )
}

/** Seconds of holding on to it, because nobody should do this by accident. */
const HOLD = 2.4
const STEPS = 8

/** The same button they've been pressing since the start, only this one does all of it. */
const Everything = () => {
  const { act } = useRunner()
  const held = useRef(-1)
  const button = useRef<HTMLButtonElement>(null)
  const [holding, setHolding] = useState(false)
  useFrame((dt) => {
    if (held.current < 0) return
    const before = Math.floor((held.current / HOLD) * STEPS)
    held.current += dt
    const step = Math.floor((held.current / HOLD) * STEPS)
    if (step !== before) sound.wind(step)
    button.current?.style.setProperty('--part', String(Math.min(1, held.current / HOLD)))
    if (held.current < HOLD) return
    held.current = -1
    act((game) => game.refreshAll())
  })
  const start = () => {
    if (held.current >= 0) return
    held.current = 0
    sound.wind(0)
    setHolding(true)
  }
  const stop = () => {
    held.current = -1
    setHolding(false)
    button.current?.style.setProperty('--part', '0')
  }
  return (
    <div className="everything">
      <button
        ref={button}
        data-holding={holding || undefined}
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onKeyDown={({ key }) => (key === ' ' || key === 'Enter') && start()}
        onKeyUp={stop}
        onBlur={stop}
        onContextMenu={(event) => event.preventDefault()}
      >
        <i />
        <span>Refresh Everything</span>
      </button>
      <p>{holding ? 'Keep holding' : 'Hold it down'}</p>
    </div>
  )
}

/** The list isn't his any more. */
export const BossPanel = () => {
  const list = useGame((game) => boss.controls(game).join(' '))
  const phase = useGame(({ state }) => state.planet.phase)
  const fakes = useGame(({ state }) => state.planet.attack?.fakes.join(' ') ?? '')
  const id = useGame(({ state }) => state.planet.attack?.id ?? 0)
  const sort = useGame(({ state }) => state.planet.attack?.sort)
  const ready = useGame((game) => game.ready())
  const controls = list.split(' ').filter(Boolean) as Control[]
  // What he can do comes last, so that it's nearest to whatever he's just done.
  const copies = fakes.split(' ').filter(Boolean)
  const real = sort && boss.TRICKS[sort].control
  const rows = controls.flatMap((control) => {
    const own = <Row key={control} control={control} />
    if (control !== real || !copies.length) return [own]
    const made = copies.map((name) => <Fake key={name} name={name} control={control} />)
    made.splice(id % (made.length + 1), 0, own)
    return made
  })
  return (
    <>
      <header className="hud boss-hud">
        <h2>
          {ready ? 'One button left' : phase === 'beaten' ? 'That’s all of it' : 'Your controls'}
        </h2>
        <p>
          {ready
            ? 'This one isn’t for a visit. It takes the whole game back to the start: every visit, every photo, and him.'
            : phase === 'beaten'
              ? 'Everything he did has been undone. There’s only him left now.'
              : phase === 'rising'
                ? 'He can reach anything on this page. You’re not on this page, you’re in front of it.'
                : 'He can’t touch these. They’re yours, not his.'}
        </p>
      </header>
      <div className="list boss-list">{phase !== 'beaten' && rows}</div>
    </>
  )
}

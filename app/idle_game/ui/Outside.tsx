import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { drawPortrait } from '../fx/photos'
import { sound } from '../fx/sound'
import { drawFar, makeTerminals, WINDOWS } from '../fx/terminals'
import { useFrame, useGame, useGameEvent, useRunner, write } from './runner'

/**
 * What the game's in. For most of it there's nothing out here, because the game is the whole of the
 * screen. Once whoever's playing starts buying things for themselves it goes back a bit at a time,
 * the same way the page did, and there's a browser round it, and a computer round that, and a room.
 * It's always the same game in the middle, still going, only smaller.
 */

/** How much there is on each side of the game, from the inside out. It's all in the game's own pixels. */
type Frame = {
  browser: [top: number, right: number, bottom: number, left: number]
  desktop: [top: number, right: number, bottom: number, left: number]
  bezel: [top: number, right: number, bottom: number, left: number]
  /** The least there is to be of the room. */
  room: [top: number, right: number, bottom: number, left: number]
}
/** Down the side of the browser, where there's room for whatever else they've got running. */
const ICONS_WIDE = 96
const SIDE = 236
const COMPUTER: Frame = {
  browser: [88, 8, 8, 8],
  desktop: [16, 20, 66, ICONS_WIDE + SIDE],
  bezel: [24, 24, 34, 24],
  room: [18, 118, 44, 118],
}
/** Somebody with a phone in their hand is playing it on a phone. */
const PHONE: Frame = {
  browser: [52, 0, 0, 0],
  desktop: [34, 0, 44, 0],
  bezel: [13, 13, 13, 13],
  room: [12, 12, 12, 12],
}
const add = (...many: Frame['browser'][]) =>
  [0, 1, 2, 3].map((side) => many.reduce((sum, one) => sum + one[side], 0)) as Frame['browser']
const box = ([top, right, bottom, left]: Frame['browser']): CSSProperties => ({
  top: -top,
  right: -right,
  bottom: -bottom,
  left: -left,
})
/** To begin with nearly everything there's room for is at the top, because that's where the tabs are. */
const TOP_FIRST = 0.94
const towards = (from: number, to: number, part: number) => from + (to - from) * part

/** How small it's drawn and where, for how far back they are. */
const placeFor = (out: number, width: number, height: number, frame: Frame) => {
  const [top, right, bottom, left] = add(frame.browser, frame.desktop, frame.bezel, frame.room)
  const least = Math.min(width / (width + left + right), height / (height + top + bottom))
  const scale = least ** out
  /** Room on both sides at the very end, and how much of it's on the near one. */
  const share = (size: number, before: number, after: number) => {
    const spare = size / least - size
    return (before + (spare - before - after) / 2) / spare
  }
  const x = (width / scale - width) * share(width, left, right)
  const y = (height / scale - height) * towards(TOP_FIRST, share(height, top, bottom), out)
  return { scale, x, y }
}

// ————————————————————————————————————————————————— the browser

/** What else they've got open. */
const OPEN = [
  'how to get rid of a raccoon',
  'can raccoons read',
  'raccoon in computer??',
  'raccoon king what to do',
  'Inbox (2)',
  'how big is a planet',
  'is it rude to mute somebody',
  'nearest librarian',
  'what do raccoons not like',
  'raccoon won’t stop shouting',
  'can a raccoon see me',
  'he can see me',
  'free button clicker',
  'free button clicker fast',
  'undo election',
  'where do you put a planet',
  'raccoon teeth normal amount',
  'too many tabs',
  'how to tell if too many tabs',
  'planet second hand',
  'did I do this',
  'raccoon crying sound',
  'who was here before me',
  'is it bad to feel sorry for a king',
]
const HUES = [212, 14, 150, 44, 268, 332, 190, 96]

const Muted = () => (
  <svg viewBox="0 0 24 24" className="out-icon" aria-hidden>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9.5l5 5M20.5 9.5l-5 5" />
  </svg>
)
const Loud = () => (
  <svg viewBox="0 0 24 24" className="out-icon" aria-hidden>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
  </svg>
)

/** His face, the size it is on a tab. */
const Favicon = () => {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const pen = canvas.current?.getContext('2d')
    if (!pen) return
    pen.clearRect(0, 0, 40, 40)
    pen.save()
    pen.scale(0.4, 0.4)
    drawPortrait(pen, {}, { level: 5, sly: 1 }, true)
    pen.restore()
  }, [])
  return <canvas className="out-favicon" ref={canvas} width={40} height={40} />
}

const Browser = () => {
  const tabs = useGame((game) => Math.min(OPEN.length, game.many('m-tab')))
  const all = useGame((game) => game.many('m-tab'))
  const extensions = useGame((game) => Math.min(9, game.many('m-extension')))
  const pinned = useGame((game) => game.shows('m-pinned'))
  const updated = useGame((game) => game.shows('m-update'))
  const muted = useGame((game) => game.shows('p-mute'))
  const blocks = useGame((game) => game.shows('a-close'))
  return (
    <>
      <Peek />
      <div className="out-tabs" data-pinned={pinned || undefined}>
        <span className="out-tab" data-open="">
          <Favicon />
          <b>Mine</b>
          {muted && <Muted />}
        </span>
        {OPEN.slice(0, tabs).map((name, at) => (
          <span className="out-tab" key={name} style={{ '--hue': HUES[at % 8] } as CSSProperties}>
            <i />
            <b>{name}</b>
          </span>
        ))}
        <span className="out-plus">+</span>
      </div>
      <div className="out-bar">
        <svg viewBox="0 0 24 24" className="out-icon" aria-hidden>
          <path d="M14.5 5.5L8 12l6.5 6.5" />
        </svg>
        <svg viewBox="0 0 24 24" className="out-icon" data-off="" aria-hidden>
          <path d="M9.5 5.5L16 12l-6.5 6.5" />
        </svg>
        <Reload />
        <span className="out-address">rummage.planet</span>
        {blocks && (
          <svg viewBox="0 0 24 24" className="out-icon" aria-hidden>
            <path d="M4 6h16v12H4zM4 9.500h16M9 12l6 4M15 12l-6 4" />
          </svg>
        )}
        <span className="out-extensions">
          {Array.from({ length: extensions }, (_, at) => (
            <span key={at} style={{ '--hue': HUES[(at * 3) % 8] } as CSSProperties}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M5 8h4a2.500 2.500 0 1 1 5 0h4.500v4.500a2.500 2.500 0 1 1 0 5V21H5z" />
              </svg>
              {updated && <i>3</i>}
            </span>
          ))}
        </span>
        <span className="out-count">{all + 1}</span>
      </div>
    </>
  )
}

/** Another one of the same page, opening and then going up to be with the rest of them. */
const Peek = () => {
  const box = useRef<HTMLSpanElement>(null)
  const playing = useRef<Animation>(null)
  useGameEvent((event) => {
    if (event.type !== 'bought' || event.id !== 'm-tab' || !box.current) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    playing.current?.cancel()
    playing.current = box.current.animate(
      [
        { opacity: 0, transform: 'translate(250px, 330px) scale(0.6)' },
        { opacity: 1, transform: 'translate(250px, 230px) scale(1)', offset: 0.3 },
        { opacity: 1, transform: 'translate(250px, 230px) scale(1)', offset: 0.5 },
        { opacity: 0.6, transform: 'translate(620px, -180px) scale(0.12)' },
      ],
      { duration: 720, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' }
    )
  })
  return <span className="out-peek" ref={box} aria-hidden />
}

/** Seconds of holding on to it, because nobody should do this by accident. */
const HOLD = 2.4
const STEPS = 8

/** The browser's own. It can't be pressed until they've bought it, and then it's hard to miss. */
const Reload = () => {
  const { act } = useRunner()
  const ready = useGame((game) => game.ready())
  const held = useRef(-1)
  const button = useRef<HTMLButtonElement>(null)
  const [holding, setHolding] = useState(false)
  /** They pressed it and let go, so they need to know there's more to it. */
  const [tried, setTried] = useState(false)
  const wake = useFrame((dt) => {
    if (held.current < 0) return Infinity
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
    wake()
  }
  const stop = () => {
    if (held.current >= 0) setTried(true)
    held.current = -1
    setHolding(false)
    button.current?.style.setProperty('--part', '0')
  }
  const arrow = (
    <svg viewBox="0 0 24 24" className="out-icon" data-off={ready ? undefined : ''} aria-hidden>
      <path d="M19 12a7 7 0 1 1-2.200-5.100M19.500 3.500v4.500H15" />
    </svg>
  )
  return (
    <span className="out-reload">
      {arrow}
      {ready && (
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
          {arrow}
          <span>{tried && !holding ? 'Hold it down' : 'Refresh Everything'}</span>
        </button>
      )}
    </span>
  )
}

// ————————————————————————————————————————————————— the computer

/** What's down in the bar. The first of them's always there, because it's what they're looking at. */
const PROGRAMS = [
  'M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 0 0 0-17M3.500 12h17M12 3.500c4.500 5 4.500 12 0 17c-4.500-5-4.500-12 0-17',
  'M4 7h6l2 2h8v10H4z',
  'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
  'M9 17V6l10-2v11M9 17a2.500 2.500 0 1 1-5 0a2.500 2.500 0 0 1 5 0M19 15a2.500 2.500 0 1 1-5 0a2.500 2.500 0 0 1 5 0',
  'M5 4h14v16H5zM8 7h8v3H8zM8.500 14v.100M12 14v.100M15.500 14v.100M8.500 17v.100M12 17v.100M15.500 17v.100',
  'M4 5h16v14H4zM7 10l3 2.500L7 15M12 15h5',
  'M4 6h16v12H4zM4 7l8 6 8-6',
  'M5 19l3-8L17 3l4 4-9 9zM5 19l4-1',
  'M4 18V9M9 18V5M14 18v-7M19 18V7',
]

/** What time it really is. */
const Clock = () => {
  const text = useRef<HTMLSpanElement>(null)
  useFrame(() => {
    write(
      text.current,
      new Date().toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
    )
    return 1
  })
  return <span className="out-clock" ref={text} />
}

const ICONS: [name: string, path: string][] = [
  ['Photos', 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9v.100'],
  ['Letters', 'M4 7h6l2 2h8v10H4z'],
  ['Bin', 'M6 8h12l-1 12H7zM4.500 6h15M10 6V4h4v2M10 11v6M14 11v6'],
]

const Computer = () => {
  const programs = useGame((game) => Math.min(PROGRAMS.length - 1, game.many('m-program')))
  const muted = useGame((game) => game.shows('p-mute'))
  return (
    <>
      <div className="out-icons">
        {ICONS.map(([name, path]) => (
          <span key={name}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d={path} />
            </svg>
            {name}
          </span>
        ))}
      </div>
      <div className="out-tasks">
        {PROGRAMS.slice(0, programs + 1).map((path, at) => (
          <svg
            key={path}
            viewBox="0 0 24 24"
            style={{ '--hue': HUES[at % 8] } as CSSProperties}
            aria-hidden
          >
            <path d={path} />
          </svg>
        ))}
        <span className="out-status">
          {muted ? <Muted /> : <Loud />}
          <svg viewBox="0 0 24 24" className="out-icon" aria-hidden>
            <path d="M3 8h15v8H3zM18 10.500h2.500v3H18M5.500 10.500v3M8.500 10.500v3M11.500 10.500v3" />
          </svg>
          <Clock />
        </span>
      </div>
    </>
  )
}

/** What they've got running. It's down the side, and some of it's over the edge of him. */
const COLUMN = 392
const SHARP = 1.4
const Terminals = () => {
  const { game } = useRunner()
  const canvas = useRef<HTMLCanvasElement>(null)
  const all = useRef<{ tall: number; draw: ReturnType<typeof makeTerminals>['draw'] }>(null)
  const any = useGame((one) => one.many('m-program') > 0)
  const calm = useRef(false)
  useEffect(() => {
    calm.current = matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])
  const last = useRef(0)
  const wake = useFrame((_, now) => {
    if (!any || !canvas.current) return Infinity
    const tall = canvas.current.clientHeight
    if (all.current?.tall !== tall)
      all.current = { tall, ...makeTerminals(canvas.current, COLUMN, tall, SHARP) }
    const many = game.many('m-program')
    // On the way back they've stopped, because nobody's there to have them running.
    const still = calm.current || game.state.stage === 'ending'
    const rate = still ? 0.001 : Math.min(7, (1 + many / 7) * (game.shows('m-startup') ? 2 : 1))
    const since = Math.min(0.5, Math.max(0.05, now - last.current))
    last.current = now
    // One more window for each of the first few, and after that they only get quicker.
    return all.current.draw(since, Math.min(WINDOWS, many), rate, game.shows('m-admin'))
  })
  useEffect(wake, [wake, any])
  return any && <canvas className="out-terminals" ref={canvas} aria-hidden />
}

/** The other ones on the desk, either side. There's more on them the better they are. */
const Screens = () => {
  const many = useGame((game) => Math.min(4, game.many('m-screen')))
  return Array.from({ length: many }, (_, at) => (
    <div className="out-screen" key={at} data-at={at}>
      <Far at={at} />
    </div>
  ))
}
const Far = ({ at }: { at: number }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const sharp = useGame((game) => game.shows('m-resolution'))
  const goes = useGame(({ state }) => state.stage === 'planet')
  const step = useRef(0)
  useFrame(() => {
    const pen = canvas.current?.getContext('2d')
    if (!pen) return 0.2
    step.current += 1
    drawFar(pen, 480, 300, sharp ? 4 : 2, at * 3 + step.current)
    return goes ? 1.3 + at * 0.2 : Infinity
  })
  return <canvas ref={canvas} width={480} height={300} />
}

export const Outside = ({ children }: { children: ReactNode }) => {
  const { game } = useRunner()
  const machine = useRef<HTMLDivElement>(null)
  const room = useRef<HTMLDivElement>(null)
  const glass = useRef<HTMLDivElement>(null)
  const at = useRef({ out: -1, speed: 0, moving: false, where: '' })
  const [there, setThere] = useState(false)
  const [phone, setPhone] = useState(false)
  const frame = phone ? PHONE : COMPUTER
  const { browser, desktop, bezel } = frame

  useFrame((dt) => {
    const { current: now } = at
    const { current: one } = machine
    if (!one) return
    const to = game.out()
    if (now.out < 0) now.out = to
    const step = Math.min(dt, 0.05)
    const keen = game.state.stage === 'ending' ? 2.4 : 0.8
    now.speed += ((to - now.out) * keen * keen - 2 * keen * now.speed) * step
    now.out = Math.max(0, Math.min(1, now.out + now.speed * step))
    const still = Math.abs(to - now.out) < 2e-4 && Math.abs(now.speed) < 2e-4
    if (still) {
      now.out = to
      now.speed = 0
    }
    const small = innerWidth < 860
    if (small !== phone) setPhone(small)
    if (now.out > 0 !== there) setThere(now.out > 0)
    if (!now.out) {
      if (one.style.transform) one.style.transform = one.style.willChange = ''
      now.where = ''
      return still ? 0.1 : 0
    }
    // The letters are only drawn again once it's stopped, or it'd be a lot of drawing.
    if (now.moving === still) {
      now.moving = !still
      one.style.willChange = still ? '' : 'transform'
    }
    const { scale, x, y } = placeFor(now.out, innerWidth, innerHeight, frame)
    const where = `translate(${x * scale}px, ${y * scale}px) scale(${scale})`
    if (where === now.where && glass.current?.style.opacity) return 0.1
    now.where = where
    one.style.transform = where
    if (glass.current) glass.current.style.opacity = (now.out * 1.5 - 0.35).toFixed(3)
    // Further off, so it doesn't seem to go as far.
    if (room.current) room.current.style.transform = `scale(${1.35 - 0.35 * now.out})`
    // Nothing to do until they buy something else, or the window changes shape.
    return still ? 0.1 : 0
  })

  return (
    <div className="outside" data-phone={phone || undefined}>
      {there && (
        <div className="out-room" ref={room} aria-hidden>
          <i />
          <i />
        </div>
      )}
      <div className="out-machine" ref={machine}>
        {there && (
          <>
            <div
              className="out-stand"
              style={{ top: `calc(100% + ${add(browser, desktop)[2]}px)` }}
            />
            <Screens />
            <div className="out-bezel" style={box(add(browser, desktop, bezel))} />
            <div className="out-desktop" style={box(add(browser, desktop))}>
              <Computer />
            </div>
            <div className="out-browser" style={box(browser)}>
              <Browser />
            </div>
          </>
        )}
        {children}
        {there && !phone && <Terminals />}
        {there && <div className="out-glass" ref={glass} style={box(add(browser, desktop))} />}
      </div>
    </div>
  )
}

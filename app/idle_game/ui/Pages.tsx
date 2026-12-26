import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { sound } from '../fx/sound'
import { drawFace, friendSprite } from '../fx/photos'
import { drawArcade, drawFeed, drawPond, FEEDS, newGo, newPond, playGo } from '../fx/toys'
import { drawGlobe, whereIs } from '../fx/globe'
import { answer } from '../game/captions'
import { record, REPLIES } from '../game/more'
import { place } from '../game/words'
import { Part } from './parts'
import { useFrame, useGame, useRunner } from './runner'

/**
 * The things there can always be another one of, that aren't pictures of him. None of them is a list.
 * Another duck is another duck on the pond, and another record is another one to put on.
 */

const roughly = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

/**
 * A canvas that's drawn while it can be seen. `wide` is how many units across it is. To begin with it's
 * drawn as badly as everything else on the page.
 */
const useDrawing = (
  wide: number,
  draw: (pen: CanvasRenderingContext2D, dt: number, now: number, tall: number) => void
) => {
  const drawn = useRef<HTMLCanvasElement>(null)
  const seen = useRef(false)
  const rough = useGame((game) => game.care().me < 3)
  const canvas = useCallback((element: HTMLCanvasElement | null) => {
    drawn.current = element
    if (!element) return
    const watch = new IntersectionObserver(([entry]) => {
      seen.current = entry.isIntersecting
    })
    watch.observe(element)
    return () => watch.disconnect()
  }, [])
  useFrame((dt, now) => {
    const element = drawn.current
    if (!element || !seen.current) return
    const { clientWidth, clientHeight } = element
    if (!clientWidth) return
    const dots = rough ? 200 : Math.min(1200, clientWidth * Math.min(2, devicePixelRatio || 1))
    const scale = Math.round(dots) / wide
    const high = Math.round((dots * clientHeight) / clientWidth)
    if (element.width !== Math.round(dots) || element.height !== high) {
      element.width = Math.round(dots)
      element.height = high
    }
    const pen = element.getContext('2d')!
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    draw(pen, dt, now, high / scale)
  })
  return { canvas, rough: rough || undefined }
}

const useMany = (id: string) => useGame((game) => game.many(id))

// ————————————————————————————————————————————————— stickers

const DESIGNS = 9
const Sticker = ({ kind }: { kind: number }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const sly = useGame((game) => Math.round(game.greed() * 3) / 3)
  useEffect(() => {
    const pen = canvas.current?.getContext('2d')
    if (!pen) return
    // It's drawn once by itself, and that's stamped all the way round it to make the white edge.
    const plain = document.createElement('canvas')
    plain.width = plain.height = 160
    const dots = plain.getContext('2d')!
    dots.translate(22, 22)
    dots.scale(1.16, 1.16)
    const word = (text: string, colour: string, ink: string, size: number) => {
      dots.fillStyle = colour
      dots.beginPath()
      dots.ellipse(50, 50, 50, 34, -0.12, 0, 7)
      dots.fill()
      dots.fillStyle = ink
      dots.font = `800 ${size}px Archivo, sans-serif`
      dots.textAlign = 'center'
      dots.translate(50, 50)
      dots.rotate(-0.12)
      text.split('|').forEach((line, at, all) => {
        dots.fillText(line, 0, size * (0.36 + at - (all.length - 1) / 2))
      })
    }
    if (kind === 0) drawFace(dots, { mood: 'glad' })
    else if (kind === 1) word(sly > 0.6 ? 'OBEY|THE BIN' : 'BINS|ARE NICE', '#2f9e6b', '#fff', 19)
    else if (kind === 2) dots.drawImage(friendSprite('frog', 200), 8, -4, 84, 105)
    else if (kind === 3) word(sly > 0.6 ? 'MINE' : '10/10', '#ffd21f', '#1a1a1f', 31)
    else if (kind === 4) dots.drawImage(friendSprite('goose', 200), 8, -4, 84, 105)
    else if (kind === 5) word(sly > 0.3 ? 'BUY A MUG' : 'I ♥ SOUP', '#e4574a', '#fff', 19)
    else if (kind === 6) dots.drawImage(friendSprite('pigeon', 200), 8, -4, 84, 105)
    else if (kind === 7) word('RUMMAGE|WAS HERE', '#4d62d6', '#fff', 18)
    else drawFace(dots, { mood: 'smile' })
    pen.setTransform(1, 0, 0, 1, 0, 0)
    pen.clearRect(0, 0, 160, 160)
    for (let at = 0; at < 20; at++) {
      const turn = (at / 20) * Math.PI * 2
      pen.drawImage(plain, Math.cos(turn) * 6, Math.sin(turn) * 6)
    }
    pen.globalCompositeOperation = 'source-in'
    pen.fillStyle = '#fff'
    pen.fillRect(0, 0, 160, 160)
    pen.globalCompositeOperation = 'source-over'
    pen.drawImage(plain, 0, 0)
    // So that the shine only goes where the sticker is.
    pen.canvas.parentElement?.style.setProperty('--shape', `url(${pen.canvas.toDataURL()})`)
  }, [kind, sly])
  return <canvas ref={canvas} width={160} height={160} />
}

/** How many places there are to stick one. After that they go on over the top of the old ones. */
const PLACES = 64
/** All over the page, wherever there's an edge. Every one of them comes off in your hand, a bit. */
export const Stickers = () => {
  const count = useMany('sticker')
  const shiny = useGame((game) => game.care().stickers > 0)
  const [picked, setPicked] = useState(-1)
  if (!count) return null
  return (
    <div className="stickers" data-shiny={shiny || undefined}>
      {Array.from({ length: Math.min(count, PLACES) }, (_, slot) => {
        const latest = count - 1 - ((count - 1 - slot) % PLACES)
        const left = slot % 2 > 0
        return (
          <button
            key={`${slot}/${latest}`}
            aria-label="A sticker"
            data-left={left || undefined}
            data-picked={picked === slot || undefined}
            style={
              {
                '--down': ((0.05 + slot * 0.618) % 1) * 100,
                '--in': roughly(slot * 3) * 2 - 1,
                '--lean': `${(roughly(slot) - 0.5) * 50}deg`,
                '--big': 0.8 + roughly(slot * 7) * 0.45,
              } as CSSProperties
            }
            onClick={() => {
              setPicked(picked === slot ? -1 : slot)
              sound.key()
            }}
          >
            <Sticker kind={latest % DESIGNS} />
          </button>
        )
      })}
    </div>
  )
}

// ————————————————————————————————————————————————— the pond

export const Pond = () => {
  const count = useMany('duck')
  const care = useGame((game) => game.care().pond)
  const oil = useGame((game) => game.shows('oil') && !game.shows('u-wells'))
  const evening = useGame((game) => game.shows('dark'))
  const pond = useRef(newPond())
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const { canvas, rough } = useDrawing(160, (pen, dt, now, tall) =>
    drawPond(pen, pond.current, {
      now,
      dt,
      tall,
      count,
      oil,
      evening,
      pointer: care ? pointer.current : null,
    })
  )
  const spot = ({ clientX, clientY, currentTarget }: PointerEvent) => {
    const box = currentTarget.getBoundingClientRect()
    return {
      x: ((clientX - box.left) / box.width) * 160,
      y: Math.max(0.04, Math.min(0.95, ((clientY - box.top) / box.height - 0.2) / 0.8)),
    }
  }
  if (!count) return null
  return (
    <Part id="pond" care={care}>
      <h2>{oil ? 'The former duck pond' : 'The duck pond, live'}</h2>
      <canvas
        ref={canvas}
        className="toy"
        data-rough={rough}
        data-bit
        role="img"
        aria-label={`${count} ducks`}
        onPointerMove={(event) => {
          pointer.current = spot(event)
        }}
        onPointerLeave={() => {
          pointer.current = null
        }}
        onPointerDown={(event) => {
          pond.current.bread.push({ ...spot(event), left: 4 })
          sound.good()
        }}
      />
      <p className="toy-says">
        {oil
          ? `${count} ducks, for the time being`
          : `${count} ${count === 1 ? 'duck' : 'ducks'}. Click the water to throw some bread in.`}
      </p>
    </Part>
  )
}

// ————————————————————————————————————————————————— records

const SHELVED = 90
export const Records = () => {
  const count = useMany('song')
  const care = useGame((game) => game.care().records)
  const [picked, setPicked] = useState<number | null>(null)
  const disc = useRef<SVGGElement>(null)
  const cones = useRef<HTMLDivElement>(null)
  const spin = useRef({ at: 0, speed: 1 })
  useFrame((dt, now) => {
    const { current } = spin
    current.speed += (1 - current.speed) * Math.min(1, dt * 2)
    current.at = (current.at + dt * 200 * current.speed) % 360
    if (disc.current) disc.current.style.transform = `rotate(${current.at}deg)`
    if (cones.current)
      cones.current.style.setProperty('--thump', String(Math.max(0, Math.sin(now / 130)) ** 6))
  })
  if (!count) return null
  const on = Math.min(picked ?? count - 1, count - 1)
  const { title, hue } = record(on)
  const put = (index: number) => {
    setPicked(index)
    // It takes a moment to get going.
    spin.current.speed = 0.1
    sound.record(record(index).riff)
  }
  return (
    <Part id="records" care={care}>
      <h2>{care ? 'Rummage FM' : 'My records'}</h2>
      <div className="deck" ref={cones}>
        {care > 0 && <Speaker />}
        <svg viewBox="0 0 200 150" className="turntable" data-bit aria-hidden>
          <rect x="4" y="6" width="192" height="138" rx="7" className="deck-wood" />
          <circle cx="82" cy="75" r="62" fill="#1b191d" />
          <g ref={disc} style={{ transformOrigin: '82px 75px' }}>
            <circle cx="82" cy="75" r="58" fill="#0c0b0d" />
            {[53, 48, 43, 38, 33, 28].map((r) => (
              <circle key={r} cx="82" cy="75" r={r} fill="none" stroke="#2b282e" strokeWidth=".8" />
            ))}
            <path
              d="M82 75 L126 38 A58 58 0 0 1 136 54z M82 75 L38 112 A58 58 0 0 1 28 96z"
              fill="#fff"
              opacity=".09"
            />
            <circle cx="82" cy="75" r="21" fill={`hsl(${hue} 72% 56%)`} />
            <path d="M66 68 h32 M69 73 h26" stroke="#fff" strokeWidth="2.4" opacity=".85" />
            <circle cx="82" cy="75" r="2.4" fill="#eee" />
          </g>
          <circle cx="172" cy="30" r="12" fill="#c9c4bb" />
          <path
            d="M172 30 V84 L128 104"
            fill="none"
            stroke="#e9e5dc"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <rect
            x="116"
            y="98"
            width="17"
            height="10"
            rx="2"
            fill="#4a4550"
            transform="rotate(-24 124 103)"
          />
          <circle cx="172" cy="122" r="8" fill="#4a4550" />
        </svg>
        {care > 0 && <Speaker />}
        <p className="deck-says" aria-live="polite">
          <small>Now playing</small>
          <b>{title}</b>
        </p>
      </div>
      <div className="crate" data-bit>
        {Array.from({ length: Math.min(count, SHELVED) }, (_, at) => count - 1 - at).map(
          (index) => {
            const one = record(index)
            return (
              <button
                key={index}
                title={one.title}
                aria-label={`Play ${one.title}`}
                aria-pressed={index === on}
                style={
                  {
                    '--hue': one.hue,
                    '--tall': 0.92 + roughly(index) * 0.08,
                    '--light': 38 + roughly(index * 3) * 30,
                  } as CSSProperties
                }
                onClick={() => put(index)}
              />
            )
          }
        )}
      </div>
    </Part>
  )
}

const Speaker = () => (
  <svg viewBox="0 0 70 150" className="speaker" aria-hidden>
    <rect x="2" y="6" width="66" height="138" rx="5" fill="#1d1a20" />
    <circle cx="35" cy="42" r="17" fill="#3a353f" />
    <circle cx="35" cy="42" r="8" fill="#15131a" />
    <g className="cone">
      <circle cx="35" cy="98" r="28" fill="#3a353f" />
      <circle cx="35" cy="98" r="19" fill="#26222b" />
      <circle cx="35" cy="98" r="9" fill="#4d4755" />
    </g>
  </svg>
)

// ————————————————————————————————————————————————— the arcade

/** The machine at the front works. Every lid that's caught counts as a press of the button. */
export const Arcade = () => {
  const { act } = useRunner()
  const count = useMany('game')
  const care = useGame((game) => game.care().games)
  const go = useRef(newGo())
  const at = useRef<number | null>(null)
  const { canvas, rough } = useDrawing(200, (pen, dt, now) => {
    const caught = playGo(go.current, dt, at.current)
    if (caught) act((game) => game.press())
    drawArcade(pen, go.current, { now, count, neon: care > 0, at: at.current })
  })
  if (!count) return null
  return (
    <Part id="games" care={care}>
      <h2>The arcade</h2>
      <canvas
        ref={canvas}
        className="toy arcade"
        data-rough={rough}
        data-bit
        role="img"
        aria-label={`${count} arcade games`}
        onPointerMove={({ clientX, currentTarget }) => {
          const box = currentTarget.getBoundingClientRect()
          const x = ((clientX - box.left) / box.width) * 200
          // From one side of the front screen to the other, with a bit of room to miss.
          const on = ((x - 100) / 28 + 0.5) * 40
          at.current = on > -14 && on < 54 ? Math.max(3, Math.min(37, on)) : null
        }}
        onPointerLeave={() => {
          at.current = null
        }}
      />
      <p className="toy-says">
        {count} {count === 1 ? 'machine' : 'machines'}. The front one’s free, and every lid you
        catch counts as a click.
      </p>
    </Part>
  )
}

// ————————————————————————————————————————————————— countries

/** Everywhere he's open, with somebody on their way from each of them. It turns if it's pulled. */
export const Globe = () => {
  const { game } = useRunner()
  const count = useMany('place')
  const care = useGame((now) => now.care().places)
  const spin = useRef({ turn: -0.2, speed: 0.12, held: null as number | null, shown: 0 })
  const { canvas, rough } = useDrawing(200, (pen, dt, now, tall) => {
    const at = spin.current
    if (at.shown !== count) {
      // It goes round to look at the new one.
      at.shown = count
      at.speed = 0
      at.turn += ((-whereIs(count - 1)[1] * Math.PI) / 180 - at.turn) % (Math.PI * 2)
    }
    if (at.held === null) {
      at.speed += (0.12 - at.speed) * Math.min(1, dt * 0.7)
      at.turn += at.speed * dt
    }
    drawGlobe(pen, {
      now,
      tall,
      count,
      turn: at.turn,
      busy: care > 0,
      hours: ((game.state.startedAt / 1000 + game.state.playedFor) / 3600) % 24,
    })
  })
  if (!count) return null
  return (
    <Part id="places" care={care}>
      <h2>{care ? 'Always open somewhere' : 'Now open in other countries'}</h2>
      <canvas
        ref={canvas}
        className="toy globe"
        data-rough={rough}
        data-bit
        role="img"
        aria-label={`A globe with ${count} places marked on it`}
        onPointerDown={({ clientX, pointerId, currentTarget }) => {
          currentTarget.setPointerCapture(pointerId)
          spin.current.held = clientX
        }}
        onPointerMove={({ clientX, currentTarget }) => {
          const at = spin.current
          if (at.held === null) return
          const by = ((clientX - at.held) / currentTarget.clientWidth) * 4.4
          at.turn += by
          at.speed = by * 40
          at.held = clientX
        }}
        onPointerUp={() => {
          spin.current.held = null
        }}
        onPointerCancel={() => {
          spin.current.held = null
        }}
      />
      <p className="toy-says">
        {place(count - 1)} {count > 1 ? `makes ${count}` : 'was first'}
      </p>
    </Part>
  )
}

// ————————————————————————————————————————————————— the cameras

const Feed = ({ index, ducks }: { index: number; ducks: number }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const next = useRef(0)
  useFrame((_, now) => {
    // Nobody's paying for more than a few pictures a second.
    if (now < next.current) return
    next.current = now + 150 + index * 7
    const pen = canvas.current?.getContext('2d')
    if (pen) drawFeed(pen, index, now, ducks)
  })
  return <canvas ref={canvas} width={64} height={40} />
}

const MONITORS = 23
export const Cameras = () => {
  const count = useMany('camera')
  const care = useGame((game) => game.care().cameras)
  const ducks = useMany('duck')
  const you = useRef<HTMLElement>(null)
  useEffect(() => {
    const move = ({ clientX, clientY }: globalThis.PointerEvent) => {
      if (!you.current) return
      you.current.style.left = `${(clientX / innerWidth) * 100}%`
      you.current.style.top = `${(clientY / innerHeight) * 100}%`
    }
    addEventListener('pointermove', move, { passive: true })
    return () => removeEventListener('pointermove', move)
  }, [])
  if (!count) return null
  return (
    <Part id="cameras" care={care}>
      <h2>{care ? 'Always on' : 'Live from the bins'}</h2>
      <div className="monitors" data-bit>
        {Array.from({ length: Math.min(count, MONITORS) }, (_, at) => (
          <span key={at} className="monitor">
            <Feed index={at} ducks={ducks} />
            <small>{FEEDS[at % FEEDS.length]}</small>
          </span>
        ))}
        {/* It isn't hidden. It's only at the end. */}
        <span className="monitor you">
          <i ref={you} />
          <small>You</small>
        </span>
      </div>
    </Part>
  )
}

const MOUNTED = 14
/** The cameras themselves. There's one more on the page with every one that's bought, and they turn. */
export const Lenses = () => {
  const count = useMany('camera')
  const lit = useGame((game) => game.care().cameras > 0)
  const box = useRef<HTMLDivElement>(null)
  const pointer = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const move = ({ clientX, clientY }: globalThis.PointerEvent) => {
      pointer.current = { x: clientX, y: clientY }
    }
    addEventListener('pointermove', move, { passive: true })
    return () => removeEventListener('pointermove', move)
  }, [])
  const next = useRef(0)
  useFrame((_, now) => {
    if (!box.current || now < next.current) return
    next.current = now + 60
    for (const one of box.current.children) {
      const { left, top, width, height } = one.getBoundingClientRect()
      if (top < -100 || top > innerHeight + 100) continue
      const { x, y } = pointer.current
      const turn = Math.atan2(y - top - height / 2, x - left - width / 2)
      ;(one as HTMLElement).style.setProperty('--turn', `${turn}rad`)
    }
  })
  if (!count) return null
  return (
    <div className="lenses" ref={box} data-lit={lit || undefined} aria-hidden>
      {Array.from({ length: Math.min(count, MOUNTED) }, (_, at) => (
        <svg
          key={at}
          viewBox="-30 -30 60 60"
          data-left={at % 2 || undefined}
          style={{ '--down': ((0.12 + at * 0.618) % 1) * 100 } as CSSProperties}
        >
          <path d={at % 2 ? 'M-30 -14 V14 M-30 0 H0' : 'M30 -14 V14 M30 0 H0'} className="arm" />
          <g className="lens">
            <rect x="-15" y="-8" width="27" height="16" rx="3" />
            <path d="M12 -5 h7 v10 h-7z" className="glass" />
            <circle cx="-9" cy="-3" r="2" className="light" />
          </g>
        </svg>
      ))}
    </div>
  )
}

// ————————————————————————————————————————————————— answers

/** Somebody's always in the middle of typing something in. */
export const Search = ({ count }: { count: number }) => {
  const typed = useRef<HTMLSpanElement>(null)
  const reply = useRef<HTMLParagraphElement>(null)
  const at = useRef({ index: 0, age: 0, count })
  useFrame((dt) => {
    const now = at.current
    // A new one gets asked straight away.
    if (now.count !== count) at.current = { index: 0, age: 0, count }
    now.age += dt
    const ask = answer(count - 1 - (now.index % count))
    const letters = Math.floor(now.age * 17)
    const done = letters - ask.length
    if (typed.current) typed.current.textContent = ask.slice(0, letters)
    if (reply.current) {
      const text = REPLIES[(count - 1 - (now.index % count)) % REPLIES.length]
      if (reply.current.textContent !== text) reply.current.textContent = text
      reply.current.style.opacity = done > 7 ? '1' : '0'
    }
    if (done > 75) {
      now.index += 1
      now.age = 0
    }
  })
  return (
    <div className="search" data-bit>
      <p className="search-box">
        <svg viewBox="0 0 24 24" aria-hidden>
          <circle cx="10" cy="10" r="6.500" />
          <path d="M15 15l6 6" />
        </svg>
        <span ref={typed} />
        <i className="caret" />
      </p>
      <p className="search-says" ref={reply} />
    </div>
  )
}

/** Everything anybody's asked, going past in both directions. */
export const Asked = ({ count }: { count: number }) => {
  const rows = Math.min(7, Math.ceil(count / 4))
  return (
    <div className="going-past" aria-hidden>
      {Array.from({ length: rows }, (_, row) => {
        const some = Array.from(
          { length: Math.min(6, count) },
          (_, at) => count - 1 - ((row * 6 + at) % count)
        )
        return (
          <p key={row} style={{ '--slow': `${46 + ((row * 13) % 31)}s` } as CSSProperties}>
            {[0, 1].map((copy) => (
              <span key={copy}>
                {some.map((index) => (
                  <b key={index}>{answer(index)}</b>
                ))}
              </span>
            ))}
          </p>
        )
      })}
    </div>
  )
}

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { sound } from '../fx/sound'
import { drawHead, drawPhoto, friendSprite, whenever } from '../fx/photos'
import {
  drawArcade,
  drawDance,
  drawFeed,
  drawPond,
  FEEDS,
  newGo,
  newPond,
  playGo,
} from '../fx/toys'
import { drawGlobe, whereIs } from '../fx/globe'
import { answer } from '../game/captions'
import { ASKERS, record, REPLIES } from '../game/more'
import { short } from '../game/numbers'
import { place } from '../game/words'
import { Part } from './parts'
import { EVERYBODY } from '../game/jobs/friends'
import type { Who } from '../game/types'
import { useFrame, useGame, usePageFrame, usePointer, useRunner, write } from './runner'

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
  /** How big it is on the page. It's told, so that nobody has to go and measure it. */
  const size = useRef({ wide: 0, tall: 0 })
  const rough = useGame((game) => game.care().me < 3)
  const runner = useRunner()
  const wake = useFrame((dt, now) => {
    const element = drawn.current
    const { wide: clientWidth, tall: clientHeight } = size.current
    if (!element || !seen.current || !clientWidth || runner.rest === Infinity) return Infinity
    const dots = rough ? 200 : Math.min(1200, clientWidth * Math.min(2, devicePixelRatio || 1))
    const scale = Math.round(dots) / wide
    const high = Math.round((dots * clientHeight) / clientWidth)
    if (element.width !== Math.round(dots) || element.height !== high) {
      element.width = Math.round(dots)
      element.height = high
    }
    const pen = element.getContext('2d')!
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    draw(pen, Math.min(0.1, dt), now, high / scale)
    // Thirty a second's plenty for a pond, and it leaves the rest of the computer for somebody else.
    return Math.max(0.033, runner.rest)
  })
  const canvas = useCallback(
    (element: HTMLCanvasElement | null) => {
      drawn.current = element
      if (!element) return
      const watch = new IntersectionObserver((all) => {
        seen.current = all.at(-1)!.isIntersecting
        wake()
      })
      const measure = new ResizeObserver(() => {
        size.current = { wide: element.clientWidth, tall: element.clientHeight }
        wake()
      })
      watch.observe(element)
      measure.observe(element)
      return () => {
        watch.disconnect()
        measure.disconnect()
      }
    },
    [wake]
  )
  return { canvas, rough: rough || undefined }
}

const useMany = (id: string) => useGame((game) => game.many(id))
const useHas = (id: string) => useGame((game) => game.shows(id))

// ————————————————————————————————————————————————— stickers

const DESIGNS = 9
/** Once they're detailed there's twice as many of them, and some of them are photographs. */
const DETAILED = 18
/** Leaves only the lines, like a page out of a colouring book. */
const inPen = (dots: CanvasRenderingContext2D, size: number) => {
  const image = dots.getImageData(0, 0, size, size)
  const { data } = image
  const light = new Float32Array(size * size)
  for (let at = 0; at < light.length; at++) {
    const from = at * 4
    const [red, green, blue, there] = [data[from], data[from + 1], data[from + 2], data[from + 3]]
    // What isn't there counts as white.
    light[at] = 255 - ((255 - (red * 0.3 + green * 0.59 + blue * 0.11)) * there) / 255
  }
  for (let at = 0; at < light.length; at++) {
    if (!data[at * 4 + 3]) continue
    const edge =
      Math.abs(light[at] - (light[at + 2] ?? 255)) +
      Math.abs(light[at] - (light[at + size * 2] ?? 255))
    const drawn = light[at] < 62 || edge > 46
    data[at * 4] = data[at * 4 + 1] = data[at * 4 + 2] = drawn ? 26 : 255
  }
  dots.putImageData(image, 0, 0)
}

type Made = { sticker: HTMLCanvasElement; shape: string }
type Style = { detailed: boolean; coloured: boolean; sly: number }
/** One of each that's been drawn. There are only so many kinds, however many get stuck on the page. */
const STUCK = new Map<string, Made>()
const KEEPS = 60
const sharpness = (detailed: boolean) => (detailed ? 240 : 160)
const nameOf = (kind: number, { detailed, coloured, sly }: Style) =>
  `${kind}/${+detailed}/${+coloured}/${sly}`

const sticker = (kind: number, style: Style): Made => {
  const key = nameOf(kind, style)
  const before = STUCK.get(key)
  if (before) return before
  const { detailed, coloured, sly } = style
  const size = sharpness(detailed)
  const how = { level: detailed ? 5 : 3, sly }
  const made = document.createElement('canvas')
  made.width = made.height = size
  const pen = made.getContext('2d')!
  // It's drawn once by itself, and that's stamped all the way round it to make the white edge.
  const plain = document.createElement('canvas')
  plain.width = plain.height = size
  const dots = plain.getContext('2d')!
  dots.scale(size / 160, size / 160)
  dots.translate(22, 22)
  dots.scale(1.16, 1.16)
  const word = (text: string, colour: string, ink: string, size: number) => {
    dots.fillStyle = colour
    dots.beginPath()
    dots.ellipse(50, 50, 50, 34, -0.12, 0, 7)
    dots.fill()
    if (detailed) {
      dots.strokeStyle = ink
      dots.lineWidth = 1.6
      dots.beginPath()
      dots.ellipse(50, 50, 45.5, 29.5, -0.12, 0, 7)
      dots.stroke()
    }
    dots.fillStyle = ink
    dots.font = `800 ${size}px Archivo, sans-serif`
    dots.textAlign = 'center'
    dots.translate(50, 50)
    dots.rotate(-0.12)
    text.split('|').forEach((line, at, all) => {
      dots.fillText(line, 0, size * (0.36 + at - (all.length - 1) / 2))
    })
  }
  const friend = (who: 'frog' | 'goose' | 'pigeon') =>
    dots.drawImage(friendSprite(who, detailed ? 400 : 200, how), 8, -4, 84, 105)
  if (kind === 0) drawHead(dots, { mood: 'glad' }, how)
  else if (kind === 1) word(sly > 0.6 ? 'OBEY|THE BIN' : 'BINS|ARE NICE', '#2f9e6b', '#fff', 19)
  else if (kind === 2) friend('frog')
  else if (kind === 3) word(sly > 0.6 ? 'MINE' : '10/10', '#ffd21f', '#1a1a1f', 31)
  else if (kind === 4) friend('goose')
  else if (kind === 5) word(sly > 0.3 ? 'BUY A MUG' : 'I ♥ SOUP', '#e4574a', '#fff', 19)
  else if (kind === 6) friend('pigeon')
  else if (kind === 7) word('RUMMAGE|WAS HERE', '#4d62d6', '#fff', 18)
  else if (kind === 8) drawHead(dots, { mood: 'smile' }, how)
  else {
    // A photograph of him, cut out in a circle.
    dots.beginPath()
    dots.arc(50, 50, 47, 0, 7)
    dots.clip()
    dots.translate(0, -12)
    drawPhoto(dots, `shot/${kind * 5}`, how)
  }
  if (!coloured) inPen(dots, size)
  for (let at = 0; at < 20; at++) {
    const turn = (at / 20) * Math.PI * 2
    pen.drawImage(plain, Math.cos(turn) * size * 0.038, Math.sin(turn) * size * 0.038)
  }
  pen.globalCompositeOperation = 'source-in'
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, size, size)
  pen.globalCompositeOperation = 'source-over'
  pen.drawImage(plain, 0, 0)
  // So that the shine only goes where the sticker is.
  const done = { sticker: made, shape: `url(${made.toDataURL()})` }
  if (STUCK.size > KEEPS) STUCK.clear()
  STUCK.set(key, done)
  return done
}

const Sticker = ({
  kind,
  detailed,
  coloured,
}: {
  kind: number
  detailed: boolean
  coloured: boolean
}) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawn = useRef(false)
  const sly = useGame((game) => Math.round(game.greed() * 3) / 3)
  useEffect(() => {
    const pen = canvas.current?.getContext('2d')
    if (!pen) return
    const style = { detailed, coloured, sly }
    const put = () => {
      const { sticker: made, shape } = sticker(kind, style)
      pen.canvas.width = pen.canvas.height = made.width
      pen.drawImage(made, 0, 0)
      pen.canvas.parentElement?.style.setProperty('--shape', shape)
      drawn.current = true
    }
    // They all change at once, so they take turns. Until its turn each one stays as it was.
    if (drawn.current && !STUCK.has(nameOf(kind, style))) return whenever(put)
    put()
  }, [kind, sly, detailed, coloured])
  return <canvas ref={canvas} />
}

/** How many places there are to stick one. After that they go on over the top of the old ones. */
const PLACES = 64
/**
 * All over the page, wherever there's an edge. They start out as small black and white ones, and end
 * up big, shiny, and looking at you, wherever they've been put.
 */
/** `to` is how far down the page anybody's going to see, out of a hundred. */
export const Stickers = ({ to = 100 }: { to?: number }) => {
  const { act } = useRunner()
  const count = useMany('sticker')
  const back = useGame(({ state }) => state.stage === 'ending')
  const has = useGame((game) =>
    ['coloured', 'sizes', 'shiny', 'movable', 'detailed', 'googly']
      .filter((id) => game.shows(id))
      .join(' ')
  )
  const stuck = useGame(({ state }) => state.stuck)
  const [picked, setPicked] = useState(-1)
  const box = useRef<HTMLDivElement>(null)
  const held = useRef<{ slot: number; x: number; y: number; far: number } | null>(null)
  const movable = has.includes('movable')
  const googly = has.includes('googly')
  const detailed = has.includes('detailed')
  const coloured = has.includes('coloured')

  const runner = useRunner()
  usePointer((x, y) => {
    if (runner.rest) return
    const all = [...(box.current?.children ?? [])] as HTMLElement[]
    // All the looking first, and then all the changing, so the page is only worked out the once.
    const turns = all.map((one) => {
      const { left, top, width, height } = one.getBoundingClientRect()
      if (top < -100 || top > innerHeight + 100) return null
      return Math.atan2(y - top - height / 2, x - left - width / 2)
    })
    turns.forEach(
      (turn, at) => turn !== null && all[at].style.setProperty('--look', `${turn.toFixed(2)}rad`)
    )
  }, googly)

  const move = ({ clientX, clientY, currentTarget }: PointerEvent<HTMLElement>) => {
    const { current } = held
    if (!current || !box.current) return
    current.far = Math.max(current.far, Math.hypot(clientX - current.x, clientY - current.y))
    if (current.far < 5) return
    const page = box.current.getBoundingClientRect()
    const x = Math.max(1, Math.min(99, ((clientX - page.left) / page.width) * 100))
    const y = Math.max(0, Math.min(100, ((clientY - page.top) / page.height) * 100))
    currentTarget.dataset.held = ''
    currentTarget.style.setProperty('--x', String(x))
    currentTarget.style.setProperty('--y', String(y))
    currentTarget.dataset.moved = ''
  }
  const drop = ({ currentTarget }: PointerEvent<HTMLElement>) => {
    const { current } = held
    if (!current) return
    delete currentTarget.dataset.held
    held.current = null
    if (current.far < 5) return setPicked(picked === current.slot ? -1 : current.slot)
    const { style } = currentTarget
    act((game) =>
      game.stick(
        current.slot,
        Number(style.getPropertyValue('--x')),
        Number(style.getPropertyValue('--y'))
      )
    )
    sound.key()
  }

  if (!count) return null
  return (
    <div className="stickers" data-has={has} ref={box}>
      {Array.from({ length: Math.min(count, PLACES) }, (_, slot) => {
        const latest = count - 1 - ((count - 1 - slot) % PLACES)
        const left = slot % 2 > 0
        const put = movable ? stuck[slot] : undefined
        const down = ((0.05 + slot * 0.618) % 1) * 100
        if ((put ? put[1] : down) > to) return null
        return (
          <button
            key={back ? slot : `${slot}/${latest}`}
            aria-label="A sticker"
            data-left={left || undefined}
            data-picked={picked === slot || undefined}
            data-moved={put ? '' : undefined}
            style={
              {
                '--down': down,
                '--in': roughly(slot * 3) * 2 - 1,
                '--lean': `${(roughly(slot) - 0.5) * 50}deg`,
                '--big': has.includes('sizes') ? 0.75 + roughly(slot * 7) ** 2 * 1.15 : 0.62,
                ...(put && { '--x': put[0], '--y': put[1] }),
              } as CSSProperties
            }
            onPointerDown={({ clientX, clientY, currentTarget, pointerId }) => {
              if (!movable) return
              currentTarget.setPointerCapture(pointerId)
              held.current = { slot, x: clientX, y: clientY, far: 0 }
            }}
            onPointerMove={move}
            onPointerUp={drop}
            onPointerCancel={drop}
            onClick={() => {
              if (!movable) setPicked(picked === slot ? -1 : slot)
              sound.key()
            }}
          >
            <Sticker
              kind={latest % (detailed ? DETAILED : DESIGNS)}
              detailed={detailed}
              coloured={coloured}
            />
            {googly && (
              <span className="googly" aria-hidden>
                <i />
                <i />
              </span>
            )}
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
  const hats = useGame((game) => game.picked('hats'))
  const ducklings = useHas('ducklings')
  const fountain = useHas('fountain')
  const boat = useHas('rowboat')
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
      hats,
      ducklings,
      fountain,
      boat,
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
  const sleeves = useHas('sleeves')
  const scratches = useHas('scratch')
  const dancing = useHas('discolights')
  const held = useRef<{ turn: number; heard: number } | null>(null)
  /** Whether it's been pushed about since it was touched, so letting go isn't a click. */
  const moved = useRef(false)
  /** Which one's on, and whether it's going round. */
  const [picked, setPicked] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const over = useGame(({ state }) => state.stage === 'planet' || state.stage === 'ending')
  const disc = useRef<SVGGElement>(null)
  const cones = useRef<HTMLDivElement>(null)
  const spin = useRef({ at: 0, speed: 0 })
  useEffect(() => {
    if (!over) return
    sound.putOn(null)
  }, [over])
  useEffect(() => () => sound.putOn(null), [])
  const round = playing && !over
  const wake = useFrame((dt, now) => {
    const { current } = spin
    // Not while there's a hand on it.
    if (!held.current) {
      current.speed += (+round - current.speed) * Math.min(1, dt * 2)
      current.at = (current.at + dt * 200 * current.speed) % 360
    }
    if (disc.current) disc.current.style.transform = `rotate(${current.at}deg)`
    if (cones.current)
      cones.current.style.setProperty(
        '--thump',
        (round ? Math.max(0, Math.sin(now / 130)) ** 6 : 0).toFixed(3)
      )
    return held.current || round || current.speed > 0.002 ? 0 : Infinity
  })
  useEffect(wake, [round, wake])
  if (!count) return null
  const on = Math.min(picked ?? count - 1, count - 1)
  const { title, hue } = record(on)
  const letGo = () => {
    held.current = null
    sound.holdOn(false)
  }
  /** Which way round the record somebody's hand is, in degrees. */
  const turned = ({ clientX, clientY, currentTarget }: PointerEvent<SVGSVGElement>) => {
    const { left, top, width } = currentTarget.getBoundingClientRect()
    const scale = width / 200
    return (Math.atan2(clientY - top - 75 * scale, clientX - left - 82 * scale) * 180) / Math.PI
  }
  const put = (index: number) => {
    // Pressing the one that's on takes it off again.
    const off = playing && index === on
    setPicked(index)
    setPlaying(!off)
    sound.wake()
    sound.putOn(off ? null : record(index))
  }
  return (
    <Part id="records" care={care}>
      <h2>{care ? 'Rummage FM' : 'My records'}</h2>
      <div className="deck" ref={cones}>
        {care > 0 && <Speaker />}
        {sleeves && <Sleeve index={on} />}
        <svg
          viewBox="0 0 200 150"
          className="turntable"
          data-bit
          data-scratch={scratches || undefined}
          data-playing={round || undefined}
          aria-hidden
          onClick={() => {
            if (!moved.current) put(on)
          }}
          onPointerDown={(event) => {
            moved.current = false
            if (!scratches) return
            event.currentTarget.setPointerCapture(event.pointerId)
            held.current = { turn: turned(event), heard: 0 }
            wake()
          }}
          onPointerMove={(event) => {
            if (!held.current) return
            const turn = turned(event)
            const by = ((turn - held.current.turn + 540) % 360) - 180
            if (!moved.current) {
              if (Math.abs(by) < 2) return
              moved.current = true
              sound.holdOn(true)
            }
            held.current.turn = turn
            spin.current.at += by
            spin.current.speed = 0
            const now = performance.now()
            if (Math.abs(by) < 1.5 || now - held.current.heard < 55) return
            held.current.heard = now
            sound.scratch(by)
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        >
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
          <g className="needle">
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
          </g>
          <circle cx="172" cy="122" r="8" fill="#4a4550" />
        </svg>
        {care > 0 && <Speaker />}
        {dancing && <Dancing />}
        <p className="deck-says" aria-live="polite">
          <small>
            {round
              ? scratches
                ? 'Now playing. Drag the record to scratch it'
                : 'Now playing. Click the record to stop'
              : 'Click a record to play it'}
          </small>
          <b>{title}</b>
          {round && sound.muted && <small>The sound’s turned off, at the bottom of the list</small>}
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
                aria-pressed={round && index === on}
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

/** What it came in. He's on most of them. */
const Sleeve = ({ index }: { index: number }) => {
  const { title, hue } = record(index)
  const { canvas } = useDrawing(100, (pen, _, now) => {
    pen.fillStyle = `hsl(${hue} 62% 46%)`
    pen.fillRect(0, 0, 100, 100)
    for (let ring = 9; ring > 0; ring--) {
      pen.fillStyle = `hsl(${(hue + (ring % 2 ? 42 : 0)) % 360} 74% ${ring % 2 ? 66 : 48}%)`
      pen.beginPath()
      if (index % 3 === 0) pen.arc(50, 58, ring * 8, 0, 7)
      else if (index % 3 === 1) pen.rect(0, ring * 11, 100, 5.5)
      else {
        const turn = (ring / 9) * Math.PI * 2 + now / 9000
        pen.moveTo(50, 58)
        pen.arc(50, 58, 90, turn, turn + 0.34)
      }
      pen.fill()
    }
    pen.save()
    pen.translate(50, 60)
    pen.rotate((roughly(index) - 0.5) * 0.4)
    pen.scale(0.74, 0.74)
    pen.translate(-50, -46)
    drawHead(pen, { mood: index % 2 ? 'glad' : 'smile' }, { level: 3, sly: 0 })
    pen.restore()
    pen.fillStyle = '#fffaf0'
    pen.font = '800 10px Archivo, sans-serif'
    pen.textAlign = 'center'
    pen.fillText(title, 50, 15, 92)
  })
  return <canvas ref={canvas} className="sleeve" data-bit aria-hidden />
}

/** Everybody who works for him, having a nice time. */
const Dancing = () => {
  const who = useGame(({ state }) => EVERYBODY.filter((one) => state.friends[one]).join(' '))
  const { canvas } = useDrawing(200, (pen, _, now) =>
    drawDance(pen, now, who.split(' ').filter(Boolean) as Who[])
  )
  return <canvas ref={canvas} className="dancing" data-bit aria-hidden />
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
  const scores = useHas('scores')
  const extra = useHas('extralids')
  const go = useRef(newGo())
  const at = useRef<number | null>(null)
  const { canvas, rough } = useDrawing(200, (pen, dt, now) => {
    const caught = playGo(go.current, dt, at.current, extra)
    if (caught) act((game) => game.press())
    drawArcade(pen, go.current, { now, count, neon: care > 0, scores, at: at.current })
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
  const flags = useHas('flags')
  const flights = useHas('flights')
  const lights = useHas('citylights')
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
      flags,
      flights,
      lights,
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

type Sees = { ducks: number; zoom: boolean; faces: boolean }
const Feed = ({ index, ducks, zoom, faces }: Sees & { index: number }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  usePageFrame((_, now) => {
    const pen = canvas.current?.getContext('2d')
    if (pen) drawFeed(pen, index, now, { ducks, zoom, faces })
    // Nobody's paying for more than a few pictures a second.
    return 0.16
  }, canvas)
  return <canvas ref={canvas} width={128} height={80} />
}

const MONITORS = 23
export const Cameras = () => {
  const runner = useRunner()
  const count = useMany('camera')
  const care = useGame((game) => game.care().cameras)
  const ducks = useMany('duck')
  const zoom = useHas('zoomlens')
  const faces = useHas('facefinder')
  const visitor = useGame((game) => short(game.state.lifetime))
  const you = useRef<HTMLElement>(null)
  usePointer((x, y) => {
    if (!you.current || runner.rest) return
    you.current.style.left = `${(x / innerWidth) * 100}%`
    you.current.style.top = `${(y / innerHeight) * 100}%`
  }, count > 0)
  if (!count) return null
  return (
    <Part id="cameras" care={care}>
      <h2>{care ? 'Always on' : 'Live from the bins'}</h2>
      <div className="monitors" data-bit>
        {Array.from({ length: Math.min(count, MONITORS) }, (_, at) => (
          <span key={at} className="monitor">
            <Feed index={at} ducks={ducks} zoom={zoom} faces={faces} />
            <small>{FEEDS[at % FEEDS.length]}</small>
          </span>
        ))}
        {/* It isn't hidden. It's only at the end. */}
        <span className="monitor you">
          <i ref={you} data-faces={faces || undefined} />
          <small>{faces ? `You, visitor ${visitor}. 61% pleased` : 'You'}</small>
        </span>
      </div>
    </Part>
  )
}

const MOUNTED = 14
/** The cameras themselves. There's one more on the page with every one that's bought, and they turn. */
export const Lenses = () => {
  const runner = useRunner()
  const count = useMany('camera')
  const lit = useGame((game) => game.care().cameras > 0)
  const box = useRef<HTMLDivElement>(null)
  // They've nothing to do unless the pointer's gone somewhere, or the page has under it.
  const turn = () => {
    if (!box.current || runner.rest) return
    const { x, y } = runner.pointer
    const all = [...box.current.children] as HTMLElement[]
    const turns = all.map((one) => {
      const { left, top, width, height } = one.getBoundingClientRect()
      if (top < -100 || top > innerHeight + 100) return null
      return Math.atan2(y - top - height / 2, x - left - width / 2)
    })
    turns.forEach(
      (turn, at) => turn !== null && all[at].style.setProperty('--turn', `${turn.toFixed(2)}rad`)
    )
  }
  usePointer(turn, count > 0)
  const scrolled = useEffectEvent(turn)
  useEffect(() => {
    const site = box.current?.closest('.site')
    if (!site) return
    const look = () => scrolled()
    look()
    site.addEventListener('scroll', look, { passive: true })
    return () => site.removeEventListener('scroll', look)
  }, [count])
  if (!count) return null
  return (
    <div className="lenses" ref={box} data-lit={lit || undefined} aria-hidden>
      {Array.from({ length: Math.min(count, MOUNTED) }, (_, at) => (
        <div
          key={at}
          data-left={at % 2 || undefined}
          style={{ '--down': ((0.12 + at * 0.618) % 1) * 100 } as CSSProperties}
        >
          <svg viewBox="-30 -30 60 60">
            <path d={at % 2 ? 'M-30 -14 V14 M-30 0 H0' : 'M30 -14 V14 M30 0 H0'} className="arm" />
          </svg>
          <i>
            <svg viewBox="-30 -30 60 60">
              <rect x="-15" y="-8" width="27" height="16" rx="3" />
              <path d="M12 -5 h7 v10 h-7z" className="glass" />
              <circle cx="-9" cy="-3" r="2" className="light" />
            </svg>
          </i>
        </div>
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
  const asker = useRef<HTMLElement>(null)
  const signed = useHas('askers')
  usePageFrame((dt) => {
    const now = at.current
    // A new one gets asked straight away.
    if (now.count !== count) at.current = { index: 0, age: 0, count }
    now.age += dt
    const ask = answer(count - 1 - (now.index % count))
    const letters = Math.floor(now.age * 17)
    const done = letters - ask.length
    write(typed.current, ask.slice(0, letters))
    if (reply.current) {
      write(reply.current, REPLIES[(count - 1 - (now.index % count)) % REPLIES.length])
      reply.current.style.opacity = done > 7 ? '1' : '0'
    }
    write(asker.current, `asked by ${ASKERS[(count * 3 + now.index * 5) % ASKERS.length]}`)
    if (done > 75) {
      now.index += 1
      now.age = 0
    }
    return done < 0 ? 1 / 17 : 0.2
  }, reply)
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
      {signed && <small className="asker" ref={asker} />}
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

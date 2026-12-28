import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { sound } from '../fx/sound'
import { drawHead, drawPhoto, friendSprite, whenever } from '../fx/photos'
import { drawArcade, drawFeed, drawPond, FEEDS, newGo, newPond, playGo } from '../fx/toys'
import { drawGlobe, whereIs } from '../fx/globe'
import { answer } from '../game/captions'
import { ASKERS, REPLIES } from '../game/more'
import { short } from '../game/numbers'
import { place } from '../game/words'
import { Part } from './parts'
import { useDrawing, useHas, useMany } from './drawing'
import { useGame, usePageFrame, usePointer, useRunner, write } from './runner'

export { Farm, FarmTab } from './Farm'

/**
 * The things there can always be another one of, that aren't pictures of him. None of them is a list.
 * Another duck is another duck on the pond, and another plot is somewhere else for something to grow.
 */

const roughly = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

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
        // On the way back they come off one at a time, and nothing's stuck over the top of them.
        const latest = back ? slot : count - 1 - ((count - 1 - slot) % PLACES)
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

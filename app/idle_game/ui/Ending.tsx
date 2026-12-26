import { useEffect, useRef, useState } from 'react'
import { makeHole } from '../fx/hole'
import { sound } from '../fx/sound'
import { GOING } from '../game/story'
import { Sign } from './Site'
import { useFrame, useRunner } from './runner'

/** Seconds: the hole opens, everything goes backwards into it, and then it shuts. */
const OPENS = 3.2
const GOES = 34
const SHUTS = 5.5

/** Copies what's on the page, pictures and all, so that the copy can be thrown. */
const copy = (from: HTMLElement) => {
  const made = from.cloneNode(true) as HTMLElement
  const pictures = from.matches('canvas') ? [from] : [...from.querySelectorAll('canvas')]
  const copies = made.matches('canvas') ? [made] : [...made.querySelectorAll('canvas')]
  pictures.forEach((canvas, at) => {
    const { width, height } = canvas as HTMLCanvasElement
    if (!width || !height || width * height > 4e6) return
    ;(copies[at] as HTMLCanvasElement)
      .getContext('2d')
      ?.drawImage(canvas as HTMLCanvasElement, 0, 0)
  })
  for (const one of [made, ...made.querySelectorAll('[id]')]) one.removeAttribute('id')
  return made
}

/**
 * It all goes back. Nobody has to do anything: the clock runs backwards through every single thing
 * that was ever bought, and each of them comes off and goes down the hole.
 */
export const Ending = () => {
  const { game, draw } = useRunner()
  const layer = useRef<HTMLDivElement>(null)
  const glass = useRef<HTMLCanvasElement>(null)
  const dial = useRef<HTMLCanvasElement>(null)
  const hole = useRef<ReturnType<typeof makeHole> | null>(null)
  const time = useRef({ at: 0, step: 0, line: 0, throwIn: 0, over: false, note: 0, hands: 0 })
  // Every moment something changed, last first.
  const [moments] = useState(() => {
    const { done, first, finishedIn } = game.state
    const all = [...Object.values(done), ...Object.values(first)].sort((a, b) => b - a)
    return [finishedIn, ...new Set(all.map((at) => at - 0.001)), 0]
  })

  useEffect(() => {
    if (glass.current) hole.current = makeHole(glass.current)
    sound.collapse()
  }, [])

  const middle = () => {
    const box = glass.current!.getBoundingClientRect()
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  }

  /** Takes a copy of something, and lets the hole have it. */
  const take = (element: HTMLElement, long = 1500) => {
    const box = element.getBoundingClientRect()
    if (!layer.current || box.width < 4 || box.bottom < 0 || box.top > innerHeight) return
    if (layer.current.childElementCount > 46) return
    const scale = box.width / (element.offsetWidth || box.width)
    const thrown = document.createElement('div')
    thrown.className = 'thrown'
    const inner = copy(element)
    const style = getComputedStyle(element)
    Object.assign(inner.style, {
      width: `${element.offsetWidth || box.width}px`,
      height: `${element.offsetHeight || box.height}px`,
      margin: '0',
      position: 'static',
      transform: `scale(${scale})`,
      transformOrigin: '0 0',
      color: style.color,
      font: style.font,
      animation: 'none',
      opacity: '1',
    })
    Object.assign(thrown.style, {
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
    })
    // Whatever it was inside of comes too, empty, or it wouldn't know what it's meant to look like.
    let held: HTMLElement = inner
    for (
      let outer = element.parentElement;
      outer && !outer.matches('.page, .view, .satellites');
      outer = outer.parentElement
    ) {
      const shell = outer.cloneNode(false) as HTMLElement
      shell.removeAttribute('id')
      shell.style.cssText = 'display: contents'
      shell.append(held)
      held = shell
    }
    thrown.append(held)
    layer.current.append(thrown)
    const to = middle()
    const dx = to.x - box.left - box.width / 2
    const dy = to.y - box.top - box.height / 2
    // It falls round, not straight in.
    const side = Math.random() < 0.5 ? 1 : -1
    const turn = side * (120 + Math.random() * 260)
    thrown
      .animate(
        [
          { transform: 'none', opacity: 1 },
          {
            transform: `translate(${dx * 0.12 - dy * 0.12 * side}px, ${dy * 0.12 + dx * 0.12 * side}px) rotate(${turn * 0.08}deg) scale(.96)`,
            opacity: 1,
            offset: 0.3,
          },
          {
            transform: `translate(${dx * 0.68 - dy * 0.2 * side}px, ${dy * 0.68 + dx * 0.2 * side}px) rotate(${turn * 0.5}deg) scale(.42)`,
            opacity: 1,
            offset: 0.74,
          },
          { transform: `translate(${dx}px, ${dy}px) rotate(${turn}deg) scale(0)`, opacity: 0.6 },
        ],
        { duration: long, easing: 'cubic-bezier(.5, 0, .85, .6)' }
      )
      .finished.then(
        () => thrown.remove(),
        () => thrown.remove()
      )
  }

  const something = () => {
    const view = document.querySelector('.pc .view')?.getBoundingClientRect()
    if (!view) return
    const all = [...document.querySelectorAll<HTMLElement>('.site [data-bit]')].filter((one) => {
      const box = one.getBoundingClientRect()
      return box.width > 10 && box.bottom > view.top && box.top < view.bottom && box.height < 700
    })
    const one = all[Math.floor(Math.random() * all.length)]
    if (one) take(one)
  }

  useFrame((dt, now) => {
    const t = time.current
    if (t.over) return
    t.at += dt
    const gone = Math.max(0, Math.min(1, (t.at - OPENS) / GOES))
    // Slow to start with, quick through the middle, and slow again for the bits he remembers.
    const part =
      gone < 0.5 ? 1.7 * gone ** 2 + 0.15 * gone : 1 - (1.7 * (1 - gone) ** 2 + 0.15 * (1 - gone))
    const step = Math.min(moments.length - 1, Math.floor(part * moments.length))
    const shutting = Math.max(0, (t.at - OPENS - GOES) / SHUTS)

    if (t.at > 0.5 && t.at < OPENS) {
      t.throwIn -= dt
      if (t.throwIn <= 0) {
        t.throwIn = 0.12
        const rows = document.querySelectorAll<HTMLElement>(
          '.pc .satellites > span:not([data-went])'
        )
        const one = rows[Math.floor(Math.random() * rows.length)]
        if (one) {
          take(one, 1700)
          one.dataset.went = ''
          one.style.visibility = 'hidden'
        }
      }
    }
    if (step !== t.step) {
      t.step = step
      // What's about to go gets thrown while it's still there to be copied.
      something()
      game.lookBack(moments[step])
      const site = document.querySelector('.pc .site')
      if (site && site.scrollTop > 0 && gone > 0.62) site.scrollTo({ top: 0, behavior: 'smooth' })
      draw()
    }
    if (gone > 0 && gone < 1) {
      t.throwIn -= dt
      if (t.throwIn <= 0) {
        t.throwIn = 0.2
        something()
      }
      t.note -= dt
      if (t.note <= 0) {
        t.note = 2.6
        sound.goodbye(Math.floor(gone * 16))
      }
    }
    const line = GOING[t.line]
    if (line && gone >= line[0]) {
      t.line += 1
      game.cryOut(line[1], line[2])
      draw()
    }

    if (shutting > 0 && !document.querySelector('.pc[data-hushed]')) {
      document.querySelector<HTMLElement>('.pc')!.dataset.hushed = ''
      for (const one of document.querySelectorAll<HTMLElement>(
        '.dock-face, .dock-words, .site .count, .site .refresh'
      )) {
        take(one, 2100)
        one.style.visibility = 'hidden'
      }
    }

    // The hole breathes a bit, and then it's a dot, and then it isn't there.
    const open = Math.min(1, t.at / OPENS) ** 0.6
    const size =
      open *
      (0.66 + gone * 0.34 + Math.sin(now / 900) * 0.012) *
      (1 - Math.min(1, Math.max(0, shutting - 0.35) / 0.4) ** 2)
    if (glass.current) {
      glass.current.style.transform = `translate(-50%, -50%) scale(${Math.max(0, size)})`
      hole.current?.(now, 1)
    }
    const dark = game.zoom() > 0 || game.care().page > 3
    drawDial(dial.current, t, dt, open, gone, shutting, game.visiting, dark ? '#ffd9a0' : '#2b2118')

    if (shutting >= 1) {
      t.over = true
      sound.finish()
      game.finish()
      draw()
    }
  })

  return (
    <div className="ending" aria-hidden>
      <canvas className="hole" ref={glass} />
      <canvas className="dial" ref={dial} width={1200} height={1200} />
      <div className="throwing" ref={layer} />
    </div>
  )
}

/** A clock face round the hole, with the hands going the wrong way. */
const drawDial = (
  canvas: HTMLCanvasElement | null,
  t: { hands: number },
  dt: number,
  open: number,
  gone: number,
  shutting: number,
  seconds: number,
  colour: string
) => {
  const pen = canvas?.getContext('2d')
  if (!pen) return
  // As fast as the years are going.
  t.hands -= dt * (gone > 0 && gone < 1 ? 0.6 + 9 * (4 * gone * (1 - gone)) : 0.05)
  pen.setTransform(1, 0, 0, 1, 0, 0)
  pen.clearRect(0, 0, 1200, 1200)
  pen.translate(600, 600)
  pen.globalAlpha = open * Math.max(0, 1 - shutting * 3) * 0.9
  pen.strokeStyle = colour
  pen.fillStyle = colour
  pen.lineCap = 'round'
  for (let tick = 0; tick < 60; tick++) {
    // They go out one by one.
    if (tick / 60 > 1 - gone) continue
    const angle = (tick / 60) * Math.PI * 2 - Math.PI / 2
    const long = tick % 5 ? 12 : 34
    pen.lineWidth = tick % 5 ? 2 : 4
    pen.beginPath()
    pen.moveTo(Math.cos(angle) * 520, Math.sin(angle) * 520)
    pen.lineTo(Math.cos(angle) * (520 - long), Math.sin(angle) * (520 - long))
    pen.stroke()
  }
  for (const [turn, long, wide] of [
    [t.hands, 470, 3],
    [t.hands / 12, 330, 6],
  ]) {
    const angle = turn - Math.PI / 2
    // From the edge of the dark outwards, because nothing shows inside it.
    pen.lineWidth = wide
    pen.beginPath()
    pen.moveTo(Math.cos(angle) * 190, Math.sin(angle) * 190)
    pen.lineTo(Math.cos(angle) * long, Math.sin(angle) * long)
    pen.stroke()
  }
  const left = Math.max(0, seconds)
  const two = (value: number) => String(Math.floor(value)).padStart(2, '0')
  pen.font = '500 30px Archivo, sans-serif'
  pen.textAlign = 'center'
  pen.fillText(`${two(left / 3600)}:${two((left / 60) % 60)}:${two(left % 60)}`, 0, 580)
}

/** What's left. After a good while, very quietly, a way to do it all again. */
export const Blank = () => {
  const { startOver } = useRunner()
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 14000)
    return () => clearTimeout(timer)
  }, [])
  return (
    <main className="blank">
      <Sign whole />
      {waited && (
        <button className="again" onClick={startOver}>
          Start again
        </button>
      )}
    </main>
  )
}

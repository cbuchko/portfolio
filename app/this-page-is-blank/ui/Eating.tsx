import { useEffect, useRef, useState, type CSSProperties } from 'react'
import * as eating from '../game/jobs/eating'
import { nameOf } from '../game/jobs/farm'
import { useCalm } from './calm'
import { Crop } from './Crop'
import { Portrait } from './parts'
import { useFrame, useGame, useGameEvent, useRunner } from './runner'
import { buttonBox } from './Site'
import { at } from './SiteCard'

/**
 * Everything that happens to the page when he's had something. None of it wants anything done about
 * it, and none of it's ever in the way of anything that does.
 */

const TALL = 124

/** Up over the top of the button, going at it with both paws. */
const Hammering = () => {
  const box = useRef<HTMLDivElement>(null)
  useFrame(() => {
    const button = buttonBox()
    const view = box.current?.parentElement?.getBoundingClientRect()
    if (!box.current || !view) return 0.1
    box.current.style.opacity = button ? '1' : '0'
    if (button)
      box.current.style.transform = `translate(${Math.round(button.left + button.width / 2 - view.left - TALL / 2)}px, ${Math.round(button.top - view.top - TALL * 0.76)}px)`
  })
  return (
    <div ref={box} className="hammering">
      <span>
        <Portrait sharp={248} mood="glad" bare still />
      </span>
      <i />
      <i />
    </div>
  )
}

/** Everybody who's heard about the shop, all the way across. */
const RUNNERS = 13
const Stampede = () => (
  <div className="stampede">
    {Array.from({ length: RUNNERS }, (_, one) => (
      <span
        key={one}
        style={{ ...at(one), '--low': (one * 7) % 5, '--quick': (one * 5) % 4 } as CSSProperties}
      >
        <svg viewBox="0 0 64 56">
          <path d="M24 44l-5 10M34 44l7 9" stroke="#e0702a" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M8 30c3-9 15-12 23-8 2-5-1-9 1-14 3-7 15-6 15 3 0 5-4 8-4 14 0 13-8 20-19 20S6 41 8 30z"
            fill={one % 3 ? '#fffdf5' : '#f2c14e'}
            stroke="#3b3640"
            strokeWidth="2"
          />
          <path d="M46 10l11 3-11 4z" fill="#e0702a" />
          <circle cx="41" cy="11" r="1.900" fill="#3b3640" />
          <path d="M14 31c5 6 13 6 18 0" fill="none" stroke="#3b3640" strokeWidth="2" />
          {one % 2 === 0 && (
            <g transform="translate(47 18)">
              <path d="M0 4h11v11H0z" fill="#d1482f" stroke="#3b3640" strokeWidth="1.500" />
              <path d="M3 4c0-5 5-5 5 0" fill="none" stroke="#3b3640" strokeWidth="1.500" />
            </g>
          )}
        </svg>
      </span>
    ))}
  </div>
)

/** The most there's ever room for. After that the oldest one gets thrown over. */
const MOST = 34
type Splat = { id: number; x: number; y: number; size: number; turn: number; dark: boolean }
const Splats = ({ on }: { on: boolean }) => {
  const [all, setAll] = useState<Splat[]>([])
  const count = useRef(0)
  useGameEvent((event) => {
    if (event.type !== 'click' || !event.thrown) return
    count.current += 1
    const id = count.current
    setAll((now) => [
      ...now.slice(1 - MOST),
      {
        id,
        x: 4 + Math.random() * 92,
        y: 5 + Math.random() * 62,
        size: 54 + Math.random() * 74,
        turn: Math.random() * 360,
        dark: id % 3 === 0,
      },
    ])
  })
  // They slide off when he's finished with it, and then there's nothing left of them.
  useEffect(() => {
    if (on) return
    const timer = setTimeout(() => setAll([]), 1300)
    return () => clearTimeout(timer)
  }, [on])
  return (
    <div className="splats" data-over={!on || undefined}>
      {all.map(({ id, x, y, size, turn, dark }) => (
        <span key={id} style={{ left: `${x}%`, top: `${y}%`, width: size }}>
          <svg viewBox="0 0 100 100" style={{ rotate: `${turn}deg` }}>
            <path
              d="M49 15C61 13 66 22 76 24C89 26 90 40 84 49C80 56 90 63 83 73C76 82 66 75 59 82C52 90 41 88 36 80C31 73 20 77 14 67C9 58 18 51 16 42C14 31 24 25 32 26C40 26 41 16 49 15Z"
              fill={dark ? '#a91f18' : '#cf2f22'}
            />
            <path
              d="M46 28C58 24 72 32 73 45C75 59 65 70 51 71C37 72 27 62 28 49C28 38 35 31 46 28Z"
              fill={dark ? '#c93026' : '#e8523c'}
            />
            <g fill={dark ? '#a91f18' : '#cf2f22'}>
              <circle cx="93" cy="24" r="4" />
              <circle cx="7" cy="36" r="3" />
              <circle cx="22" cy="90" r="4.500" />
              <circle cx="78" cy="91" r="2.500" />
              <circle cx="58" cy="5" r="2.800" />
            </g>
            <g fill="#f8d078">
              <ellipse cx="42" cy="42" rx="3" ry="1.900" transform="rotate(35 42 42)" />
              <ellipse cx="57" cy="39" rx="3" ry="1.900" transform="rotate(-25 57 39)" />
              <ellipse cx="62" cy="53" rx="3" ry="1.900" transform="rotate(70 62 53)" />
              <ellipse cx="48" cy="60" rx="3" ry="1.900" transform="rotate(-5 48 60)" />
              <ellipse cx="37" cy="53" rx="3" ry="1.900" transform="rotate(80 37 53)" />
            </g>
          </svg>
        </span>
      ))}
    </div>
  )
}

/** How much quicker the things that move on the page go, when everything is. */
const QUICK = 3
/** Whatever's moving on the website moves quicker, and goes back to how it was. */
const useHurry = (on: boolean) => {
  useEffect(() => {
    if (!on) return
    const hurried = new Set<Animation>()
    const hurry = () => {
      for (const part of document.querySelectorAll('.pc .view :is(.site, .visitors)'))
        for (const one of part.getAnimations({ subtree: true })) {
          if (hurried.has(one)) continue
          one.playbackRate *= QUICK
          hurried.add(one)
        }
    }
    hurry()
    const timer = setInterval(hurry, 400)
    return () => {
      clearInterval(timer)
      for (const one of hurried) one.playbackRate /= QUICK
    }
  }, [on])
}

/** What he's had, going round as it wears off. */
const Had = ({ id }: { id: string }) => {
  const left = useGame(({ state }) => Math.max(0, Math.ceil(state.farm.eaten[id]?.left ?? 0)))
  const part = useGame(({ state }) => {
    const one = state.farm.eaten[id]
    return one ? Math.round((one.left / one.lasts) * 60) / 60 : 0
  })
  return (
    <li
      style={{ '--part': part } as CSSProperties}
      title={`${nameOf(id)}: ${eating.DISHES[id].does}`}
    >
      <Crop of={id} />
      <small>{left}s</small>
    </li>
  )
}

export const Eating = () => {
  const { game } = useRunner()
  const list = useGame(({ state }) => Object.keys(state.farm.eaten).join(' '))
  const free = useGame(({ state }) => state.farm.free)
  const jam = useGame(({ state }) => state.farm.jam)
  const far = useGame((now) => now.far())
  const known = useGame((now) => now.has('s-tomato'))
  const calm = useCalm()
  const on = list ? list.split(' ') : []
  const has = (id: string) => on.includes(id)
  useHurry(has('carrot') && !calm)
  if (!game.has('farm')) return null
  return (
    <>
      <div className="eating" data-on={list} aria-hidden>
        {has('sunflower') && <i className="golden" />}
        {has('wheat') && <Stampede />}
        {known && !far && <Splats on={has('tomato')} />}
        {has('radish') && !far && <Hammering />}
      </div>
      {(on.length > 0 || free > 0 || jam) && (
        <ul className="had" aria-label="What Rummage has had">
          {on.map((id) => (
            <Had key={id} id={id} />
          ))}
          {jam && (
            <li data-waits title="The next thing he eats lasts twice as long">
              <Crop of="jam" />
              <small>×2</small>
            </li>
          )}
          {free > 0 && (
            <li data-waits title={`${free} extra with your next Buy more`}>
              <Crop of="pumpkin" />
              <small>+{free}</small>
            </li>
          )}
        </ul>
      )}
    </>
  )
}

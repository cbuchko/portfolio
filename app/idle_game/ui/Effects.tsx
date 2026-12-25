import { useEffect, useRef, useState, type RefObject } from 'react'
import { money, short } from '../game/numbers'
import type { Era } from '../game/types'
import { TODO } from '../game/todos'
import { sound } from '../fx/sound'
import { Stage } from '../fx/stage'
import { broken } from './Roamers'
import { useFrame, useGame, useGameEvent, useRunner } from './runner'

const MONEY = ['#2fbf5f', '#d8f5c8', '#1c7a3a']
const BITS = ['#ffd23e', '#ff5fa8', '#2f6fed', '#22b573', '#ffffff']

/** Where on the page something comes in, if it isn't the box it's named after. */
const FROM: Record<string, string> = {
  button: '.refresh',
  newsletter: '.newsletter',
  press: '.press',
}

/** A box round whatever just changed, the way a design program would show it. */
const Changed = ({ root }: { root: RefObject<HTMLDivElement | null> }) => {
  const box = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState<{ key: number; selector: string; tag: string }>()
  const count = useRef(0)
  useGameEvent((event) => {
    if (event.type !== 'bought' || !event.first) return
    const shows = TODO[event.id].shows
    if (!shows) return
    count.current += 1
    const key = count.current
    // It has to be on the page before it can be pointed at.
    setTimeout(() => {
      setShown({ key, selector: shows[0], tag: shows[1] })
      const element = root.current?.querySelector(shows[0])
      const page = root.current?.querySelector('.site')
      if (!element || !page || shows[0] === '.site') return
      const { top, bottom } = element.getBoundingClientRect()
      const frame = page.getBoundingClientRect()
      if (top < frame.top || bottom > Math.min(frame.bottom, window.innerHeight - 40))
        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 60)
    setTimeout(() => setShown((now) => (now?.key === key ? undefined : now)), 1900)
  })
  useFrame(() => {
    if (!shown || !box.current) return
    const target = root.current?.querySelector(shown.selector)?.getBoundingClientRect()
    if (!target?.width) {
      box.current.style.opacity = '0'
      return
    }
    const edge = shown.selector === '.site' ? -7 : 5
    box.current.style.opacity = ''
    box.current.style.transform = `translate(${target.left - edge}px, ${target.top - edge}px)`
    box.current.style.width = `${target.width + edge * 2}px`
    box.current.style.height = `${target.height + edge * 2}px`
  })
  if (!shown) return null
  return (
    <div key={shown.key} ref={box} className="changed" aria-hidden>
      <span>{shown.tag}</span>
      <i />
      <i />
      <i />
      <i />
    </div>
  )
}

/** Turns what happens in the game into things to see and hear. */
export const Effects = ({
  root,
  stageRef,
}: {
  root: RefObject<HTMLDivElement | null>
  stageRef: RefObject<Stage | null>
}) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  /** Which side of the button the last number went to. */
  const side = useRef(1)
  const { game } = useRunner()
  const pointer = useRef({ x: 0, y: 0, at: 0 })
  // The tune gets another coat whenever the bits that move do.
  const tune = useGame((now) => (now.face() < 7 ? (now.care().strips as Era) : now.face()))
  const musical = useGame((now) => now.has('music') || now.state.era === 9)

  useEffect(() => {
    if (!canvas.current || !root.current) return
    const made = new Stage(canvas.current, root.current)
    stageRef.current = made
    made.calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const fit = () => made.fit()
    const move = ({ clientX, clientY }: PointerEvent) => {
      pointer.current = { x: clientX, y: clientY, at: performance.now() }
    }
    const wake = () => sound.wake()
    const hidden = () => (document.hidden ? sound.sleep() : sound.wake())
    window.addEventListener('resize', fit)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('resize', fit)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
      document.removeEventListener('visibilitychange', hidden)
      sound.stop()
      stageRef.current = null
    }
  }, [root, stageRef, game])

  useEffect(() => sound.play(tune, musical), [tune, musical])

  useFrame((dt, now) => {
    const made = stageRef.current
    if (!made) return
    const { state } = game
    const face = game.face()
    const care = game.care()
    made.wear(face > 6 ? face : (care.paint as Era), face > 6 ? face : (care.type as Era))
    if (face !== 7 && face !== 8) {
      made.planet = null
      made.tethers = []
    }
    // Nobody is counted one by one after a while. There are just more of them.
    const looked = state.owned.photo ?? 0
    const most = innerWidth < 860 ? 20 : 54
    const size = game.rates.perSecond
    if (state.era === 8)
      made.crowd = state.ending <= 0 ? 0 : ([46, 40, 32, 24, 15, 7, 2, 0][state.ending - 1] ?? 0)
    else if (state.era === 9) made.crowd = 0
    else
      made.crowd = Math.min(
        most,
        Math.min(looked, 5) + Math.floor(Math.log10(Math.max(1, size)) * 1.9)
      )
    made.frame(dt, now)
  })

  useGameEvent((event) => {
    const made = stageRef.current
    if (!made) return
    const paint = game.care().paint
    const space = game.face() > 6
    const at = (selector: string) => made.middle(selector)
    /** The pointer if it is what did it, or else the button. */
    const hand = () => {
      const { x, y, at: when } = pointer.current
      const button = document.activeElement?.matches('.refresh, .refresh-small')
        ? document.activeElement.getBoundingClientRect()
        : null
      if (
        performance.now() - when < 4000 &&
        (!button || (x > button.left && x < button.right && y > button.top && y < button.bottom))
      )
        return { x, y }
      return button?.width
        ? { x: button.left + button.width / 2, y: button.top + 6 }
        : (at('.refresh') ?? { x, y })
    }
    switch (event.type) {
      case 'click': {
        const { x, y } = hand()
        sound.click(space ? game.face() : (game.care().button as Era), event.crit)
        // Out to the sides, because the number it's adding to is just above.
        side.current = -side.current
        made.say(
          x + side.current * 26,
          y - 4,
          `+${short(event.amount)}`,
          event.crit ? '#ff3b30' : made.ink,
          event.crit ? 30 : 17,
          side.current * (70 + Math.random() * 60)
        )
        if (event.crit) made.burst(x, y, 16, BITS, { speed: 260 })
        else if (paint > 1 && !space)
          made.burst(x, y, 4, [made.ink, '#ffd23e'], { speed: 140, size: 4, life: 0.5 })
        break
      }
      case 'gain': {
        if (event.money) {
          const spot = at(
            event.from === 'sponsors' ? '.call' : `[data-ad="${event.from.slice(3)}"]`
          )
          sound.coin()
          if (spot) {
            made.say(spot.x, spot.y, `+${money(event.amount)}`, '#1fa34a', 22)
            made.burst(spot.x, spot.y, 9, MONEY, {
              speed: 220,
              size: 7,
            })
          }
          break
        }
        const { from } = event
        const spot =
          from === 'bug'
            ? null
            : from === 'planet'
              ? made.planet
              : from.startsWith('chat-')
                ? at(`[data-chat="${from.slice(5)}"]`)
                : at(FROM[from] ?? `.mod-${from}`)
        if (spot && event.amount >= 1)
          made.say(
            spot.x + (Math.random() - 0.5) * 60,
            spot.y,
            `+${short(event.amount)}`,
            made.ink,
            26
          )
        break
      }
      case 'bought':
        if (event.first || !TODO[event.id].grows) sound.buy()
        else sound.again()
        break
      case 'milestone': {
        sound.milestone()
        const { x, y } = pointer.current
        made.burst(x, y, 26, BITS, { speed: 320, up: 120 })
        made.say(x, y - 30, 'Doubled!', made.ink, 24)
        break
      }
      case 'era':
        root.current?.querySelector('.site')?.scrollTo(0, 0)
        if (event.era === 8) sound.collapse()
        else if (event.era === 7) sound.planet()
        break
      case 'broke':
        sound.broke()
        break
      case 'fixed': {
        const box = broken.get(event.id)?.getBoundingClientRect()
        if (event.feature) sound.feature()
        else if (event.byHand) sound.fixed()
        if (!box) break
        const x = Math.max(box.left + 30, Math.min(box.left + box.width / 2, box.right - 30))
        const y = box.top + Math.min(box.height / 2, 60)
        if (event.feature) {
          made.say(x, y - 10, 'Lucky! ×5', '#f0a800', 30)
          made.burst(x, y, 50, ['#ffd23e', '#fff2a8', '#f08a24'], {
            speed: 420,
            size: 8,
            life: 1.2,
          })
        } else if (event.byHand)
          made.burst(x, y, 14, [made.ink, '#ffffff', '#1a8cff'], { speed: 220, size: 6, life: 0.6 })
        break
      }
      case 'idea':
        sound.idea()
        break
      case 'published': {
        const spot = at('.mod-blog')
        if (!event.worked) {
          sound.wrong()
          if (spot) made.say(spot.x, spot.y - 20, 'Nobody believed it', '#d8402f', 20)
          break
        }
        if (event.nerve === 2) sound.feature()
        else sound.good()
        if (spot)
          made.burst(
            spot.x,
            spot.y,
            14 + event.nerve * 22,
            event.nerve ? BITS : ['#ffffff', '#cfd8ea', made.ink],
            {
              speed: 240 + event.nerve * 90,
              up: 140,
              size: 8,
            }
          )
        break
      }
      case 'typed':
        sound.key()
        break
      case 'called': {
        const spot = at('.mod-tests')
        if (!event.right) {
          sound.wrong()
          break
        }
        if (event.early) sound.milestone()
        else sound.good()
        if (spot)
          made.burst(spot.x, spot.y, event.early ? 34 : 14, BITS, { speed: 300, up: 90, size: 7 })
        if (spot && event.early) made.say(spot.x, spot.y - 30, 'Good call!', made.ink, 24)
        break
      }
      case 'walk':
        sound.walk()
        break
      case 'caught': {
        sound.good()
        const { x, y } = pointer.current
        made.burst(x, y, 24, BITS, { speed: 300, up: 80, size: 7 })
        break
      }
      case 'ringing':
        sound.ring()
        break
      case 'raised': {
        sound.raise()
        const spot = at('.offer')
        if (spot) made.burst(spot.x, spot.y, 10, MONEY, { speed: 180, size: 6 })
        break
      }
      case 'signed': {
        sound.milestone()
        const spot = at('.call') ?? at('.mod-sponsors')
        if (spot) made.burst(spot.x, spot.y, 30, MONEY, { speed: 320, up: 80, size: 7 })
        break
      }
      case 'hungup': {
        sound.hangUp()
        const spot = at('.call')
        if (spot) made.say(spot.x, spot.y, 'They hung up', '#d8402f', 24)
        break
      }
      case 'trending':
        break
      case 'posted': {
        const spot = at('.choices')
        if (event.hit) sound.streak(event.streak)
        else sound.wrong()
        if (spot && event.hit)
          made.burst(spot.x, spot.y, 8 + event.streak * 3, BITS, { speed: 240, up: 80, size: 6 })
        break
      }
      case 'viral': {
        sound.feature()
        made.burst(innerWidth / 2, innerHeight / 3, 120, BITS, { speed: 700, life: 1.6, size: 9 })
        made.say(innerWidth / 2, innerHeight / 3, 'Viral!', made.ink, 54)
        break
      }
      case 'asked':
        sound.asked()
        break
      case 'answered':
        if (event.right) sound.good()
        else sound.wrong()
        break
      case 'popup':
        sound.popup()
        break
      case 'verified': {
        sound.milestone()
        const spot = at('.act')
        if (spot) made.burst(spot.x, spot.y, 34, BITS, { speed: 340 })
        break
      }
      case 'wrong':
        sound.wrong()
        break
      case 'linked':
        sound.again()
        break
      case 'broken':
        sound.snap()
        break
      case 'swallowed':
        sound.impact(event.weight)
        if (made.planet) {
          const { x, y } = made.planet
          made.burst(x, y, 10 + event.weight * 5, ['#ffffff', '#8fc4ff', '#ffd23e', '#ff5fa8'], {
            speed: 260 + event.weight * 30,
            fall: 0,
            size: 6,
            life: 0.9,
          })
        }
        break
      case 'peeled':
        sound.again()
        break
      case 'ending':
        if (event.step > 0) sound.goodbye(event.step)
        break
    }
  })

  return (
    <>
      <canvas ref={canvas} className="stage" aria-hidden />
      <Changed root={root} />
    </>
  )
}

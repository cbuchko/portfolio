import * as boss from '../game/jobs/boss'
import * as farm from '../game/jobs/farm'
import * as friends from '../game/jobs/friends'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { money, short } from '../game/numbers'
import type { Who } from '../game/types'
import { isBig, UPGRADE } from '../game/upgrades'
import { GOODS_NAMES } from '../game/words'
import { sound, type Tune } from '../fx/sound'
import { POPCORN, Stage } from '../fx/stage'
import { morph } from './morph'
import { buttonBox } from './Site'
import { useFrame, useGame, useGameEvent, useRunner } from './runner'

const MONEY = ['#2fbf5f', '#d8f5c8', '#1c7a3a']
/** What comes off a card, going by how good it is. */
const SHINES = [
  ['#d9d4c8'],
  ['#bcd4ea', '#ffffff', '#7fa9cf'],
  ['#b98cf0', '#ffffff', '#7c48d0', '#ff9ae0'],
  ['#ffd34d', '#ffffff', '#f29a1f', '#fff2b8'],
]
/** When the two in a battle meet. */
export const CLASHES = 620
/** Milliseconds before the same thing's worth hearing again, when nobody did it. */
const ONCE_EVERY = 1500
/** What's left round his mouth. */
const CRUMBS: Record<string, string[]> = {
  radish: ['#d8365e', '#ffffff', '#6fae3f'],
  carrot: ['#f08a24', '#ffb35c', '#6fae3f'],
  berry: ['#e0334a', '#ff8fa0', '#ffe9a8'],
  corn: ['#ffe27a', '#fff6d8'],
  wheat: ['#e6bd57', '#fff0bf'],
  tomato: ['#d9382a', '#ff7a5c'],
  sunflower: ['#ffc928', '#fff0a0', '#7a4a1c'],
  pumpkin: ['#ee8a26', '#ffbe6b'],
  bread: ['#c98a45', '#f3d9a6'],
  jam: ['#b3142f', '#e2566b'],
  soup: ['#ee9a3a', '#fff6e4'],
  cake: ['#fff1f4', '#f49ab0', '#ffd23e'],
}
const BITS = ['#ffd23e', '#ff5fa8', '#2f6fed', '#22b573', '#ffffff']

/** A box round whatever just changed, the way a design program would show it. */
export const Changed = ({ root }: { root: RefObject<HTMLDivElement | null> }) => {
  const box = useRef<HTMLDivElement>(null)
  const { game } = useRunner()
  const [shown, setShown] = useState<{ key: number; selector: string; tag: string }>()
  const count = useRef(0)
  useGameEvent((event) => {
    if (event.type !== 'bought' || !event.first || game.state.stage === 'planet') return
    const one = UPGRADE[event.id]
    const product = event.id.startsWith('product-') ? +event.id.slice(8) : -1
    const site = root.current?.querySelector('.site')
    const far = game.zoom() > 0
    if (site && !far && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const change = morph(site)
      requestAnimationFrame(change)
    }
    // Out there it's whatever's just gone up that gets pointed at.
    const shows = far ? '.spot' : product >= 0 ? `[data-product='${product}']` : one?.shows
    if (!shows) return
    const title = one?.title ?? GOODS_NAMES[product][0]
    count.current += 1
    const key = count.current
    // It has to be on the page before it can be pointed at.
    setTimeout(() => {
      const inside = shows.startsWith('.purse') || shows === '.amounts' ? '' : '.view '
      const selector = shows === '.page' ? '.view' : inside + shows
      setShown({ key, selector, tag: title })
      if (!inside || shows === '.page' || far) return
      const element = root.current?.querySelector(selector)
      const view = root.current?.querySelector('.view')?.getBoundingClientRect()
      const dock = root.current?.querySelector('.dock')?.getBoundingClientRect()
      // He's always in view. There's nowhere to scroll to.
      if (!element || !view || shows === '.dock') return
      const { top, bottom, height } = element.getBoundingClientRect()
      const floor = dock?.top ?? view.bottom
      if (top >= view.top && bottom <= floor) return
      const words = root.current?.querySelector('.site .plain')?.getBoundingClientRect()
      // Until he's got his box, neither he nor the button gets scrolled out of sight.
      if (words && top > words.top)
        root.current?.querySelector('.site')?.scrollBy({
          behavior: 'smooth',
          top: words.top - view.top - 12,
        })
      else
        element.scrollIntoView({
          behavior: 'smooth',
          block: height > (floor - view.top) * 0.7 ? 'start' : 'center',
        })
    }, 60)
    setTimeout(() => setShown((now) => (now?.key === key ? undefined : now)), 2100)
  })
  const wake = useFrame(() => {
    if (!shown || !box.current) return Infinity
    const target = root.current?.querySelector(shown.selector)?.getBoundingClientRect()
    const view = root.current?.querySelector('.view')?.getBoundingClientRect()
    if (!target?.width || !view || root.current?.querySelector('.opening')) {
      box.current.style.opacity = '0'
      return
    }
    const whole = shown.selector === '.view'
    const edge = whole ? -7 : 5
    // It stops at the edge of the page, the way the page does.
    const top = Math.max(view.top + 5, target.top - edge)
    const left = Math.max(whole ? 0 : 4, target.left - edge)
    const inPanel = !shown.selector.startsWith('.view')
    const right = Math.min(inPanel ? innerWidth - 4 : view.right - 5, target.right + edge)
    // Whatever's on the page goes behind his box, so this does too.
    const dock =
      !inPanel && shown.selector !== '.view .dock' && root.current?.querySelector('.lower')
    const floor = dock ? dock.getBoundingClientRect().top + 3 : innerHeight
    const bottom = Math.min(floor - 5, target.bottom + edge)
    box.current.style.opacity = bottom - top > 14 ? '' : '0'
    box.current.style.transform = `translate(${left}px, ${top}px)`
    box.current.style.width = `${right - left}px`
    box.current.style.height = `${bottom - top}px`
  })
  useEffect(wake, [shown, wake])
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
  const glass = useRef<HTMLDivElement>(null)
  /** Which side of the button the last number went to. */
  const side = useRef(1)
  const runner = useRunner()
  const { game } = runner
  const pressed = useRef(0)
  const wake = useFrame((dt) => (stageRef.current?.frame(dt) ? 0 : Infinity))
  const sold = useRef(0)
  const quiet = useRef<Partial<Record<Who, number>>>({})
  const pressing = useRef({ amount: 0, at: 0 })
  const hammered = useRef({ amount: 0, at: 0 })
  const heard = useRef<Record<string, number>>({})
  // The tune's played better as the page is, and then it's played by somebody else.
  const tune = useGame((now): Tune => {
    if (now.shows('crown')) return 8
    const anthem = now.picked('anthem')
    if (anthem >= 0) return ([7, 6, 5] as const)[anthem]
    // Whoever they picked gets a better set of instruments once the lights are down.
    const late = +(now.care().page > 3)
    return (
      [
        [1, 3],
        [2, 4],
        [5, 5],
      ] as const
    )[Math.max(0, now.picked('music'))][late]
  })
  const musical = useGame(
    (now) =>
      now.shows('music') && (now.state.stage === 'ending' || now.state.planet.phase !== 'beaten')
  )

  useEffect(() => {
    if (!glass.current || !root.current) return
    const made = new Stage(glass.current, root.current, wake)
    stageRef.current = made
    made.calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const fit = () => made.fit()
    const press = () => {
      pressed.current = performance.now()
      sound.wake()
    }
    const hidden = () => (document.hidden ? sound.sleep() : sound.wake())
    window.addEventListener('resize', fit)
    window.addEventListener('pointerdown', press)
    // A slow press only counts when it's let go of, and that's when things get bought.
    window.addEventListener('click', press, true)
    window.addEventListener('keydown', press)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('resize', fit)
      window.removeEventListener('pointerdown', press)
      window.removeEventListener('click', press, true)
      window.removeEventListener('keydown', press)
      document.removeEventListener('visibilitychange', hidden)
      sound.stop()
      made.stop()
      stageRef.current = null
    }
  }, [root, stageRef, wake])

  const back = useGame(({ state }) => state.stage === 'ending')

  useEffect(() => sound.play(tune, musical, back), [tune, musical, back])

  useGameEvent((event) => {
    const made = stageRef.current
    if (!made) return
    const { page, type, button: buttoned } = game.care()
    const { pointer } = runner
    made.wear(page, type)
    const at = (selector: string) => made.middle(selector)
    /** The pointer if it is what did it, or else the button. */
    const hand = () => {
      const { x, y, at: when } = pointer
      const button = document.activeElement?.matches('.refresh')
        ? document.activeElement.getBoundingClientRect()
        : null
      if (
        performance.now() - when < 4000 &&
        (!button || (x > button.left && x < button.right && y > button.top && y < button.bottom))
      )
        return { x, y }
      return button?.width
        ? { x: button.left + button.width / 2, y: button.top + 6 }
        : (at('.pinned .refresh') ?? at('.refresh') ?? { x, y })
    }
    /** Whether it was them that did it, just now, and not somebody who works here. */
    const handled = () => performance.now() - pressed.current < 200
    /** Things that happen by themselves can be heard, but never one on top of another. */
    const now = (what: 'popup' | 'broke' | 'idea' | 'ring' | 'speaks' | 'tells' | 'asked') => {
      const time = performance.now()
      if (time - (heard.current[what] ?? -Infinity) < ONCE_EVERY) return
      heard.current[what] = time
      sound[what]()
    }
    const flash = ({ x, y }: { x: number; y: number }) =>
      made.burst(x, y, 14, ['#ffffff', '#fff6d0'], {
        speed: 260,
        fall: 0,
        size: 9,
        life: 0.35,
        round: true,
      })
    /** Up it goes, and then it goes off. */
    const rocket = (x: number, y: number) => {
      const over = x + (Math.random() - 0.5) * 220
      const top = Math.max(70, y - 230 - Math.random() * 90)
      for (let step = 0; step < 5; step++)
        setTimeout(() => {
          const part = step / 5
          made.burst(x + (over - x) * part, y + (top - y) * part, 3, ['#ffd23e', '#fff6d0'], {
            speed: 40,
            size: 4,
            life: 0.35,
            round: true,
          })
        }, step * 45)
      setTimeout(
        () => made.burst(over, top, 34, BITS, { speed: 300, fall: 260, life: 1, round: true }),
        230
      )
    }
    switch (event.type) {
      case 'click': {
        if (event.him) {
          // There's no end to these, so they're small, and only some of them say what they were.
          const box = buttonBox()
          if (!box || document.hidden) break
          const x = box.left + box.width * (0.2 + Math.random() * 0.6)
          made.burst(x, box.top + 4, 3, CRUMBS.radish, { speed: 200, up: 130, size: 5, life: 0.5 })
          const sum = hammered.current
          sum.amount += event.amount
          if (performance.now() - sum.at < 320) break
          sound.knock()
          // Off to either side, so that he can be seen doing it.
          side.current *= -1
          made.say(
            box.left + box.width / 2 + side.current * 70,
            box.top - 14,
            `+${short(sum.amount)}`,
            '#d8365e',
            20,
            side.current * (60 + Math.random() * 60)
          )
          hammered.current = { amount: 0, at: performance.now() }
          break
        }
        if (!event.byHand) {
          // Biscuit's are added up, or there'd be nothing else to look at.
          const sum = pressing.current
          sum.amount += event.amount
          if (performance.now() - sum.at < 1700) break
          const spot = at('.walker[data-who="dog"]')
          if (spot) made.say(spot.x + 26, spot.y - 20, `+${short(sum.amount)}`, made.ink, 14, 30)
          pressing.current = { amount: 0, at: performance.now() }
          break
        }
        const { x, y } = hand()
        const flies = game.state.stage === 'planet' ? -1 : game.picked('mouse')
        const big = event.crit || event.tenth
        sound.click((buttoned + 1) as Tune, big)
        // Out to the sides, because the number it's adding to is just above.
        side.current = x < 110 ? 1 : -side.current
        made.say(
          x + side.current * 26,
          y - 4,
          `+${short(event.amount)}`,
          big ? '#ff5b3a' : made.ink,
          big ? 32 : 17,
          side.current * (70 + Math.random() * 60)
        )
        if (event.thrown) {
          sound.splat()
          made.burst(x, y, 9, CRUMBS.tomato, { speed: 300, up: 90, size: 8, round: true })
        }
        if (event.tenth && game.has('rockets')) rocket(x, y)
        if (event.crit && game.has('cannon')) {
          // One from each end of the button, up and over the top of it.
          const box = buttonBox()
          for (const from of box ? [box.left, box.right] : [x, x])
            made.burst(from, box?.top ?? y, 22, BITS, { speed: 260, up: 420, size: 7, life: 1.3 })
        } else if (big) made.burst(x, y, 26, BITS, { speed: 320, up: 90 })
        else if (flies >= 0)
          made.burst(x, y, 2, [made.ink], {
            speed: 170,
            up: 150,
            size: 19,
            life: 0.9,
            look: flies,
          })
        else if (page > 1)
          made.burst(x, y, 4, [made.ink, '#ffd23e'], { speed: 140, size: 4, life: 0.5 })
        break
      }
      case 'gain': {
        const { from, amount, purse } = event
        if (purse === 'cash') {
          const spot = from.startsWith('lot-')
            ? pointer
            : from === 'farm'
              ? pointer
              : at(from === 'call' ? '.phone' : `[data-ad="${from.slice(3)}"]`)
          if (handled()) sound.coin()
          if (spot) {
            made.say(spot.x, spot.y, `+${money(amount)}`, '#1fa34a', 24)
            made.burst(spot.x, spot.y, 12, MONEY, { speed: 240, size: 7 })
          }
          break
        }
        if (purse === 'votes') {
          const { x, y } = pointer
          made.say(x, y - 20, `+${short(amount)} votes`, '#4a7bff', 26)
          break
        }
        const spot = at(
          from === 'protest'
            ? '.march'
            : from === 'blog'
              ? '.desk'
              : from === 'speech'
                ? '.podium'
                : `.site .${from.replace('part-', '')}`
        )
        if (spot && amount >= 1)
          made.say(
            spot.x,
            Math.max(60, Math.min(innerHeight - 220, spot.y)),
            `+${short(amount)}`,
            made.ink,
            28
          )
        break
      }
      case 'bought': {
        // Whatever gets bought for them gets bought quietly.
        const big = event.first && UPGRADE[event.id] && isBig(UPGRADE[event.id])
        const card = big && at(`[data-big='${event.id}']`)
        if (card) made.burst(card.x, card.y, 90, BITS, { speed: 620, up: 260, size: 9, life: 1.5 })
        if (big) sound.unlocks()
        else if (!handled()) {
          // Nothing.
        } else if (event.first || !UPGRADE[event.id]?.grows) sound.buy()
        else sound.again()
        if (event.id === 'photo' && !event.first && at('.walker[data-who="cat"]') && !handled())
          flash(at('.walker[data-who="cat"]')!)
        break
      }
      case 'farm': {
        const { what, byHand, big, crop } = event
        if (!byHand) break
        const { x, y } = pointer
        if (what === 'pick') {
          sound.pluck(game.state.farm.picked, big)
          made.say(
            x,
            y - 24,
            big
              ? `Enormous ${farm.nameOf(crop!).toLowerCase()}! +3`
              : `+1 ${farm.nameOf(crop!).toLowerCase()}`,
            big ? '#f08a24' : '#2f8f3a',
            big ? 28 : 17
          )
          made.burst(x, y, big ? 40 : 9, ['#8b5d38', '#6d4629', '#7cc04c'], {
            speed: big ? 380 : 190,
            size: 6,
            life: 0.6,
          })
        } else if (what === 'water') {
          sound.pour()
          made.burst(x, y - 12, 10, ['#6ec1ff', '#bfe4ff', '#2f8fe0'], {
            speed: 130,
            size: 5,
            life: 0.5,
          })
        } else sound.dig()
        break
      }
      case 'milestone': {
        if (handled()) sound.milestone()
        const { x, y } = pointer
        made.burst(x, y, 26, BITS, { speed: 320, up: 120 })
        made.say(x, y - 30, `${UPGRADE[event.id].title}: all worth ×2!`, '#ffb52e', 26)
        break
      }
      case 'stage':
        if (event.stage === 'planet') sound.planet()
        break
      case 'broke':
        if (!friends.solo(game, 'mole')) now('broke')
        break
      case 'fixed': {
        if (event.byHand && event.lucky) sound.feature()
        else if (event.byHand) sound.fixed()
        const { x, y } = event.byHand
          ? pointer
          : (at(`.walker[data-who="${event.lucky ? 'magpie' : 'mole'}"]`) ?? pointer)
        if (event.lucky) {
          made.say(x, y - 10, 'Lucky! ×5', '#f0a800', 34)
          made.burst(x, y, 60, ['#ffd23e', '#fff2a8', '#f08a24'], {
            speed: 460,
            size: 8,
            life: 1.3,
          })
        } else
          made.burst(x, y, 16, [made.ink, '#ffffff', '#ffcf3d'], { speed: 240, size: 6, life: 0.6 })
        break
      }
      case 'idea':
        if (!friends.solo(game, 'pigeon')) now('idea')
        break
      case 'published': {
        const spot = at('.desk') ?? at('.dock')
        if (!event.worked) {
          if (handled()) sound.wrong()
          if (spot) made.say(spot.x, Math.max(80, spot.y - 20), 'Nobody believed it', '#e2503f', 22)
          break
        }
        if (!handled()) {
          // Gus did it.
        } else if (event.nerve === 2) sound.feature()
        else sound.good()
        if (spot)
          made.burst(spot.x, Math.max(80, spot.y), 14 + event.nerve * 22, BITS, {
            speed: 240 + event.nerve * 90,
            up: 140,
            size: 8,
          })
        break
      }
      case 'typed':
        // Gus never stops, and nobody could listen to that.
        if (event.byHand) sound.key()
        break
      case 'ringing':
        if (!friends.solo(game, 'parrot')) now('ring')
        break
      case 'raised': {
        sound.raise()
        const spot = at('.offer')
        if (spot) made.burst(spot.x, spot.y, 10, MONEY, { speed: 180, size: 6 })
        break
      }
      case 'signed': {
        sound.milestone()
        const spot = at('.phone')
        if (spot) made.burst(spot.x, spot.y, 30, MONEY, { speed: 320, up: 80, size: 7 })
        break
      }
      case 'match': {
        if (event.what === 'round') {
          // They've got to hit each other first.
          setTimeout(() => {
            sound.clash(!!event.won)
            const spot = at('.clash')
            if (spot && event.won)
              made.burst(spot.x, spot.y, 34, BITS, { speed: 420, up: 90, size: 7 })
          }, CLASHES)
        } else if (event.what === 'won') {
          sound.milestone()
          const spot = at('.battle') ?? pointer
          made.burst(spot.x, spot.y * 0.8, event.boss ? 110 : 50, BITS, {
            speed: event.boss ? 620 : 420,
            up: 180,
            size: 8,
          })
        }
        break
      }
      case 'box':
        sound.rip(event.best)
        break
      case 'turned': {
        sound.turned(event.rank)
        const spot = at(`[data-pull="${event.id}"]`)
        if (!spot || !event.rank) break
        const colours = SHINES[event.rank]
        setTimeout(
          () =>
            made.burst(spot.x, spot.y, 14 + event.rank * 26, colours, {
              speed: 260 + event.rank * 90,
              up: 60 + event.rank * 40,
              size: 5 + event.rank,
            }),
          220
        )
        break
      }
      case 'kept':
        sound.good()
        break
      case 'ate': {
        const view = at('.view')
        if (!view) break
        // The ones that set themselves off again are for looking at.
        if (!event.again) sound.munch()
        const spot = at('.dock-face') ?? at('.site .plain') ?? view
        if (!game.far() || at('.dock-face'))
          made.burst(spot.x, spot.y, event.again ? 6 : 16, CRUMBS[event.what] ?? BITS, {
            speed: 210,
            up: 110,
            size: 7,
            life: 0.8,
          })
        if (event.what === 'berry') {
          const streak = at('.streak')
          if (streak) made.burst(streak.x, streak.y, 26, CRUMBS.berry, { speed: 300, size: 6 })
        }
        if (event.what === 'pumpkin' && !event.again) sound.impact(0.7)
        break
      }
      case 'pop': {
        const view = at('.view')
        if (!view || document.hidden) break
        if (event.last) {
          sound.popped(true)
          made.burst(view.x, view.y, 130, CRUMBS.corn, {
            speed: 720,
            up: 260,
            size: 34,
            life: 1.9,
            look: POPCORN,
          })
          made.say(view.x, view.y - 40, `+${short(event.amount)}`, '#ff8a00', 44)
          break
        }
        sound.popped()
        const box = document.querySelector('.view')!.getBoundingClientRect()
        const x = box.left + box.width * (0.1 + Math.random() * 0.8)
        const y = box.top + box.height * (0.25 + Math.random() * 0.45)
        made.burst(x, y, 4, CRUMBS.corn, {
          speed: 190,
          up: 210,
          size: 26,
          life: 1.3,
          look: POPCORN,
        })
        made.say(x, y - 14, `+${short(event.amount)}`, made.ink, 15)
        break
      }
      case 'found': {
        const spot = at('.lower .cards-left') ?? at('.dock')
        if (spot) made.say(spot.x, spot.y - 30, `Found: ${farm.nameOf(event.crop)}`, '#2f9e4f', 16)
        break
      }
      case 'freebox': {
        if (handled()) sound.good()
        const spot = at('.walker[data-who="owl"]') ?? at('.dock')
        if (spot) made.say(spot.x, spot.y - 34, 'Found a box!', '#d98d1c', 20)
        break
      }
      case 'free': {
        sound.good()
        made.say(pointer.x, pointer.y - 26, 'Free!', '#2fbf5f', 28)
        break
      }
      case 'hungup': {
        if (!friends.solo(game, 'parrot')) sound.hangUp()
        const spot = at('.phone')
        if (spot) made.say(spot.x, spot.y, 'They hung up', '#e2503f', 24)
        break
      }
      case 'sold': {
        // It's too small to see who's buying what.
        if (game.far()) break
        // Only a few of them, or it'd be nothing but money in there.
        const spot =
          performance.now() - sold.current > 700
            ? at(`.site [data-product="${event.product}"]`)
            : null
        if (spot && spot.y > 40 && spot.y < innerHeight - 190) {
          sold.current = performance.now()
          made.say(spot.x, spot.y - 20, `+${money(event.amount)}`, '#1fa34a', 14)
        }
        break
      }
      case 'solo': {
        // Just a number over whoever did it, and not every time.
        const last = quiet.current[event.who] ?? 0
        const spot = at(`.walker[data-who="${event.who}"]`)
        if (!spot || !event.amount || performance.now() - last < 6000) break
        quiet.current[event.who] = performance.now()
        const cash = event.purse === 'cash'
        made.say(
          spot.x,
          spot.y - 26,
          `+${cash ? money(event.amount) : short(event.amount)}`,
          cash ? '#1fa34a' : made.ink,
          14
        )
        break
      }
      case 'said':
        // Out there he's got a voice of his own.
        if (game.state.stage === 'planet' || game.state.stage === 'ending') break
        now(event.beat ? 'tells' : 'speaks')
        break
      case 'popup':
        if (!friends.solo(game, 'frog')) now('popup')
        break
      case 'soldout':
        if (!friends.solo(game, 'goose')) now('asked')
        break
      case 'asleep':
      case 'speech':
        now('asked')
        break
      case 'protest':
        now('broke')
        break
      case 'woke':
        if (handled()) sound.good()
        break
      case 'cheered':
        if (event.good && handled()) sound.good()
        break
      case 'settled':
        if (handled()) sound.good()
        break
      case 'boss': {
        const view = at('.view') ?? { x: innerWidth / 2, y: innerHeight / 2 }
        if (event.what === 'attack') {
          // Not once it's being stopped for them. There'd be no end of it.
          if (game.has(boss.TRICKS[event.sort!].always)) break
          if (event.sort === 'swipe') sound.reach()
          else if (event.sort === 'windows') sound.popup()
          else sound.roar()
        } else if (event.what === 'landed') sound.impact(0.6)
        else if (event.what === 'slipped') sound.impact(0.8)
        else if (event.what === 'shut') sound.snap()
        else if (event.what === 'took') {
          // It comes out of what they've got, and it goes to him.
          const from = at('.purse-main dd')
          if (from)
            made.say(Math.max(from.x, 84), from.y, `−${short(event.amount!)}`, '#ff5b3a', 26, -120)
        } else if (event.what === 'countered') {
          if (handled()) sound.fixed()
          made.burst(view.x, view.y * 0.7, 40, ['#ffffff', '#8fc4ff'], {
            speed: 460,
            size: 6,
            life: 0.8,
          })
        } else if (event.what === 'undone') {
          sound.undone(game.undone())
          made.burst(view.x, view.y * 0.9, 90, ['#ffffff', '#8fc4ff', '#ffd23e'], {
            speed: 620,
            fall: 60,
            size: 7,
            life: 1.5,
          })
        } else if (event.what === 'beaten') sound.gone()
        break
      }
      case 'wrong':
        sound.wrong()
        break
    }
  })

  return <div ref={glass} className="stage" aria-hidden />
}

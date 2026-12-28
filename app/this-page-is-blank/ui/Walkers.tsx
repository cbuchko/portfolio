import { useEffect, useRef } from 'react'
import { EVERYBODY } from '../game/jobs/friends'
import * as friends from '../game/jobs/friends'
import { minders } from '../game/jobs/streets'
import { FRIEND_NAMES } from '../game/story'
import type { Who } from '../game/types'
import { doing } from './Panel'
import { Friendly } from './parts'
import { useFrame, useGame, useGameEvent, useRunner } from './runner'
import { buttonBox } from './Site'

/**
 * Everybody who works here. They hang about on top of his box until there's something to do, and
 * then they go to wherever it is and do it there. While they're at it they're on the page, so they
 * go along with it when it's scrolled.
 */

const FLIES: Partial<Record<Who, true>> = { pigeon: true, parrot: true, magpie: true, owl: true }
const PACE: Record<Who, number> = {
  pigeon: 260,
  parrot: 280,
  mole: 210,
  frog: 230,
  goose: 150,
  rabbit: 240,
  cat: 170,
  dog: 250,
  magpie: 300,
  owl: 220,
}

/** How each of them gets about: how far off the ground, how squashed, and how far over. */
const gait = (
  who: Who,
  t: number,
  moving: boolean
): [lift: number, squash: number, lean: number] => {
  if (!moving) return [0, 1 + Math.sin(t * 2.4) * 0.018, 0]
  const beat = Math.abs(Math.sin(t * 9))
  switch (who) {
    case 'frog': {
      const hop = Math.abs(Math.sin(t * 5.4))
      return [hop * 34, 0.9 + hop * 0.2, 0]
    }
    case 'rabbit': {
      const hop = Math.abs(Math.sin(t * 6.6))
      return [hop * 24, 0.92 + hop * 0.14, hop * 5]
    }
    case 'goose':
      return [beat * 3, 1, Math.sin(t * 9) * 7]
    case 'dog':
      return [beat * 13, 0.95 + beat * 0.1, Math.sin(t * 18) * 3]
    case 'cat':
      return [beat * 2, 1, 0]
    case 'pigeon':
    case 'parrot':
    case 'magpie':
    case 'owl':
      return [10 + Math.sin(t * 13) * 5, 1, Math.sin(t * 13) * 4]
    case 'mole':
      return [0, 1, 0]
  }
}

/** What somebody's doing with themselves, as something that can go on by itself. */
type Going = 'stands' | 'walks' | 'works' | 'sleeps'
/** Seconds until each of them's back where they started, so it can go round and round. */
const ROUND: Partial<Record<Who, number>> = {
  frog: Math.PI / 5.4,
  goose: (Math.PI * 2) / 9,
  rabbit: Math.PI / 6.6,
  pigeon: (Math.PI * 2) / 13,
  parrot: (Math.PI * 2) / 13,
  magpie: (Math.PI * 2) / 13,
  owl: (Math.PI * 2) / 13,
}
const roundOf = (who: Who, going: Going) =>
  going === 'walks' ? (ROUND[who] ?? Math.PI / 9) : (Math.PI * 2) / (going === 'works' ? 11 : 2.4)

/** The whole of one go round, a bit at a time. The browser fills in what's between, and repeats it. */
const steps = (who: Who, going: Going, face: number): Keyframe[] => {
  const many = 24
  return Array.from({ length: many + 1 }, (_, step) => {
    const t = (step / many) * roundOf(who, going)
    const [lift, squash, lean] = gait(who, t, going === 'walks')
    const works = going === 'works'
    const tall = works ? 1 - Math.abs(Math.sin(t * 11)) * 0.05 : squash
    const over =
      going === 'sleeps' ? 84 : lean + (works && who !== 'cat' ? Math.sin(t * 11) * 6 : 0)
    return {
      transform: `translateY(${(-lift).toFixed(2)}px) scale(${face}, 1) rotate(${over.toFixed(2)}deg) scale(1, ${tall.toFixed(4)})`,
    }
  })
}

const place = (x: number, y: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`

/** Seconds between each of them having a look at where things are. */
const LOOKS = 0.15

type Room = {
  time: number
  layer: DOMRect
  size: number
  /** How far down the page is, and where the floor and the button are. */
  scrolled: number
  floor: number
  button: DOMRect | undefined
}
/**
 * Everything they need to know about the page. The first of them to look tells all the rest, because
 * looking again after somebody's moved means laying out the whole page.
 */
let looked: Room | null = null
const lookRound = (one: HTMLElement, time: number) => {
  // It keeps for a bit, unless the page has been scrolled.
  if (looked && time - looked.time < LOOKS * 600) return looked
  const layer = one.parentElement!.getBoundingClientRect()
  let floor = layer.bottom
  for (const box of document.querySelectorAll('.pc .dock, .pc .cards-left > *'))
    floor = Math.min(floor, box.getBoundingClientRect().top)
  looked = {
    time,
    layer,
    size: one.offsetWidth,
    scrolled: document.querySelector('.pc .site')?.scrollTop ?? 0,
    floor: floor - layer.top,
    button: buttonBox(),
  }
  return looked
}

/** Only if it's any different, because it all gets looked at again when it is. */
const mark = (one: HTMLElement, name: 'dig' | 'working', on: boolean) => {
  if (name in one.dataset === on) return
  if (on) one.dataset[name] = ''
  else delete one.dataset[name]
}

const Walker = ({ who, at, small }: { who: Who; at: number; small: boolean }) => {
  const { act, game } = useRunner()
  const me = useRef<HTMLButtonElement>(null)
  const body = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLElement>(null)
  const tongue = useRef<HTMLElement>(null)
  const now = useRef({
    /** Where they set off from, where they're off to, and between when and when. */
    fromX: 60 + at * 90,
    fromY: 0,
    toX: 60 + at * 90,
    toY: 0,
    left: 0,
    lands: 0,
    placed: false,
    wait: 0,
    face: 1,
    there: false,
    /** Whether where they're going is on the page, and how far down that was last time. */
    onPage: false,
    scrolled: 0,
    walk: null as Animation | null,
    body: null as Animation | null,
    going: '',
    part: '',
  })
  const asleep = useGame(({ state }) => !!state.friends[who]?.asleep)
  const target = useGame(({ state }) => state.friends[who]?.work?.target)
  const jump = (far: number) =>
    me.current?.animate([{ translate: `0 ${-far}px` }, { translate: '0 0' }], far * 20)
  useGameEvent((event) => {
    if (event.type === 'click' && !event.byHand && who === 'dog') jump(10)
    if (event.type === 'woke' && event.who === who) jump(16)
  })

  /** Sets off, or if there's nowhere to go, is just put there. Either way the browser does it. */
  const go = (x: number, y: number, time: number, pace: number) => {
    const one = now.current
    const part = one.lands > one.left ? Math.min(1, (time - one.left) / (one.lands - one.left)) : 1
    one.fromX += (one.toX - one.fromX) * part
    one.fromY += (one.toY - one.fromY) * part
    const far = Math.hypot(x - one.fromX, y - one.fromY)
    if (Math.abs(x - one.fromX) > 2) one.face = x < one.fromX ? -1 : 1
    one.toX = x
    one.toY = y
    one.left = time
    one.lands = time + (far / pace) * 1000
    one.walk?.cancel()
    const to = place(x, y)
    if (!me.current) return
    me.current.style.transform = to
    one.walk = me.current.animate(
      [{ transform: place(one.fromX, one.fromY) }, { transform: to }],
      (far / pace) * 1000
    )
  }

  /** The same way as they were going, for however long is left of it, only somewhere else. */
  const shift = (left: number) => {
    const { fromX, fromY, toX, toY, left: from, lands, walk } = now.current
    const to = place(toX, toY)
    walk?.cancel()
    if (!me.current) return
    me.current.style.transform = to
    if (left <= 0) return
    const moved = me.current.animate(
      [{ transform: place(fromX, fromY) }, { transform: to }],
      lands - from
    )
    moved.currentTime = lands - from - left
    now.current.walk = moved
  }

  const wake = useFrame((dt, time) => {
    if (!me.current || !body.current) return Infinity
    const room = lookRound(me.current, time)
    const { layer, size, scrolled, floor, button } = room
    const one = now.current
    const friend = game.state.friends[who]
    const ground = floor - size * 1.2
    const by = scrolled - one.scrolled
    one.scrolled = scrolled
    if (one.onPage && by) {
      // They're on the page, so they go along with it, however far they've got.
      one.fromY -= by
      one.toY -= by
      if (time >= one.lands) one.fromY = one.toY
      shift(one.lands - time)
    }
    one.wait -= dt
    const spot = whereIs(who, asleep ? undefined : friend?.work?.target, layer, size, ground, small)
    one.there = !!spot
    one.onPage = !!spot?.onPage
    let { toX: x, toY: y } = one
    if (spot) ({ x, y } = spot)
    else {
      y = ground
      if (asleep) x = one.toX
      else if (one.wait <= 0 || x > layer.width - size) {
        one.wait = 3 + Math.random() * 7
        x = 10 + Math.random() * (layer.width - size - 20)
        // Nobody stands in front of the button. It's the one rule they've got.
        if (button && button.top < layer.top + floor && button.bottom > layer.top + ground) {
          const left = button.left - layer.left - size
          const right = button.right - layer.left
          if (x > left && x < right) x = left > size ? left * Math.random() : right
        }
      }
    }
    const pace = PACE[who] * (one.there ? 1.7 : 0.4) * (small ? 0.8 : 1)
    if (!one.placed) {
      one.placed = true
      one.fromY = one.toY = y
    }
    if (Math.hypot(x - one.toX, y - one.toY) > 3 || !one.walk) go(x, y, time, pace)
    const moving = time < one.lands
    const work = one.there && !moving
    const going: Going = moving ? 'walks' : asleep ? 'sleeps' : work ? 'works' : 'stands'
    const looks = `${going} ${one.face}`
    if (looks !== one.going) {
      one.going = looks
      one.body?.cancel()
      const round = roundOf(who, going) * 1000
      one.body = body.current.animate(steps(who, going, one.face), {
        duration: round,
        iterations: Infinity,
        // They don't all breathe at once.
        delay: -((at * 1700) % round),
      })
    }
    // Doris goes underneath, and all anybody sees is the earth moving.
    mark(me.current, 'dig', who === 'mole' && moving && one.there)
    const done = friend?.work?.done ?? 0
    const shows = work && who !== 'pigeon' && who !== 'dog'
    mark(me.current, 'working', shows)
    if (shows && bar.current && one.part !== done.toFixed(2)) {
      one.part = done.toFixed(2)
      bar.current.style.setProperty('--part', one.part)
    }
    let licks = false
    if (tongue.current) {
      const ad =
        work &&
        friend?.work &&
        document.querySelector(`[data-ad="${friend.work.id}"]`)?.getBoundingClientRect()
      const out = ad ? Math.sin(Math.min(1, done) * Math.PI) : 0
      licks = !!ad
      tongue.current.style.opacity = out ? '1' : '0'
      if (ad && out) {
        const x = ad.left + ad.width / 2 - layer.left - (one.toX + size / 2)
        const y = ad.top + ad.height / 2 - layer.top - (one.toY + size * 0.5)
        tongue.current.style.transform = `rotate(${Math.atan2(y, x)}rad) scaleX(${(Math.hypot(x, y) * out) / 100})`
      }
    }
    if (licks) return 0
    const lands = moving ? (one.lands - time) / 1000 + 0.012 : LOOKS
    return Math.min(shows ? 0.05 : LOOKS, lands)
  })
  useEffect(() => {
    const site = document.querySelector('.pc .site')
    const look = () => {
      looked = null
      wake()
    }
    look()
    site?.addEventListener('scroll', look, { passive: true })
    return () => site?.removeEventListener('scroll', look)
  }, [wake])
  useEffect(() => {
    const { current } = now
    return () => {
      current.walk?.cancel()
      current.body?.cancel()
      current.walk = current.body = null
      current.going = ''
    }
  }, [])
  return (
    <button
      ref={me}
      className="walker"
      data-who={who}
      data-asleep={asleep || undefined}
      aria-label={asleep ? `Wake ${FRIEND_NAMES[who]}` : FRIEND_NAMES[who]}
      onClick={() => {
        jump(14)
        if (asleep) act((state) => friends.wake(state, who))
      }}
    >
      {who === 'frog' && <i ref={tongue} className="tongue" />}
      <span ref={body} className="walker-body">
        <Friendly who={who} sharp={72} />
      </span>
      <span className="mound" />
      <span className="walker-says">
        {asleep ? (
          <>
            <b className="zzz">Z</b> Click to wake {FRIEND_NAMES[who]}
          </>
        ) : target && who !== 'dog' && who !== 'pigeon' ? (
          doing(who, target)
        ) : (
          FRIEND_NAMES[who]
        )}
        <i ref={bar} className="walker-bar" />
      </span>
    </button>
  )
}

/** Where on the screen somebody has to be to do what they're doing. Nowhere, if it can't be seen. */
const whereIs = (
  who: Who,
  target: string | undefined,
  layer: DOMRect,
  size: number,
  ground: number,
  small: boolean
): { x: number; y: number; onPage?: boolean } | null => {
  if (!target) return null
  const find = (selector: string) =>
    document.querySelector(`.pc ${selector}`)?.getBoundingClientRect()
  const place = (x: number, y: number) => ({
    x: Math.max(4, Math.min(layer.width - size - 4, x - layer.left)),
    y: Math.max(8, Math.min(ground, y - layer.top)),
  })
  if (target === 'button') {
    const pinned = find('.pinned .refresh')
    const box = pinned ?? (small ? undefined : find('.site .refresh'))
    if (!box || box.bottom - layer.top - size * 1.2 > ground) return null
    return {
      x: Math.max(4, box.left - layer.left - size * 1.02),
      y: Math.max(8, box.bottom - layer.top - size * 1.2),
      onPage: !pinned,
    }
  }
  if (target.startsWith('ad-')) {
    // Once the page is only a dot, looking for anything on it means laying it all out again.
    const gone = find('.screen[data-far="gone"]')
    const box = gone ?? find(`[data-ad="${target.slice(3)}"]`)
    return box ? place(box.left - size * 0.7, box.bottom - size * 0.8) : null
  }
  if (target === 'call') {
    const box = find('.phone')
    return box ? place(box.right - size * 1.2, box.top - size * 1.12) : null
  }
  if (small) return null
  const box = find(`.site #${target}`)
  if (!box) return null
  // Up against the thing itself, and never all in the same spot.
  const across =
    { pigeon: 0.86, goose: 0.7, rabbit: 0.5, cat: 0.08, mole: 0.42, magpie: 0.6, owl: 0.8 }[
      who as 'mole'
    ] ?? 0.5
  const y = (FLIES[who] ? box.top + 20 : box.top + Math.min(box.height / 2, 260)) - layer.top
  // Out of sight, or behind his box. They'll wait up here until it isn't.
  if (y < 10 || y > ground - size * 0.3) return null
  return { ...place(box.left + box.width * across, y + layer.top), onPage: true }
}

export const Walkers = ({ small }: { small: boolean }) => {
  // Whoever's got a neighbourhood to look after is out there looking after it.
  const here = useGame((game) => {
    const out = minders(game)
    return EVERYBODY.filter((who) => game.state.friends[who] && !out.includes(who)).join(' ')
  })
  return (
    <div className="walkers">
      {here
        .split(' ')
        .filter(Boolean)
        .map((who, at) => (
          <Walker key={who} who={who as Who} at={at} small={small} />
        ))}
    </div>
  )
}

import { useRef } from 'react'
import { EVERYBODY } from '../game/jobs/friends'
import * as friends from '../game/jobs/friends'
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

/**
 * How big it all is and how far down they've scrolled. The first of them each frame has a look and
 * tells the rest, because looking again after somebody's moved means laying out the whole page.
 */
let looked = { time: -1, layer: null as DOMRect | null, size: 0, scrolled: 0 }
const lookRound = (one: HTMLElement, time: number) => {
  if (looked.time !== time || !looked.layer)
    looked = {
      time,
      layer: one.parentElement?.getBoundingClientRect() ?? null,
      size: one.offsetWidth,
      scrolled: document.querySelector('.pc .site')?.scrollTop ?? 0,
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
    x: 60 + at * 90,
    y: 0,
    toX: 0,
    toY: 0,
    wait: 0,
    look: 0,
    face: 1,
    pop: 0,
    there: false,
    /** Whether where they're going is on the page, and how far down that was last time. */
    onPage: false,
    arrived: false,
    scrolled: 0,
  })
  const asleep = useGame(({ state }) => !!state.friends[who]?.asleep)
  const target = useGame(({ state }) => state.friends[who]?.work?.target)
  useGameEvent((event) => {
    if (event.type === 'click' && !event.byHand && who === 'dog') now.current.pop = 1
    if (event.type === 'woke' && event.who === who) now.current.pop = 1.6
  })
  useFrame((dt, time) => {
    if (!me.current || !body.current) return
    const { layer, size, scrolled } = lookRound(me.current, time)
    if (!layer) return
    const one = now.current
    const friend = game.state.friends[who]
    const t = time / 1000 + at * 1.7
    if (one.onPage) {
      const by = scrolled - one.scrolled
      one.toY -= by
      if (one.arrived) one.y -= by
    }
    one.scrolled = scrolled
    one.wait -= dt
    one.look -= dt
    if (one.look <= 0) {
      // Where everything is only gets looked up a few times a second.
      one.look = 0.15
      const floor =
        Math.min(
          layer.bottom,
          ...[...document.querySelectorAll('.pc .dock, .pc .cards-left > *')].map(
            (box) => box.getBoundingClientRect().top
          )
        ) - layer.top
      const ground = floor - size * 1.2
      const spot = whereIs(
        who,
        asleep ? undefined : friend?.work?.target,
        layer,
        size,
        ground,
        small
      )
      one.there = !!spot
      one.onPage = !!spot?.onPage
      if (spot) {
        one.toX = spot.x
        one.toY = spot.y
      } else {
        one.toY = ground
        if (asleep) one.toX = one.x
        else if (one.wait <= 0 || one.toX > layer.width - size) {
          one.wait = 3 + Math.random() * 7
          one.toX = 10 + Math.random() * (layer.width - size - 20)
          // Nobody stands in front of the button. It's the one rule they've got.
          const button = buttonBox()
          if (button && button.top < layer.top + floor && button.bottom > layer.top + ground) {
            const left = button.left - layer.left - size
            const right = button.right - layer.left
            if (one.toX > left && one.toX < right)
              one.toX = left > size ? left * Math.random() : right
          }
        }
      }
      if (!one.y) one.y = ground
    }
    const dx = one.toX - one.x
    const dy = one.toY - one.y
    const far = Math.hypot(dx, dy)
    const moving = far > 3
    one.arrived = one.there && !moving
    if (moving) {
      const pace = PACE[who] * (one.there ? 1.7 : 0.4) * (small ? 0.8 : 1)
      const step = Math.min(far, pace * dt)
      one.x += (dx / far) * step
      one.y += (dy / far) * step
      if (Math.abs(dx) > 2) one.face = dx < 0 ? -1 : 1
    }
    one.pop = Math.max(0, one.pop - dt * 5)
    const work = one.there && !moving
    const [lift, squash, lean] = gait(who, t, moving)
    const busy = work ? Math.abs(Math.sin(t * 11)) : 0
    const over = asleep ? 84 : lean + (work && who !== 'cat' ? Math.sin(t * 11) * 6 : 0)
    me.current.style.transform = `translate(${one.x}px, ${one.y - lift - one.pop * 10}px)`
    body.current.style.transform = `scale(${one.face}, 1) rotate(${over}deg) scale(1, ${(squash - busy * 0.05).toFixed(3)})`
    // Doris goes underneath, and all anybody sees is the earth moving.
    mark(me.current, 'dig', who === 'mole' && moving && one.there)
    if (bar.current) {
      const done = friend?.work?.done ?? 0
      const shows = work && who !== 'pigeon' && who !== 'dog'
      mark(me.current, 'working', shows)
      if (shows) bar.current.style.setProperty('--part', done.toFixed(2))
    }
    if (tongue.current) {
      const ad =
        friend?.work &&
        document.querySelector(`[data-ad="${friend.work.id}"]`)?.getBoundingClientRect()
      const out = work && ad ? Math.sin(Math.min(1, friend!.work!.done) * Math.PI) : 0
      tongue.current.style.opacity = out ? '1' : '0'
      if (ad && out) {
        const x = ad.left + ad.width / 2 - layer.left - (one.x + size / 2)
        const y = ad.top + ad.height / 2 - layer.top - (one.y + size * 0.5)
        tongue.current.style.transform = `rotate(${Math.atan2(y, x)}rad) scaleX(${(Math.hypot(x, y) * out) / 100})`
      }
    }
  })
  return (
    <button
      ref={me}
      className="walker"
      data-who={who}
      data-asleep={asleep || undefined}
      aria-label={asleep ? `Wake ${FRIEND_NAMES[who]}` : FRIEND_NAMES[who]}
      onClick={() => {
        now.current.pop = 1.4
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
    const box = pinned ?? find('.site .refresh')
    if (!box || box.bottom - layer.top - size * 1.2 > ground) return null
    return {
      x: Math.max(4, box.left - layer.left - size * 1.02),
      y: Math.max(8, box.bottom - layer.top - size * 1.2),
      onPage: !pinned,
    }
  }
  if (target.startsWith('ad-')) {
    const box = find(`[data-ad="${target.slice(3)}"]`)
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
    { pigeon: 0.86, goose: 0.7, cat: 0.08, mole: 0.42, magpie: 0.6, owl: 0.8 }[who as 'mole'] ?? 0.5
  const y = (FLIES[who] ? box.top + 20 : box.top + Math.min(box.height / 2, 260)) - layer.top
  // Out of sight, or behind his box. They'll wait up here until it isn't.
  if (y < 10 || y > ground - size * 0.3) return null
  return { ...place(box.left + box.width * across, y + layer.top), onPage: true }
}

export const Walkers = ({ small }: { small: boolean }) => {
  const here = useGame(({ state }) => EVERYBODY.filter((who) => state.friends[who]).join(' '))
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

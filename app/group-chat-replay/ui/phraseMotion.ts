import { bigness, boxOf } from './bigScreen'

/*
 * The movement behind the Top phrases slide.
 *
 * Every letter is on its own little spring. Typing, the cursor and clicks only ever push on those
 * springs, so they blend into each other and nothing has to finish before the next thing starts.
 * Positions are measured at rest, never mid-wobble, so what counts as "near the cursor" is steady.
 */

type Letter = {
  node: HTMLElement
  phrase: number
  // Centre at rest, inside the field.
  cx: number
  cy: number
  x: number
  y: number
  turn: number
  size: number
  vx: number
  vy: number
  vturn: number
  vsize: number
  moving: boolean
}

type Phrase = {
  node: HTMLElement
  count: number
  color: string
  left: number
  top: number
  right: number
  bottom: number
  started: boolean
}

type Ripple = { x: number; y: number; born: number }

const REACH = 130
const SMALLEST = 0.7
const GRAB = 16
const HIDE_AFTER = 140
const STIFFNESS = 260
const DAMPING = 15
const RIPPLE_SPEED = 1.1
// The whole block is typed in at most this long, starting at a real typing pace and speeding up.
const TYPING_MS = 3600
const SLOWEST_KEY_MS = 45
const CARET_LINGERS = 1600

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

export const animatePhrases = (field: HTMLElement, tip: HTMLElement) => {
  const area = field.closest<HTMLElement>('.gcw-section') ?? field
  const number = tip.querySelector<HTMLElement>('strong')
  const unit = tip.querySelector<HTMLElement>('span')
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const phrases: Phrase[] = [...field.querySelectorAll<HTMLElement>('.gcw-phrase-word')].map((node) => ({
    node,
    count: Number(node.dataset.count),
    color: node.dataset.color ?? '#fff',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    started: still,
  }))
  const letters: Letter[] = phrases.flatMap(({ node }, phrase) =>
    [...node.querySelectorAll<HTMLElement>('[data-letter]')].map((letter) => ({
      node: letter,
      phrase,
      cx: 0,
      cy: 0,
      x: 0,
      y: 0,
      turn: 0,
      size: 1,
      vx: 0,
      vy: 0,
      vturn: 0,
      vsize: 0,
      moving: false,
    }))
  )

  let frame = 0
  let last = 0
  let visible = false
  let typed = false
  let keys: Array<{ at: number; letter: number }> = []
  let caret: HTMLElement | null = null
  let caretUntil = 0
  let ripples: Ripple[] = []
  let active = -1
  let hideAt = 0
  const bubble = { x: 0, y: 0, vx: 0, vy: 0 }
  // Cursor inside the field, and how lively it is: a resting cursor calms things down.
  const cursor = { on: false, x: 0, y: 0, energy: 0, until: Number.POSITIVE_INFINITY }

  const measure = () => {
    // A little smaller when that's what it takes for every phrase to be showing.
    let scale = 1
    field.style.setProperty('--fit', '1')
    while (scale > SMALLEST && field.scrollHeight > field.clientHeight + 1) {
      scale -= 0.04
      field.style.setProperty('--fit', scale.toFixed(2))
    }
    phrases.forEach((phrase) => {
      phrase.left = phrase.node.offsetLeft
      phrase.top = phrase.node.offsetTop
      phrase.right = phrase.left + phrase.node.offsetWidth
      phrase.bottom = phrase.top + phrase.node.offsetHeight
    })
    letters.forEach((letter) => {
      const { left, top } = phrases[letter.phrase]
      letter.cx = left + letter.node.offsetLeft + letter.node.offsetWidth / 2
      letter.cy = top + letter.node.offsetTop + letter.node.offsetHeight / 2
    })
    // Springy letters would make a scrollbar flicker, so only scroll when phrases really don't fit.
    const bottom = Math.max(0, ...phrases.map((phrase) => phrase.bottom))
    field.classList.toggle('is-scrolling', bottom > field.clientHeight + 2)
  }

  const wake = () => {
    if (frame || !visible) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const bubbleTarget = () => {
    const phrase = phrases[active]
    const box = boxOf(field)
    const top = box.top + phrase.top - field.scrollTop
    const half = tip.offsetWidth / 2 + 10
    const below = top - tip.offsetHeight - 14 < boxOf(area).top
    return {
      // Centred on the cursor, short of running off the screen.
      x: clamp(box.left + cursor.x, half, Math.max(half, window.innerWidth / bigness() - half)),
      y: below ? top + (phrase.bottom - phrase.top) + 8 : top - 6,
      below,
    }
  }

  // Stays centred on the cursor, glides up and down between phrases, and tilts as it travels.
  const placeTip = (step: number, jump = false) => {
    const target = bubbleTarget()
    tip.classList.toggle('is-below', target.below)
    if (jump) Object.assign(bubble, { x: target.x, y: target.y, vx: 0, vy: 0 })
    if (step) bubble.vx += ((target.x - bubble.x) / step - bubble.vx) * Math.min(1, step * 12)
    bubble.vy += ((target.y - bubble.y) * 340 - bubble.vy * 25) * step
    bubble.x = target.x
    bubble.y += bubble.vy * step
    const tilt = clamp(bubble.vx / 55, -14, 14)
    tip.style.transform = `translate(${bubble.x.toFixed(1)}px, ${bubble.y.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg)`
  }

  const hide = () => {
    if (active < 0) return
    phrases[active].node.classList.remove('is-active')
    field.classList.remove('has-active')
    tip.classList.remove('is-open')
    active = -1
    hideAt = 0
  }

  const show = (index: number) => {
    hideAt = 0
    if (index === active) return
    const fresh = active < 0
    if (!fresh) phrases[active].node.classList.remove('is-active')
    active = index
    const phrase = phrases[index]
    phrase.node.classList.add('is-active')
    field.classList.add('has-active')
    tip.style.setProperty('--tip', phrase.color)
    if (unit) unit.textContent = phrase.count === 1 ? 'time' : 'times'
    if (number) number.textContent = phrase.count.toLocaleString()
    if (fresh || still) placeTip(0, true)
    tip.classList.add('is-open')
    wake()
  }

  // The closest phrase within a few pixels, so small gaps between phrases don't make it blink.
  const phraseAt = (x: number, y: number) => {
    let best = -1
    let nearest = GRAB
    phrases.forEach((phrase, index) => {
      if (!phrase.started) return
      const dx = Math.max(phrase.left - x, 0, x - phrase.right)
      const dy = Math.max(phrase.top - y, 0, y - phrase.bottom)
      const distance = Math.hypot(dx, dy) - (index === active ? 4 : 0)
      if (distance < nearest) {
        nearest = distance
        best = index
      }
    })
    return best
  }

  const type = () => {
    typed = true
    if (still) {
      letters.forEach((letter) => letter.node.classList.add('is-on'))
      return
    }
    const now = performance.now() + 150
    const length = Math.min(TYPING_MS, letters.length * SLOWEST_KEY_MS)
    const due = (index: number) => length * (index / letters.length) ** 0.75
    // One typist, top to bottom, with a slightly uneven hand.
    keys = letters.map((_, index) => ({
      at: now + due(index) + (due(index + 1) - due(index)) * Math.random() * 0.8,
      letter: index,
    }))
  }

  const moveCaret = (node: HTMLElement | null) => {
    caret?.classList.remove('is-caret', 'is-resting')
    caret = node
    caret?.classList.add('is-caret')
  }

  const press = (index: number) => {
    const letter = letters[index]
    const phrase = phrases[letter.phrase]
    phrase.started = true
    letter.node.classList.add('is-on')
    moveCaret(letter.node)
    // Each key lands with a small hop.
    letter.size = 1.5
    letter.y = -7
    letter.vturn = (Math.random() - 0.5) * 320
    if (index === letters.length - 1) {
      letter.node.classList.add('is-resting')
      caretUntil = performance.now() + CARET_LINGERS
    }
  }

  function tick(now: number) {
    frame = 0
    if (!visible) return
    const step = Math.min(0.032, (now - last) / 1000)
    last = now

    while (keys.length && keys[0].at <= now) press((keys.shift() as (typeof keys)[number]).letter)
    if (caretUntil && now >= caretUntil) {
      caretUntil = 0
      moveCaret(null)
    }
    if (hideAt && now >= hideAt) hide()
    if (cursor.on && now > cursor.until) cursor.on = false
    cursor.energy = Math.max(cursor.on ? 0.3 : 0, cursor.energy - step * 0.9)
    ripples = ripples.filter((ripple) => now - ripple.born < 1500)

    let busy = keys.length > 0 || caretUntil > 0 || ripples.length > 0 || cursor.on || hideAt > 0
    letters.forEach((letter, index) => {
      let toX = 0
      let toY = 0
      let toTurn = 0
      let toSize = 1
      if (letter.phrase === active) {
        // The chosen phrase stays readable: it swells and a soft wave runs through it.
        const phrase = phrases[active]
        const wave = Math.sin(now * 0.0075 - index * 0.75)
        toX = (letter.cx - (phrase.left + phrase.right) / 2) * 0.07
        toY = -3 + wave * 2.6
        toTurn = wave * 3.5
        toSize = 1.1
      } else if (cursor.on) {
        const dx = letter.cx - cursor.x
        const dy = letter.cy - cursor.y
        const distance = Math.hypot(dx, dy)
        if (distance < REACH) {
          const near = (1 - distance / REACH) ** 2
          const wiggle = Math.sin(now * 0.021 + index * 1.7) * cursor.energy
          toX = (dx / (distance + 1)) * near * 15
          toY = (dy / (distance + 1)) * near * 15 + wiggle * near * 7
          toTurn = clamp(dx / 8, -1, 1) * near * 9 + wiggle * near * 20
        }
      }
      ripples.forEach((ripple) => {
        const distance = Math.hypot(letter.cx - ripple.x, letter.cy - ripple.y)
        const gap = (now - ripple.born) * RIPPLE_SPEED - distance
        if (gap < 0 || gap > step * 1000 * RIPPLE_SPEED) return
        const force = Math.max(0.12, 1 - distance / 900)
        letter.vy -= 330 * force
        letter.vturn += (index % 2 ? 1 : -1) * 260 * force
      })

      const awake =
        toX || toY || toTurn || toSize !== 1 ||
        Math.abs(letter.x) + Math.abs(letter.y) + Math.abs(letter.turn) + Math.abs(letter.size - 1) * 20 > 0.06 ||
        Math.abs(letter.vx) + Math.abs(letter.vy) + Math.abs(letter.vturn) > 0.6
      if (!awake) {
        if (letter.moving) {
          Object.assign(letter, { x: 0, y: 0, turn: 0, size: 1, vx: 0, vy: 0, vturn: 0, vsize: 0, moving: false })
          letter.node.style.transform = ''
        }
        return
      }
      busy = true
      letter.moving = true
      letter.vx += ((toX - letter.x) * STIFFNESS - letter.vx * DAMPING) * step
      letter.vy += ((toY - letter.y) * STIFFNESS - letter.vy * DAMPING) * step
      letter.vturn += ((toTurn - letter.turn) * STIFFNESS - letter.vturn * DAMPING) * step
      letter.vsize += ((toSize - letter.size) * STIFFNESS - letter.vsize * DAMPING) * step
      letter.x += letter.vx * step
      letter.y += letter.vy * step
      letter.turn += letter.vturn * step
      letter.size += letter.vsize * step
      letter.node.style.transform = `translate(${letter.x.toFixed(2)}px, ${letter.y.toFixed(2)}px) rotate(${letter.turn.toFixed(2)}deg) scale(${letter.size.toFixed(3)})`
    })

    if (active >= 0) {
      busy = true
      placeTip(step, still)
    }

    if (busy) frame = requestAnimationFrame(tick)
  }

  const place = (event: PointerEvent) => {
    const box = boxOf(field)
    const x = event.clientX / bigness() - box.left
    const y = event.clientY / bigness() - box.top + field.scrollTop
    cursor.energy = Math.min(1, cursor.energy + Math.hypot(x - cursor.x, y - cursor.y) / 60)
    cursor.x = x
    cursor.y = y
  }

  const onMove = (event: PointerEvent) => {
    place(event)
    // A finger only pokes. A mouse hovers.
    if (event.pointerType === 'touch') return
    cursor.on = !still
    cursor.until = Number.POSITIVE_INFINITY
    const index = phraseAt(cursor.x, cursor.y)
    if (index >= 0) show(index)
    else if (active >= 0 && !hideAt) {
      if (still) hide()
      else hideAt = performance.now() + HIDE_AFTER
    }
    wake()
  }

  const onLeave = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    cursor.on = false
    if (still) hide()
    else if (active >= 0) hideAt = performance.now() + HIDE_AFTER
    wake()
  }

  // Tap or click: opens the phrase and sends a ripple through the rest.
  const onClick = (event: MouseEvent) => {
    place(event as PointerEvent)
    const index = phraseAt(cursor.x, cursor.y)
    const touch = (event as PointerEvent).pointerType === 'touch'
    if (touch) {
      if (index < 0 || index === active) hide()
      else show(index)
    } else if (index >= 0) show(index)
    if (still) return
    if (touch) {
      cursor.on = true
      cursor.energy = 1
      cursor.until = performance.now() + 700
    }
    ripples.push({ x: cursor.x, y: cursor.y, born: performance.now() })
    wake()
  }

  const watcher = new IntersectionObserver(
    ([entry]) => {
      const now = entry.intersectionRatio >= 0.5
      if (now === visible) return
      visible = now
      field.classList.toggle('is-live', visible)
      if (visible) {
        measure()
        if (!typed) type()
        wake()
        return
      }
      // Scrolled away: put everything down, and finish any typing off screen.
      cancelAnimationFrame(frame)
      frame = 0
      keys = []
      caretUntil = 0
      moveCaret(null)
      ripples = []
      cursor.on = false
      hide()
      letters.forEach((letter) => {
        if (typed) letter.node.classList.add('is-on')
        letter.node.style.transform = ''
        Object.assign(letter, { x: 0, y: 0, turn: 0, size: 1, vx: 0, vy: 0, vturn: 0, vsize: 0, moving: false })
      })
      if (typed) phrases.forEach((phrase) => (phrase.started = true))
    },
    { threshold: [0, 0.5, 0.75] }
  )
  const resizer = new ResizeObserver(measure)
  let cancelled = false
  // The handwriting font changes every width when it arrives.
  void document.fonts.ready.then(() => {
    if (!cancelled) measure()
  })

  watcher.observe(area)
  resizer.observe(field)
  area.addEventListener('pointermove', onMove)
  area.addEventListener('pointerleave', onLeave)
  field.addEventListener('click', onClick)
  field.addEventListener('scroll', hide, { passive: true })

  return () => {
    cancelled = true
    cancelAnimationFrame(frame)
    watcher.disconnect()
    resizer.disconnect()
    area.removeEventListener('pointermove', onMove)
    area.removeEventListener('pointerleave', onLeave)
    field.removeEventListener('click', onClick)
    field.removeEventListener('scroll', hide)
  }
}

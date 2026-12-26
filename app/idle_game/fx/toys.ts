import { arcade } from '../game/more'
import type { Who } from '../game/types'
import { drawHead, friendSprite } from './photos'

/**
 * The bits of the site that move by themselves: the duck pond, the arcade, and whatever the cameras
 * can see. Each is drawn in units of its own, and stretched to fit.
 */

type Pen = CanvasRenderingContext2D

const rough = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}
const oval = (pen: Pen, colour: string, x: number, y: number, rx: number, ry: number, turn = 0) => {
  pen.fillStyle = colour
  pen.beginPath()
  pen.ellipse(x, y, rx, ry, turn, 0, 7)
  pen.fill()
}
const area = (pen: Pen, colour: string | CanvasGradient, points: number[]) => {
  pen.fillStyle = colour
  pen.beginPath()
  for (let at = 0; at < points.length; at += 2) pen.lineTo(points[at], points[at + 1])
  pen.fill()
}

// ————————————————————————————————————————————————— the pond

/** The most that'll fit on the water. */
const PADDLING = 90
type Duck = { x: number; y: number; to: number; tx: number; ty: number; dip: number; dir: number }
export type Pond = { bread: { x: number; y: number; left: number }[]; ducks: Duck[] }
export const newPond = (): Pond => ({ bread: [], ducks: [] })
const PLUMAGE = [
  ['#3f7a58', '#cfc7b8', '#8c7a68'],
  ['#8a6a4a', '#a98a66', '#7d6146'],
  ['#fbf8ef', '#fbf8ef', '#ebe5d6'],
  ['#35495e', '#d9d3c6', '#6f7a86'],
]

/** It's 160 wide, and as tall as `tall`. `pointer` is where they've all noticed there might be food. */
export const drawPond = (
  pen: Pen,
  pond: Pond,
  how: {
    now: number
    dt: number
    tall: number
    count: number
    /** The water's gone black, and there's a drill in it. */
    oil: boolean
    evening: boolean
    hats: boolean
    ducklings: boolean
    fountain: boolean
    boat: boolean
    pointer: { x: number; y: number } | null
  }
) => {
  const { now, dt, tall, count, oil, evening, hats, ducklings, fountain, boat, pointer } = how
  const t = now / 1000
  const bank = tall * 0.2
  const sky = pen.createLinearGradient(0, 0, 0, bank)
  const water = pen.createLinearGradient(0, bank, 0, tall)
  if (oil) {
    sky.addColorStop(0, '#8d5a3c')
    sky.addColorStop(1, '#d08a4c')
    water.addColorStop(0, '#3a2c2e')
    water.addColorStop(1, '#0c0a0d')
  } else if (evening) {
    sky.addColorStop(0, '#3d4a7a')
    sky.addColorStop(1, '#f0a884')
    water.addColorStop(0, '#d79a8c')
    water.addColorStop(0.3, '#5f6f9c')
    water.addColorStop(1, '#27355c')
  } else {
    sky.addColorStop(0, '#bfe0ea')
    sky.addColorStop(1, '#eef3e2')
    water.addColorStop(0, '#a9d3d4')
    water.addColorStop(1, '#4f93a6')
  }
  pen.fillStyle = sky
  pen.fillRect(0, 0, 160, bank + 1)
  pen.fillStyle = water
  pen.fillRect(0, bank, 160, tall)
  // The far side.
  const grass = oil ? '#4a3d33' : evening ? '#3c5650' : '#7fa65c'
  for (let at = 0; at < 26; at++)
    oval(pen, grass, at * 6.6, bank - 1, 5.5, 2 + rough(at) * (oil ? 1.2 : 4))
  pen.fillStyle = grass
  pen.fillRect(0, bank - 1.6, 160, 2)
  if (!oil)
    for (let at = 0; at < 30; at++) {
      const x = at < 15 ? at * 1.5 : 160 - (at - 15) * 1.7
      pen.strokeStyle = evening ? '#54705a' : '#5f8a4c'
      pen.lineWidth = 0.5
      pen.beginPath()
      pen.moveTo(x, bank + 2 + rough(at) * 3)
      pen.lineTo(x + Math.sin(t + at) * 0.6, bank - 5 - rough(at * 3) * 7)
      pen.stroke()
      oval(pen, '#7a5230', x + Math.sin(t + at) * 0.6, bank - 5 - rough(at * 3) * 7, 0.6, 1.7)
    }
  for (let at = 0; at < 22; at++) {
    const depth = rough(at * 7)
    const y = bank + 2 + depth * (tall - bank)
    const x = ((rough(at * 3) * 190 + t * (1 + depth * 2)) % 190) - 15
    pen.fillStyle = oil ? 'rgb(255 170 90 / .16)' : 'rgb(255 255 255 / .22)'
    pen.fillRect(x, y, 6 + depth * 14, 0.35 + depth * 0.35)
  }
  if (oil) {
    pen.strokeStyle = '#1c181c'
    pen.lineWidth = 1.1
    pen.beginPath()
    pen.moveTo(106, bank + 9)
    pen.lineTo(134, bank + 9)
    pen.stroke()
    for (let row = 0; row < 6; row++) {
      const [w, next] = [12 - row * 1.8, 12 - (row + 1) * 1.8]
      const y = bank + 9 - row * 5.4
      pen.beginPath()
      pen.moveTo(120 - w, y)
      pen.lineTo(120 + next, y - 5.4)
      pen.moveTo(120 + w, y)
      pen.lineTo(120 - next, y - 5.4)
      pen.moveTo(120 - w, y)
      pen.lineTo(120 - next, y - 5.4)
      pen.moveTo(120 + w, y)
      pen.lineTo(120 + next, y - 5.4)
      pen.stroke()
    }
  }

  const many = Math.min(count, PADDLING)
  while (pond.ducks.length < many) {
    const fresh = pond.ducks.length
    const spot = { x: 10 + rough(fresh * 3 + 1) * 140, y: 0.1 + rough(fresh * 5 + 2) * 0.86 }
    pond.ducks.push({
      ...spot,
      // Only the first lot are there already. After that they fly in.
      to: 0,
      tx: spot.x,
      ty: spot.y,
      dip: 0,
      dir: rough(fresh) > 0.5 ? 1 : -1,
    })
  }
  pond.ducks.length = Math.min(pond.ducks.length, many)
  pond.bread = pond.bread
    .map((crumb) => ({ ...crumb, left: crumb.left - dt }))
    .filter(({ left }) => left > 0)
  for (const { x, y, left } of pond.bread)
    oval(pen, '#e3b877', x, bank + y * (tall - bank), 1.1, 0.7 * Math.min(1, left))

  const deep = tall - bank
  if (fountain && !oil) {
    // It goes behind everybody who's nearer than it is.
    const [fx, fy] = [80, bank + deep * 0.2]
    pen.fillStyle = evening ? 'rgb(255 236 214 / .5)' : 'rgb(255 255 255 / .75)'
    for (let drop = 0; drop < 110; drop++) {
      const life = (t * 0.75 + rough(drop)) % 1
      const out = (rough(drop * 3) - 0.5) * 24
      const up = life * (1 - life) * 4 * (8 + rough(drop * 5) * 9)
      pen.fillRect(fx + out * life, fy - up, 0.45, 0.45 + life * 0.7)
    }
    oval(pen, evening ? '#8f8aa6' : '#d9d5c8', fx, fy, 3.4, 1)
    pen.strokeStyle = 'rgb(255 255 255 / .35)'
    pen.lineWidth = 0.35
    for (let ring = 0; ring < 3; ring++) {
      const life = (t * 0.4 + ring / 3) % 1
      pen.globalAlpha = 1 - life
      pen.beginPath()
      pen.ellipse(fx, fy + 1, 4 + life * 16, 1 + life * 4, 0, 0, 7)
      pen.stroke()
    }
    pen.globalAlpha = 1
  }
  // He goes round and round the middle of it, and they get out of the way.
  const sail = t * 0.16
  const [bx, by] = [80 + Math.cos(sail) * 52, 0.52 + Math.sin(sail) * 0.3]

  const slow = oil ? 0.35 : 1
  pond.ducks.forEach((duck, at) => {
    const food = pond.bread.length ? pond.bread[at % pond.bread.length] : oil ? null : pointer
    duck.to -= dt
    if (food) {
      // They spread out round it. Nobody's going to get it if they all sit in the same place.
      const turn = at * 2.4
      const wide = 3 + Math.sqrt(at) * 2.6
      duck.tx = food.x + Math.cos(turn) * wide
      duck.ty = food.y + (Math.sin(turn) * wide * 0.4) / (tall - bank)
    } else if (duck.to <= 0) {
      duck.to = 3 + rough(at + Math.floor(t)) * 7
      duck.tx = 6 + rough(at * 3 + Math.floor(t)) * 148
      duck.ty = 0.06 + rough(at * 5 + Math.floor(t)) * 0.88
      if (rough(at * 11 + Math.floor(t)) > 0.72) duck.dip = 1.8
    }
    duck.dip = Math.max(0, duck.dip - dt)
    if (boat && Math.hypot(duck.x - bx, (duck.y - by) * deep) < 13) {
      duck.dip = 0
      duck.tx = duck.x + Math.sign(duck.x - bx || 1) * 16
      duck.ty = Math.max(0.05, Math.min(0.95, duck.y + Math.sign(duck.y - by || 1) * 0.12))
      duck.to = 1.2
    }
    const [dx, dy] = [duck.tx - duck.x, duck.ty - duck.y]
    const far = Math.hypot(dx, dy * (tall - bank))
    if (far > 0.8 && !duck.dip) {
      const step = Math.min(far, dt * slow * (food ? 26 : 7 + rough(at) * 4))
      duck.x += (dx / far) * step
      duck.y = Math.max(0.03, Math.min(0.96, duck.y + (dy / far) * step))
      if (Math.abs(dx) > 1) duck.dir = Math.sign(dx)
    }
  })
  let sailed = !boat
  const sailing = () => {
    sailed = true
    const y = bank + by * deep
    const big = 0.55 + by * 0.75
    pen.save()
    pen.translate(bx, y + Math.sin(t * 1.4) * 0.3)
    pen.scale(big * (Math.sin(sail) > 0 ? 1 : -1), big)
    oval(pen, 'rgb(10 20 40 / .25)', 0, 3.4, 14, 2)
    // It's a swan. They've noticed.
    area(pen, '#fbf6ea', [-12, -2, 11, -2, 8, 3.4, -9, 3.4])
    pen.strokeStyle = '#fbf6ea'
    pen.lineWidth = 2.6
    pen.beginPath()
    pen.moveTo(10, 0)
    pen.quadraticCurveTo(15, -8, 9.6, -12)
    pen.stroke()
    oval(pen, '#fbf6ea', 10.6, -12.6, 2.4, 1.8)
    area(pen, '#e79a35', [12.6, -13.2, 15.8, -12, 12.4, -11.6])
    oval(pen, '#1a1a1f', 11.2, -13, 0.4, 0.4)
    pen.save()
    pen.translate(-9, -18)
    pen.scale(0.18, 0.18)
    drawHead(pen, { mood: 'smile' }, { level: 3, sly: evening ? 0.5 : 0 })
    pen.restore()
    pen.fillStyle = '#d8453b'
    pen.fillRect(-12, -2.4, 23, 1.3)
    pen.restore()
  }
  for (const [at, duck] of [...pond.ducks.entries()].sort((a, b) => a[1].y - b[1].y)) {
    if (!sailed && duck.y > by) sailing()
    const y = bank + duck.y * (tall - bank)
    const size = 0.55 + duck.y * 0.75
    const [head, body, wing] = oil ? ['#2b2426', '#3a3133', '#1e191b'] : PLUMAGE[at % 4]
    pen.save()
    pen.translate(duck.x, y + Math.sin(t * 2 + at) * 0.25)
    pen.scale(size * duck.dir, size)
    pen.strokeStyle = oil ? 'rgb(255 180 110 / .14)' : 'rgb(255 255 255 / .4)'
    pen.lineWidth = 0.4
    pen.beginPath()
    pen.ellipse(-1, 1.4, 6.4, 1.6, 0, 0, 7)
    pen.stroke()
    if (duck.dip) {
      // Bottom up. There's something down there.
      area(pen, body, [-3.4, 1.4, -1.4, -4.6, 0.4, -5, 3, 1.4])
      area(pen, '#e79a35', [-1.4, -3.6, -0.4, -6.4, 0.2, -3.8])
    } else {
      oval(pen, body, -0.6, -0.4, 4.4, 2.5)
      area(pen, body, [-4.2, -1.2, -6.4, -3.2, -2.6, -2.2])
      oval(pen, wing, -1.2, -0.9, 2.8, 1.5, -0.15)
      oval(pen, head, 3, -3.6, 1.75, 1.7)
      area(pen, head, [1.4, -3.4, 4.2, -3, 3.4, -0.4, 1, -0.4])
      area(pen, '#e79a35', [4.4, -4, 6.6, -3.3, 4.4, -2.8])
      oval(pen, '#1a1a1f', 3.6, -4, 0.32, 0.36)
      if (hats) hat(pen, at)
    }
    // Everybody's behind their mum, and they've all got one.
    if (ducklings && at % 2 === 0 && !duck.dip)
      for (let one = 0; one < 3; one++) {
        const [x, up] = [-8.4 - one * 3.1, Math.sin(t * 3 + at + one) * 0.3 + 0.7]
        oval(pen, oil ? '#2b2426' : '#f2cf57', x, up, 1.25, 0.85)
        oval(pen, oil ? '#2b2426' : '#f6d96f', x + 0.95, up - 1, 0.72, 0.7)
        area(pen, '#e79a35', [x + 1.5, up - 1.2, x + 2.3, up - 0.9, x + 1.5, up - 0.7])
      }
    pen.restore()
  }
  if (!sailed) sailing()
}

/** He made them all himself, and no two ducks next to each other have got the same one. */
const hat = (pen: Pen, at: number) => {
  pen.save()
  pen.translate(2.8, -5.1)
  pen.rotate(-0.16)
  if (at % 5 === 0) {
    pen.fillStyle = '#1f1c24'
    pen.fillRect(-1.1, -2.6, 2.2, 2.7)
    pen.fillRect(-1.9, -0.3, 3.8, 0.5)
    pen.fillStyle = '#d8453b'
    pen.fillRect(-1.1, -0.9, 2.2, 0.5)
  } else if (at % 5 === 1) {
    area(pen, '#4d8fe0', [-1.4, 0.2, 0, -3.2, 1.4, 0.2])
    oval(pen, '#ffd34d', 0, -3.2, 0.5, 0.5)
  } else if (at % 5 === 2) {
    oval(pen, '#e0b45c', 0, 0, 2.6, 0.6)
    oval(pen, '#e0b45c', 0, -0.5, 1.3, 1)
    pen.fillStyle = '#d8453b'
    pen.fillRect(-1.25, -0.5, 2.5, 0.4)
  } else if (at % 5 === 3) {
    oval(pen, '#d8453b', 0, 0.1, 1.6, 1.3)
    oval(pen, '#fff', 0, -1.3, 0.6, 0.6)
    pen.fillStyle = '#fff'
    pen.fillRect(-1.6, -0.1, 3.2, 0.7)
  } else {
    oval(pen, '#7a4fb0', 0.2, -0.3, 1.9, 0.8, -0.2)
    pen.fillStyle = '#7a4fb0'
    pen.fillRect(0, -1.7, 0.4, 0.9)
  }
  pen.restore()
}

// ————————————————————————————————————————————————— the dance floor

/** It's 200 wide and 64 tall. Everybody he's hired is on it, and they all know the same dance. */
export const drawDance = (pen: Pen, now: number, friends: Who[]) => {
  const t = now / 1000
  const beat = Math.floor(t * 2.3)
  pen.fillStyle = '#120d1c'
  pen.fillRect(0, 0, 200, 64)
  // The floor lights up in squares, further away the further up.
  for (let row = 0; row < 4; row++) {
    const [y, next] = [
      34 + row * row * 1.7 + row * 2.6,
      34 + (row + 1) ** 2 * 1.7 + (row + 1) * 2.6,
    ]
    const [w, wide] = [9 + row * 2.6, 9 + (row + 1) * 2.6]
    for (let at = -10; at < 10; at++) {
      const on = rough(at * 7 + row * 31 + beat * 3)
      area(pen, `hsl(${(on * 900 + beat * 40) % 360} 78% ${on > 0.45 ? 58 : 18}%)`, [
        100 + at * w + 0.3,
        y,
        100 + (at + 1) * w - 0.3,
        y,
        100 + (at + 1) * wide - 0.4,
        next - 0.4,
        100 + at * wide + 0.4,
        next - 0.4,
      ])
    }
  }
  pen.save()
  pen.globalCompositeOperation = 'screen'
  for (let beam = 0; beam < 6; beam++) {
    const lean = Math.sin(t * 0.9 + beam * 1.9) * 60
    area(pen, `hsl(${(beam * 60 + t * 30) % 360} 90% 60% / .2)`, [
      100, 5, 100 + lean + (beam - 2.5) * 26 - 9, 64, 100 + lean + (beam - 2.5) * 26 + 9, 64,
    ]) // prettier-ignore
  }
  pen.restore()
  const everybody = [...friends.slice(0, 8)]
  everybody.forEach((who, at) => {
    const side = at % 2 ? 1 : -1
    const x = 100 + side * (26 + Math.floor(at / 2) * 21)
    const hop = Math.abs(Math.sin(t * 7.2 + at * 0.2)) * 3
    pen.save()
    pen.translate(x, 58 - (at % 3) * 4 - hop)
    pen.rotate(Math.sin(t * 3.6) * 0.16 * side)
    pen.scale(beat % 4 < 2 ? 1 : -1, 1)
    pen.drawImage(friendSprite(who, 120), -11, -27.5, 22, 27.5)
    pen.restore()
  })
  pen.save()
  pen.translate(100, 33 - Math.abs(Math.sin(t * 7.2)) * 3)
  pen.rotate(Math.sin(t * 3.6) * 0.2)
  pen.scale(0.34, 0.34)
  pen.translate(-50, -50)
  drawHead(pen, { mood: 'glad' }, { level: 3, sly: 0 })
  pen.restore()
  // The ball, with a light in every one of its little mirrors now and then.
  oval(pen, '#8b8798', 100, 6, 5, 5)
  for (let spot = 0; spot < 26; spot++) {
    const turn = rough(spot) * 6.28 + t
    if (Math.cos(turn) < 0) continue
    const up = (rough(spot * 3) - 0.5) * 8.6
    pen.fillStyle = rough(spot * 5 + beat) > 0.6 ? '#fff' : '#c9c4da'
    pen.fillRect(100 + Math.sin(turn) * Math.sqrt(25 - up * up) - 0.5, 6 + up - 0.5, 1, 1)
  }
}

// ————————————————————————————————————————————————— the arcade

/** What's on the front machine, for anybody who wants a go. */
export type Go = {
  lids: { x: number; y: number; dud: boolean }[]
  next: number
  score: number
  best: number
}
export const newGo = (): Go => ({ lids: [], next: 0, score: 0, best: 0 })

const raccoonFace = (pen: Pen, x: number, y: number, r: number) => {
  for (const side of [-1, 1])
    area(pen, '#574d58', [
      x + side * r * 0.3,
      y - r * 0.7,
      x + side * r,
      y - r * 1.4,
      x + side * r,
      y - r * 0.2,
    ])
  oval(pen, '#a39a9c', x, y, r * 1.1, r * 0.9)
  oval(pen, '#3d3540', x - r * 0.46, y, r * 0.5, r * 0.34, 0.3)
  oval(pen, '#3d3540', x + r * 0.46, y, r * 0.5, r * 0.34, -0.3)
  oval(pen, '#fff', x - r * 0.4, y, r * 0.15, r * 0.17)
  oval(pen, '#fff', x + r * 0.4, y, r * 0.15, r * 0.17)
  oval(pen, '#f1ece2', x, y + r * 0.46, r * 0.4, r * 0.28)
  oval(pen, '#241b26', x, y + r * 0.34, r * 0.15, r * 0.11)
}

/** Four sorts of game, playing themselves to get somebody's attention. The space is 40 by 30. */
const attract = (pen: Pen, index: number, t: number) => {
  const { hue } = arcade(index)
  const [dark, main, light] = [
    `hsl(${hue} 70% 12%)`,
    `hsl(${hue} 80% 55%)`,
    `hsl(${(hue + 60) % 360} 90% 70%)`,
  ]
  const s = t + index * 3
  pen.fillStyle = dark
  pen.fillRect(0, 0, 40, 30)
  if (index % 4 === 0) {
    for (let bar = 0; bar < 5; bar++) {
      pen.fillStyle = main
      pen.fillRect(40 - ((s * 9 + bar * 12) % 60), 22, 7, 8)
    }
    raccoonFace(pen, 10, 18 - Math.abs(Math.sin(s * 3)) * 9, 3.6)
  } else if (index % 4 === 1) {
    for (let at = 0; at < 24; at++) {
      if (rough(at + Math.floor(s / 4) * 24) < (s % 4) / 4) continue
      pen.fillStyle = at % 2 ? main : light
      pen.fillRect((at % 8) * 5 + 0.4, 3 + Math.floor(at / 8) * 3.2, 4.2, 2.4)
    }
    pen.fillStyle = '#fff'
    const x = 20 + Math.sin(s * 1.9) * 17
    pen.fillRect(x, 16 + Math.cos(s * 2.7) * 8, 1.7, 1.7)
    pen.fillRect(x - 3, 27, 8, 1.6)
  } else if (index % 4 === 2) {
    for (let at = 0; at < 9; at++) {
      const depth = ((s * 0.6 + at / 9) % 1) ** 2
      pen.fillStyle = at % 2 ? main : light
      pen.fillRect(20 - depth * 26, 12 + depth * 18, depth * 52, 0.4 + depth * 1.4)
    }
    pen.fillStyle = light
    pen.fillRect(0, 11.4, 40, 0.8)
    raccoonFace(pen, 20 + Math.sin(s * 1.4) * 9, 23, 3.4)
  } else {
    for (let at = 0; at < 14; at++)
      oval(pen, main, 3 + ((at * 5 - s * 4 + 400) % 40), 15 + Math.sin(at) * 9, 0.8, 0.8)
    raccoonFace(pen, 14, 15 + Math.sin(s * 2) * 6, 3.4)
  }
}

/** One machine, 20 wide and 40 tall, standing on nought. */
const machine = (pen: Pen, index: number, t: number, neon: boolean, screen?: () => void) => {
  const { hue, title } = arcade(index)
  const side = `hsl(${hue} 46% 26%)`
  const front = `hsl(${hue} 56% 40%)`
  area(pen, side, [-10, 0, -10, -38, -7, -42, 7, -42, 10, -38, 10, 0])
  area(pen, front, [-9, 0, -9, -15, 9, -15, 9, 0])
  pen.fillStyle = '#17141c'
  pen.fillRect(-8.4, -34, 16.8, 16)
  pen.save()
  pen.translate(-7.6, -33)
  pen.scale(15.2 / 40, 14 / 30)
  pen.beginPath()
  pen.rect(0, 0, 40, 30)
  pen.clip()
  if (screen) screen()
  else attract(pen, index, t)
  pen.restore()
  // The panel, with a stick and two buttons.
  area(pen, '#2a2530', [-9, -15, -10, -12, 10, -12, 9, -15])
  oval(pen, '#e2383f', -5, -15.4, 0.9, 0.9)
  oval(pen, '#ffd34d', 3, -13.6, 0.9, 0.5)
  oval(pen, '#4dc3ff', 5.6, -13.6, 0.9, 0.5)
  pen.fillStyle = `hsl(${(hue + 46) % 360} 90% ${neon ? 72 : 60}%)`
  pen.fillRect(-8.6, -40.6, 17.2, 5)
  pen.fillStyle = `hsl(${hue} 60% 14%)`
  pen.font = '800 26px Archivo, sans-serif'
  pen.textAlign = 'center'
  pen.save()
  pen.translate(0, -37)
  const wide = Math.min(0.1, 16 / pen.measureText(title).width)
  pen.scale(wide, wide)
  pen.fillText(title, 0, 0)
  pen.restore()
  pen.fillStyle = '#0e0c12'
  pen.fillRect(-3, -9, 2.4, 3)
  pen.fillRect(0.6, -9, 2.4, 3)
}

/** The room's 200 wide and 100 tall. Whoever's newest is at the front, with nobody on it. */
export const drawArcade = (
  pen: Pen,
  go: Go,
  how: { now: number; count: number; neon: boolean; scores: boolean; at: number | null }
) => {
  const { now, count, neon, scores, at } = how
  const t = now / 1000
  pen.fillStyle = neon ? '#160d26' : '#2a2433'
  pen.fillRect(0, 0, 200, 100)
  // The carpet's the best thing about it.
  const floor = pen.createLinearGradient(0, 40, 0, 100)
  floor.addColorStop(0, neon ? '#1d1036' : '#2f2a45')
  floor.addColorStop(1, neon ? '#4b1f73' : '#4b3a63')
  pen.fillStyle = floor
  pen.fillRect(0, 42, 200, 58)
  for (let spot = 0; spot < 90; spot++) {
    const depth = rough(spot * 3) ** 1.4
    const y = 44 + depth * 56
    const x = 100 + (rough(spot * 7) - 0.5) * (220 + depth * 160)
    pen.fillStyle = ['#ff5ea8', '#ffd34d', '#4dc3ff', '#7be495'][spot % 4]
    pen.globalAlpha = 0.18 + depth * 0.4
    pen.fillRect(x, y, 1 + depth * 4, 0.4 + depth * 1.1)
  }
  pen.globalAlpha = 1
  const rows = [
    { y: 48, size: 0.52, gap: 12, most: 15 },
    { y: 60, size: 0.8, gap: 20, most: 9 },
    { y: 76, size: 1.16, gap: 31, most: 6 },
  ]
  let next = count - 1
  const placed: { x: number; y: number; size: number; index: number }[] = []
  for (const { y, size, gap, most } of [...rows].reverse()) {
    const many = Math.min(most, Math.max(0, next))
    for (let spot = 0; spot < many; spot++) {
      // They leave the middle for the one that's being played.
      const out = Math.floor(spot / 2) + 1
      const x =
        100 + (spot % 2 ? 1 : -1) * (out * gap - (size < 1 ? gap / 2 : 0) + (size > 1 ? 2 : 0))
      next -= 1
      placed.push({ x, y, size, index: next })
    }
  }
  for (const { x, y, size, index } of placed.reverse()) {
    pen.save()
    pen.translate(x, y)
    pen.scale(size, size)
    oval(pen, 'rgb(0 0 0 / .4)', 0, 0, 12, 2)
    machine(pen, index, t, neon)
    pen.restore()
    if (size < 1) {
      pen.fillStyle = `rgb(22 13 38 / ${(1 - size) * 0.7})`
      pen.fillRect(x - 11 * size, y - 43 * size, 22 * size, 44 * size)
    }
  }
  if (neon) {
    const shade = pen.createRadialGradient(100, 60, 8, 100, 60, 110)
    shade.addColorStop(0, `rgb(255 90 180 / ${0.2 + Math.sin(t * 2) * 0.04})`)
    shade.addColorStop(1, 'rgb(40 20 120 / 0)')
    pen.fillStyle = shade
    pen.fillRect(0, 0, 200, 100)
    pen.strokeStyle = '#ff7cc4'
    pen.shadowColor = '#ff3fa4'
    pen.shadowBlur = 14
    pen.lineWidth = 1
    pen.beginPath()
    pen.moveTo(4, 5)
    pen.lineTo(196, 5)
    pen.stroke()
    pen.shadowBlur = 0
  }
  if (scores) {
    // Third hasn't been back since.
    const board = [
      ['RUM', 9999],
      ['RUM', 9998],
      ['---', 9997],
      ['RUM', 9996],
      ['YOU', go.best],
    ] as const
    pen.fillStyle = '#0c0a12'
    pen.fillRect(6, 9, 44, 31)
    pen.strokeStyle = neon ? '#5ce1ff' : '#6b6478'
    pen.lineWidth = 0.7
    pen.strokeRect(6, 9, 44, 31)
    pen.font = '700 4.2px ui-monospace, Menlo, monospace'
    board.forEach(([name, score], row) => {
      pen.fillStyle = name === 'YOU' ? '#ffd34d' : neon ? '#7be4ff' : '#cfc9dc'
      pen.textAlign = 'left'
      pen.fillText(`${row + 1} ${name}`, 9, 15.6 + row * 5.4)
      pen.textAlign = 'right'
      pen.fillText(String(score), 47, 15.6 + row * 5.4)
    })
  }
  pen.save()
  pen.translate(100, 98)
  pen.scale(1.85, 1.85)
  oval(pen, 'rgb(0 0 0 / .5)', 0, 0, 13, 2)
  machine(pen, count - 1, t, neon, () => {
    pen.fillStyle = '#0d1b2a'
    pen.fillRect(0, 0, 40, 30)
    pen.fillStyle = '#1b3a4b'
    for (let star = 0; star < 12; star++)
      pen.fillRect(rough(star) * 40, rough(star * 3) * 26, 0.6, 0.6)
    for (const { x, y, dud } of go.lids) {
      oval(pen, dud ? '#7a2f2f' : '#c9d3da', x, y, 2.2, 0.9)
      oval(pen, dud ? '#a34a3f' : '#eef3f6', x, y - 0.4, 0.7, 0.5)
    }
    raccoonFace(pen, at === null ? 20 + Math.sin(t) * 12 : at, 26, 3.2)
    pen.fillStyle = '#ffd34d'
    pen.font = '700 4px ui-monospace, Menlo, monospace'
    pen.textAlign = 'left'
    pen.fillText(at === null ? 'MOVE HERE TO PLAY' : `LIDS ${go.score}`, 1, 4.4)
  })
  pen.restore()
}

/** Moves the lids along, and says how many of them were caught. */
export const playGo = (go: Go, dt: number, at: number | null, extra = false) => {
  go.next -= dt
  if (go.next <= 0) {
    go.next = extra ? 0.26 : 0.55
    go.lids.push({ x: 3 + Math.random() * 34, y: -1, dud: Math.random() < 0.18 })
  }
  let caught = 0
  go.lids = go.lids.filter((lid) => {
    lid.y += dt * 15
    if (at !== null && lid.y > 22 && lid.y < 27 && Math.abs(lid.x - at) < 4.2) {
      if (lid.dud) go.score = 0
      else {
        go.score += 1
        go.best = Math.max(go.best, go.score)
        caught += 1
      }
      return false
    }
    return lid.y < 32
  })
  return caught
}

// ————————————————————————————————————————————————— the cameras

/** What's worth looking at in each. */
const MIDDLES = [
  [30, 14],
  [30, 21],
  [32, 28],
  [32, 28],
  [33, 16],
  [45, 14],
]
export const FEEDS = ['Bin 4', 'The gate', 'Duck pond', 'Dock Street', 'The bench', 'Back door']

/** What one of them can see. The space is 64 by 40, and everything's a bit green. */
export const drawFeed = (
  pen: Pen,
  index: number,
  now: number,
  { ducks, zoom, faces }: { ducks: number; zoom: boolean; faces: boolean }
) => {
  const t = now / 1000 + index * 5.3
  const kind = index % FEEDS.length
  pen.setTransform(pen.canvas.width / 64, 0, 0, pen.canvas.height / 40, 0, 0)
  const [mx, my] = MIDDLES[kind]
  if (zoom) {
    // In for a good look, and out again.
    const near = 1 + Math.max(0, Math.sin(t * 0.45)) * 1.1
    pen.translate(32, 20)
    pen.scale(near, near)
    pen.translate(-32 - (mx - 32) * (1 - 1 / near) * 1.6, -20 - (my - 20) * (1 - 1 / near) * 1.6)
  }
  pen.fillStyle = '#0b1f16'
  pen.fillRect(0, 0, 64, 40)
  pen.fillStyle = '#143326'
  pen.fillRect(0, 24, 64, 16)
  const [ink, pale, lit] = ['#2f6a4c', '#58a67a', '#b4ffd2']
  if (kind === 0 || kind === 5) {
    pen.fillStyle = ink
    pen.fillRect(kind ? 38 : 24, 14, 13, 18)
    pen.fillStyle = pale
    const lid = Math.max(0, Math.sin(t * 0.9)) * 5
    pen.fillRect(kind ? 37 : 23, 12 - lid, 15, 2.4)
    // Somebody's in there.
    if (lid > 2.4) for (const x of [28, 33]) oval(pen, lit, x + (kind ? 14 : 0), 12.6, 0.9, 0.9)
  } else if (kind === 1) {
    pen.strokeStyle = pale
    pen.lineWidth = 1.2
    const swing = Math.sin(t * 0.7) * 5
    for (let bar = 0; bar < 6; bar++) {
      pen.beginPath()
      pen.moveTo(20 + bar * (4 + swing * 0.12), 12)
      pen.lineTo(20 + bar * (4 + swing * 0.12), 31)
      pen.stroke()
    }
  } else if (kind === 2) {
    oval(pen, ink, 32, 29, 26, 7)
    for (let duck = 0; duck < Math.min(7, ducks); duck++) {
      const x = 32 + Math.sin(t * 0.3 + duck * 2) * 20
      oval(pen, pale, x, 28 + Math.cos(t * 0.2 + duck) * 4, 2.2, 1.2)
      oval(pen, lit, x + 1.8, 26.6 + Math.cos(t * 0.2 + duck) * 4, 0.8, 0.8)
    }
  } else if (kind === 3) {
    pen.fillStyle = ink
    for (let block = 0; block < 6; block++)
      pen.fillRect(block * 12 - 2, 8 + rough(block) * 7, 10, 18)
    const x = ((t * 11) % 90) - 12
    pen.fillStyle = pale
    pen.fillRect(x, 28, 11, 4)
    pen.fillRect(x + 2, 25.5, 6, 3)
    oval(pen, lit, x + 11, 30, 1.1, 0.8)
  } else {
    pen.fillStyle = pale
    pen.fillRect(18, 25, 28, 2)
    pen.fillRect(18, 19, 28, 1.6)
    pen.fillRect(21, 26, 1.6, 8)
    pen.fillRect(42, 26, 1.6, 8)
    // They know.
    if (Math.sin(t * 0.25) > 0) {
      oval(pen, ink, 33, 21, 3.6, 5)
      oval(pen, pale, 33, 14.6, 2.6, 2.8)
      if (Math.sin(t * 0.25) > 0.9) for (const eye of [32, 34]) oval(pen, lit, eye, 14.4, 0.5, 0.5)
    }
  }
  if (!faces) return
  // It isn't always a face. It's always sure, though.
  const x = mx + Math.sin(t * 0.8) * 1.4
  pen.strokeStyle = '#ffcf4a'
  pen.lineWidth = 0.6
  pen.strokeRect(x - 5.5, my - 5.5, 11, 11)
  pen.fillStyle = '#ffcf4a'
  pen.font = '700 3.4px ui-monospace, Menlo, monospace'
  pen.textAlign = 'left'
  pen.fillText(`${30 + Math.floor(rough(index + Math.floor(t / 3)) * 69)}%`, x - 5.5, my - 6.6)
}

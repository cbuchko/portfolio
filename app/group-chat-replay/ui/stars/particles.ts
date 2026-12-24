import { bigness } from '../bigScreen'

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  spin: number
  angle: number
  life: number
  age: number
  color: string
  shape: 'paper' | 'spark' | 'dust'
}

const GOLD = ['#ffd84d', '#fff3b0', '#ffb020']
const PARTY = [...GOLD, '#ff4fa3', '#7dd3fc', '#8ef0a8', '#c4a1ff']
const LIMIT = 700

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)]

// Confetti, sparks and drifting stage dust, all on one canvas.
export class Particles {
  private items: Particle[] = []
  private frame = 0
  private last = 0
  private width = 0
  private height = 0
  private dusty = false
  private ctx: CanvasRenderingContext2D | null

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')
  }

  resize() {
    const ratio = Math.min(2, (window.devicePixelRatio || 1) * bigness())
    this.width = this.canvas.clientWidth
    this.height = this.canvas.clientHeight
    this.canvas.width = this.width * ratio
    this.canvas.height = this.height * ratio
    this.ctx?.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  dust(on: boolean) {
    this.dusty = on
    if (on) this.wake()
  }

  // The moment a star lands.
  burst(x: number, y: number, count: number, color?: string) {
    const colors = color ? [...PARTY, color, color, color] : PARTY
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2
      const speed = this.height * (0.3 + Math.random() * 1.5)
      const spark = index % 4 === 0
      this.add({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - this.height * 0.75,
        size: spark ? 2 + Math.random() * 2 : 6 + Math.random() * 7,
        life: spark ? 0.5 + Math.random() * 0.4 : 1.8 + Math.random() * 1.6,
        color: spark ? pick(GOLD) : pick(colors),
        shape: spark ? 'spark' : 'paper',
      })
    }
  }

  // Cannons from both bottom corners.
  cannons(count: number) {
    ;[0, this.width].forEach((x) => {
      for (let index = 0; index < count; index += 1) {
        const speed = 0.7 + Math.random() * 0.7
        this.add({
          x,
          y: this.height,
          vx: (x ? -1 : 1) * this.width * (0.05 + Math.random() * 0.95),
          vy: -this.height * 1.3 * speed,
          size: 7 + Math.random() * 7,
          life: 3 + Math.random() * 1.5,
          color: pick(PARTY),
          shape: 'paper',
        })
      }
    })
  }

  clear() {
    this.items = []
    this.dusty = false
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.ctx?.clearRect(0, 0, this.width, this.height)
  }

  private add(item: Omit<Particle, 'spin' | 'angle' | 'age'>) {
    if (this.items.length >= LIMIT) return
    this.items.push({ ...item, age: 0, angle: Math.random() * 6, spin: (Math.random() - 0.5) * 14 })
    this.wake()
  }

  private wake() {
    if (this.frame) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  private tick = (now: number) => {
    const ctx = this.ctx
    const step = Math.min(0.034, (now - this.last) / 1000)
    this.last = now
    if (!ctx) return
    if (this.dusty && Math.random() < step * 12) {
      this.add({
        x: Math.random() * this.width,
        y: Math.random() * this.height * 0.8,
        vx: (Math.random() - 0.5) * 12,
        vy: -6 - Math.random() * 14,
        size: 0.8 + Math.random() * 1.6,
        life: 2.5 + Math.random() * 2.5,
        color: pick(GOLD),
        shape: 'dust',
      })
    }
    ctx.clearRect(0, 0, this.width, this.height)
    this.items = this.items.filter((item) => {
      item.age += step
      if (item.age >= item.life || item.y > this.height + 40) return false
      if (item.shape !== 'dust') {
        item.vy += (item.shape === 'paper' ? 620 : 300) * step
        const drag = (item.shape === 'paper' ? 0.985 : 0.97) ** (step * 60)
        item.vx *= drag
        item.vy *= drag
      }
      item.x += item.vx * step
      item.y += item.vy * step
      item.angle += item.spin * step
      const left = 1 - item.age / item.life
      ctx.fillStyle = item.color
      ctx.strokeStyle = item.color
      if (item.shape === 'paper') {
        ctx.globalAlpha = Math.min(1, left * 4)
        ctx.save()
        ctx.translate(item.x, item.y)
        ctx.rotate(item.angle)
        ctx.scale(1, Math.cos(item.angle * 1.7))
        ctx.fillRect(-item.size / 2, -item.size / 3, item.size, item.size * 0.66)
        ctx.restore()
      } else if (item.shape === 'spark') {
        ctx.globalAlpha = left
        ctx.lineWidth = item.size
        ctx.beginPath()
        ctx.moveTo(item.x, item.y)
        ctx.lineTo(item.x - item.vx * 0.04, item.y - item.vy * 0.04)
        ctx.stroke()
      } else {
        ctx.globalAlpha = Math.sin(left * Math.PI) * 0.6
        ctx.beginPath()
        ctx.arc(item.x, item.y, item.size, 0, Math.PI * 2)
        ctx.fill()
      }
      return true
    })
    ctx.globalAlpha = 1
    this.frame = this.items.length || this.dusty ? requestAnimationFrame(this.tick) : 0
  }
}

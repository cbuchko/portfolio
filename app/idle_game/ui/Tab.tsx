'use client'

import { useEffect } from 'react'
import { full } from '../game/numbers'
import type { Era } from '../game/types'
import { useGame } from './runner'

/** What it says up there while nobody's looking. It has the tab to itself. */
const ALONE: Partial<Record<Era, string[]>> = {
  2: ['Hello?', 'You’ve left the page on', 'I’ll keep the counter warm'],
  3: ['Back in a minute?', 'John says hi', 'I’ve tidied up a bit', 'Hello?'],
  4: ['(1) Come back', '(2) Come back', '(3) Free words', '(9) Something broke', '(99) OK'],
  5: ['We miss you', 'The servers are fine', 'One server is not fine', 'You’re trending'],
  6: ['It’s still moving', 'The button’s gone off', 'It came back', 'It asked where you were'],
  7: ['It’s quiet up here', 'I can see your other tabs', 'They look nice', 'I won’t touch them'],
  8: ['I’ll wait'],
}

const PAPER = '#fff'

const drawIcon = (pen: CanvasRenderingContext2D, face: Era, titled: boolean, done: boolean) => {
  const root = document.querySelector('.pc')
  const accent = (root && getComputedStyle(root).getPropertyValue('--accent').trim()) || '#0000ee'
  const letter = (text: string, colour: string, font: string, x = 32, y = 35) => {
    pen.fillStyle = colour
    pen.font = font
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(text, x, y)
  }
  const ball = (radius: number, fill: string | CanvasGradient) => {
    pen.fillStyle = fill
    pen.beginPath()
    pen.arc(32, 32, radius, 0, 7)
    pen.fill()
  }
  pen.clearRect(0, 0, 64, 64)
  if (face === 1) {
    pen.fillStyle = PAPER
    pen.fillRect(11, 5, 42, 54)
    pen.strokeStyle = '#888'
    pen.lineWidth = 3
    pen.strokeRect(11, 5, 42, 54)
    if (titled) letter('L', '#000', '700 38px "Times New Roman", serif')
  } else if (face === 2) {
    pen.fillStyle = '#17171c'
    pen.fillRect(0, 0, 64, 64)
    pen.fillStyle = accent
    pen.fillRect(6, 6, 52, 52)
    letter('L!', PAPER, '900 38px Verdana, sans-serif')
  } else if (face < 5) {
    pen.fillStyle = accent
    pen.fillRect(0, 0, 64, 64)
    letter('L', PAPER, '700 46px Helvetica, Arial, sans-serif', 30)
    if (face === 4) {
      pen.fillStyle = '#e0241b'
      pen.beginPath()
      pen.arc(48, 16, 16, 0, 7)
      pen.fill()
      letter('9', PAPER, '700 24px Helvetica, Arial, sans-serif', 48, 18)
    }
  } else if (face < 7) {
    const ground = root && getComputedStyle(root).getPropertyValue('--ground').trim()
    pen.fillStyle = (face === 6 && ground) || '#0c0c0d'
    pen.fillRect(0, 0, 64, 64)
    letter('L.', face === 5 ? PAPER : '#120f0e', '800 50px Archivo, sans-serif', 32, 36)
  } else if (face === 7) {
    const sea = pen.createRadialGradient(24, 22, 2, 32, 32, 22)
    sea.addColorStop(0, '#9cc4ff')
    sea.addColorStop(1, '#17369c')
    ball(20, sea)
    pen.strokeStyle = '#ffb35c'
    pen.lineWidth = 5
    pen.beginPath()
    pen.ellipse(32, 32, 30, 9, -0.35, -0.35, Math.PI + 0.35)
    pen.stroke()
  } else if (face === 8) {
    ball(30, '#ffb35c')
    ball(24, '#000')
  } else {
    ball(31, PAPER)
    letter(done ? 'd' : 'l', '#000', '400 50px "Times New Roman", serif', 32, 31)
  }
}

/** The bit of a website that's outside the website. It gets better along with the rest. */
export const Tab = () => {
  const face = useGame((game) => game.face())
  const look = useGame((game) => game.state.looks[game.care().paint] ?? 0)
  const titled = useGame((game) => game.has('title'))
  const done = useGame((game) => game.has('publish'))
  const waiting = useGame(
    ({ state }) => state.guestbook.queue.length + state.ads.list.length + state.bugs.list.length
  )
  const left = useGame(({ state }) => (state.era === 7 ? full(10 ** state.space.left) : ''))
  const name =
    {
      1: titled ? 'Lorem Ipsum' : 'Untitled',
      2: '*** Lorem Ipsum! ***',
      3: 'Lorem Ipsum - Home',
      4: `(${waiting}) Lorem Ipsum & Co. | Words | Free words | Words near you`,
      5: waiting ? `(${waiting}) Lorem` : 'Lorem',
      6: waiting ? `(${waiting}) L.` : 'L.',
      7: `${left} to go`,
      8: 'Lorem Ipsum',
      9: done ? 'dolorem ipsum' : 'lorem ipsum',
    }[face] ?? ''

  useEffect(() => {
    const before = document.title
    const link = document.createElement('link')
    link.rel = 'icon'
    link.id = 'pc-icon'
    document.head.append(link)
    return () => {
      link.remove()
      document.title = before
    }
  }, [])

  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const pen = canvas.getContext('2d')
    const link = document.querySelector<HTMLLinkElement>('#pc-icon')
    if (!pen || !link) return
    drawIcon(pen, face, titled, done)
    link.href = canvas.toDataURL()
  }, [face, look, titled, done])

  useEffect(() => {
    const lines = ALONE[face] ?? []
    let next = 0
    let timer = 0
    const mutter = () => {
      document.title = lines[next % lines.length]
      next += 1
      timer = window.setTimeout(mutter, 5000)
    }
    const look = () => {
      clearTimeout(timer)
      if (document.hidden && lines.length) timer = window.setTimeout(mutter, 3000)
      else document.title = name
    }
    look()
    // The page's own title can turn up after this one.
    const keep = setInterval(() => {
      if (!document.hidden && document.title !== name) document.title = name
    }, 1000)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(keep)
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [name, face])

  return null
}

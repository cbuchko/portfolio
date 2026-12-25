'use client'

import { useEffect } from 'react'
import { full } from '../game/numbers'
import type { Era } from '../game/types'
import { useGame } from './runner'

/** What it says up there while nobody's looking. It has the tab to itself. */
const ALONE: Partial<Record<Era, string[]>> = {
  2: ['Hello?', 'You’ve left the page on', 'I’ll keep counting'],
  3: ['Back in a minute?', 'Still counting', 'I’ve tidied up a bit', 'Hello?'],
  4: [
    '(1) Come back',
    '(2) Come back',
    '(3) The phone’s ringing',
    '(9) Something broke',
    '(99) OK',
  ],
  5: ['We miss you', 'The team’s still up there', 'You’re trending', 'I’ve saved your place'],
  6: ['It’s still moving', 'The button’s gone off', 'It came back', 'It asked after you'],
  7: ['It’s quiet up here', 'So many stars', 'I’ve counted them', 'And back again'],
  8: ['I’ll wait'],
}

const PAPER = '#fff'

const drawIcon = (pen: CanvasRenderingContext2D, face: Era, titled: boolean) => {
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
  /** The counter, with as much of it as anybody would notice at this size. */
  const counter = (skin: string, ink: string, wide = 5) => {
    pen.fillStyle = skin
    pen.strokeStyle = ink
    pen.lineWidth = 3
    pen.beginPath()
    pen.roundRect(18, 3, 28, 13, 5)
    pen.roundRect(4, 15, 56, 46, 20)
    pen.fill()
    if (skin === PAPER) pen.stroke()
    pen.strokeStyle = ink
    pen.lineWidth = wide
    pen.lineCap = 'round'
    pen.beginPath()
    pen.arc(32, 38, 10, 0.4, Math.PI - 0.4)
    pen.stroke()
    pen.fillStyle = ink
    for (const x of [20, 44]) {
      pen.beginPath()
      pen.arc(x, 33, wide * 0.9, 0, 7)
      pen.fill()
    }
  }
  pen.clearRect(0, 0, 64, 64)
  if (face === 1 && !titled) {
    pen.fillStyle = PAPER
    pen.fillRect(11, 5, 42, 54)
    pen.strokeStyle = '#888'
    pen.lineWidth = 3
    pen.strokeRect(11, 5, 42, 54)
  } else if (face === 1 || face === 9) counter(PAPER, '#111')
  else if (face < 5) {
    counter(accent, PAPER)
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
    letter('+1', face === 5 ? PAPER : '#120f0e', '800 42px Archivo, sans-serif', 31, 34)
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
  } else {
    ball(30, '#ffb35c')
    ball(24, '#000')
  }
}

/** The bit of a website that's outside the website. It gets better along with the rest. */
export const Tab = () => {
  const face = useGame((game) => game.face())
  const look = useGame((game) => game.state.looks[game.care().paint] ?? 0)
  const titled = useGame((game) => game.has('title'))
  const mine = useGame(({ state }) => state.name)
  const waiting = useGame(
    ({ state }) => state.chat.list.length + state.ads.list.length + state.bugs.list.length
  )
  const left = useGame(({ state }) => (state.era === 7 ? full(10 ** state.space.left) : ''))
  const name =
    {
      1: titled ? 'Visitor Counter' : 'Untitled',
      2: 'VISITOR COUNTER!!!',
      3: 'Visitor Counter - Home',
      4: `(${waiting}) Visitor Counter & Friends | Eggs | Mugs`,
      5: waiting ? `(${waiting}) Counter` : 'Counter',
      6: waiting ? `(${waiting}) +1` : '+1',
      7: `${left} to go`,
      8: 'Visitor Counter',
      9: mine,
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
    drawIcon(pen, face, titled)
    link.href = canvas.toDataURL()
  }, [face, look, titled])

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

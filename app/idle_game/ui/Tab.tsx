'use client'

import { useEffect } from 'react'
import { full } from '../game/numbers'
import type { Era } from '../game/types'
import { drawPortrait } from '../fx/photos'
import { useGame } from './runner'

/** What it says up there while nobody's looking. It has the tab to itself. */
const ALONE: Partial<Record<Era, string[]>> = {
  1: ['Are you coming back?'],
  2: ['Hello?', 'You’ve left the page on', 'I’ll mind the button'],
  3: ['Back in a minute?', 'I found a spoon', 'I’ve tidied up a bit', 'Hello?'],
  4: [
    '(1) Come back',
    '(2) Come back',
    '(3) The phone’s ringing',
    '(9) Something broke',
    '(99) OK',
  ],
  5: ['We miss you', 'The cousins are still up there', 'You’re trending', 'I’ve saved your place'],
  6: ['It’s still moving', 'The button’s gone off', 'It came back', 'It asked after you'],
  7: ['It’s quiet up here', 'So many lights', 'Where did you go?'],
  8: ['What’s on the other tab?', 'Is it any good?', 'Can I have it?'],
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
  /** The raccoon, with a bit of paint behind it. */
  const raccoon = (ground: string, sly = 0) => {
    pen.fillStyle = ground
    pen.beginPath()
    pen.roundRect(0, 0, 64, 64, 14)
    pen.fill()
    pen.save()
    pen.scale(0.64, 0.64)
    pen.translate(0, 4)
    drawPortrait(pen, {}, { level: 2, sly }, true)
    pen.restore()
  }
  pen.clearRect(0, 0, 64, 64)
  if (face === 9 || (face === 1 && !titled)) {
    pen.fillStyle = PAPER
    pen.fillRect(11, 5, 42, 54)
    pen.strokeStyle = '#888'
    pen.lineWidth = 3
    pen.strokeRect(11, 5, 42, 54)
  } else if (face === 1) raccoon('transparent')
  else if (face < 5) {
    raccoon(accent)
    if (face === 4) {
      pen.fillStyle = '#e0241b'
      pen.beginPath()
      pen.arc(48, 16, 16, 0, 7)
      pen.fill()
      letter('9', PAPER, '700 24px Helvetica, Arial, sans-serif', 48, 18)
    }
  } else if (face < 7) {
    const ground = root && getComputedStyle(root).getPropertyValue('--ground').trim()
    raccoon((face === 6 && ground) || '#0c0c0d', face === 6 ? 0.65 : 0.3)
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
    ball(32, '#000')
    for (const x of [21, 43]) {
      pen.fillStyle = '#ffe27a'
      pen.beginPath()
      pen.ellipse(x, 32, 7, 5, 0, 0, 7)
      pen.fill()
    }
  }
}

/** The bit of a website that's outside the website. It gets better along with the rest. */
export const Tab = () => {
  // At the very end it's an empty page, whatever used to be on it.
  const face = useGame((game) => (game.state.era === 9 && game.visiting < 0 ? 9 : game.face()))
  const look = useGame((game) => game.state.looks[game.care().paint] ?? 0)
  const titled = useGame((game) => game.has('title'))
  const waiting = useGame(
    ({ state }) => state.chat.list.length + state.ads.list.length + state.bugs.list.length
  )
  const left = useGame(({ state }) => (state.era === 7 ? full(10 ** state.space.left) : ''))
  const name =
    {
      1: titled ? 'Rummage’s Page' : 'Untitled',
      2: 'RUMMAGE’S PAGE!!!',
      3: 'Rummage’s Page - Home',
      4: `(${waiting}) Rummage & Co. | Eggs | Mugs`,
      5: waiting ? `(${waiting}) Rummage` : 'Rummage',
      6: waiting ? `(${waiting}) Mine` : 'Mine',
      7: `${left} to go`,
      8: 'Mine',
      9: 'Untitled',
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

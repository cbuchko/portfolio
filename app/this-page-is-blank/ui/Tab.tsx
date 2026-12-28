'use client'

import { useEffect } from 'react'
import { drawPortrait } from '../fx/photos'
import { useGame } from './runner'

/** What it says up there while nobody's looking. It has the tab to itself. */
const ALONE = {
  start: ['Are you coming back?', 'I’ll mind the button', 'I found a spoon'],
  site: ['Back in a minute?', 'I’ve tidied up a bit', 'Hello?', 'The phone’s ringing'],
  world: ['I can see your house', 'Attendance is compulsory', 'I noticed you left'],
  planet: ['What’s on the other tab?', 'Is it any good?', 'I’ll have that as well'],
  blank: [],
}

/** The bit of a website that's outside the website. It gets better along with the rest. */
export const Tab = () => {
  const mood = useGame(({ state }): keyof typeof ALONE => {
    if (state.stage === 'ending') return 'blank'
    if (state.stage === 'planet') return 'planet'
    if (state.stage === 'world') return 'world'
    return 'blog' in state.done ? 'site' : 'start'
  })
  const page = useGame((game) => game.care().page)
  const level = useGame((game) => game.care().me)
  const sly = useGame((game) => Math.round(game.greed() * 4) / 4)
  const name = useGame((game) => {
    const { state } = game
    if (mood === 'blank' || !game.has('title')) return 'Untitled'
    if (mood === 'planet') return 'Mine'
    if (game.has('president')) return 'President Rummage'
    const wants =
      state.bugs.list.length + Object.values(state.friends).filter(({ asleep }) => asleep).length
    const title = page === 1 ? 'RUMMAGE’S PAGE!!!' : page > 3 ? 'Rummage' : 'Rummage’s Page'
    return wants ? `(${wants}) ${title}` : title
  })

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
    const root = document.querySelector('.pc .site')
    if (!pen || !link) return
    if (mood === 'blank' || !level) {
      pen.fillStyle = '#fff'
      pen.fillRect(11, 5, 42, 54)
      pen.strokeStyle = '#888'
      pen.lineWidth = 3
      pen.strokeRect(11, 5, 42, 54)
    } else {
      const ground =
        root && getComputedStyle(root).getPropertyValue(page > 3 ? '--ground' : '--pop')
      pen.fillStyle = (page && ground?.trim()) || 'transparent'
      pen.beginPath()
      pen.roundRect(0, 0, 64, 64, 14)
      pen.fill()
      pen.scale(0.64, 0.64)
      pen.translate(0, 4)
      drawPortrait(pen, {}, { level: Math.max(2, level), sly }, true)
    }
    link.href = canvas.toDataURL()
  }, [mood, level, page, sly])

  useEffect(() => {
    const lines = ALONE[mood]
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
    const keep = new MutationObserver(() => {
      if (!document.hidden && document.title !== name) document.title = name
    })
    keep.observe(document.head, { childList: true, characterData: true, subtree: true })
    document.addEventListener('visibilitychange', look)
    return () => {
      keep.disconnect()
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [name, mood])

  return null
}

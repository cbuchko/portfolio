'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { short } from '../game/numbers'
import type { Stage } from '../fx/stage'
import { Effects } from './Effects'
import { Finish } from './Finished'
import { List } from './List'
import { Chats, PhoneCall } from './Jobs'
import { Bugs, Captcha, PopUps } from './Roamers'
import { Runner, RunnerContext, useGame, useRunner } from './runner'
import { Site } from './Site'
import { Space } from './Space'
import { Tab } from './Tab'

const nothing = () => () => {}

const Welcome = () => {
  const runner = useRunner()
  const amount = useGame(() => runner.welcome)
  if (amount < 1) return null
  const close = () =>
    runner.act(() => {
      runner.welcome = 0
    })
  return (
    <div className="welcome" role="status">
      <p>
        You came back! <b>{short(amount)}</b> people visited while you were out.
      </p>
      <button className="btn yes" onClick={close}>
        Were they smiling?
      </button>
    </div>
  )
}

/** Everything that was ever done to the site, on one slider. */
const Rewind = () => {
  const { act, game } = useRunner()
  const [moments] = useState(() => [0, ...game.moments().map((at) => at + 0.005)])
  const step = useGame((now) =>
    Math.max(
      0,
      moments.findLastIndex((at) => at <= now.visiting)
    )
  )
  const last = moments.length - 1
  const latest = useGame((now) => now.latest()?.title ?? 'Nothing yet')
  const go = (to: number) =>
    act((now) => {
      now.visiting = moments[Math.max(0, Math.min(last, to))]
    })
  return (
    <div className="rewind">
      <label>
        <b>{latest}</b>
        <input
          type="range"
          min={0}
          max={last}
          value={step}
          onChange={({ target }) => go(Number(target.value))}
          aria-label="How far along the site is"
        />
      </label>
      <button
        onClick={() =>
          act((now) => {
            now.visiting = -1
          })
        }
      >
        Back to the finished site
      </button>
    </div>
  )
}

const Game = () => {
  const runner = useRunner()
  const root = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Stage>(null)
  const face = useGame((game) => game.face())
  const era = useGame((game) => game.state.era)
  const visiting = useGame((game) => game.visiting >= 0)
  const viral = useGame(({ state }) => state.viral > 0)
  const care = useGame((game) => {
    const { paint, type, hero, button, boxes, strips } = game.care()
    return [paint, type, hero, button, boxes, strips].join('')
  })
  const [paint, type, hero, button, boxes, strips] = care
  const look = useGame((game) => game.state.looks[game.care().paint] ?? 0)
  const bend = useGame((game) => Math.round(game.bend() * 50) / 50)
  const features = useGame((game) => game.features())
  const hot = useGame((game) => game.state.frenzy > 0)
  const awake = useGame((game) => game.state.clicks > 10)

  useEffect(() => runner.start(), [runner])
  useEffect(() => {
    if (stageRef.current && root.current)
      stageRef.current.ink = getComputedStyle(root.current).getPropertyValue('--pop') || '#000'
  }, [face, care, look, features])

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const busy = (event.target as HTMLElement).closest?.('button, a, input, summary')
      if (event.key === ' ' && !busy) {
        event.preventDefault()
        if (!event.repeat || runner.game.has('hold')) runner.act((game) => game.refresh())
      } else if (event.key.length === 1 && event.key !== ' ' && !event.repeat)
        runner.act((game) => game.type(5))
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [runner])

  const over = era === 9 && !visiting
  return (
    <div
      ref={root}
      className="pc"
      data-era={face}
      data-paint={paint}
      data-type={type}
      data-hero={hero}
      data-button={button}
      data-boxes={boxes}
      data-strips={strips}
      data-bent={(face < 7 && bend > 0) || undefined}
      style={{ '--bend': bend } as CSSProperties}
      data-look={look}
      data-has={features}
      data-hot={hot || viral || undefined}
      data-awake={awake || undefined}
      data-over={era === 9 || undefined}
    >
      <main className="site">
        {over ? <Finish /> : face >= 7 ? <Space stageRef={stageRef} /> : <Site />}
      </main>
      {era < 9 && <List />}
      {era < 7 && (
        <>
          <Bugs />
          <PopUps />
          <PhoneCall />
          <Chats />
          <Captcha />
        </>
      )}
      {visiting && <Rewind />}
      <Welcome />
      <Tab />
      <Effects root={root} stageRef={stageRef} />
    </div>
  )
}

export const PortfolioClicker = () => {
  // The save is in the browser, so there is nothing to draw until there is a browser.
  const here = useSyncExternalStore(
    nothing,
    () => true,
    () => false
  )
  return here ? <Start /> : <div className="pc" data-era="1" />
}

const Start = () => {
  const [runner] = useState(() => new Runner())
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return
    // For trying things out from the console.
    Object.assign(window, { clicker: runner })
  }, [runner])
  return (
    <RunnerContext value={runner}>
      <Game />
    </RunnerContext>
  )
}

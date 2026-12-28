'use client'

import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import * as blogging from '../game/jobs/blog'
import * as bugs from '../game/jobs/bugs'
import { short } from '../game/numbers'
import type { GameState, Nerve } from '../game/types'
import type { Stage } from '../fx/stage'
import * as boss from '../game/jobs/boss'
import { Dock } from './Dock'
import { Changed, Effects } from './Effects'
import { Outside } from './Outside'
import { Panel } from './Panel'
import { PopUps } from './PopUps'
import * as late from './late'
import { Runner, RunnerContext, useGame, useRunner } from './runner'
import { Pinned, Site } from './Site'
import { Tab } from './Tab'
import { Visitors } from './Visitors'
import { UPGRADES } from '../game/upgrades'
import { Walkers } from './Walkers'
import { World } from './World'

const nothing = () => () => {}
const PICKS = UPGRADES.filter(({ picks }) => picks).map(({ id }) => id)
const BossView = late.end.part((all) => all.BossView)
const Cards = late.end.part((all) => all.Cards)
const Battle = late.end.part((all) => all.Battle)
const Rewind = late.end.part((all) => all.Rewind)
/** For trying things out. It isn't in what gets put on the internet. */
const Cheats = process.env.NODE_ENV === 'development' ? lazy(() => import('../dev/Cheats')) : null

const Welcome = () => {
  const runner = useRunner()
  const amount = useGame(() => runner.welcome)
  if (amount < 1) return null
  const close = () =>
    runner.act(() => {
      runner.welcome = 0
    })
  return (
    <div className="welcome slip" role="status">
      <p>
        You came back! <b>{short(amount)}</b> people visited while you were out.
      </p>
      <button className="btn go" onClick={close}>
        Hello again
      </button>
    </div>
  )
}

const Game = () => {
  const runner = useRunner()
  const root = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Stage>(null)
  const stage = useGame(({ state }) => state.stage)
  const theirs = useGame((game) => game.state.stage === 'planet' && boss.theirs(game))
  const care = useGame((game) => {
    const { page, type, button, me, motion } = game.care()
    return [page, type, button, me, motion].join('')
  })
  const [page, type, button, me, motion] = care
  const looks = useGame(({ state }) => `${state.looks[3] ?? 0}${state.looks[4] ?? 0}`)
  // Everything they were asked about, and what they said.
  const picks = useGame((game) => PICKS.map((id) => `${id}-${game.picked(id)}`).join(' '))
  // What he's put on it so far, before anybody told him about other people's eyes.
  const loud = useGame((game) =>
    ['headings', 'borders', 'dots'].filter((id) => game.shows(id)).join(' ')
  )
  const small = useGame((game) => game.far())
  const hot = useGame(({ state }) => state.frenzy > 0)
  const confetti = useGame((game) => game.shows('confetti'))
  // There's only a page until he asks for some help with it.
  const asked = useGame((game) => game.asked)

  useEffect(() => runner.start(), [runner])
  useEffect(() => {
    const look = () => {
      const site = root.current?.querySelector('.site')
      if (stageRef.current && site)
        stageRef.current.ink = getComputedStyle(site).getPropertyValue('--pop').trim() || '#000'
    }
    look()
    // The colours take a second to turn into the new ones.
    const timer = setTimeout(look, 1000)
    return () => clearTimeout(timer)
  }, [care, looks, stage])

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const busy = (event.target as HTMLElement).closest?.('button, a, input, summary')
      if (event.key === ' ' && !busy) {
        event.preventDefault()
        if (!event.repeat || runner.game.has('hold')) runner.act((game) => game.press())
      } else if (event.key.length === 1 && event.key !== ' ' && !event.repeat)
        runner.act((game) => {
          const { blog } = game.state
          const at = '123'.indexOf(event.key)
          // One, two and three pick things, unless there's a post in the middle of being written.
          // Once it's been picked, everything's typing. Before that, only the numbers do anything.
          if (at < 0 || !blog.out || (blog.topic !== null && !blog.choosing)) blogging.type(game, 5)
          else if (blog.choosing) blogging.choose(game, at as Nerve)
          else blogging.about(game, blog.ideas[at])
        })
    }
    // Anything that's broken can be fixed from wherever it's drawn.
    const mend = (event: MouseEvent) => {
      const bug = (event.target as HTMLElement).closest?.<HTMLElement>('[data-bug]')
      if (bug) runner.act((game) => bugs.fix(game, Number(bug.dataset.bug)))
    }
    window.addEventListener('keydown', press)
    window.addEventListener('click', mend)
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('click', mend)
    }
  }, [runner])

  const over = stage === 'ending'
  return (
    <>
      <Outside>
        <div
          ref={root}
          className="pc"
          data-stage={stage}
          data-page={page}
          data-type={type}
          data-button={button}
          data-me={me}
          data-motion={motion}
          data-loud={loud}
          data-picks={picks}
          data-look={looks[0]}
          data-dark={looks[1]}
          data-hot={hot || undefined}
          data-confetti={confetti || undefined}
        >
          <div
            className="view"
            data-small={small || stage === 'planet' || undefined}
            onPointerDown={({ button, target }) => {
              // From far enough back the whole view's a button. In the world there's more to it than that.
              if (
                runner.game.state.stage !== 'world' &&
                !button &&
                (target as HTMLElement).matches('.view[data-small] .land')
              )
                runner.act((game) => game.press())
            }}
          >
            <World>
              <Site />
              {!over && <Visitors />}
              {!over && <PopUps />}
            </World>
            {stage === 'planet' && <BossView />}
            {theirs && <Pinned small />}
            {over && <Rewind />}
            {!over && stage !== 'planet' && (
              <>
                <Walkers small={small} />
                <Pinned small={small} />
                <Cards />
                <Battle />
              </>
            )}
            <Dock small={small || stage === 'planet'} />
            <Welcome />
          </div>
          {asked && <Panel />}
          <Tab />
          <Changed root={root} />
        </div>
      </Outside>
      <Effects root={root} stageRef={stageRef} />
    </>
  )
}

export const ThisPageIsBlank = () => {
  // The save is in the browser, so there is nothing to draw until there is a browser.
  const here = useSyncExternalStore(
    nothing,
    () => true,
    () => false
  )
  const [now, setNow] = useState<{ go: number; given?: GameState }>({ go: 0 })
  if (!here) return <div className="outside" />
  const again = (given?: GameState) => setNow(({ go }) => ({ go: go + 1, given }))
  return <Start key={now.go} again={again} given={now.given} />
}

type Starts = { again: (given?: GameState) => void; given?: GameState }
const Start = ({ again, given }: Starts) => {
  const [runner] = useState(() => new Runner(again, given))
  const [ready, setReady] = useState(() => runner.fresh || late.isHere())
  useEffect(() => {
    if (ready) return late.fetchTheRest()
    let gone = false
    void late.fetchItAll().then(() => !gone && setReady(true))
    return () => {
      gone = true
    }
  }, [ready])
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return
    // For trying things out from the console.
    Object.assign(window, { clicker: runner })
  }, [runner])
  if (!ready) return <div className="outside" />
  return (
    <RunnerContext value={runner}>
      <Game />
      {Cheats && (
        <Suspense>
          <Cheats />
        </Suspense>
      )}
    </RunnerContext>
  )
}

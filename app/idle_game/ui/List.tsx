import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { milestones, nextMilestone } from '../game/engine'
import { money, short, wait } from '../game/numbers'
import { LOOKS } from '../game/looks'
import { TODO } from '../game/todos'
import { sound } from '../fx/sound'
import { Counter, Refresh } from './Site'
import { useGame, useGameEvent, useRunner } from './runner'

/** A price, in whichever of the two it is paid in. A visitor is an arrow, here as on the page. */
const Price = ({ cost, cash }: { cost: number; cash?: boolean }) => (
  <span className="price">
    {!cash && <i className="visitor" role="img" aria-label="visits" />}
    {cash ? money(cost) : short(cost)}
  </span>
)

/** Bought this soon after the last one, it is all one sum. */
const ONE_SUM = 700

/** What the last thing cost, coming off what it was paid out of. */
const Spent = ({ cash }: { cash?: boolean }) => {
  const [spent, setSpent] = useState({ key: 0, sum: 0, at: 0 })
  useGameEvent((event) => {
    if (event.type !== 'bought' || !TODO[event.id].cash !== !cash) return
    const at = performance.now()
    setSpent((last) => ({
      key: last.key + 1,
      sum: event.cost + (at - last.at < ONE_SUM ? last.sum : 0),
      at,
    }))
  })
  if (!spent.key) return null
  return (
    <em key={spent.key} className="spent" aria-hidden>
      −{cash ? money(spent.sum) : short(spent.sum)}
    </em>
  )
}

/** Everything there is to spend, right above what there is to spend it on. */
const Purse = ({ rich }: { rich: string }) => (
  <div className="purse">
    <p>
      <i className="visitor" aria-hidden />
      <Counter brief />
      <span>visits to spend</span>
      <Spent />
    </p>
    {rich && (
      <p className="wallet">
        {rich}
        <Spent cash />
      </p>
    )}
  </div>
)

/** What buying it would do this minute, so that it can be weighed against the others. */
const useGain = (id: string) =>
  useGame((game) => {
    const todo = TODO[id]
    // It says so itself.
    if (todo.does.startsWith('+')) return ''
    const { perSecond, perClick, takes } = game.gain(todo)
    if (perSecond > 0) return `+${short(perSecond)} a second`
    if (id === 'shop' || todo.pays?.shop) return `+${money(takes)} a second`
    if (perClick > 0.5) return `+${short(perClick)} a click`
    return ''
  })

/** How long something stays on the list once it is done, to be crossed off. */
const LEAVING = 900

const Task = ({ id, leaving, order }: { id: string; leaving?: boolean; order: number }) => {
  const { act, change } = useRunner()
  const todo = TODO[id]
  const cost = useGame((game) => game.cost(todo))
  const paid = useGame(
    (game) =>
      Math.floor(
        Math.min(1, (todo.cash ? game.state.money : game.state.visits) / game.cost(todo)) * 100
      ) / 100
  )
  const gain = useGain(id)
  const left = useGame((game) =>
    todo.cash || game.canAfford(todo) || !game.rates.perSecond
      ? ''
      : wait((game.cost(todo) - game.state.visits) / game.rates.perSecond)
  )
  return (
    <li
      className="task"
      data-ready={(paid >= 1 && !leaving) || undefined}
      data-leaving={leaving || undefined}
      data-job={todo.job || undefined}
      style={{ order } as CSSProperties}
    >
      <button
        disabled={leaving}
        aria-disabled={paid < 1}
        onClick={() =>
          paid >= 1 && (id === 'last' || todo.sets)
            ? change(id === 'last' ? 'crumple' : 'restyle', (game) => game.buy(id))
            : act((game) => game.buy(id))
        }
        style={{ '--paid': leaving ? 1 : paid } as CSSProperties}
      >
        <i className="tick" aria-hidden />
        <span className="what">
          <b>{todo.title}</b>
          <small>
            {todo.does}
            {gain && <em className="gain"> {gain}</em>}
          </small>
        </span>
        <span className="cost" data-cash={todo.cash || undefined}>
          <Price cost={cost} cash={todo.cash} />
          {left && <small>{left}</small>}
        </span>
      </button>
    </li>
  )
}

const Again = ({ id }: { id: string }) => {
  const { act } = useRunner()
  const todo = TODO[id]
  const owned = useGame((game) => game.state.owned[id] ?? 0)
  const cost = useGame((game) => game.cost(todo))
  const paid = useGame(
    (game) =>
      Math.floor(
        Math.min(1, (todo.cash ? game.state.money : game.state.visits) / game.cost(todo)) * 100
      ) / 100
  )
  const mark = todo.limit ? undefined : nextMilestone(owned)
  const last = [0, 10, 25, 50, 75, 100, 125, 150, 175, 200][milestones(owned)]
  const gain = useGain(id)
  const held = useRef({ wait: 0, repeat: 0, did: false })
  const stop = () => {
    clearTimeout(held.current.wait)
    clearInterval(held.current.repeat)
  }
  useEffect(() => stop, [])
  return (
    <li className="task again" data-ready={paid >= 1 || undefined}>
      <button
        aria-disabled={paid < 1}
        style={{ '--paid': paid } as CSSProperties}
        onPointerDown={() => {
          stop()
          held.current.did = false
          held.current.wait = window.setTimeout(() => {
            held.current.did = true
            held.current.repeat = window.setInterval(() => act((game) => game.buy(id)), 90)
          }, 320)
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(event) => event.preventDefault()}
        onClick={() => {
          if (held.current.did) held.current.did = false
          else act((game) => game.buy(id))
        }}
      >
        <i className="owned">{owned}</i>
        <span className="what">
          <b>{todo.title}</b>
          <small>{owned && gain ? gain : todo.does}</small>
          {mark && owned > 0 && (
            <i
              className="mark"
              style={{ '--part': (owned - last) / (mark - last) } as CSSProperties}
            />
          )}
        </span>
        <span className="cost" data-cash={todo.cash || undefined}>
          <Price cost={cost} cash={todo.cash} />
          {mark && owned > 0 && <small>doubles at {mark}</small>}
        </span>
      </button>
    </li>
  )
}

/** A choice of colours, right there on the list. Each is painted in its own. */
const Paint = ({ id, order }: { id: string; order: number }) => {
  const { change } = useRunner()
  const todo = TODO[id]
  const level = todo.sets?.paint ?? 2
  const paid = useGame((game) => Math.floor(Math.min(1, game.state.visits / todo.cost) * 100) / 100)
  const left = useGame((game) =>
    game.canAfford(todo) || !game.rates.perSecond
      ? ''
      : wait((todo.cost - game.state.visits) / game.rates.perSecond)
  )
  return (
    <li
      className="task paints"
      data-ready={paid >= 1 || undefined}
      style={{ order, '--paid': paid } as CSSProperties}
    >
      <div className="paint-top">
        <i className="tick" aria-hidden />
        <span className="what">
          <b>{todo.title}</b>
          <small>{todo.does}</small>
        </span>
        <span className="cost">
          <Price cost={todo.cost} />
          {left && <small>{left}</small>}
        </span>
      </div>
      <div className="swatches">
        {LOOKS[level].map(({ name, does }, index) => (
          <button
            key={name}
            aria-disabled={paid < 1}
            onClick={() => {
              if (paid >= 1) change('restyle', (game) => game.buy(id, index))
            }}
          >
            <span className="mini" data-paint={level} data-look={index} aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <b>{name}</b>
            <small>{does}</small>
          </button>
        ))}
      </div>
    </li>
  )
}

/** It's been on the list from the start, and there's always a reason. */
const NOT_YET = ['later', 'not today', 'in a bit', 'soon', 'next', 'nearly', 'later on']
const MyName = () => {
  const { act } = useRunner()
  const excuses = useGame((game) => game.state.excuses)
  return (
    <li className="task my-name" style={{ order: 99 }}>
      <button onClick={() => act((game) => game.excuse())}>
        <i className="tick" aria-hidden />
        <span className="what">
          <b>Add my name</b>
        </span>
        <span className="cost">{NOT_YET[excuses % NOT_YET.length]}</span>
      </button>
    </li>
  )
}

/** The last thing on the list, and the only one that needs somebody else to do it. */
const NameMe = () => {
  const { change } = useRunner()
  const [name, setName] = useState('')
  const given = name.trim()
  return (
    <form
      className="name-me"
      onSubmit={(event) => {
        event.preventDefault()
        if (!given) return
        change('finish', (game) => {
          game.christen(given)
          game.goodbye()
        })
      }}
    >
      <label>
        <b>Add my name</b>
        <small>Anything you like. I’ll be happy with it.</small>
        <input
          value={name}
          maxLength={24}
          autoComplete="off"
          spellCheck={false}
          placeholder="Visitor Counter"
          onChange={({ target }) => setName(target.value)}
        />
      </label>
      <button className="btn yes" disabled={!given}>
        That’s me
      </button>
    </form>
  )
}

const Goodbye = () => {
  const { act, change } = useRunner()
  const step = useGame((game) => game.nextGoodbye())
  const out = useGame((game) => game.state.back < 0)
  const [ready, setReady] = useState<string>()
  // Each of these gets a moment before the next one can be pressed.
  useEffect(() => {
    if (!step) return
    const timer = setTimeout(() => setReady(step.title), 3800)
    return () => clearTimeout(timer)
  }, [step])
  if (!step) return null
  const waiting = ready !== step.title
  if (!step.before)
    return (
      <li className="task big goodbye" key={step.title} data-ready>
        <NameMe />
      </li>
    )
  return (
    <li className="task big goodbye" key={step.title} data-ready={!waiting || undefined}>
      <button
        disabled={waiting}
        onClick={() =>
          out ? change('release', (game) => game.goodbye()) : act((game) => game.goodbye())
        }
      >
        <i className="tick" aria-hidden />
        <span className="what">
          <b>{step.title}</b>
          <small>{step.does}</small>
        </span>
      </button>
    </li>
  )
}

export const Finished = () => {
  const percent = useGame((game) => game.finished())
  const complete = percent === 100
  return (
    <div
      className="finished"
      data-complete={complete || undefined}
      style={{ '--percent': percent / 100 } as CSSProperties}
    >
      <span>
        Site finished <b>{percent}%</b>
      </span>
      <i />
    </div>
  )
}

export const Switches = () => {
  const { startOver } = useRunner()
  const musical = useGame((game) => game.has('music'))
  const [effects, setEffects] = useState(sound.effectsOn)
  const [music, setMusic] = useState(sound.musicOn)
  const [asking, setAsking] = useState(false)
  return (
    <div className="switches">
      {asking ? (
        <>
          <span>Delete the whole site?</span>
          <button onClick={startOver}>Delete it</button>
          <button onClick={() => setAsking(false)}>Keep it</button>
        </>
      ) : (
        <>
          <button
            aria-pressed={effects}
            onClick={() => {
              sound.setEffects(!effects)
              setEffects(!effects)
            }}
          >
            Sound {effects ? 'on' : 'off'}
          </button>
          {musical && (
            <button
              aria-pressed={music}
              onClick={() => {
                sound.setMusic(!music)
                setMusic(!music)
              }}
            >
              Music {music ? 'on' : 'off'}
            </button>
          )}
          <button onClick={() => setAsking(true)}>Start over</button>
          {/* A full page load, so nothing of the game's is left behind. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/">Leave</a>
        </>
      )}
    </div>
  )
}

/** The list. A panel beside the site, or on a phone, a sheet under it. */
export const List = () => {
  const { act } = useRunner()
  const once = useGame((game) =>
    game
      .open()
      .once.map(({ id }) => id)
      .join()
  )
  const again = useGame((game) =>
    game
      .open()
      .again.map(({ id }) => id)
      .join()
  )
  const ready = useGame((game) => {
    const { once, again } = game.open()
    return [...once, ...again].filter((todo) => game.canAfford(todo)).length
  })
  const best = useGame(
    (game) => game.open().once.find((todo) => !todo.cash)?.id ?? game.open().once[0]?.id
  )
  const done = useGame((game) => Object.keys(game.state.done).length)
  const awake = useGame((game) => game.state.clicks > 10)
  const era = useGame((game) => game.state.era)
  const rich = useGame((game) =>
    game.shows('ads') && game.state.era < 8 ? money(game.state.money) : ''
  )
  const big = useGame((game) => !!game.nextGoodbye())
  const named = useGame((game) => game.has('picture'))
  const [leaving, setLeaving] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  useGameEvent((event) => {
    if (event.type === 'era') setOpen(false)
    if (event.type !== 'bought' || TODO[event.id].grows) return
    setLeaving((ids) => [...ids, event.id])
    setTimeout(() => setLeaving((ids) => ids.filter((id) => id !== event.id)), LEAVING)
  })
  if (!awake) return null
  const tasks = once ? once.split(',') : []
  return (
    <aside className="list" data-open={open || undefined}>
      <div className="dock">
        <div className="dock-count">
          <p>
            <i className="visitor" aria-hidden />
            <Counter brief />
            <Spent />
          </p>
          {rich && (
            <p className="dock-money">
              {rich}
              <Spent cash />
            </p>
          )}
        </div>
        <Refresh small />
        <button className="dock-list" onClick={() => setOpen((now) => !now)} aria-expanded={open}>
          {open ? 'Close' : 'To do'}
          {!open && ready > 0 && <b>{ready}</b>}
        </button>
      </div>
      {!open && best && !big && (
        <ul className="dock-next">
          {TODO[best].sets?.paint ? <Paint id={best} order={0} /> : <Task id={best} order={0} />}
        </ul>
      )}
      {!open && big && (
        <ul className="dock-next">
          <Goodbye />
        </ul>
      )}
      <div className="sheet">
        <h2>To do</h2>
        <Finished />
        {era < 8 && <Purse rich={rich} />}
        <ul className="tasks">
          <Goodbye />
          {leaving
            .filter((id) => !tasks.includes(id))
            .map((id) => (
              <Task key={id} id={id} leaving order={-1} />
            ))}
          {tasks.map((id, index) =>
            TODO[id].sets?.paint ? (
              <Paint key={id} id={id} order={index} />
            ) : (
              <Task key={id} id={id} order={index} />
            )
          )}
          {era < 7 && !tasks.length && <li className="nothing">Nothing. That’s everything.</li>}
          {named && !big && <MyName />}
        </ul>
        {again && era < 8 && (
          <>
            <h3>Keep doing</h3>
            <ul className="tasks">
              {again.split(',').map((id) => (
                <Again key={id} id={id} />
              ))}
            </ul>
          </>
        )}
        {done > 0 && era < 8 && (
          <details className="crossed">
            <summary>{done} done</summary>
            <ul>
              <Crossed />
            </ul>
          </details>
        )}
        <Switches />
      </div>
      {open && (
        <button
          className="scrim"
          aria-label="Close the list"
          onClick={() => act(() => setOpen(false))}
        />
      )}
    </aside>
  )
}

const Crossed = () => {
  const ids = useGame((game) => Object.keys(game.state.done).join())
  return ids
    .split(',')
    .reverse()
    .map((id) => <li key={id}>{TODO[id]?.title}</li>)
}

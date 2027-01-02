import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { bedAt, drawFarm, plotAt, stageOf, type Stage } from '../fx/crops'
import { sound } from '../fx/sound'
import * as eating from '../game/jobs/eating'
import * as farm from '../game/jobs/farm'
import type { Doing } from '../game/jobs/farm'
import { EVERYBODY } from '../game/jobs/friends'
import { FRIEND_NAMES } from '../game/story'
import { money } from '../game/numbers'
import type { Who } from '../game/types'
import { Crop } from './Crop'
import { useDrawing, useHas, useMany } from './drawing'
import { Part } from './parts'
import { useGame, useRunner } from './runner'

/**
 * The farm. It's on the website for everybody to look at, and it's in the list for whoever's got to
 * do the work, and either will do for getting a radish out of the ground.
 */

/** Holding on and going along the row does the same thing to all of them. */
const useTending = () => {
  const { act } = useRunner()
  const only = useRef<Doing | null>(null)
  const last = useRef(-1)
  return {
    start: (at: number) => {
      last.current = at
      act((game) => {
        only.current = farm.tend(game, at)
      })
    },
    along: (at: number) => {
      const does = only.current
      if (!does || at === last.current) return
      last.current = at
      if (at >= 0) act((game) => farm.tend(game, at, does))
    },
    stop: () => {
      only.current = null
      last.current = -1
    },
  }
}

// ————————————————————————————————————————————————— on the page

export const Farm = () => {
  const { game } = useRunner()
  const count = useMany('plot')
  const care = useGame((now) => now.care().farm)
  const working = useHas('farm')
  const trays = useHas('trays')
  const bees = useHas('bees')
  const maze = useHas('maze')
  const scarecrow = useHas('scarecrow')
  const who = useGame(({ state }) => EVERYBODY.filter((one) => state.friends[one]).join(' '))
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const poked = useRef(new Map<number, number>())
  const last = useRef(-1)
  const tending = useTending()
  const { canvas, rough } = useDrawing(200, (pen, _, now, tall) =>
    drawFarm(pen, {
      now,
      tall,
      dots: pen.canvas.width / 200,
      plots: count,
      beds: working ? game.state.farm.beds.slice(0, farm.beds(game)) : null,
      trays,
      glass: care > 0,
      bees,
      maze: maze ? (who.split(' ').filter(Boolean) as Who[]) : null,
      scarecrow,
      pointer: pointer.current,
      poked: poked.current,
    })
  )
  if (!count) return null
  const where = ({ currentTarget, clientX, clientY }: PointerEvent) => {
    const box = currentTarget.getBoundingClientRect()
    const scale = 200 / box.width
    return { x: (clientX - box.left) * scale, y: (clientY - box.top) * scale }
  }
  /** Brushing past one of them sets it off. */
  const brush = ({ x, y }: { x: number; y: number }, pressed: boolean) => {
    const at = plotAt(count, working, x, y)
    if (at >= 0 && (pressed || at !== last.current)) {
      poked.current.set(at, performance.now())
      if (pressed) sound.pluck(at)
    }
    last.current = at
  }
  return (
    <Part id="farm" care={care}>
      <h2>The farm</h2>
      <canvas
        ref={canvas}
        className="toy farm-toy"
        data-rough={rough}
        data-bit
        role="img"
        aria-label={`${count} plots, with something growing in all of them`}
        onPointerDown={(event) => {
          const at = where(event)
          const bed = working ? bedAt(at.x, at.y) : -1
          if (bed >= 0) tending.start(bed)
          else brush(at, true)
        }}
        onPointerMove={(event) => {
          const at = where(event)
          pointer.current = at
          if (event.buttons) tending.along(working ? bedAt(at.x, at.y) : -1)
          else brush(at, false)
        }}
        onPointerUp={tending.stop}
        onPointerLeave={() => {
          pointer.current = null
          tending.stop()
        }}
      />
      <p className="toy-says">
        {count} {count === 1 ? 'plot' : 'plots'}, all dug by paw.
      </p>
    </Part>
  )
}

// ————————————————————————————————————————————————— in the list

const WANTS: Record<Doing, string> = {
  plant: 'plant something',
  water: 'water it',
  pick: 'pick it',
  clear: 'clear it out',
}

const Bed = ({ at }: { at: number }) => {
  const { act } = useRunner()
  /** It's all one string, so it's only drawn again when there's something different about it. */
  const now = useGame(({ state }) => {
    const bed = state.farm.beds[at]
    if (!bed) return ''
    const { id, crop, grown, wet, dead } = bed
    return [
      id,
      crop,
      stageOf(bed),
      Math.round(grown * 40) / 40,
      Math.round(wet * 10) / 10,
      +dead,
    ].join()
  })
  const alone = useGame(farm.runs)
  const [id, crop, stage, grown, wet, dead] = now.split(',')
  const thirsty = !!now && +wet <= 0 && +grown < 1 && !+dead && !alone
  const wants = useGame(({ state }) => farm.wants(state.farm.beds[at]))
  return (
    <button
      className="bed"
      data-bed={at}
      data-ripe={(!!now && +grown >= 1 && !+dead) || undefined}
      aria-label={`${now ? `${+dead ? 'Withered ' : ''}${farm.nameOf(crop).toLowerCase()}, ${Math.round(+grown * 100)}% grown${thirsty ? ', thirsty' : ''}` : 'Empty bed'}${wants ? `: ${WANTS[wants]}` : ''}`}
      style={{ '--wet': now ? wet : 0 } as CSSProperties}
      // The pointer's dealt with by the whole field, so this is only ever the keyboard.
      onClick={({ detail }) => !detail && act((game) => void farm.tend(game, at))}
    >
      {now ? (
        <>
          <Crop key={`${id}${stage}${dead}`} of={crop} stage={+stage as Stage} dead={!!+dead} />
          {+grown < 1 && !+dead && (
            <i className="grows" style={{ '--part': grown } as CSSProperties} />
          )}
          {thirsty && (
            <svg className="asks" viewBox="0 0 20 20" aria-hidden>
              <path d="M10 1c4 5.500 6 8 6 11a6 6 0 0 1-12 0c0-3 2-5.500 6-11z" />
            </svg>
          )}
        </>
      ) : (
        <span className="bed-empty">Plant</span>
      )}
    </button>
  )
}

const Field = () => {
  const many = useGame(farm.beds)
  const alone = useGame(farm.runs)
  const now = useGame(farm.grows)
  const more = useGame((game) => farm.PLOTS_EACH - (game.count('plot') % farm.PLOTS_EACH))
  const tending = useTending()
  const under = ({ clientX, clientY }: PointerEvent) =>
    +(
      document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-bed]')?.dataset
        .bed ?? -1
    )
  return (
    <>
      <div
        className="field"
        onPointerDown={(event) => {
          if (event.button) return
          const at = under(event)
          if (at >= 0) tending.start(at)
        }}
        onPointerMove={(event) => tending.along(under(event))}
        onPointerUp={tending.stop}
        onPointerLeave={tending.stop}
        onPointerCancel={tending.stop}
      >
        {Array.from({ length: many }, (_, at) => (
          <Bed key={at} at={at} />
        ))}
        {many % farm.ACROSS > 0 &&
          Array.from({ length: farm.ACROSS - (many % farm.ACROSS) }, (_, at) => (
            <span key={`shut${at}`} className="bed" data-shut aria-hidden />
          ))}
      </div>
      <p className="farm-says">
        {alone
          ? `${FRIEND_NAMES.rabbit} grows whatever you pick below. It’s ${farm.nameOf(now).toLowerCase()} just now.`
          : many < farm.MOST_BEDS
            ? `${more} more ${more === 1 ? 'plot' : 'plots'} for another bed`
            : 'Click or drag to plant, water and pick'}
      </p>
    </>
  )
}

const time = (seconds: number) =>
  seconds < 90 ? `${Math.round(seconds)}s` : `${Math.round(seconds / 6) / 10}m`

const Seed = ({ id }: { id: string }) => {
  const { act } = useRunner()
  const on = useGame(({ state }) => state.farm.seed === id)
  const takes = useGame((game) => time(farm.takes(game, id)))
  return (
    <button
      role="radio"
      aria-checked={on}
      aria-label={farm.nameOf(id)}
      title={farm.nameOf(id)}
      onClick={() => act((game) => farm.choose(game, id))}
    >
      <Crop of={id} />
      <small>{takes}</small>
    </button>
  )
}

const Seeds = () => {
  const known = useGame((game) =>
    farm
      .known(game)
      .map(({ id }) => id)
      .join()
  )
  const seed = useGame(({ state }) => state.farm.seed)
  const does = useGame((game) => eating.says(game, seed))
  const cost = useGame((game) => farm.seedCost(game, seed))
  const drinks = useGame((game) => time(farm.lasts(game, seed)))
  return (
    <>
      <div className="seeds" role="radiogroup" aria-label="What to plant">
        {known.split(',').map((id) => (
          <Seed key={id} id={id} />
        ))}
      </div>
      <p className="seed-about">
        <b>{farm.nameOf(seed)}</b>: {does.charAt(0).toLowerCase() + does.slice(1)}.{' '}
        <small>
          {cost ? `Seeds ${money(cost)}` : 'Free seeds'}, water every {drinks}
        </small>
      </p>
    </>
  )
}

/** The whole of it gives him one. Selling it's off to the side, for anybody who'd rather. */
const Good = ({ id }: { id: string }) => {
  const { act } = useRunner()
  const many = useGame(({ state }) => state.farm.barn[id] ?? 0)
  const does = useGame((game) => eating.says(game, id))
  const pays = useGame((game) => money(farm.comesTo(game, id)))
  const part = useGame(({ state }) => {
    const one = state.farm.eaten[id]
    return one ? Math.round((one.left / one.lasts) * 50) / 50 : 0
  })
  const name = farm.nameOf(id)
  return (
    <li>
      <button
        className="feed"
        data-on={part > 0 || undefined}
        style={{ '--part': part } as CSSProperties}
        onClick={() => act((game) => eating.feed(game, id))}
      >
        <Crop of={id} />
        <span>
          <b>
            {name} <em>{many}</em>
          </b>
          <span>{does}</span>
        </span>
        <strong>Feed him</strong>
      </button>
      <button
        className="feed-sell"
        aria-label={`Sell all ${many} ${name.toLowerCase()} for ${pays}`}
        onClick={() => act((game) => void farm.sell(game, id))}
      >
        Sell{many > 1 ? ' all' : ''}
        <small>{pays}</small>
      </button>
    </li>
  )
}

const Barn = () => {
  const goods = useGame(({ state }) =>
    farm.GOODS.filter((id) => (state.farm.barn[id] ?? 0) > 0).join()
  )
  const fed = useGame(({ state }) => state.farm.fed)
  return (
    <section>
      <div className="heading">
        <h2>Feed Rummage</h2>
      </div>
      {goods ? (
        <ul className="barn">
          {goods.split(',').map((id) => (
            <Good key={id} id={id} />
          ))}
        </ul>
      ) : (
        <p className="about">
          {fed ? 'The barn’s empty.' : 'There’s a radish ready. Pull it up and give it to him.'}
        </p>
      )}
    </section>
  )
}

const Machine = ({ id }: { id: string }) => {
  const { act } = useRunner()
  const { name, from } = farm.RECIPE[id]
  const can = useGame((game) => farm.canMake(game, farm.RECIPE[id]))
  const left = useGame(({ state }) => Math.round((state.farm.making[id] ?? 0) * 40) / 40)
  const has = useGame(({ state }) =>
    Object.keys(from)
      .map((one) => state.farm.barn[one] ?? 0)
      .join()
  ).split(',')
  const does = useGame((game) => eating.says(game, id))
  const waiting = Math.ceil(left)
  return (
    <li>
      <Crop of={id} />
      <div>
        <b>{name}</b> <span>{does}</span>
        <p className="parts-in">
          {Object.entries(from).map(([one, many], at) => (
            <span key={one} data-short={+has[at] < many || undefined}>
              <Crop of={one} />
              {Math.min(+has[at], 99)}/{many}
            </span>
          ))}
        </p>
        {waiting > 0 && (
          <span className="energy" style={{ '--part': waiting - left } as CSSProperties} />
        )}
      </div>
      <button
        className="mini go"
        aria-disabled={!can}
        aria-label={`Make ${name.toLowerCase()}`}
        onClick={() => act((game) => farm.make(game, id))}
      >
        {waiting > 1 ? `Make (${waiting})` : 'Make'}
      </button>
    </li>
  )
}

const Kitchen = () => {
  const machines = useGame((game) =>
    farm
      .makes(game)
      .map(({ id }) => id)
      .join()
  )
  if (!machines) return null
  return (
    <section>
      <div className="heading">
        <h2>Kitchen</h2>
      </div>
      <ul className="rows kitchen">
        {machines.split(',').map((id) => (
          <Machine key={id} id={id} />
        ))}
      </ul>
    </section>
  )
}

export const FarmTab = ({ children }: { children: ReactNode }) => (
  <>
    <Field />
    <Seeds />
    <Barn />
    <Kitchen />
    {children}
  </>
)

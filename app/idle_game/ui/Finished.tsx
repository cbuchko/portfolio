import { useEffect, useEffectEvent, useState } from 'react'
import { full, playtime, short } from '../game/numbers'
import { FAREWELL, OPENING } from '../game/story'
import type { GameState } from '../game/types'
import { sound } from '../fx/sound'
import { Portrait } from './parts'
import { useGame, useRunner } from './runner'
import { Line } from './Site'

/** How long a page has to be left alone before anybody looks out of it. */
const PEEKS_AFTER = 16000

const some = (count: number, one: string, many = `${one}s`) =>
  `${full(count)} ${count === 1 ? one : many}`

const totals = ({ clicks, blog, sponsors, ads, walk, excuses, lifetime }: GameState) => [
  `${short(lifetime)} visits, all gone home`,
  `${some(clicks, 'press', 'presses')} of the button`,
  `${some(blog.written, 'blog post')}, some of them true`,
  `${some(sponsors.signed.length, 'company', 'companies')} paid back`,
  `${some(ads.closed, 'pop-up')} closed`,
  ...(walk.caught ? [`${some(walk.caught, 'time')} you went and fetched the button`] : []),
  ...(excuses ? [`${some(excuses, 'time')} you were told to ignore the old note`] : []),
]

const After = () => {
  const { game, startOver, act } = useRunner()
  const [sure, setSure] = useState(false)
  const { state } = game
  return (
    <div className="after">
      <p>
        Site finished: 0%. It took {playtime(state.finishedIn)} to put it back how you found it.
      </p>
      <ul className="totals">
        {totals(state).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="doors">
        <button
          onClick={() =>
            act((now) => {
              now.visiting = 0
            })
          }
        >
          Watch it all being built
        </button>
        {sure ? (
          <button onClick={startOver}>Really? You know what it’s like</button>
        ) : (
          <button onClick={() => setSure(true)}>Wake the raccoon</button>
        )}
        {/* A full page load, so nothing of the game's is left behind. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/">See Connor’s other work</a>
      </p>
    </div>
  )
}

/** Two ears and a pair of eyes, over the bottom of the page. It's gone if anybody moves on it. */
const Peek = () => {
  const [out, setOut] = useState(false)
  const [seen, setSeen] = useState(0)
  useEffect(() => {
    const timer = setTimeout(() => setOut(true), PEEKS_AFTER * (1 + seen))
    return () => clearTimeout(timer)
  }, [seen])
  return (
    <div
      className="peek"
      data-out={out || undefined}
      aria-hidden
      onPointerEnter={() => {
        setOut(false)
        setSeen(seen + 1)
      }}
    >
      <Portrait bare sharp={320} />
    </div>
  )
}

/** The page as it was found. The raccoon says goodnight, and then the last word can be read. */
export const Finish = () => {
  const { game, act } = useRunner()
  const quick = useGame((now) => now.has('publish'))
  const [step, setStep] = useState(() => (game.has('publish') ? FAREWELL.length : 0))
  const next = () => {
    if (step >= FAREWELL.length) return
    setStep(step + 1)
    if (step + 1 < FAREWELL.length) return
    sound.finish()
    act((now) => now.launch())
  }
  const onTime = useEffectEvent(next)
  useEffect(() => {
    if (step >= FAREWELL.length) return
    const timer = setTimeout(() => onTime(), FAREWELL[step].lasts)
    return () => clearTimeout(timer)
  }, [step])
  const said = FAREWELL[step]
  return (
    <div className="finish" data-quick={quick || undefined} onClick={next}>
      {said ? (
        <>
          <p className="said">
            <Line key={step} line={said.line} />
          </p>
          <div className="resting" data-asleep={said.mood === 'asleep' || undefined}>
            <Portrait bare sharp={320} mood={said.mood} />
          </div>
        </>
      ) : (
        <>
          <p className="said">
            <Line line={OPENING} readable />
          </p>
          <After />
          <Peek />
        </>
      )}
    </div>
  )
}

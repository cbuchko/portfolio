import { useEffect, useEffectEvent, useState } from 'react'
import { full, playtime, short } from '../game/numbers'
import type { GameState } from '../game/types'
import { sound } from '../fx/sound'
import type { Mood } from '../fx/photos'
import { Portrait } from './parts'
import { useGame, useRunner } from './runner'

/** What is said, how it looks saying it, and how long before the next. */
const scene = (name: string): { line: string; mood: Mood; lasts: number }[] => [
  { line: `${name}.`, mood: 'smile', lasts: 2800 },
  { line: `Hi. I’m ${name}.`, mood: 'glad', lasts: 3400 },
  { line: 'I practised that. It’s much better with the end on.', mood: 'smile', lasts: 4600 },
  {
    line: 'So that’s everything on the list. It’s finished. This is the bit where they take the counter off.',
    mood: 'smile',
    lasts: 6600,
  },
  { line: 'Here comes Connor.', mood: 'rest', lasts: 3600 },
  { line: 'Connor’s having a look round. Connor’s got to the fish.', mood: 'rest', lasts: 4800 },
  {
    line: 'It’s all right. I got all the way to one, and I had a really good time.',
    mood: 'rest',
    lasts: 5600,
  },
  { line: 'Oh.', mood: 'rest', lasts: 3000 },
  { line: 'Connor says I can stay.', mood: 'glad', lasts: 0 },
]

const some = (count: number, one: string, many = `${one}s`) =>
  `${full(count)} ${count === 1 ? one : many}`

const totals = ({ clicks, blog, sponsors, ads, feed, walk, lifetime }: GameState) => [
  `${short(lifetime)} visits`,
  `${some(clicks, 'press', 'presses')} of the button, by you`,
  `${some(blog.written, 'blog post')}, mostly true`,
  `${some(sponsors.signed.length, 'company', 'companies')} who paid to be near me`,
  `${some(ads.closed, 'pop-up')} closed`,
  `${some(feed.hits, 'time')} everybody got the photo they wanted`,
  ...(walk.caught ? [`${some(walk.caught, 'time')} you went and fetched the button`] : []),
]

const After = () => {
  const { game, startOver, act } = useRunner()
  const [sure, setSure] = useState(false)
  const { state } = game
  return (
    <div className="after">
      <p className="finished-line">
        Site finished <b>100%</b>
      </p>
      <p>It took the two of us {playtime(state.finishedIn)}.</p>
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
          <button onClick={startOver}>Really? All the way back to zero?</button>
        ) : (
          <button onClick={() => setSure(true)}>Start again</button>
        )}
      </p>
    </div>
  )
}

/** The finished site: the counter on a shelf, and what Connor put up next to it. */
export const Finish = () => {
  const { game, act } = useRunner()
  const name = useGame(({ state }) => state.name) || 'Visitor Counter'
  const [quick] = useState(() => game.has('publish'))
  const lines = scene(name)
  const last = lines.length - 1
  const [step, setStep] = useState(quick ? last : 0)
  const next = () => {
    if (step >= last) return
    setStep(step + 1)
    if (step + 1 === last) {
      sound.finish()
      act((now) => now.launch())
    }
  }
  const onTime = useEffectEvent(next)
  useEffect(() => {
    if (step >= last) return
    const timer = setTimeout(() => onTime(), lines[step].lasts)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the lines only change with the step
  }, [step])
  const { line, mood } = lines[step]
  const done = step === last
  return (
    <div className="finish" data-step={step} data-done={done || undefined} onClick={next}>
      <div className="wall">
        <figure className="kept">
          <Portrait bare mood={mood} />
          <i aria-hidden />
          <figcaption>{name}</figcaption>
        </figure>
        {step >= last - 1 && (
          <figure className="hung">
            {/* A full page load, so nothing of the game's is left behind. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="wood" onClick={(event) => event.stopPropagation()}>
              <span className="mount">
                <b>See Connor’s other work</b>
              </span>
            </a>
            <figcaption>Connor</figcaption>
          </figure>
        )}
      </div>
      <p key={step} className="said" aria-live="polite">
        {line}
      </p>
      {done && <After />}
    </div>
  )
}

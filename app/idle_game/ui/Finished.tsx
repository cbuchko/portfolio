import { useEffect, useEffectEvent, useState } from 'react'
import { full, playtime, short } from '../game/numbers'
import type { GameState } from '../game/types'
import { sound } from '../fx/sound'
import { Photo } from './parts'
import { useGame, useRunner } from './runner'

/** His face, for once, does what the rest of him is doing. `lasts` is how long before the next. */
const scene = (name: string): { line: string; face: string; lasts: number }[] => [
  { line: `${name}.`, face: 'him', lasts: 2800 },
  { line: `Hi. I’m ${name}.`, face: 'him', lasts: 3400 },
  { line: 'I practised that. It’s much better with the end on.', face: 'him', lasts: 4600 },
  {
    line: 'So that’s everything on the list. It’s finished. This is the bit where somebody turns the little tabs at the back.',
    face: 'him',
    lasts: 7000,
  },
  { line: 'Here comes Connor.', face: 'him/rest', lasts: 3600 },
  { line: 'Connor’s holding a photo. It isn’t one of me.', face: 'him/rest', lasts: 4600 },
  { line: 'It’s all right. I had a really good time.', face: 'him/rest', lasts: 5200 },
  { line: 'Oh.', face: 'him/rest', lasts: 3200 },
  { line: 'There’s room on the wall for two.', face: 'him/smile', lasts: 0 },
]

const some = (count: number, one: string, many = `${one}s`) =>
  `${full(count)} ${count === 1 ? one : many}`

const totals = ({ clicks, blog, sponsors, ads, feed, walk, lifetime }: GameState) => [
  `${short(lifetime)} visits`,
  `${some(clicks, 'press', 'presses')} of the button, by you`,
  `${some(blog.written, 'blog post')}, mostly true`,
  `${some(sponsors.signed.length, 'company', 'companies')} who paid to be next to me`,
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
          <button onClick={startOver}>Really? He’ll go back in the packet</button>
        ) : (
          <button onClick={() => setSure(true)}>Start again</button>
        )}
      </p>
    </div>
  )
}

/** A wall, with him on it. */
export const Finish = () => {
  const { game, act } = useRunner()
  const name = useGame(({ state }) => state.name) || 'Man, Smiling'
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
  const { line, face } = lines[step]
  const done = step === last
  return (
    <div className="finish" data-step={step} data-done={done || undefined} onClick={next}>
      <div className="wall">
        <figure className="hung">
          <div className="wood">
            <div className="mount">
              {['him', 'him/rest', 'him/smile'].map((one) => (
                <Photo
                  key={one}
                  name={one}
                  className={one === face ? 'on' : undefined}
                  alt={one === face ? name : ''}
                />
              ))}
            </div>
          </div>
          <figcaption>{name}</figcaption>
        </figure>
        {step >= last - 1 && (
          <figure className="hung second">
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

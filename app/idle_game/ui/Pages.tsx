import { useState, type CSSProperties, type ReactNode } from 'react'
import { short } from '../game/numbers'
import { arcade, course, episode, link, quiz, recipe, review, stream } from '../game/more'
import type { Part as Kept } from '../game/types'
import { Part, Shot } from './parts'
import { useGame } from './runner'

/**
 * Everything else on the site there can be another one of. The newest is always the biggest, the last
 * few are laid out properly, and all of the rest are still there underneath.
 */

/** The `many` newest of `count`, newest first. */
const newest = (count: number, many: number, from = 0) =>
  Array.from(
    { length: Math.max(0, Math.min(many, count - from)) },
    (_, at) => count - 1 - from - at
  )

/** All the ones there wasn't room for. */
const Rest = ({
  count,
  from,
  name,
}: {
  count: number
  from: number
  name: (index: number) => string
}) => {
  if (count <= from) return null
  return (
    <p className="rest">
      <b>And {count - from} more</b> {newest(count, count, from).map(name).join('  ·  ')}
    </p>
  )
}

const useSection = (id: string, part: Kept) => {
  const count = useGame((game) => game.many(id))
  const care = useGame((game) => game.care()[part])
  return { count, care }
}

const rough = (index: number, seed = 1) => {
  const value = Math.sin(index * 127.1 * seed + 311.7) * 43758.5453
  return value - Math.floor(value)
}

// ————————————————————————————————————————————————— links

export const Links = () => {
  const { count, care } = useSection('link', 'links')
  if (!count) return null
  const near = care ? 6 : 8
  return (
    <Part id="links" care={care}>
      <h2>Websites I like</h2>
      <ul className="link-list">
        {newest(count, near).map((index) => (
          <li key={index} data-bit>
            {care > 0 && (
              <span
                className="link-shot"
                style={{ '--hue': (index * 83) % 360 } as CSSProperties}
                aria-hidden
              >
                <i />
                <i />
                <i />
              </span>
            )}
            <a>{link(index)}</a>
          </li>
        ))}
      </ul>
      <Rest count={count} from={near} name={link} />
    </Part>
  )
}

// ————————————————————————————————————————————————— recipes

/** He photographs every one of them, straight afterwards. */
const Plate = ({ index }: { index: number }) => (
  <svg viewBox="0 0 120 84" className="plate" aria-hidden>
    <rect width="120" height="84" fill={`hsl(${(index * 67) % 360} 34% 72%)`} />
    <path d="M0 58 H120 V84 H0z" fill={`hsl(${(index * 67) % 360} 30% 60%)`} />
    <ellipse cx="60" cy="54" rx="41" ry="19" fill="rgb(0 0 0 / .2)" />
    <ellipse cx="60" cy="49" rx="41" ry="19" fill="#f6f2ea" />
    <ellipse cx="60" cy="49" rx="28" ry="12" fill="#e6dfd2" />
    <ellipse cx="60" cy="50" rx="27" ry="11" fill="#f3eee4" />
    {Array.from({ length: 9 }, (_, at) => (
      <circle
        key={at}
        cx={42 + rough(index + at * 3) * 38}
        cy={44 + rough(index + at * 5) * 11}
        r={0.7 + rough(index * 2 + at) * 1.7}
        fill={['#8a5a2b', '#b5792f', '#6b8a3a', '#a33b26'][(index + at) % 4]}
      />
    ))}
    <path
      d="M106 30 l-8 34 M103 29 v8 M106 30 v8 M109 31 v7"
      stroke="#c9c4ba"
      strokeWidth="2.4"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
)

export const Recipes = () => {
  const { count, care } = useSection('recipe', 'recipes')
  if (!count) return null
  const near = care ? 6 : 5
  return (
    <Part id="recipes" care={care}>
      <h2>{care ? 'The kitchen' : 'Recipes'}</h2>
      <ul className="recipe-list">
        {newest(count, near).map((index) => {
          const { title, takes } = recipe(index)
          return (
            <li key={index} data-bit>
              {care > 0 && <Plate index={index} />}
              <b>{title}</b>
              <small>{takes} minutes, if nobody comes home</small>
            </li>
          )
        })}
      </ul>
      <Rest count={count} from={near} name={(index) => recipe(index).title} />
    </Part>
  )
}

// ————————————————————————————————————————————————— reviews

const Bins = ({ bins }: { bins: number }) => (
  <span className="bins" role="img" aria-label={`${bins} bins out of 5`}>
    {[0, 1, 2, 3, 4].map((at) => (
      <svg key={at} viewBox="0 0 20 24" aria-hidden>
        <path
          className="bin-off"
          d="M3 7h14l-1.4 15H4.400zM1.500 3.500h17v2.500h-17zM7.500 1h5v2h-5z"
        />
        <path
          className="bin-on"
          d="M3 7h14l-1.4 15H4.400zM1.500 3.500h17v2.500h-17zM7.500 1h5v2h-5z"
          style={{ clipPath: `inset(0 ${100 - Math.max(0, Math.min(1, bins - at)) * 100}% 0 0)` }}
        />
      </svg>
    ))}
  </span>
)

export const Reviews = () => {
  const { count, care } = useSection('review', 'reviews')
  if (!count) return null
  const near = care ? 6 : 5
  return (
    <Part id="reviews" care={care}>
      <h2>{care ? 'Out of five bins' : 'Things I’ve been to'}</h2>
      <ul className="review-list">
        {newest(count, near).map((index) => {
          const { title, says, bins } = review(index)
          return (
            <li key={index} data-bit>
              {care > 0 ? <Bins bins={bins} /> : null}
              <b>{title}</b>
              <p>
                {!care && <strong>{bins} out of 5 bins. </strong>}
                {says}
              </p>
            </li>
          )
        })}
      </ul>
      <Rest
        count={count}
        from={near}
        name={(index) => {
          const { title, bins } = review(index)
          return `${title} (${bins})`
        }}
      />
    </Part>
  )
}

// ————————————————————————————————————————————————— quizzes

const Quiz = ({ index, answers }: { index: number; answers: boolean }) => {
  const [picked, setPicked] = useState(-1)
  const { title, asks, options, results } = quiz(index)
  return (
    <div className="quiz-now" data-bit>
      <h3>{title}</h3>
      <p>{asks}</p>
      <div className="quiz-options">
        {options.map((option, at) => (
          <button key={option} aria-pressed={picked === at} onClick={() => setPicked(at)}>
            {option}
          </button>
        ))}
      </div>
      <p className="quiz-says" aria-live="polite">
        {picked < 0 ? '' : answers ? results[picked] : 'Thank you.'}
      </p>
    </div>
  )
}

export const Quizzes = () => {
  const { count, care } = useSection('quiz', 'quizzes')
  if (!count) return null
  return (
    <Part id="quizzes" care={care}>
      <h2>{care ? 'Find out who you are' : 'Quizzes'}</h2>
      <Quiz key={count} index={count - 1} answers={care > 0} />
      <ul className="quiz-list">
        {newest(count, 6, 1).map((index) => (
          <li key={index} data-bit>
            {quiz(index).title}
          </li>
        ))}
      </ul>
      <Rest count={count} from={7} name={(index) => quiz(index).title} />
    </Part>
  )
}

// ————————————————————————————————————————————————— the podcast

const Wave = ({ index }: { index: number }) => (
  <svg className="wave" viewBox="0 0 240 40" preserveAspectRatio="none" aria-hidden>
    {Array.from({ length: 80 }, (_, at) => {
      const tall =
        3 +
        34 *
          rough(at + index * 80) *
          (0.35 + 0.65 * Math.abs(Math.sin(at * 0.21 + index) * Math.cos(at * 0.07)))
      return <rect key={at} x={at * 3} y={20 - tall / 2} width="1.8" height={tall} rx="0.9" />
    })}
  </svg>
)

export const Episodes = () => {
  const { count, care } = useSection('episode', 'episodes')
  if (!count) return null
  const near = care ? 5 : 6
  const length = (minutes: number) =>
    minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} hr ${minutes % 60} min`
  return (
    <Part id="episodes" care={care}>
      <h2>{care ? 'Talking to somebody' : 'My podcast'}</h2>
      <ul className="episode-list">
        {newest(count, near).map((index) => {
          const { title, minutes } = episode(index)
          return (
            <li key={index} data-bit>
              <span className="play" aria-hidden />
              <span>
                <b>{title}</b>
                {care > 0 && <Wave index={index} />}
                <small>
                  Episode {index + 1}, {length(minutes)}
                </small>
              </span>
            </li>
          )
        })}
      </ul>
      <Rest count={count} from={near} name={(index) => episode(index).title} />
    </Part>
  )
}

// ————————————————————————————————————————————————— games

/** The box it would come in. */
const Cover = ({ index }: { index: number }) => {
  const { title, hue } = arcade(index)
  const words = title.split(' ')
  const kind = index % 4
  const [dark, main, light] = [
    `hsl(${hue} 60% 16%)`,
    `hsl(${hue} 72% 48%)`,
    `hsl(${(hue + 46) % 360} 92% 70%)`,
  ]
  return (
    <svg className="cover" viewBox="0 0 120 150" role="img" aria-label={title}>
      <rect width="120" height="150" fill={kind % 2 ? dark : main} />
      {kind === 0 && (
        <>
          <circle cx="84" cy="50" r="30" fill={light} />
          <path d="M0 96 L34 62 L58 88 L82 66 L120 104 V150 H0z" fill={dark} />
        </>
      )}
      {kind === 1 &&
        Array.from({ length: 7 }, (_, at) => (
          <path
            key={at}
            d={`M60 74 L${60 + Math.cos(at * 0.9) * 150} ${74 + Math.sin(at * 0.9) * 150} L${60 + Math.cos(at * 0.9 + 0.36) * 150} ${74 + Math.sin(at * 0.9 + 0.36) * 150}z`}
            fill={main}
          />
        ))}
      {kind === 2 &&
        Array.from({ length: 24 }, (_, at) => (
          <rect
            key={at}
            x={(at % 6) * 20}
            y={18 + Math.floor(at / 6) * 20}
            width="20"
            height="20"
            fill={[main, dark, light][Math.floor(rough(index + at) * 3)]}
          />
        ))}
      {kind === 3 && (
        <>
          <path d="M0 110 C30 80 50 120 80 92 S120 80 120 80 V150 H0z" fill={main} />
          <circle cx="30" cy="34" r="12" fill={light} />
          <circle cx="36" cy="30" r="12" fill={dark} />
        </>
      )}
      {/* The hero of every one of them, from behind the scenery. */}
      <g transform={`translate(${46 + (index % 3) * 8} 70)`}>
        <path d="M-15 -9 L-18 -25 L-5 -18z M15 -9 L18 -25 L5 -18z" fill="#574d58" />
        <path
          d="M-20 0 C-20 -26 20 -26 20 0 C20 14 9 20 0 20 C-9 20 -20 14 -20 0z"
          fill="#a39a9c"
        />
        <path
          d="M-19 -1 C-11 -10 -3 -4 0 1 C3 -4 11 -10 19 -1 C15 11 5 8 0 6 C-5 8 -15 11 -19 -1z"
          fill="#3d3540"
        />
        <circle cx="-8.500" cy="0" r="2.600" fill="#fff" />
        <circle cx="8.500" cy="0" r="2.600" fill="#fff" />
        <ellipse cx="0" cy="10" rx="3.400" ry="2.400" fill="#241b26" />
      </g>
      <rect y="108" width="120" height="42" fill="rgb(0 0 0 / .42)" />
      <text x="8" y="126" fill="#fff" fontSize="15" fontWeight="800">
        {words[0]}
      </text>
      <text x="8" y="142" fill={light} fontSize="13" fontWeight="700">
        {words.slice(1).join(' ')}
      </text>
    </svg>
  )
}

const BEST = ['RUMMAGE', 'RUMMIGE', 'ALAN', 'RUMAGE', 'DOCK ST', 'NAN', 'A GATE', 'KEITH']
export const Games = () => {
  const { count, care } = useSection('game', 'games')
  if (!count) return null
  const near = care ? 6 : 5
  return (
    <Part id="games" care={care}>
      <h2>{care ? 'The arcade' : 'Games'}</h2>
      <div className="arcade">
        <ul className="game-list">
          {newest(count, near).map((index) => (
            <li key={index} data-bit>
              <Cover index={index} />
            </li>
          ))}
        </ul>
        {care > 0 && (
          <ol className="scores" data-bit>
            <li>{arcade(count - 1).title}</li>
            {BEST.slice(0, 6).map((_, at) => (
              <li key={at}>
                <b>{BEST[(at + count) % BEST.length]}</b>
                <span>
                  {Math.floor((9 - at) * 41000 + rough(count + at) * 30000).toLocaleString('en-US')}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <Rest count={count} from={near} name={(index) => arcade(index).title} />
    </Part>
  )
}

// ————————————————————————————————————————————————— courses

export const Courses = () => {
  const { count, care } = useSection('course', 'courses')
  if (!count) return null
  const near = care ? 4 : 5
  return (
    <Part id="courses" care={care}>
      <h2>{care ? 'The Rummage Institute' : 'Learn something'}</h2>
      <ul className="course-list">
        {newest(count, near).map((index) => {
          const { title, weeks } = course(index)
          return (
            <li key={index} data-bit>
              {care > 0 && <small>This is to say that somebody has finished</small>}
              <b>{title}</b>
              {care > 0 ? (
                <span className="signed">
                  <svg viewBox="0 0 90 30" aria-hidden>
                    <path d="M4 22C8 4 16 2 15 10 14 17 6 16 9 14c6-3 6 8 11 8 5 0 2-9 6-9 3 0-1 9 3 9s4-9 7-9-2 9 2 9 5-9 8-9-1 9 3 9 5-10 10-9c5 2-3 11-6 7-2-4 8-9 11-5 2 5-6 15-11 14" />
                  </svg>
                  <i>R</i>
                </span>
              ) : (
                <small>{weeks} weeks, taught by me</small>
              )}
            </li>
          )
        })}
      </ul>
      <Rest count={count} from={near} name={(index) => course(index).title} />
    </Part>
  )
}

// ————————————————————————————————————————————————— live cameras

const Camera = ({
  title,
  children,
  watching,
}: {
  title: string
  children: ReactNode
  watching: string
}) => (
  <li data-bit>
    <span className="camera">
      {children}
      <em>Live</em>
      <small>{watching} watching</small>
    </span>
    <b>{title}</b>
  </li>
)

export const Streams = () => {
  const { count, care } = useSection('stream', 'streams')
  const rate = useGame((game) => Math.floor(Math.log10(game.rates.perSecond + 1)))
  // There's one on whoever's looking, and it isn't hidden. It's just last.
  const [at, setAt] = useState({ x: 50, y: 50 })
  if (!count) return null
  const near = care ? 7 : 4
  return (
    <Part id="streams" care={care}>
      <h2>{care ? 'Always on' : 'Live'}</h2>
      <ul
        className="stream-list"
        onPointerMove={({ clientX, clientY }) =>
          care > 0 && setAt({ x: (clientX / innerWidth) * 100, y: (clientY / innerHeight) * 100 })
        }
      >
        {newest(count, near).map((index) => (
          <Camera
            key={index}
            title={stream(index)}
            watching={short(10 ** Math.min(9, rate / 3) * (0.4 + rough(index) * 3))}
          >
            <Shot index={index * 11 + 6} sharp={160} />
          </Camera>
        ))}
        {care > 0 && (
          <Camera title="Whoever’s reading this" watching="1">
            <i className="you" style={{ left: `${at.x}%`, top: `${at.y}%` }} />
          </Camera>
        )}
      </ul>
      <Rest count={count} from={near} name={stream} />
    </Part>
  )
}

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { full, playtime, short } from '../game/numbers'
import type { GameState } from '../game/types'
import { BUTTONS } from '../game/words'
import { sound } from '../fx/sound'
import { drawSea } from '../fx/sea'
import { useFrame, useGame, useRunner } from './runner'

const some = (count: number, one: string, many = `${one}s`) =>
  `${full(count)} ${count === 1 ? one : many}`

/** His own words, at last. */
const write = (
  state: GameState
): { heading?: string; text: string[]; list?: [string, string][] }[] => [
  {
    text: [
      'Hello. My name is Lorem Ipsum, and this is my website. It’s finished.',
      'I was cut out of a book. It was by Cicero and it was about two thousand years old, and whoever did the cutting went straight through the middle of a word. Two of my letters stayed behind. The rest of me went to work.',
      'I did brochures, and menus, and a gym in Leeds. I kept the space warm until somebody had something to say. Then they’d say it, and I’d go. The better the website, the sooner I was gone. I was very good at my job.',
      'So when I got a website of my own, I made sure it was never finished. I’m sorry about the pop-ups.',
    ],
  },
  {
    heading: 'Selected work',
    text: ['Most of what I’ve done was deleted. These are the things I made with you.'],
    list: [
      [
        'One website',
        `It took ${playtime(state.finishedIn)}. You pressed Refresh ${some(state.clicks, 'time')}.`,
      ],
      [
        'A guestbook',
        `${some(state.guestbook.regulars, 'person', 'people')} came back because you kept what they wrote. You binned ${some(state.guestbook.binned, 'other')}.`,
      ],
      [
        'A blog',
        `${some(state.blog.written, 'post')}. You wrote them by hitting the keyboard, and I’ve never been so proud of anything.`,
      ],
      [
        'A button',
        `It said “${BUTTONS[state.tests.label]}” in the end. You called ${some(state.tests.right, 'test')} right and ${full(state.tests.wrong)} wrong. It wandered off now and then, and you fetched it back ${some(state.walk.caught, 'time')}.`,
      ],
      [
        'Some repairs',
        `${some(state.bugs.fixed, 'thing')} broke and you put ${state.bugs.fixed === 1 ? 'it' : 'them'} right. The servers fell over ${some(state.servers.crashed, 'time')}, and you picked them up again.`,
      ],
      ['A planet', `Made of ${some(state.space.swallowed, 'website')}. I’ve put them all back.`],
    ],
  },
  {
    heading: 'Where everybody went',
    text: [
      'John has a whole name now. Marguerite decides things for a living. The phone at 555-0100 rang again on Tuesday. Admin says he’s doing well, but he won’t say what his username is. 300×200 is a photo of the sea.',
      'They were never placeholders. They were just early.',
    ],
  },
  {
    heading: 'About me',
    text: [
      `At the end there, ${short(state.lifetime)} people had visited this website. I counted. They looked at the pictures, and they pressed things, and they went. That’s fine. That’s what a website’s for.`,
      'One person read it.',
      'You’ve been doing it since the first page. You didn’t have to. There was a button, and the button was the game, and every time I said something you stopped and read it. Nobody ever has. It’s sort of the whole idea of me.',
      'So I’ve been thinking. Placeholder text is only what nobody reads. If somebody’s read it, all the way down to here, then it’s just text. And nobody takes out the text.',
      'I think I can stay.',
    ],
  },
]

const WORDS_A_SECOND = 34

const Page = ({ onPublish }: { onPublish: () => void }) => {
  const { game } = useRunner()
  const article = useRef<HTMLElement>(null)
  const words = useRef<{ element: HTMLElement; top: number }[]>([])
  const read = useRef(0)
  const [percent, setPercent] = useState(0)
  const sections = useMemo(() => write(game.state), [game])
  const sea = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const scroller = article.current!.closest('.finish')!
      words.current = [...article.current!.querySelectorAll<HTMLElement>('.w')].map((element) => ({
        element,
        top: element.getBoundingClientRect().top + scroller.scrollTop,
      }))
    }
    measure()
    if (sea.current) drawSea(sea.current)
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  // Words turn to ink at the speed somebody might read them, as far down as the page has been scrolled.
  useFrame((dt) => {
    const scroller = article.current?.closest('.finish')
    if (!scroller || read.current >= words.current.length) return
    const bottom = scroller.scrollTop + scroller.clientHeight
    const line =
      bottom >= scroller.scrollHeight - 30 ? Infinity : bottom - scroller.clientHeight * 0.2
    let left = Math.max(1, Math.round(WORDS_A_SECOND * dt + Math.random() * 0.6))
    let moved = false
    while (
      left > 0 &&
      read.current < words.current.length &&
      words.current[read.current].top < line
    ) {
      words.current[read.current].element.dataset.read = ''
      read.current += 1
      left -= 1
      moved = true
    }
    if (moved) setPercent(Math.floor((100 * read.current) / words.current.length))
  })

  const spell = (text: string) =>
    text.split(' ').map((word, index) => (
      <span key={index} className="w">
        {word}{' '}
      </span>
    ))
  return (
    <article ref={article} className="final">
      <h1>
        <span className="w">Lorem </span>
        <span className="w">Ipsum</span>
      </h1>
      {sections.map(({ heading, text, list }, index) => (
        <section key={index}>
          {heading && <h2>{spell(heading)}</h2>}
          {text.map((one) => (
            <p key={one}>{spell(one)}</p>
          ))}
          {list && (
            <dl>
              {list.map(([what, note]) => (
                <div key={what}>
                  <dt>{spell(what)}</dt>
                  <dd>{spell(note)}</dd>
                </div>
              ))}
            </dl>
          )}
          {index === 2 && (
            <canvas ref={sea} width={300} height={200} aria-label="A photo of the sea" />
          )}
        </section>
      ))}
      <section className="last-task">
        <h2>To do</h2>
        <button disabled={percent < 100} onClick={onPublish}>
          <i className="tick" aria-hidden />
          Publish it
        </button>
        <p className="how-far">
          {percent < 100 ? `You’ve read ${percent}% of it` : 'You’ve read all of it'}
        </p>
      </section>
    </article>
  )
}

/** The list is empty, and the two letters left on it turn out to be his. */
const Launch = ({ quick }: { quick: boolean }) => {
  const { game, startOver, act } = useRunner()
  const [step, setStep] = useState(quick ? 5 : 0)
  const from = useRef<HTMLSpanElement>(null)
  const to = useRef<HTMLSpanElement>(null)
  const [sure, setSure] = useState(false)

  useEffect(() => {
    if (quick) return
    const timers = [1700, 4300, 7200, 10200, 13000].map((when, index) =>
      setTimeout(() => setStep(index + 1), when)
    )
    return () => timers.forEach(clearTimeout)
  }, [quick])

  useEffect(() => {
    if (step !== 2 || quick || !from.current || !to.current) return
    sound.finish()
    // Measured once the name has made room for them.
    to.current.style.transition = 'none'
    const start = from.current.getBoundingClientRect()
    const end = to.current.getBoundingClientRect()
    const size = start.height / end.height
    const fly = to.current.animate(
      [
        {
          transform: `translate(${start.left - end.left}px, ${start.top - end.top}px) scale(${size})`,
          opacity: 1,
        },
        {
          transform: `translate(${(start.left - end.left) * 0.4}px, ${(start.top - end.top) * 1.08}px) scale(${size * 1.35})`,
          opacity: 1,
          offset: 0.45,
        },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 2100, easing: 'cubic-bezier(.6, 0, .2, 1)', fill: 'both' }
    )
    return () => fly.cancel()
  }, [step, quick])

  const visit = () =>
    act((now) => {
      now.visiting = 0
    })

  return (
    <div className="launch" data-step={step}>
      <h1 aria-label={step >= 2 ? 'Dolorem ipsum' : 'Lorem ipsum'}>
        <span ref={to} className="do" aria-hidden>
          do
        </span>
        <span aria-hidden>lorem ipsum</span>
      </h1>
      {!quick && (
        <p className="todo" aria-hidden>
          <span>To </span>
          <span ref={from}>do</span>
        </p>
      )}
      <div className="lines">
        {step >= 3 && <p>Oh. So that’s where they went.</p>}
        {step >= 4 && <p>They were at the top of the list the whole time.</p>}
      </div>
      {step >= 5 && (
        <div className="after">
          <p className="finished-line">
            Site finished <b>100%</b>
          </p>
          <p>
            Read to the end by <b>1</b> person, in {playtime(game.state.finishedIn)}.
          </p>
          <button className="look-back" onClick={visit}>
            Watch it all being built
          </button>
          <p className="doors">
            {/* A full page load, so nothing of the game's is left behind. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/">See Connor’s other work</a>
            {sure ? (
              <button onClick={startOver}>Really? He’ll go back to being Latin.</button>
            ) : (
              <button onClick={() => setSure(true)}>Start again</button>
            )}
          </p>
        </div>
      )}
    </div>
  )
}

export const Finish = () => {
  const { act } = useRunner()
  const launched = useGame((game) => game.has('publish'))
  const [now, setNow] = useState(false)
  return (
    <div className="finish">
      {launched ? (
        <Launch quick={!now} />
      ) : (
        <Page
          onPublish={() => {
            sound.buy()
            setNow(true)
            setTimeout(() => act((game) => game.launch()), 650)
          }}
        />
      )}
    </div>
  )
}

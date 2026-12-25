import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { FRENZY_TIMES, VIRAL_TIMES } from '../game/engine'
import { full, long, short } from '../game/numbers'
import { OPENING, WORN, WORN_WORD } from '../game/story'
import { BARS, BUTTONS, MISSION, PAPERS, PRAISE, WEBSITES } from '../game/words'
import {
  Blog,
  Damage,
  EveryLanguage,
  Feed,
  Languages,
  Pages,
  Photos,
  Shop,
  Sponsors,
  Tests,
} from './Jobs'
import { Photo, Portrait, useSharp } from './parts'
import { siteBox } from './Roamers'
import { useFrame, useGame, useRunner } from './runner'

/** The more work goes into the name, the less there is in it about whose page it was. */
const NAMES: Record<number, string> = {
  1: 'Rummage’s Page',
  2: 'RUMMAGE’S PAGE!',
  3: 'Rummage’s Page',
  4: 'Rummage & Co.',
  5: 'Rummage',
  6: 'Mine',
}

/** A line, a word at a time. One of the words has worn away, until it's `readable`. */
export const Line = ({ line, readable }: { line: string; readable?: boolean }) => (
  <span className="words">
    {line.split(' ').map((word, index) => (
      <span key={index} style={{ animationDelay: `${Math.min(index * 22, 900)}ms` }}>
        {word !== WORN ? (
          word
        ) : readable ? (
          <b className="read">{WORN_WORD}</b>
        ) : (
          // Only as long as the word is. What it said isn't in here to be found.
          <i className="worn" role="img" aria-label="(a word that has worn away)" />
        )}{' '}
      </span>
    ))}
  </span>
)

/** Whatever the raccoon has to say. It is the only paragraph on the site. */
export const Says = () => {
  // Looking back, it says whatever it said at the time.
  const line = useGame((game) =>
    game.visiting < 0 ? game.state.line : (game.latest()?.says ?? OPENING)
  )
  return (
    <div className="say">
      <p key={line} aria-live="polite">
        <Line line={line} />
      </p>
    </div>
  )
}

/** The number. It runs up to where it should be instead of jumping, and right down at the end. */
export const Counter = ({ exact, brief }: { exact?: boolean; brief?: boolean }) => {
  const { game } = useRunner()
  const out = useRef<HTMLSpanElement>(null)
  const shown = useRef(game.state.visits)
  const write = exact ? full : brief ? short : long
  const [first] = useState(() => write(game.state.visits))
  useFrame((dt) => {
    const { visits, era } = game.state
    const gap = visits - shown.current
    if (era === 8 && shown.current > visits) {
      // Down through every size it has ever been.
      const from = Math.log10(shown.current + 1)
      const to = Math.log10(visits + 1)
      const next = from + (to - from) * Math.min(1, dt * 1.5)
      shown.current = next - to < 0.004 ? visits : 10 ** next - 1
    } else shown.current = Math.abs(gap) < 1 ? visits : shown.current + gap * Math.min(1, dt * 14)
    if (!out.current) return
    const text = write(shown.current)
    if (out.current.textContent !== text) out.current.textContent = text
    out.current.style.setProperty('--long', String(text.length))
  })
  return (
    <span ref={out} className="number" suppressHydrationWarning>
      {first}
    </span>
  )
}

const PACE = 165
/** Takes the button off after somebody, anywhere on the site that can be seen, then home again. */
const useWalk = (out: boolean) => {
  const button = useRef<HTMLButtonElement>(null)
  const [still] = useState(
    () => typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const walk = useRef({ x: 0, y: 0, toX: 0, toY: 0, look: 0, home: { x: 0, y: 0, w: 0, h: 0 } })
  useFrame((dt, now) => {
    const at = walk.current
    const element = button.current
    if (!element || (!out && !at.x && !at.y)) return
    if (out && now > at.look) {
      at.look = now + 500
      const { left, top, width, height } = element.getBoundingClientRect()
      at.home = { x: left - at.x, y: top - at.y, w: width, h: height }
    }
    if (!out) {
      at.toX = 0
      at.toY = 0
      at.look = 0
    }
    const dx = at.toX - at.x
    const dy = at.toY - at.y
    const away = Math.hypot(dx, dy)
    const step = out ? PACE * (still ? 0.4 : 1) * dt : Math.max(4, away * 9 * dt)
    if (away <= step) {
      at.x = at.toX
      at.y = at.toY
      if (out) {
        const site = siteBox()
        const { x, y, w, h } = at.home
        at.toX = site.left + 20 + Math.random() * Math.max(1, site.width - w - 40) - x
        at.toY = site.top + 20 + Math.random() * Math.max(1, site.height - h - 60) - y
      }
    } else {
      at.x += (dx / away) * step
      at.y += (dy / away) * step
    }
    element.style.translate = at.x || at.y ? `${at.x.toFixed(1)}px ${at.y.toFixed(1)}px` : ''
  })
  return button
}

export const Refresh = ({ small }: { small?: boolean }) => {
  const { act, game } = useRunner()
  const label = useGame((now) => (now.shows('tests') ? now.state.tests.label : 0))
  const out = useGame((now) => !small && now.state.walk.out > 0)
  const button = useWalk(out)
  const held = useRef({ wait: 0, repeat: 0, did: false })
  const stop = () => {
    clearTimeout(held.current.wait)
    clearInterval(held.current.repeat)
  }
  useEffect(() => stop, [])
  return (
    <button
      ref={button}
      className={small ? 'refresh-small' : 'refresh'}
      data-out={out || undefined}
      onPointerDown={() => {
        stop()
        if (out) act((now) => now.catchButton())
        held.current.did = false
        if (!game.has('hold') || game.state.era > 7) return
        held.current.wait = window.setTimeout(() => {
          held.current.did = true
          held.current.repeat = window.setInterval(() => act((now) => now.refresh()), 135)
        }, 260)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
      onClick={() => {
        // The end of a long press is not one more.
        if (held.current.did) held.current.did = false
        else act((now) => now.refresh())
      }}
    >
      <span>{BUTTONS[label]}</span>
    </button>
  )
}

export const Rate = () => {
  const perSecond = useGame((game) => short(game.rates.perSecond))
  const perClick = useGame((game) => short(game.rates.perClick))
  const lucky = useGame((game) => Math.ceil(game.state.frenzy))
  const viral = useGame((game) => Math.ceil(game.state.viral))
  const human = useGame((game) => Math.ceil(game.state.captcha.verified))
  const over = useGame((game) => game.state.era >= 8)
  if (over) return null
  return (
    <p className="rate">
      <b>{perClick}</b> a click
      {perSecond !== '0' && (
        <>
          , <b>{perSecond}</b> a second
        </>
      )}
      {lucky > 0 && (
        <em className="hot">
          Lucky! ×{FRENZY_TIMES} for {lucky}s
        </em>
      )}
      {viral > 0 && (
        <em className="hot">
          Viral! ×{VIRAL_TIMES} for {viral}s
        </em>
      )}
      {human > 0 && <em className="hot">All people! ×3 for {human}s</em>}
      <Damage />
    </p>
  )
}

/** Patting it counts as a visit. */
const Picture = () => {
  const { act } = useRunner()
  const sharp = useSharp()
  // The page goes back to how it was at the end, but the raccoon has to sit and watch.
  const kept = useGame((game) => game.state.era === 8 && game.visiting < 0)
  const paid = useGame((game) => game.shows('paid')) || kept
  return (
    <button
      className="pic"
      data-sample={!paid || undefined}
      aria-label="Rummage, a raccoon. Give it a pat"
      onClick={() => act((game) => game.refresh())}
    >
      <Portrait sharp={kept ? undefined : sharp} mood={kept ? 'rest' : 'smile'} />
    </button>
  )
}

const SECTIONS = [
  ['photos', 'photo', 'Photos'],
  ['blog', 'blog', 'Blog'],
  ['feed', 'feed', 'Feed'],
  ['tests', 'tests', 'Buttons'],
  ['sponsors', 'sponsors', 'Sponsors'],
  ['pages', 'page', 'Pages'],
  ['shop', 'shop', 'Shop'],
  ['team', 'team', 'Team'],
] as const

const SEARCHES = [
  'how to boil an egg',
  'is it tuesday',
  'is it still good',
  'what day do the bins go out',
  'egg',
]
const Search = () => {
  const at = useGame((game) => Math.floor(game.state.playedFor / 5) % SEARCHES.length)
  return (
    <span className="search" aria-hidden>
      <svg viewBox="0 0 16 16" width="14" height="14">
        <path
          d="M7 2a5 5 0 1 0 0 10A5 5 0 0 0 7 2zm3.6 8.6L14.5 14.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      <span key={at}>{SEARCHES[at]}</span>
    </span>
  )
}

const Nav = () => {
  const mods = useGame((game) =>
    SECTIONS.filter(([, id]) => game.shows(id))
      .map(([mod]) => mod)
      .join()
  )
  const needy = useGame(({ state }) =>
    state.era > 7
      ? ''
      : [
          state.blog.rest <= 0 && 'blog',
          state.tests.now && state.tests.now.picked < 0 && 'tests',
          state.feed.trend && state.feed.trend.picked < 0 && 'feed',
        ]
          .filter(Boolean)
          .join()
  )
  const search = useGame((game) => game.shows('search'))
  return (
    <nav className="nav">
      {SECTIONS.filter(([mod]) => mods.split(',').includes(mod)).map(([mod, , title]) => (
        <a
          key={mod}
          href={`#${mod}`}
          data-needy={needy.split(',').includes(mod) || undefined}
          onClick={(event) => {
            event.preventDefault()
            document.getElementById(mod)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }}
        >
          {title}
        </a>
      ))}
      {search && <Search />}
    </nav>
  )
}

// ————————————————————————————————————————————————— everything else that ends up on a website

/** Stacked up at first. Once somebody has designed it, they take turns. */
const Bars = ({ stacked }: { stacked: boolean }) => {
  const count = useGame((game) => Math.min(game.count('bar'), BARS.length))
  const turn = useGame((game) => (stacked ? 0 : Math.floor(game.state.playedFor / 6)))
  if (!count) return null
  const from = stacked ? 0 : turn % count
  return (
    <div className="bars">
      {BARS.slice(from, stacked ? count : from + 1).map(([text, button], index) => (
        <div key={text} className="notice" data-paint={(from + index) % 5}>
          <span>{text}</span>
          <u>{button}</u>
          {!stacked && count > 1 && (
            <small>
              {from + 1} of {count}
            </small>
          )}
        </div>
      ))}
    </div>
  )
}

/** Everybody who works here. None of them has asked about wages twice. */
const STAFF = [
  ['pigeon', 'Pigeon', 'Writing'],
  ['mole', 'Mole', 'Repairs'],
  ['frog', 'Frog', 'Pop-ups'],
  ['goose', 'Goose', 'Buttons'],
  ['parrot', 'Parrot', 'Sponsors'],
  ['cat', 'Cat', 'The Feed'],
  ['dog', 'Dog', 'Questions'],
] as const

const Team = () => {
  const hired = useGame((game) =>
    STAFF.filter(([id]) => game.shows(id))
      .map(([id]) => id)
      .join()
  )
  const jumping = useGame((game) => game.count('team'))
  const sharp = useSharp()
  return (
    <section id="team" className="mod mod-team team">
      <header>
        <h2>The team</h2>
        {jumping > 0 && <span className="takes">{full(jumping * 3)} cousins in the air</span>}
      </header>
      <div className="mod-body">
        <ul className="staff">
          {STAFF.filter(([id]) => hired.split(',').includes(id)).map(([id, title, does]) => (
            <li key={id}>
              <Photo name={id} sharp={Math.min(sharp, 160)} alt={title} />
              <b>{title}</b>
              <span>{does}</span>
            </li>
          ))}
        </ul>
        {jumping > 0 && (
          <div className="jumping" data-many={jumping > 24 || undefined}>
            {Array.from({ length: jumping }, (_, index) => (
              <Photo
                key={index}
                name="team"
                sharp={Math.min(sharp, jumping > 24 ? 100 : 160)}
                alt="Three raccoons, jumping"
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

const Praise = () => {
  const at = useGame((game) => Math.floor(game.state.playedFor / 7) % PRAISE.length)
  const [quote, from] = PRAISE[at]
  return (
    <blockquote className="praise">
      <span className="stars" aria-label="Five stars">
        ★★★★★
      </span>
      <p key={at}>“{quote}”</p>
      <cite>{from}</cite>
    </blockquote>
  )
}

/** Eleven minutes and four seconds, and one grape. */
const Video = () => {
  const at = useGame((game) => Math.floor(game.state.playedFor) % 664)
  const sharp = useSharp()
  const clock = `${Math.floor(at / 60)}:${String(at % 60).padStart(2, '0')}`
  return (
    <div className="video" style={{ '--part': at / 664 } as CSSProperties}>
      <Portrait sharp={sharp} />
      <span>
        <b>Me, washing a grape (full film)</b>
        <small>{clock} / 11:04</small>
      </span>
      <i />
    </div>
  )
}

const Newsletter = () => {
  const due = useGame(({ state }) => state.blog.echoes.length)
  return (
    <div className="newsletter">
      <b>Get me in your inbox</b>
      <p>{due ? 'The next one’s going out now.' : 'Every post, again, at your house.'}</p>
      <span className="field">somebodysmother@home.com</span>
      <span className="btn">Subscribed</span>
    </div>
  )
}

const Press = () => {
  const count = useGame((game) => game.count('press'))
  return (
    <p className="press">
      <span>As seen in</span>
      {PAPERS.slice(0, count).map((paper) => (
        <b key={paper}>{paper}</b>
      ))}
    </p>
  )
}

const TALL = 40
/** What it is worth, and where it's been. It has only been the one way. */
const Shares = () => {
  const [log, setLog] = useState<number[]>([])
  const at = useGame((game) => Math.floor(game.state.playedFor / 1.5))
  const price = useGame((game) => 40 * Math.log10(game.state.lifetime + 10))
  const [was, setWas] = useState(-1)
  if (was !== at) {
    // A new price every second and a half. It wobbles, or it wouldn't look like money.
    setWas(at)
    setLog([...log.slice(-40), price + Math.sin(at * 2.3) * 3 + Math.sin(at * 0.7) * 5])
  }
  const low = Math.min(...log)
  const high = Math.max(...log, low + 1)
  const points = log
    .map(
      (one, index) =>
        `${(index / 40) * 160},${TALL - ((one - low) / (high - low)) * (TALL - 4) - 2}`
    )
    .join(' ')
  const last = log.at(-1) ?? price
  const up = last >= (log.at(-2) ?? last)
  return (
    <div className="shares">
      <b>RMGE</b>
      <svg viewBox={`0 0 160 ${TALL}`} width="160" height={TALL} aria-hidden>
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <span data-up={up || undefined}>
        {up ? '▲' : '▼'} ${last.toFixed(2)}
      </span>
    </div>
  )
}

/** Which bit: an eye, the other eye, the nose, an ear. Mostly eyes. */
const SLICES = [
  [50, 42],
  [24, 40],
  [78, 40],
  [50, 50],
  [28, 41],
  [16, 12],
  [74, 41],
]

const Weight = () => {
  const count = useGame((game) => game.count('huge'))
  const looking = useGame((game) => game.shows('scales'))
  const blind = useGame((game) => game.shows('unweigh'))
  const weight = 4.2 * 1.34 ** count
  const heavy = weight > 1000
  const text = blind
    ? 'Page weight: we’re not looking'
    : looking
      ? `Page weight: ${heavy ? `${short(weight / 1000)} tonnes` : `${Math.round(weight)} kg`}`
      : `Page weight: ${heavy ? `${short(weight / 1000)} GB` : `${Math.round(weight)} MB`}`
  return (
    <div className="weight">
      {/* Every one of them. There's only room for a bit of each. */}
      <div className="slices" style={{ '--many': Math.ceil(Math.sqrt(count)) } as CSSProperties}>
        {Array.from({ length: count }, (_, at) => (
          <span
            key={at}
            style={
              {
                '--x': SLICES[at % SLICES.length][0],
                '--y': SLICES[at % SLICES.length][1],
              } as CSSProperties
            }
          >
            <Photo name="me" />
          </span>
        ))}
      </div>
      <b>{text}</b>
      <p>
        {full(count)} enormous {count === 1 ? 'photo' : 'photos'} of me. This is a bit of{' '}
        {count === 1 ? 'it' : 'each'}.
      </p>
    </div>
  )
}

/** Somebody else's website, once. */
const Bought = () => {
  const count = useGame((game) => game.count('acquire'))
  return (
    <div className="bought">
      {WEBSITES[0].slice(0, count).map((name) => (
        <span key={name}>
          <b>{name}</b>
          <small>A Rummage company</small>
        </span>
      ))}
    </div>
  )
}

const Foot = () => {
  const changes = useGame((game) => {
    const { done, owned } = game.state
    const all = Object.values(owned).reduce((sum, count) => sum + count, 0)
    return Object.keys(done).filter((id) => game.shows(id)).length + all
  })
  return (
    <footer className="foot">
      <span>Changed {full(changes)} times</span>
      <span>Last updated just now</span>
      <span>Not finished yet</span>
    </footer>
  )
}

type Letters = { element: HTMLElement; x: number; y: number; near: number; was: string }

/** Letters that know when somebody is close. The big number feels every click as well. */
const Alive = () => {
  const { game } = useRunner()
  const at = useRef({ x: -9999, y: -9999, look: 0, kick: 0, letters: [] as Letters[] })
  const [still] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const now = at.current
    const move = ({ clientX, clientY }: PointerEvent) => {
      now.x = clientX
      now.y = clientY
    }
    const off = game.on(({ type }) => {
      if (type === 'click') now.kick = 1
    })
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      off()
      window.removeEventListener('pointermove', move)
      for (const { element } of now.letters) element.style.fontVariationSettings = ''
    }
  }, [game])
  useFrame((dt, now) => {
    const me = at.current
    if (still) return
    if (now > me.look) {
      me.look = now + 400
      const found = document.querySelectorAll<HTMLElement>(
        '.pc .name, .pc .mod h2, .pc .refresh > span, .pc .count .number'
      )
      me.letters = [...found].map((element) => {
        const { left, top, width, height } = element.getBoundingClientRect()
        const old = me.letters.find((one) => one.element === element)
        const middle = { x: left + width / 2, y: top + height / 2 }
        return { element, ...middle, near: old?.near ?? 0, was: old?.was ?? '' }
      })
    }
    me.kick = Math.max(0, me.kick - dt * 5)
    for (const [index, one] of me.letters.entries()) {
      const { element } = one
      const pressed = element.className === 'number' || element.parentElement?.matches('.refresh')
      const breath = 0.1 + Math.sin(now / 900 + index * 1.7) * 0.1
      const reach = Math.max(0, 1 - Math.hypot(one.x - me.x, one.y - me.y) / 460)
      const target = Math.max(breath, reach, pressed ? me.kick : 0)
      one.near += (target - one.near) * Math.min(1, dt * (target > one.near ? 16 : 7))
      const width = Math.round(70 + one.near * (element.className === 'number' ? 30 : 55))
      const text = `'wdth' ${width}, 'wght' ${Math.round((500 + one.near * 400) / 20) * 20}`
      if (text !== one.was) element.style.fontVariationSettings = text
      one.was = text
    }
  })
  return null
}

/** The website. What is on it goes by the list, and so does how well each part is looked after. */
export const Site = () => {
  const name = useGame((game) => NAMES[game.care().hero])
  const moving = useGame((game) => game.care().type > 5)
  const stacked = useGame((game) => game.care().strips < 5)
  const has = useGame((game) => game.features()).split(' ')
  const leaving = useGame((game) => game.state.era >= 8)
  const on = (id: string) => has.includes(id)
  return (
    <div className="page">
      {moving && <Alive />}
      {on('bar') && <Bars stacked={stacked} />}
      {on('menu') && <Nav />}
      <div className="hero">
        <div className="masthead">
          {on('title') && <h1 className="name">{name}</h1>}
          {on('language') && <Languages />}
        </div>
        <div className="me">
          {on('picture') && <Picture />}
          <Says />
        </div>
        {on('mission') && <p className="mission">{MISSION}</p>}
        <div className="act">
          <div className="count">
            <span className="label">You are visitor number</span> <Counter exact={leaving} />
          </div>
          <Rate />
          <Refresh />
          {on('share') && <Share />}
        </div>
      </div>
      {on('press') && <Press />}
      {on('shares') && !leaving && <Shares />}
      <div className="mods">
        {on('photo') && <Photos />}
        {on('blog') && <Blog />}
        {on('feed') && <Feed />}
        {on('tests') && <Tests />}
        {on('sponsors') && <Sponsors />}
        {on('page') && <Pages />}
        {on('shop') && <Shop />}
        {(on('team') || STAFF.some(([id]) => on(id))) && <Team />}
        {on('reviews') && <Praise />}
        {on('video') && <Video />}
        {on('newsletter') && <Newsletter />}
      </div>
      <div className="extras">
        {on('huge') && !leaving && <Weight />}
        {on('acquire') && <Bought />}
        {on('language') && <EveryLanguage />}
      </div>
      {on('menu') && !leaving && <Foot />}
    </div>
  )
}

/** Eleven of them. One is just a leaf. */
const SHARES = ['f', 'x', 'in', 'P', '@', '✉', '#', '☎', '+', '…', '❧']
const Share = () => (
  <div className="share" aria-hidden>
    {SHARES.map((letter, index) => (
      <i key={letter} data-paint={index % 6}>
        {letter}
      </i>
    ))}
  </div>
)

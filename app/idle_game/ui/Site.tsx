import { LATIN } from '../game/story'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SERVER_BUSY } from '../game/engine'
import { full, long, short } from '../game/numbers'
import {
  BACKLINKS,
  BARS,
  BUTTONS,
  KEYWORDS,
  LIBRARIES,
  MISSIONS,
  PRAISE,
  STICKERS,
  WEBSITES,
} from '../game/words'
import { Blog, Feed, Guestbook, Servers, Tests, Work } from './Jobs'
import { Sprite } from './parts'
import { siteBox } from './Roamers'
import { useFrame, useGame, useRunner } from './runner'
import { drawSea } from '../fx/sea'

/** The more work goes into a name, the less of it there is. */
const NAMES: Record<number, string> = {
  1: 'Lorem Ipsum',
  2: 'Lorem Ipsum!',
  3: 'Lorem Ipsum',
  4: 'Lorem Ipsum & Co.',
  5: 'Lorem',
  6: 'L.',
}

/** Whatever Lorem has to say. It is the only paragraph on the site, and it is him. */
export const Lorem = () => {
  // Looking back, he says whatever he said about it at the time.
  const line = useGame((game) =>
    game.visiting < 0 ? game.state.line : (game.latest()?.says ?? LATIN)
  )
  return (
    <div className="say">
      <p key={line} className="lorem" aria-live="polite">
        {line.split(' ').map((word, index) => (
          <span key={index} style={{ animationDelay: `${Math.min(index * 22, 900)}ms` }}>
            {word}{' '}
          </span>
        ))}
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
  const label = useGame((now) => (now.shows('experiment') ? now.state.tests.label : 0))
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
        if (!game.has('wedge') || game.state.era > 7) return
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
  const hot = useGame((game) => game.state.frenzy > 0)
  const human = useGame((game) => game.state.captcha.verified > 0)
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
      {hot && <em className="hot">Feature! ×5</em>}
      {human && <em className="hot human">Human! ×3</em>}
    </p>
  )
}

const Picture = () => {
  const real = useGame((game) => game.state.era === 8 && game.state.ending >= 7)
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (real && canvas.current) drawSea(canvas.current)
  }, [real])
  return (
    <figure className="pic" data-real={real || undefined}>
      {real ? (
        <canvas ref={canvas} width={300} height={200} aria-label="A photo of the sea" />
      ) : (
        <span>300 × 200</span>
      )}
    </figure>
  )
}

const Nav = () => {
  const mods = useGame((now) =>
    (
      [
        ['work', 'work1', 'Work'],
        ['guestbook', 'guestbook', 'Guestbook'],
        ['blog', 'blog', 'Blog'],
        ['tests', 'experiment', 'Tests'],
        ['servers', 'servers', 'Servers'],
        ['feed', 'feed', 'Feed'],
      ] as const
    )
      .filter(([, id]) => now.shows(id))
      .map((one) => one.join('/'))
      .join()
  )
  const needy = useGame((now) => {
    const { state } = now
    const { trend } = state.feed
    return [
      state.guestbook.queue.length > 4 && 'guestbook',
      state.blog.options.length && 'blog',
      !now.has('jane') &&
        state.tests.list.some((one) => one.picked < 0 && now.early(one) < 0.35) &&
        'tests',
      state.servers.list.some(({ load, down }) => !down && load > SERVER_BUSY) && 'servers',
      trend && state.stock[trend] && 'feed',
    ]
      .filter(Boolean)
      .join()
  })
  if (!mods.includes(',')) return null
  return (
    <nav className="nav">
      {mods.split(',').map((one) => {
        const [mod, , title] = one.split('/')
        return (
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
        )
      })}
    </nav>
  )
}

// ————————————————————————————————————————————————— everything else that ends up on a website

const Stickers = () => {
  const count = useGame((game) => game.count('sticker'))
  return (
    <div className="stickers" aria-hidden>
      {Array.from({ length: Math.min(count, 40) }, (_, index) => {
        const [top, bottom] = STICKERS[(index * 7) % STICKERS.length].split('|')
        return (
          <span
            key={index}
            className="sticker"
            data-shape={(index * 3) % 4}
            data-paint={(index * 5) % 6}
            style={{ '--turn': `${((index * 37) % 31) - 15}deg` } as CSSProperties}
          >
            {top}
            <b>{bottom}</b>
          </span>
        )
      })}
    </div>
  )
}

const Ticker = () => (
  <div className="ticker" aria-hidden>
    <div>
      {[0, 1].map((copy) => (
        <p key={copy}>
          {[
            'This is the moving bit',
            'You are here',
            'So am I',
            'Please sign the guestbook',
            'Please',
            'Lorem ipsum dolor sit amet and so on',
            'It goes round again in a second',
            'Here it goes',
          ].map((text) => (
            <span key={text}>{text}</span>
          ))}
        </p>
      ))}
    </div>
  </div>
)

const Tags = () => {
  const count = useGame((game) => game.count('keyword'))
  return (
    <div className="tags">
      {KEYWORDS.slice(0, Math.min(count, KEYWORDS.length)).map((word, index) => (
        <span key={word} style={{ fontSize: `${0.8 + ((index * 7) % 6) * 0.14}em` }}>
          {word}
        </span>
      ))}
    </div>
  )
}

const Backlinks = () => {
  const count = useGame((game) => game.count('backlink'))
  return (
    <p className="backlinks">
      <b>Our friends:</b>
      {Array.from({ length: Math.min(count, 48) }, (_, index) => (
        <span key={index}>{BACKLINKS[index % BACKLINKS.length]}</span>
      ))}
    </p>
  )
}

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
          <i>×</i>
        </div>
      ))}
    </div>
  )
}

const Team = () => {
  const count = useGame((game) => game.count('intern'))
  return (
    <div className="team">
      {Array.from({ length: Math.min(count, 14) }, (_, index) => (
        <span key={index} style={{ '--turn': `${index * 47}deg` } as CSSProperties}>
          <Sprite name="john" size={26} />
        </span>
      ))}
      <p>
        <b>{count}</b> {count === 1 ? 'intern' : 'interns'}, all called Firstname
      </p>
    </div>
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

const CHATS = [
  'Hi! This is 555-0100. How can I help?',
  'I’ve been waiting for someone to press that.',
  'Is it about the phone? Is it ringing? I can’t tell from here.',
  'I was in a film once. A detective wrote me on a napkin.',
  'Thank you for holding. I’m holding too.',
  'You’re the first person to ask me anything. Ask me anything.',
]
const Chat = () => {
  const [said, setSaid] = useState(-1)
  return (
    <div className="chat">
      {said >= 0 && <p key={said}>{CHATS[said % CHATS.length]}</p>}
      <button onClick={() => setSaid((count) => count + 1)} aria-label="Chat with 555-0100">
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden>
          <path
            d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"
            fill="currentColor"
          />
        </svg>
      </button>
    </div>
  )
}

const Consent = () => {
  const [hidden, setHidden] = useState(false)
  if (hidden) return null
  return (
    <div className="consent">
      <p>We’d like to remember you. It’s only a small file.</p>
      <button className="btn yes" onClick={() => setHidden(true)}>
        Accept
      </button>
      <button className="btn" onClick={() => setHidden(true)}>
        Accept, but sadly
      </button>
    </div>
  )
}

const Weight = () => {
  const count = useGame((game) => game.count('library'))
  const looking = useGame((game) => game.shows('scales'))
  const blind = useGame((game) => game.shows('unweigh'))
  const weight = 4.2 * 1.34 ** count
  const text = blind
    ? 'Page weight: we’re not looking'
    : looking
      ? `Page weight: ${weight > 1000 ? `${short(weight / 1000)} tonnes` : `${Math.round(weight)} kg`}`
      : `Page weight: ${weight > 1000 ? `${short(weight / 1000)} GB` : `${Math.round(weight)} MB`}`
  return (
    <div className="weight">
      <b>{text}</b>
      <span>
        {Array.from(
          { length: Math.min(count, 14) },
          (_, index) => LIBRARIES[(count - index + 40) % LIBRARIES.length]
        ).join(', ')}
      </span>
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
          <small>A Lorem Ipsum company</small>
        </span>
      ))}
    </div>
  )
}

const Foot = () => {
  const version = useGame((game) => {
    const { done, owned } = game.state
    const all = Object.values(owned).reduce((sum, count) => sum + count, 0)
    return `0.${Object.keys(done).filter((id) => game.shows(id)).length}.${all}`
  })
  return (
    <footer className="foot">
      <span>Version {version}</span>
      <span>Last updated just now</span>
      <span>
        Read to the end by <b>0</b> people
      </span>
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
  const second = on('guestbook') || on('blog')
  return (
    <div className="page">
      {moving && <Alive />}
      {on('bar') && <Bars stacked={stacked} />}
      {on('ticker') && <Ticker />}
      {on('acme') && (
        <div className="sponsor">
          <b>ACME</b> Anvils, holes, and ads for anvils and holes. <u>Since for ever.</u>
        </div>
      )}
      <div className="hero">
        <div className="masthead">
          {on('title') && <h1 className="name">{name}</h1>}
          {on('sign') && <span className="sign">Almost finished</span>}
          {on('award') && (
            <span className="award">
              <Sprite name="star" size={26} />
              <b>
                Best website
                <br />
                1st of 1
              </b>
            </span>
          )}
        </div>
        {on('picture') && <Picture />}
        <Lorem />
        {on('mission') && <p className="mission">{MISSIONS}</p>}
        <div className="act">
          <div className="count">
            <span className="label">You are visitor number</span> <Counter exact={leaving} />
          </div>
          <Rate />
          <Refresh />
          {on('share') && (
            <div className="share" aria-hidden>
              {['a', 'b', 'c', '@', '#', '&', '!', '?', '%', '+', '…'].map((letter, index) => (
                <i key={letter} data-paint={index % 6}>
                  {letter}
                </i>
              ))}
            </div>
          )}
        </div>
      </div>
      {on('rule') && <hr className="rule" />}
      {second && <Nav />}
      <div className="mods">
        {on('servers') && <Servers />}
        {on('feed') && <Feed />}
        {on('experiment') && <Tests />}
        {on('blog') && <Blog />}
        {on('guestbook') && <Guestbook />}
        {on('work1') && <Work />}
        {on('intern') && <Team />}
        {on('praise') && <Praise />}
        {on('autoplay') && (
          <div className="video">
            <i />
            <span>Your video will play after this video</span>
          </div>
        )}
        {on('newsletter') && (
          <div className="newsletter">
            <b>Join 40,000 readers called test@test.com</b>
            <span className="field">test@test.com</span>
            <span className="btn">Subscribed</span>
          </div>
        )}
      </div>
      <div className="extras">
        {on('sticker') && <Stickers />}
        {on('keyword') && <Tags />}
        {on('backlink') && <Backlinks />}
        {on('library') && !leaving && <Weight />}
        {on('acquire') && <Bought />}
      </div>
      {second && !leaving && <Foot />}
      {on('consent') && !leaving && <Consent />}
      {on('chat') && !leaving && <Chat />}
    </div>
  )
}

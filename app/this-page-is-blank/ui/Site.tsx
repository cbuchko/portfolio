import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { SIGN, WORN, WORN_WORD } from '../game/story'
import { full, long, short } from '../game/numbers'
import { film } from '../game/captions'
import { SUBTITLES } from '../game/more'
import { shot } from '../game/shots'
import { draft, GOODS_NAMES, LANGUAGES } from '../game/words'
import * as blogging from '../game/jobs/blog'
import type { Post } from '../game/types'
import { combined, website } from '../game/websites'
import { Mashed, MiniSite } from './MiniSite'
import { ContactSheet, Goods, Logo, Part, Photo, Portrait, Shot, company, Words } from './parts'
import { pages } from './late'
import { useFrame, useGame, usePageFrame, useRunner, write, usePhone } from './runner'

const Arcade = pages.part((all) => all.Arcade)
const Asked = pages.part((all) => all.Asked)
const Cameras = pages.part((all) => all.Cameras)
const Globe = pages.part((all) => all.Globe)
const Lenses = pages.part((all) => all.Lenses)
const Pond = pages.part((all) => all.Pond)
const Farm = pages.part((all) => all.Farm)
const Search = pages.part((all) => all.Search)
const Stickers = pages.part((all) => all.Stickers)

/** How big the missing word is when the letters are 23 high. Everything here's drawn to fit that. */
const WIDE = 192.2
const HIGH = 32.2
/** Where the cloth goes: once over it quickly from the left, then back the other way, properly. */
const RUBS = [
  'M-6 24 14 4 12 30 40 3 37 31 68 2 63 30 96 4 91 31 124 2 120 30 152 4 147 31 178 3 176 30 200 8',
  'M200 22 172 4 176 30 146 4 148 30 118 3 120 30 90 4 92 31 62 3 64 30 34 4 36 30 8 4-8 28',
]

const Rubs = ({ stroke }: { stroke: string }) => (
  <g className="rubs" stroke={stroke} fill="none" strokeLinecap="round" strokeLinejoin="round">
    {RUBS.map((path) => (
      <path key={path} d={path} pathLength="1" />
    ))}
  </g>
)

/**
 * What a paw does to paint. There's nothing under it that could be made out, because the word isn't
 * there: only once somebody `cleans` it does it come through, a bit at a time, wherever it's rubbed.
 */
const Smudge = ({ cleans }: { cleans?: boolean }) => {
  const id = cleans ? 'cleaned' : 'smudged'
  const room = {
    maskUnits: 'userSpaceOnUse',
    x: -20,
    y: -14,
    width: WIDE + 40,
    height: 62,
  } as const
  return (
    <svg className="smudge" viewBox={`0 0 ${WIDE} ${HIGH}`} aria-hidden>
      <defs>
        <filter
          id={id}
          x="-8%"
          y="-30%"
          width="116%"
          height="160%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".014 .34"
            numOctaves="3"
            seed="7"
            result="lines"
          />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 4.35" result="streaks" />
          <feTurbulence type="fractalNoise" baseFrequency=".9 .7" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -8 5.3" result="flecks" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="lines"
            scale="16"
            xChannelSelector="R"
            yChannelSelector="A"
          />
          <feGaussianBlur stdDeviation="3.2 .35" />
          <feComposite in2="streaks" operator="in" />
          <feComposite in2="flecks" operator="in" />
        </filter>
        {cleans && (
          <>
            <mask id="uncleaned" {...room}>
              <rect {...room} fill="#fff" />
              <Rubs stroke="#000" />
            </mask>
            <mask id="uncovered" {...room}>
              <Rubs stroke="#fff" />
            </mask>
          </>
        )}
      </defs>
      {cleans && (
        <>
          <text mask="url(#uncovered)" y="22.7" textLength={WIDE - 0.92} fill="currentColor">
            {WORN_WORD}
          </text>
          {/* Whatever the cloth didn't quite get to. */}
          <text className="rest" y="22.7" textLength={WIDE - 0.92} fill="currentColor">
            {WORN_WORD}
          </text>
        </>
      )}
      <g mask={cleans ? 'url(#uncleaned)' : undefined} className="paint">
        <path
          filter={`url(#${id})`}
          fill="currentColor"
          d="M2 7 52 5l62 2 74-2 3 8-4 13-55-1-70 2-57-2-5-9z"
        />
      </g>
    </svg>
  )
}

/**
 * The warning that was here before anybody was. One word of it's gone, until it isn't. `cleans` is
 * for the very end, when we're the ones leaving it for whoever's next.
 */
export const Sign = ({ cleans }: { cleans?: boolean }) => {
  const { finished } = useRunner()
  const [before, after] = SIGN.split(WORN)
  return (
    <p className="sign">
      {before}
      {/* Nobody can rub it out once they've read it. */}
      {finished && !cleans ? (
        WORN_WORD
      ) : (
        <span className="worn" role="img" aria-label="a word that’s been rubbed out">
          <Smudge cleans={cleans} />
        </span>
      )}
      {after}
    </p>
  )
}

// ————————————————————————————————————————————————— the button

const HOLD_AFTER = 0.28
const HOLD_EVERY = 0.12

/** `main` is the one that's on the page. */
const Refresh = ({ main }: { main?: boolean }) => {
  const runner = useRunner()
  const { act, game } = runner
  const held = useRef(-1)
  const button = useRef<HTMLButtonElement>(null)
  const warmth = useRef('')
  const press = () => act((now) => now.press())
  useFrame((dt) => {
    const heat = game.state.heat.toFixed(2)
    if (heat !== warmth.current) button.current?.style.setProperty('--heat', heat)
    warmth.current = heat
    // It's woken up by whoever presses it.
    if (held.current < 0) return game.state.heat > 0 ? 0.05 : Infinity
    held.current += dt
    if (!game.has('hold')) return
    while (held.current > HOLD_AFTER) {
      held.current -= HOLD_EVERY
      press()
    }
  })
  useEffect(() => {
    const view = button.current?.closest('.view')
    if (!main || !button.current || !view) return
    const watch = new IntersectionObserver(
      (all) => {
        const away = !all.at(-1)!.isIntersecting
        if (away === runner.away) return
        runner.away = away
        runner.draw()
      },
      { root: view, rootMargin: '-20px 0px' }
    )
    watch.observe(button.current)
    return () => {
      watch.disconnect()
      runner.away = true
    }
  }, [main, runner])
  useEffect(() => {
    const up = () => (held.current = -1)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('blur', up)
    return () => {
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('blur', up)
    }
  }, [])
  return (
    <button
      ref={button}
      className="refresh"
      data-bit
      onPointerDown={(event) => {
        if (event.button) return
        held.current = 0
        press()
      }}
      onPointerMove={({ currentTarget, clientX, clientY }) => {
        const box = currentTarget.getBoundingClientRect()
        currentTarget.style.setProperty('--x', `${((clientX - box.left) / box.width) * 100}%`)
        currentTarget.style.setProperty('--y', `${((clientY - box.top) / box.height) * 100}%`)
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        if (!event.repeat || game.has('hold')) press()
      }}
      onClick={(event) => {
        // Pressed without a pointer, by a screen reader or something like it.
        if (!event.detail) press()
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span>Refresh</span>
    </button>
  )
}

/** Whichever of the buttons can be seen right now. */
export const buttonBox = () =>
  (
    document.querySelector('.pc .pinned .refresh') ??
    document.querySelector('.pc .view:not([data-small]) .site .refresh')
  )?.getBoundingClientRect()

/**
 * The same button, for when the one on the page has been scrolled past or the page is too far off to
 * press. It stays at the top, so there's never any going back to look for it.
 */
export const Pinned = ({ small }: { small: boolean }) => {
  const runner = useRunner()
  const away = useGame(() => runner.away)
  // It's down by their thumb already. See Thumb.
  const phone = usePhone()
  if (phone || (!small && !away)) return null
  return (
    <div className="pinned">
      <Refresh />
    </div>
  )
}
/** And on a phone, where nobody can reach the top. */
export const Thumb = () => (
  <div className="pinned thumb">
    <Refresh />
  </div>
)

/** Everybody who's ever been, and never fewer. */
const Counter = () => {
  const { game } = useRunner()
  const number = useRef<HTMLElement>(null)
  // Its place is kept for it, so the button's not pushed down by the first of them.
  const nobody = useGame(({ state, visitors }) => state.lifetime < 1 || !visitors)
  usePageFrame(() => {
    const { visitors } = game
    const count = visitors < 0 ? Math.floor(game.then(game.state.lifetime)) : visitors
    write(number.current, count < 1e15 ? full(count) : long(count))
    return game.visiting < 0 ? 0.1 : 0
  }, number)
  return (
    <p className="count" data-bit data-nobody={nobody || undefined}>
      You are visitor number <b ref={number} />
    </p>
  )
}

// ————————————————————————————————————————————————— the top of the page

const useName = () =>
  useGame((game) =>
    game.shows('crown')
      ? 'King Rummage'
      : game.shows('president')
        ? 'President Rummage'
        : game.shows('fullscreen')
          ? 'Rummage'
          : 'Rummage’s Page'
  )
const useTagline = () =>
  useGame((game) =>
    game.shows('crown')
      ? 'All of it.'
      : game.shows('compulsory')
        ? 'Thank you for attending. Attendance is compulsory.'
        : game.shows('president')
          ? 'Your president loves you back'
          : game.shows('mayor')
            ? 'A bin for every home, and a raccoon for every bin'
            : game.shows('sequence')
              ? 'A life, in leftovers'
              : game.shows('giftshop')
                ? 'Photos, thoughts, and mugs with me on them'
                : game.shows('blog')
                  ? 'My photos, my thoughts, and other things I found'
                  : ''
  )

const LINKS: [part: string, needs: string, name: string][] = [
  ['photos', 'photo', 'Photos'],
  ['films', 'film', 'Films'],
  ['blog', 'blog', 'Blog'],
  ['shop', 'giftshop', 'Shop'],
  ['pond', 'duck', 'Ducks'],
  ['games', 'game', 'Arcade'],
  ['farm', 'plot', 'Farm'],
  ['answers', 'answer', 'Ask me'],
]
export const goTo = (part: string) =>
  document
    .querySelector(`.pc .site #part-${part}`)
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })

const Nav = () => {
  const has = useGame((game) => LINKS.map(([, needs]) => +game.shows(needs)).join(''))
  const hello = useGame((game) => Math.min(game.many('place'), LANGUAGES.length))
  return (
    <nav className="nav" data-bit>
      <b>R.</b>
      {LINKS.map(([part, , name], index) =>
        has[index] === '1' ? (
          <a
            key={part}
            href={`#part-${part}`}
            onClick={(event) => {
              event.preventDefault()
              goTo(part)
            }}
          >
            {name}
          </a>
        ) : null
      )}
      {hello > 0 && <i lang={LANGUAGES[hello - 1][0]}>{LANGUAGES[hello - 1][1]}</i>}
    </nav>
  )
}

/** Seconds between one gleam and the next, how long it takes, and how long it waits to start with. */
const GLEAM = { every: 9, lasts: 5, first: 2 }

/** A light going slowly over the title. It has to be painted, so it's only painted when it moves. */
const Name = ({ name, gleams }: { name: string; gleams: boolean }) => {
  const heading = useRef<HTMLHeadingElement>(null)
  const since = useRef(-GLEAM.first)
  const calm = useRef(false)
  useEffect(() => {
    calm.current = matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])
  usePageFrame((dt) => {
    if (!heading.current || !gleams || calm.current) return Infinity
    since.current += dt
    const at = since.current / GLEAM.lasts
    if (at < 0) return -since.current
    if (at >= 1) {
      heading.current.style.backgroundPosition = '100% 0'
      since.current = GLEAM.lasts - GLEAM.every
      return -since.current
    }
    const eased = at < 0.5 ? 2 * at * at : 1 - 2 * (1 - at) ** 2
    heading.current.style.backgroundPosition = `${((1 - eased) * 100).toFixed(1)}% 0`
    return 0.033
  }, heading)
  return (
    <h1 ref={heading} className="name" data-bit>
      {name.split(' ').map((word) => (
        <span key={word}>{word} </span>
      ))}
    </h1>
  )
}

const Hero = () => {
  const care = useGame((game) => game.care().hero)
  const titled = useGame((game) => game.shows('title'))
  const pictured = useGame((game) => game.shows('picture'))
  const centered = useGame((game) => game.shows('center'))
  // Until he's got a box to talk from, his words go in the page with everything else.
  const plain = useGame((game) => !game.shows('box') && game.state.line.text !== '')
  const line = useGame(({ state }) => state.line.id)
  const boxed = useGame((game) => game.shows('box'))
  const name = useName()
  const tagline = useTagline()
  return (
    <Part id="hero" care={care} className={centered ? 'centered' : ''}>
      {!titled && boxed && <Sign />}
      {pictured && (
        <div className="me" data-bit>
          <Portrait bare={care > 2} still />
        </div>
      )}
      <div className="hero-words">
        {care > 3 && <p className="presents">A film by, about and for</p>}
        {titled && <Name key={`${name} ${care > 3}`} name={name} gleams={care > 3} />}
        {tagline && care > 0 && (
          <p className="tagline" data-bit>
            {tagline}
          </p>
        )}
        {!boxed && <div className="plain">{plain ? <Words key={line} /> : <Sign />}</div>}
        <Counter />
        <Refresh main />
      </div>
    </Part>
  )
}

// ————————————————————————————————————————————————— photos

/** How far out of line each one is, before anybody lines them up. */
const messy = (index: number) => {
  const wobble = Math.sin(index * 91.7) * 0.5 + 0.5
  return { '--size': 0.7 + wobble * 0.8, '--lean': `${(wobble - 0.5) * 9}deg` } as CSSProperties
}
const SHOWN = [14, 10, 10, 5, 9, 9]

const Photos = () => {
  const count = useGame((game) => game.many('photo'))
  const care = useGame((game) => game.care().photos)
  const back = useGame(({ state }) => state.stage === 'ending')
  if (!count) return null
  const big = Math.min(count, SHOWN[care])
  return (
    <Part id="photos" care={care}>
      {care > 0 && <h2>{care > 3 ? 'The Collection' : 'My photos'}</h2>}
      <div className="wall">
        {Array.from({ length: big }, (_, at) => count - 1 - at).map((index, at) => (
          <figure key={back ? at : index} style={care < 2 ? messy(index) : undefined} data-bit>
            <span className="frame">
              <Shot index={index} />
            </span>
            {care > 0 && (
              <figcaption>
                <b>{shot(index).title}</b>
                {care > 3 && (
                  <small>Raccoon on canvas. No. {index + 1}, on loan from my shed</small>
                )}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
      {count > big && (
        <div className="every">
          {care > 2 && <h3>All {count} of them</h3>}
          <ContactSheet count={count - big} label="more photos" />
        </div>
      )}
    </Part>
  )
}

// ————————————————————————————————————————————————— films

const FRAMES = 14
/** A bit out of every one of them, going past the light. It gets longer with each film there is. */
/** What people are saying. It's one person. */
const QUOTES = [
  'I cried, and I was there',
  'Better than the last one',
  'So brave of him',
  'Bring a coat',
  'I’d watch it again tonight',
  'He’s never looked softer',
]
const Strip = ({ count }: { count: number }) => {
  const many = Math.min(FRAMES, count * 2)
  if (count < 3) return null
  return (
    <div className="strip" aria-hidden data-bit>
      <div style={{ '--slow': `${many * 3.4}s` } as CSSProperties}>
        {Array.from({ length: many * 2 }, (_, at) => (
          <Shot key={at} index={(count - 1 - ((at % many) % count)) * 7 + (at % 3)} />
        ))}
      </div>
    </div>
  )
}

const Films = () => {
  const count = useGame((game) => game.many('film'))
  const care = useGame((game) => game.care().films)
  const billed = useGame((game) => game.shows('playbills'))
  const subtitled = useGame((game) => game.shows('subtitles'))
  if (!count) return null
  const now = film(count - 1)
  return (
    <Part id="films" care={care}>
      <h2>{care ? 'Now showing' : 'My films'}</h2>
      <div className="theatre" data-bit>
        <div className="reel" key={count}>
          <Shot index={count * 7} />
          <Shot index={count * 7 + 3} />
          <Shot index={count * 7 + 5} />
          {subtitled && (
            <p className="subtitles" aria-hidden>
              {[0, 1, 2].map((at) => (
                <span key={at}>{SUBTITLES[(count * 5 + at * 4) % SUBTITLES.length]}</span>
              ))}
            </p>
          )}
        </div>
        <p>
          <b>{now.title}</b>
          <small>{now.tagline}</small>
        </p>
      </div>
      {billed && (
        <div className="posters">
          {Array.from({ length: Math.min(count, care ? 7 : 5) }, (_, at) => count - 1 - at).map(
            (index) => (
              <figure
                key={index}
                data-bit
                style={{ '--hue': (index * 71 + 8) % 360 } as CSSProperties}
              >
                <Shot index={index * 7 + 20} />
                <figcaption>
                  <b>{film(index).title}</b>
                  <small>“{QUOTES[index % QUOTES.length]}” Rummage</small>
                </figcaption>
              </figure>
            )
          )}
        </div>
      )}
      <Strip count={count} />
    </Part>
  )
}

// ————————————————————————————————————————————————— the blog

const WHEN = [
  'Monday, about 4am',
  'Tuesday, still dark',
  'Wednesday, bin day',
  'Thursday, very late',
  'Friday, or possibly Saturday',
  'Sunday, before the birds',
]
const titleOf = (post: Post) => draft(post.draft).titles[post.nerve]

/** The next one, turning up on the page as it's written. */
const Writing = () => {
  const { act } = useRunner()
  const topic = useGame(({ state }) => state.blog.topic)
  const typed = useGame(({ state }) => Math.floor(state.blog.typed))
  if (topic === null || !typed) return null
  return (
    <button className="writing" onClick={() => act((game) => blogging.type(game, 9))}>
      <span>
        {draft(topic).text.slice(0, typed)}
        <i className="caret" />
      </span>
    </button>
  )
}

const Blog = () => {
  const has = useGame((game) => game.shows('blog'))
  const care = useGame((game) => game.care().blog)
  const all = useGame(({ state }) => state.blog.posts)
  const share = useGame((game) => (game.visiting < 0 ? 1 : game.since(game.state.done.blog)))
  const over = useGame(({ state }) => state.stage === 'planet' || state.stage === 'ending')
  const corrected = useGame((game) => game.shows('u-posts'))
  if (!has) return null
  const posts = share < 1 ? all.slice(all.length - Math.ceil(all.length * share)) : all
  const [first, ...rest] = posts
  const near = care > 1 ? 4 : 7
  const by = (post: Post) => <small className="by">By Rummage. {WHEN[post.id % WHEN.length]}</small>
  const name = (post: Post) =>
    corrected && post.nerve ? draft(post.draft).titles[0] : titleOf(post)
  return (
    <Part id="blog" care={care}>
      <h2>{care > 2 ? 'The Rummage Review' : care > 1 ? 'The Rummage Reader' : 'My blog'}</h2>
      {!over && <Writing />}
      {first && (
        <article className="lead" key={first.id} data-bit>
          {care > 1 && (
            <span className="lead-photo">
              <Photo name={`shot/${first.draft * 5 + 2}`} />
            </span>
          )}
          <div>
            <h3>{name(first)}</h3>
            {care > 0 && by(first)}
            <p>{draft(first.draft).text}</p>
          </div>
        </article>
      )}
      {rest.length > 0 && (
        <ol className="near">
          {rest.slice(0, near).map((post) => (
            <li key={post.id} data-bit data-flop={!post.worked || undefined}>
              <b>{name(post)}</b>
              {care > 0 && by(post)}
              {care > 1 && <p>{draft(post.draft).text}</p>}
            </li>
          ))}
        </ol>
      )}
      {rest.length > near && (
        <div className="archive" data-bit>
          {care > 0 && <h3>Earlier</h3>}
          <ol>
            {rest.slice(near).map((post, at) => (
              <li key={post.id}>
                <i>{rest.length - near - at}</i>
                {name(post)}
              </li>
            ))}
          </ol>
        </div>
      )}
    </Part>
  )
}

// ————————————————————————————————————————————————— the shop

const priceTag = (index: number) => {
  const amount = GOODS_NAMES[index][1]
  return `$${amount < 100 ? amount.toFixed(amount % 1 ? 2 : 0) : short(amount)}`
}

const Shop = () => {
  const has = useGame((game) => game.shows('giftshop'))
  const care = useGame((game) => game.care().shop)
  const products = useGame(({ state }) => state.shop.products)
  const open = useGame((game) => game.state.stage !== 'planet' && game.state.stage !== 'ending')
  if (!has) return null
  const ids = Object.keys(products).map(Number)
  const best = ids[ids.length - 1]
  const item = (index: number) => {
    const { stock } = products[index]
    const [name] = GOODS_NAMES[index]
    return (
      <li key={index} data-out={(stock <= 0 && open) || undefined} data-bit data-product={index}>
        <span className="stand">
          <Goods index={index} name={name} />
        </span>
        <b>{name}</b>
        <span className="price">{priceTag(index)}</span>
        <small>{!open ? 'Closed' : stock <= 0 ? 'Sold out' : `${Math.ceil(stock)} left`}</small>
      </li>
    )
  }
  return (
    <Part id="shop" care={care}>
      <h2>{care > 2 ? 'Rummage, the shop' : care ? 'The gift shop' : 'Things for sale'}</h2>
      {care > 2 && best !== undefined && (
        <div className="plinth" data-bit>
          <Goods index={best} name={GOODS_NAMES[best][0]} />
          <p>
            <small>New this evening</small>
            <b>{GOODS_NAMES[best][0]}</b>
            <span>{priceTag(best)}</span>
          </p>
        </div>
      )}
      <ul className="shelf">{ids.map(item)}</ul>
    </Part>
  )
}

// ————————————————————————————————————————————————— answers, places, and who paid for it

const Answers = () => {
  const count = useGame((game) => game.many('answer'))
  const care = useGame((game) => game.care().answers)
  if (!count) return null
  return (
    <Part id="answers" care={care}>
      <h2>{care ? 'Ask Rummage' : 'Ask me anything'}</h2>
      <Search count={count} />
      {care > 1 && <Asked count={count} />}
    </Part>
  )
}

/** Everybody else's websites, and whose they are now. */
const Family = () => {
  const cards = useGame(({ state }) => state.rivals.cards)
  const shut = useGame(({ state }) => state.rivals.shut)
  const care = useGame((game) => game.care().family)
  const until = useGame((game) => (game.visiting < 0 ? Infinity : game.visiting))
  const back = useGame((game) => game.shows('u-sites'))
  const ours = cards.filter(({ at }) => at <= until).reverse()
  const held = new Set(ours.flatMap(({ site, with: other }) => [site, other]))
  // However many of the same one have been shut, there's only ever the one sign on the door.
  const closed = [...new Map(shut.map((one) => [`${one.site}+${one.with}`, one])).values()]
    .filter(({ site, with: other, at }) => at <= until && (other !== undefined || !held.has(site)))
    .reverse()
  if ((!ours.length && !closed.length) || back) return null
  const both = ours.filter((one) => one.with !== undefined)
  const single = ours.filter((one) => one.with === undefined)
  return (
    <Part id="family" care={care}>
      <h2>The Rummage family</h2>
      <p>Your favourite websites, all in one safe pair of paws.</p>
      <ul className="relatives">
        {both.map(({ id, site, with: other }) => (
          <li key={id} data-bit>
            <Mashed a={site} b={other!} />
            <b>{combined(site, other!)}</b>
            <small>Used to be two websites</small>
          </li>
        ))}
        {single.map(({ id, site }) => (
          <li key={id} data-bit>
            <MiniSite site={site} state="kept" />
            <b>{website(site).name}</b>
            <small>Proudly owned by Rummage</small>
          </li>
        ))}
        {closed.map(({ id, site, with: other }) => (
          <li key={id} data-bit>
            <MiniSite site={site} state="shut" />
            <b>{other === undefined ? website(site).name : combined(site, other)}</b>
            <small>Now part of Rummage</small>
          </li>
        ))}
      </ul>
    </Part>
  )
}

const Sponsors = () => {
  const signed = useGame(({ state }) => state.sponsors.signed)
  const care = useGame((game) => game.care().sponsors)
  const share = useGame((game) => (game.visiting < 0 ? 1 : game.since(game.state.done.phone)))
  const gone = useGame((game) => !game.shows('phone') || game.shows('u-sponsors'))
  const list = share < 1 ? signed.slice(0, Math.floor(signed.length * share)) : signed
  if (!list.length || gone) return null
  if (!care)
    return (
      <Part id="sponsors" care={care}>
        <p>
          This page is kindly paid for by{' '}
          {list.map((brand, at) => (
            <span key={at}>
              <Logo brand={brand} /> {company(brand)}
              {at < list.length - 2 ? ', ' : at === list.length - 2 ? ' and ' : '.'}
            </span>
          ))}
        </p>
      </Part>
    )
  if (care === 1)
    return (
      <Part id="sponsors" care={care}>
        <p>With thanks to</p>
        <div className="strip" style={{ '--many': list.length } as CSSProperties}>
          {[0, 1].map((copy) => (
            <div key={copy} aria-hidden={copy > 0 || undefined}>
              {list.map((brand, at) => (
                <Logo key={at} brand={brand} />
              ))}
            </div>
          ))}
        </div>
      </Part>
    )
  return (
    <Part id="sponsors" care={care}>
      <p>In association with</p>
      <ul className="credits">
        {list.map((brand, at) => (
          <li key={at} data-bit>
            <Logo brand={brand} />
            <b>{company(brand)}</b>
          </li>
        ))}
      </ul>
    </Part>
  )
}

const Foot = () => {
  const changed = useGame(
    (game) => Object.keys(game.state.done).filter((id) => game.shows(id)).length
  )
  const shows = useGame((game) => game.shows('beside'))
  if (!shows) return null
  return (
    <footer className="foot" data-bit>
      Rummage’s website has been changed {changed} times. It was last updated just now.
    </footer>
  )
}

/** How much of the page is ever on the screen on the way back, out of a hundred, on a tall one. */
const SEEN = 24
/** Everything under the top of the page, in order. */
const UNDER = [
  Photos,
  Films,
  Blog,
  Shop,
  Pond,
  Arcade,
  Farm,
  Answers,
  Globe,
  Cameras,
  Family,
  Sponsors,
  Foot,
]

/**
 * The website. On the way back nobody's going to scroll down it, so there's only as much of it as
 * fits on the screen, and nothing gets undone where it can't be seen.
 */
export const Site = () => {
  const back = useGame(({ state }) => state.stage === 'ending')
  const [fits, setFits] = useState(0)
  const parts = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const { current: site } = root
    const { current: stack } = parts
    if (!back || !site || !stack) return
    site.scrollTop = 0
    // One more at a time until it's full, and one fewer whenever the last one's been pushed off.
    const fit = () => {
      const last = stack.lastElementChild as HTMLElement
      const above = last.previousElementSibling as HTMLElement | null
      const ends = (one: HTMLElement) => one.offsetTop + one.offsetHeight
      if (ends(last) < site.clientHeight) setFits((now) => Math.min(UNDER.length, now + 1))
      else if (above?.matches('.part') && ends(above) >= site.clientHeight)
        setFits((now) => Math.max(0, now - 1))
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(stack)
    watch.observe(site)
    return () => watch.disconnect()
  }, [back, fits])
  const menu = useGame((game) => game.care().hero > 1)
  const root = useRef<HTMLDivElement>(null)
  // Things that arrive slowly only do it once, when they're first looked at.
  const arrives = useGame((game) => game.care().motion > 1)
  useEffect(() => {
    if (!arrives || !root.current) return
    const seen = new IntersectionObserver(
      (list) => {
        for (const { isIntersecting, target } of list)
          if (isIntersecting) (target as HTMLElement).dataset.here = ''
      },
      { root: root.current, threshold: 0.02 }
    )
    const page = parts.current!
    // Anything that's on the page has to be looked at, however late it turned up.
    const look = () => {
      for (const part of page.querySelectorAll('.part:not([data-here])')) seen.observe(part)
    }
    look()
    const grows = new MutationObserver(look)
    grows.observe(page, { childList: true })
    return () => {
      seen.disconnect()
      grows.disconnect()
    }
  }, [arrives])
  return (
    <div className="site" ref={root}>
      <div className="page">
        <div ref={parts}>
          {menu && <Nav />}
          <Hero />
          {UNDER.slice(0, back ? fits : UNDER.length).map((Under, at) => (
            <Under key={at} />
          ))}
        </div>
        <Stickers to={back ? SEEN : undefined} />
        <Lenses />
      </div>
    </div>
  )
}

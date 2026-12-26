import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SIGN, WORN, WORN_WORD } from '../game/story'
import { full, long, short } from '../game/numbers'
import { answer, film } from '../game/captions'
import { shot } from '../game/shots'
import { draft, GOODS_NAMES, LANGUAGES, place } from '../game/words'
import * as blogging from '../game/jobs/blog'
import type { Post } from '../game/types'
import { website } from '../game/websites'
import { MiniSite } from './MiniSite'
import { ContactSheet, Goods, Logo, Part, Photo, Portrait, Shot, company, Words } from './parts'
import { Courses, Episodes, Games, Links, Quizzes, Recipes, Reviews, Streams } from './Pages'
import { useFrame, useGame, useRunner } from './runner'

/** The line that was here before anybody was. One word of it's gone, until it isn't. */
export const Sign = ({ whole }: { whole?: boolean }) => {
  const [before, after] = SIGN.split(WORN)
  return (
    <p className="sign" data-whole={whole || undefined}>
      {before}
      <span className="worn">
        <span aria-label={whole ? undefined : 'a word that’s been rubbed out'}>{WORN_WORD}</span>
      </span>
      {after}
    </p>
  )
}

// ————————————————————————————————————————————————— the button

const HOLD_AFTER = 0.28
const HOLD_EVERY = 0.12

const Refresh = () => {
  const { act, game } = useRunner()
  const held = useRef(-1)
  const button = useRef<HTMLButtonElement>(null)
  const press = () => act((now) => now.press())
  useFrame((dt) => {
    button.current?.style.setProperty('--heat', game.state.heat.toFixed(2))
    if (held.current < 0) return
    held.current += dt
    if (!game.has('hold')) return
    while (held.current > HOLD_AFTER) {
      held.current -= HOLD_EVERY
      press()
    }
  })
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
    document.querySelector('.pc .pinned .refresh') ?? document.querySelector('.pc .site .refresh')
  )?.getBoundingClientRect()

/**
 * The same button, for when the one on the page has been scrolled past or the page is too far off to
 * press. It stays at the top, so there's never any going back to look for it.
 */
export const Pinned = ({ small }: { small: boolean }) => {
  const [away, setAway] = useState(false)
  const next = useRef(0)
  useFrame((_, now) => {
    if (now < next.current) return
    next.current = now + 100
    const button = document.querySelector('.pc .site .refresh')?.getBoundingClientRect()
    const view = document.querySelector('.pc .view')?.getBoundingClientRect()
    if (!view) return
    const gone = small || !button || button.bottom < view.top + 20 || button.top > view.bottom - 20
    if (gone !== away) setAway(gone)
  })
  if (!away) return null
  return (
    <div className="pinned">
      <Refresh />
    </div>
  )
}

/** Everybody who's ever been, and never fewer. */
const Counter = () => {
  const { game } = useRunner()
  const number = useRef<HTMLElement>(null)
  useFrame(() => {
    if (!number.current) return
    const count = game.state.lifetime * (game.visiting < 0 ? 1 : game.since() ** 6)
    const text = count < 1e15 ? full(count) : long(count)
    if (number.current.textContent !== text) number.current.textContent = text
  })
  return (
    <p className="count" data-bit>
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
  ['games', 'game', 'Games'],
  ['episodes', 'episode', 'Podcast'],
  ['answers', 'answer', 'Answers'],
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

const Hero = () => {
  const care = useGame((game) => game.care().hero)
  const titled = useGame((game) => game.shows('title'))
  const pictured = useGame((game) => game.shows('picture'))
  const centered = useGame((game) => game.shows('center'))
  // Until he's got a box to talk from, his words go in the page with everything else.
  const plain = useGame((game) => !game.has('box') && game.state.line.text !== '')
  const boxed = useGame((game) => game.has('box'))
  const name = useName()
  const tagline = useTagline()
  return (
    <Part id="hero" care={care} className={centered ? 'centered' : ''}>
      {!titled && boxed && <Sign />}
      {pictured && (
        <div className="me" data-bit>
          <Portrait bare={care > 2} />
        </div>
      )}
      <div className="hero-words">
        {care > 3 && <p className="presents">A film by, about and for</p>}
        {titled && (
          <h1 className="name" data-bit key={name}>
            {name.split(' ').map((word) => (
              <span key={word}>{word} </span>
            ))}
          </h1>
        )}
        {tagline && care > 0 && (
          <p className="tagline" data-bit>
            {tagline}
          </p>
        )}
        {!boxed && <div className="plain">{plain ? <Words /> : <Sign />}</div>}
        <Counter />
        <Refresh />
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
  if (!count) return null
  const big = Math.min(count, SHOWN[care])
  return (
    <Part id="photos" care={care}>
      {care > 0 && <h2>{care > 3 ? 'The Collection' : 'My photos'}</h2>}
      <div className="wall">
        {Array.from({ length: big }, (_, at) => count - 1 - at).map((index) => (
          <figure key={index} style={care < 2 ? messy(index) : undefined} data-bit>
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

const Films = () => {
  const count = useGame((game) => game.many('film'))
  const care = useGame((game) => game.care().films)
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
        </div>
        <p>
          <b>{now.title}</b>
          <small>{now.tagline}</small>
        </p>
      </div>
      <div className="posters">
        {Array.from({ length: Math.min(count, care ? 7 : 5) }, (_, at) => count - 1 - at).map(
          (index) => (
            <figure key={index} data-bit>
              <Shot index={index * 7 + 20} />
              <figcaption>{film(index).title}</figcaption>
            </figure>
          )
        )}
      </div>
      {count > (care ? 7 : 5) && (
        <p className="also">
          <b>Also showing</b>{' '}
          {Array.from({ length: count - (care ? 7 : 5) }, (_, index) => film(index).title).join(
            ', '
          )}
        </p>
      )}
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

const priceTag = (index: number, price: number) => {
  const amount = GOODS_NAMES[index][1] * [0.6, 1, 2.4][price]
  return `$${amount < 100 ? amount.toFixed(amount % 1 ? 2 : 0) : short(amount)}`
}

const Shop = () => {
  const has = useGame((game) => game.shows('giftshop'))
  const care = useGame((game) => game.care().shop)
  const products = useGame(({ state }) => state.shop.products)
  const trend = useGame(({ state }) => state.shop.trend)
  const open = useGame((game) => game.state.stage !== 'planet' && game.state.stage !== 'ending')
  if (!has) return null
  const ids = Object.keys(products).map(Number)
  const best = trend >= 0 ? trend : ids[ids.length - 1]
  const item = (index: number) => {
    const { stock, price } = products[index]
    const [name] = GOODS_NAMES[index]
    return (
      <li key={index} data-out={(stock <= 0 && open) || undefined} data-bit data-product={index}>
        <span className="stand">
          <Goods index={index} name={name} />
        </span>
        <b>{name}</b>
        <span className="price">{priceTag(index, price)}</span>
        <small>
          {!open
            ? 'Closed'
            : stock <= 0
              ? 'Sold out'
              : trend === index
                ? 'Everybody wants one'
                : `${Math.ceil(stock)} left`}
        </small>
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
            <small>{trend >= 0 ? 'Everybody wants one' : 'New this evening'}</small>
            <b>{GOODS_NAMES[best][0]}</b>
            <span>{priceTag(best, products[best].price)}</span>
          </p>
        </div>
      )}
      <ul className="shelf">{ids.map(item)}</ul>
    </Part>
  )
}

// ————————————————————————————————————————————————— answers, places, and who paid for it

const CLOCKS = 12
/** What time it is for everybody who's looking. They're all somewhere different. */
const Clocks = ({ many }: { many: number }) => {
  const minutes = useGame(({ state }) =>
    Math.floor((state.startedAt / 1000 + state.playedFor) / 60)
  )
  return (
    <div className="places clocks" data-bit>
      <h3>
        Open in {many} {many === 1 ? 'country' : 'countries'}
      </h3>
      <ul>
        {Array.from({ length: Math.min(many, CLOCKS) }, (_, at) => many - 1 - at).map((index) => {
          const time = minutes + ((index * 7) % 24) * 60
          return (
            <li key={index}>
              <svg viewBox="-20 -20 40 40" aria-hidden>
                <circle r="18" />
                <path d="M0-17v3M0 17v-3M17 0h-3M-17 0h3" />
                <path d="M0 1v-9" strokeWidth="2.4" transform={`rotate(${(time / 720) * 360})`} />
                <path d="M0 2v-14" transform={`rotate(${(time / 60) * 360})`} />
              </svg>
              {place(index)}
            </li>
          )
        })}
      </ul>
      {many > CLOCKS && (
        <p>{Array.from({ length: many - CLOCKS }, (_, index) => place(index)).join(', ')}</p>
      )}
    </div>
  )
}

const Answers = () => {
  const count = useGame((game) => game.many('answer'))
  const places = useGame((game) => game.many('place'))
  const care = useGame((game) => game.care().answers)
  const timed = useGame((game) => game.care().places > 0)
  if (!count) return null
  const all = Array.from({ length: count }, (_, index) => answer(count - 1 - index))
  const near = care > 1 ? 8 : care ? 3 : 6
  return (
    <Part id="answers" care={care}>
      <h2>{care ? 'Everything I know' : 'Questions people ask'}</h2>
      <ul className="asked">
        {all.slice(0, near).map((ask) => (
          <li key={ask} data-bit>
            <a>{ask}</a>
          </li>
        ))}
      </ul>
      {count > near && <p className="more">{all.slice(near).join('  ')}</p>}
      {places > 0 && timed && <Clocks many={places} />}
      {places > 0 && !timed && (
        <p className="places" data-bit>
          <b>
            Open in {places} {places === 1 ? 'country' : 'countries'}
          </b>{' '}
          {Array.from({ length: places }, (_, index) => place(index)).join(', ')}
        </p>
      )}
    </Part>
  )
}

/** Everybody else's websites, and whose they are now. */
const Family = () => {
  const all = useGame(({ state }) => state.rivals.sites)
  const care = useGame((game) => game.care().family)
  const until = useGame((game) => (game.visiting < 0 ? Infinity : game.visiting))
  const back = useGame((game) => game.shows('u-sites'))
  const sites = all.filter(({ at }) => at <= until)
  if (!sites.length || back) return null
  return (
    <Part id="family" care={care}>
      <h2>The Rummage family</h2>
      <p>Your favourite websites, all in one safe pair of paws.</p>
      <ul className="relatives">
        {[...sites].reverse().map(({ id, site, kept }) => (
          <li key={id} data-bit>
            <MiniSite site={site} state={kept ? 'kept' : 'shut'} />
            <b>{website(site).name}</b>
            <small>{kept ? 'Proudly owned by Rummage' : 'Now part of Rummage'}</small>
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

export const Site = () => {
  const menu = useGame((game) => game.care().hero > 1)
  const root = useRef<HTMLDivElement>(null)
  // Things that arrive slowly only do it once, when they're first looked at.
  const arrives = useGame((game) => game.care().motion > 1)
  const pieces = useGame((game) => LINKS.map(([, needs]) => +game.shows(needs)).join(''))
  useEffect(() => {
    if (!arrives || !root.current) return
    const seen = new IntersectionObserver(
      (list) => {
        for (const { isIntersecting, target } of list)
          if (isIntersecting) (target as HTMLElement).dataset.here = ''
      },
      { root: root.current, threshold: 0.08 }
    )
    for (const part of root.current.querySelectorAll('.part')) seen.observe(part)
    return () => seen.disconnect()
  }, [arrives, pieces])
  return (
    <div className="site" ref={root}>
      <div className="page">
        {menu && <Nav />}
        <Hero />
        <Photos />
        <Films />
        <Blog />
        <Shop />
        <Games />
        <Episodes />
        <Quizzes />
        <Streams />
        <Reviews />
        <Recipes />
        <Courses />
        <Answers />
        <Links />
        <Family />
        <Sponsors />
        <Foot />
      </div>
    </div>
  )
}

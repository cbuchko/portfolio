import { useRef } from 'react'
import { BUG_COSTS, RING_LASTS, VIRAL_AT, VIRAL_TIMES } from '../game/engine'
import { BRANDS } from '../game/brands'
import { money, short } from '../game/numbers'
import { shot, SHOTS, WANTED } from '../game/shots'
import type { Nerve } from '../game/types'
import {
  BUTTONS,
  DRAFTS,
  GOODS_NAMES,
  HUFFS,
  LANGUAGES,
  MOODS,
  NERVE,
  PAGES,
  PLACES_TOO,
  QUESTIONS,
  THANKS,
} from '../game/words'
import { Goods, Logo, Mod, Photo, Shot, useSharp, Worth } from './parts'
import { useFrame, useGame, useRunner } from './runner'

// ————————————————————————————————————————————————— the photos

const upTo = (count: number) => Array.from({ length: count }, (_, at) => count - 1 - at)

/**
 * Newest first, so that buying one puts it where it can be seen. The last few are big. Every other
 * one there's ever been is under those, however small it has to be.
 */
export const Photos = () => {
  const count = useGame((game) => game.count('photo'))
  const captions = useGame((game) => game.shows('captions'))
  const boxes = useGame((game) => game.care().boxes)
  const each = useGame((game) => short(game.state.owned.photo ? game.part('photo') : 0))
  const sharp = useSharp()
  const all = upTo(count)
  const big = boxes < 2 ? 5 : 8
  return (
    <Mod
      id="photos"
      title="My photos"
      worth={each !== '0' && <span className="takes">{each} a second</span>}
    >
      <ul className="shots" data-wide={big > 5 || undefined}>
        {all.slice(0, big).map((index) => (
          <li key={index}>
            <Shot index={index} sharp={Math.min(sharp, 160)} />
            {captions && <span>{shot(index).title}</span>}
          </li>
        ))}
      </ul>
      {count > big && (
        <ul className="rest" data-many={count > 60 || undefined}>
          {all.slice(big).map((index) => (
            <li key={index} title={shot(index).title}>
              <Shot index={index} sharp={Math.min(sharp, 64)} />
            </li>
          ))}
        </ul>
      )}
    </Mod>
  )
}

const pageTitle = (index: number) => {
  const part = Math.floor(index / PAGES.length)
  return PAGES[index % PAGES.length] + (part ? `, part ${part + 1}` : '')
}

export const Pages = () => {
  const count = useGame((game) => game.count('page'))
  const each = useGame((game) => short(game.part('page')))
  const all = upTo(count)
  return (
    <Mod id="pages" title="Popular pages" worth={<span className="takes">{each} a second</span>}>
      <ul className="pages">
        {all.slice(0, 6).map((index) => (
          <li key={index}>
            <Photo name="me" sharp={40} />
            <u>{pageTitle(index)}</u>
          </li>
        ))}
      </ul>
      {count > 6 && (
        <ul className="leaves">
          {all.slice(6).map((index) => (
            <li key={index} title={pageTitle(index)}>
              <Photo name="me" sharp={32} />
            </li>
          ))}
        </ul>
      )}
    </Mod>
  )
}

const greeting = (index: number) => LANGUAGES[index] ?? [PLACES_TOO[index - LANGUAGES.length], '']

/** The newest ones, up where people come in. */
export const Languages = () => {
  const count = useGame((game) => game.count('language'))
  const words = Math.min(count, LANGUAGES.length)
  return (
    <ul className="langs">
      {upTo(words)
        .slice(0, 3)
        .map((index) => (
          <li key={index} lang={LANGUAGES[index][0]}>
            {LANGUAGES[index][1]}
          </li>
        ))}
    </ul>
  )
}

/** All of them, down where websites keep that sort of thing. */
export const EveryLanguage = () => {
  const count = useGame((game) => game.count('language'))
  return (
    <div className="every-language">
      <b>
        {count} {count === 1 ? 'language' : 'languages'}
      </b>
      <ul>
        {upTo(count)
          .reverse()
          .map((index) => {
            const [code, word] = greeting(index)
            return (
              <li key={code} lang={code}>
                {word || code}
              </li>
            )
          })}
      </ul>
    </div>
  )
}

// ————————————————————————————————————————————————— the blog

const NERVES = [0, 1, 2] as const

const Headline = ({ nerve }: { nerve: Nerve }) => {
  const { act } = useRunner()
  const title = useGame((game) => game.headline(nerve).title)
  const pays = useGame((game) => short(game.headline(nerve).pays))
  const odds = useGame((game) => Math.round(game.headline(nerve).odds * 100))
  return (
    <button
      className="headline"
      data-nerve={nerve}
      onClick={() => act((game) => game.publish(nerve))}
    >
      <b>{title}</b>
      <small>{NERVE[nerve]}</small>
      <Worth>+{pays}</Worth>
      <small className="odds">{odds === 100 ? 'always works' : `works ${odds}% of the time`}</small>
    </button>
  )
}

export const Blog = () => {
  const { act } = useRunner()
  const posts = useGame((game) => game.state.blog.posts)
  const choosing = useGame((game) => game.state.blog.choosing)
  const written = useGame((game) => game.state.blog.written)
  const text = useGame((game) => DRAFTS[game.state.blog.text].text)
  const typed = useGame((game) => Math.floor(game.state.blog.draft))
  const rest = useGame((game) => Math.ceil(game.state.blog.rest))
  const pays = useGame((game) => short(game.headline(0).pays))
  const helped = useGame((game) => game.shows('pigeon'))
  const ready = !rest && !choosing
  return (
    <Mod
      id="blog"
      title="Blog"
      helper={helped && { who: 'pigeon', does: 'The pigeon writes when you don’t' }}
      worth={ready && <Worth>+{pays}</Worth>}
      alert={!rest}
    >
      {choosing ? (
        <div className="headlines">
          <p>What should we call it?</p>
          {NERVES.map((nerve) => (
            <Headline key={nerve} nerve={nerve} />
          ))}
        </div>
      ) : (
        <button
          className="draft"
          data-resting={rest > 0 || undefined}
          disabled={rest > 0}
          onClick={() => act((game) => game.type(9))}
          aria-label={rest ? 'Thinking of something to write' : 'Write some more of the post'}
        >
          <span>
            {rest ? 'Thinking of something to say…' : text.slice(0, typed)}
            {!rest && <i className="caret" />}
          </span>
          {!rest && (
            <em>
              {typed
                ? 'Keep mashing'
                : written
                  ? 'I’ve had an idea. Mash the keys'
                  : 'Mash the keyboard, or press here, to write it'}
            </em>
          )}
        </button>
      )}
      <ol className="posts">
        {posts.slice(0, 4).map(({ id, title, paid }) => (
          <li key={id} data-flop={!paid || undefined}>
            <span>{title}</span>
            <b>{paid ? `+${short(paid)}` : 'Nobody believed it'}</b>
          </li>
        ))}
      </ol>
      {posts.length > 4 && (
        <details className="archive" open>
          <summary>{posts.length - 4} older</summary>
          <ol>
            {posts.slice(4).map(({ id, title, paid }) => (
              <li key={id} data-flop={!paid || undefined}>
                {title}
              </li>
            ))}
          </ol>
        </details>
      )}
    </Mod>
  )
}

// ————————————————————————————————————————————————— the shop

const Tag = ({ price, sale }: { price: number; sale?: boolean }) => (
  <b>
    {sale && <s>${(price * 3).toLocaleString('en-US')}</s>} ${price.toLocaleString('en-US')}
  </b>
)

export const Shop = () => {
  const count = useGame((game) => game.count('shop'))
  const takes = useGame((game) => money(game.rates.takes))
  const sale = useGame((game) => game.shows('sale'))
  const all = upTo(Math.min(count, GOODS_NAMES.length))
  const sharp = useSharp()
  return (
    <Mod id="shop" title="Shop" worth={<span className="takes cash">{takes} a second</span>}>
      <ul className="goods-list" data-soft={sharp < 100 || undefined}>
        {all.slice(0, 2).map((index) => (
          <li key={index}>
            <Goods index={index} name={GOODS_NAMES[index][0]} />
            <span>{GOODS_NAMES[index][0]}</span>
            <Tag price={GOODS_NAMES[index][1]} sale={sale} />
          </li>
        ))}
      </ul>
      {count > 2 && (
        <ul className="goods-list" data-small data-soft={sharp < 100 || undefined}>
          {all.slice(2).map((index) => (
            <li key={index} title={GOODS_NAMES[index][0]}>
              <Goods index={index} name={GOODS_NAMES[index][0]} />
              <Tag price={GOODS_NAMES[index][1]} />
            </li>
          ))}
        </ul>
      )}
    </Mod>
  )
}

// ————————————————————————————————————————————————— the sponsors

export const Sponsors = () => {
  const signed = useGame((game) => game.state.sponsors.signed)
  const wall = useGame((game) => game.shows('wall'))
  const helped = useGame((game) => game.shows('parrot'))
  return (
    <Mod
      id="sponsors"
      title={wall ? 'Thank you to our sponsors!' : 'Our sponsors'}
      helper={helped && { who: 'parrot', does: 'The parrot signs whoever you miss' }}
      worth={
        signed.length > 0 && (
          <span className="takes">+{signed.length * (wall ? 5 : 1)}% visits</span>
        )
      }
    >
      {signed.length ? (
        <div className="logos" data-many={signed.length > 16 || undefined}>
          {signed.map((brand) => (
            <Logo key={brand} brand={brand} />
          ))}
        </div>
      ) : (
        <p className="quiet">Your logo here. Please ring.</p>
      )}
    </Mod>
  )
}

/** Somebody ringing up. It's in the corner of the screen, because that's where phones ring. */
export const PhoneCall = () => {
  const { act, game } = useRunner()
  const box = useRef<HTMLDivElement>(null)
  const id = useGame(({ state }) => state.sponsors.call?.id ?? 0)
  const brand = useGame(({ state }) => state.sponsors.call?.brand ?? 0)
  const asks = useGame(({ state }) => state.sponsors.call?.asks ?? 0)
  const offer = useGame(({ state }) => money(state.sponsors.call?.offer ?? 0))
  useFrame(() => {
    const { call } = game.state.sponsors
    const lasts = RING_LASTS * (game.has('boxes5') ? 1.5 : 1)
    if (call) box.current?.style.setProperty('--left', String(Math.min(1, call.left / lasts)))
  })
  if (!id) return null
  return (
    <div
      key={id}
      ref={box}
      className="call"
      role="group"
      aria-label={`${BRANDS[brand]} is calling`}
    >
      <div className="call-top">
        <Logo brand={brand} />
        <p>
          <b>{BRANDS[brand]}</b>
          <span>is on the phone</span>
        </p>
        <strong key={asks} className="offer">
          {offer}
        </strong>
      </div>
      <p className="mood">{MOODS[Math.min(asks, MOODS.length - 1)]}</p>
      <div className="call-buttons">
        <button className="btn yes" onClick={() => act((now) => now.sign())}>
          Take {offer}
        </button>
        <button className="btn" onClick={() => act((now) => now.haggle())}>
          Ask for more
        </button>
      </div>
      <i className="fuse" aria-hidden />
    </div>
  )
}

// ————————————————————————————————————————————————— two buttons

const Side = ({ side }: { side: 0 | 1 }) => {
  const { act, game } = useRunner()
  const button = useRef<HTMLButtonElement>(null)
  const label = useGame(({ state }) => BUTTONS[state.tests.now?.labels[side] ?? 0])
  const result = useGame(({ state }) => {
    const one = state.tests.now
    if (!one || one.picked < 0) return undefined
    if (one.better === side) return 'won'
    return one.picked === side ? 'wrong' : 'lost'
  })
  useFrame(() => {
    const { now } = game.state.tests
    if (now && button.current)
      button.current.style.setProperty('--share', game.showing(now, side).toFixed(3))
  })
  return (
    <button
      ref={button}
      className="side"
      data-result={result}
      aria-label={`Go with “${label}”`}
      onClick={() => act((now) => now.call(side))}
    >
      <i />
      <b>{label}</b>
      <span>
        {result === 'won' ? 'People like this one' : result === 'wrong' ? 'Not this one' : ''}
      </span>
    </button>
  )
}

export const Tests = () => {
  const on = useGame(({ state }) => !!state.tests.now)
  const asking = useGame(({ state }) => !!state.tests.now && state.tests.now.picked < 0)
  const called = useGame(({ state }) => state.tests.right + state.tests.wrong)
  const helped = useGame((game) => game.shows('goose'))
  const label = useGame(({ state }) => BUTTONS[state.tests.label])
  const pays = useGame((game) => {
    const { now } = game.state.tests
    return now ? short(game.testPays(now)) : ''
  })
  return (
    <Mod
      id="tests"
      title="Which button?"
      helper={helped && { who: 'goose', does: 'The goose picks if you don’t' }}
      hint={called < 2 && 'Click the one more people press. Guess early and it pays more.'}
      worth={asking && <Worth>+{pays}</Worth>}
      alert={asking}
    >
      {on ? (
        <div className="test">
          <Side side={0} />
          <Side side={1} />
        </div>
      ) : (
        <p className="quiet">“{label}” is on the big button now. Finding another one to try.</p>
      )}
    </Mod>
  )
}

// ————————————————————————————————————————————————— the Feed

export const Feed = () => {
  const { act, game } = useRunner()
  const bar = useRef<HTMLElement>(null)
  const id = useGame(({ state }) => state.feed.trend?.id ?? 0)
  const shot = useGame(({ state }) => state.feed.trend?.shot ?? 0)
  const choices = useGame(({ state }) => state.feed.trend?.choices.join() ?? '')
  const picked = useGame(({ state }) => state.feed.trend?.picked ?? -1)
  const streak = useGame(({ state }) => state.feed.streak)
  const hits = useGame(({ state }) => state.feed.hits)
  const viral = useGame(({ state }) => Math.ceil(state.viral))
  const pays = useGame((now) => short(now.feedPays()))
  const helped = useGame((now) => now.shows('cat'))
  const sharp = useSharp()
  useFrame(() => {
    const { trend } = game.state.feed
    if (trend && trend.picked < 0)
      bar.current?.style.setProperty('--left', String(Math.min(1, trend.left / game.trendLasts())))
  })
  const waiting = id > 0 && picked < 0
  return (
    <Mod
      id="feed"
      title="The Feed"
      helper={helped && { who: 'cat', does: 'The cat posts when you’re busy' }}
      hint={hits < 2 && 'Post the photo everybody wants. Ten right in a row and you go viral.'}
      worth={waiting && <Worth>+{pays}</Worth>}
      alert={waiting}
    >
      <div className="trend" aria-live="polite">
        <span>Everybody wants</span>
        <b key={id}>{id ? WANTED[SHOTS[shot].thing] : '…'}</b>
        <i ref={bar} />
      </div>
      <div className="choices">
        {id
          ? choices
              .split(',')
              .map(Number)
              .map((one) => (
                <button
                  key={`${id}-${one}`}
                  data-result={
                    picked < 0
                      ? undefined
                      : one === shot
                        ? 'right'
                        : one === picked
                          ? 'wrong'
                          : 'left'
                  }
                  disabled={!waiting}
                  onPointerDown={() => act((now) => now.post(one))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') act((now) => now.post(one))
                  }}
                  aria-label={`Post ${SHOTS[one].title}`}
                >
                  <Shot index={one} sharp={Math.min(sharp, 160)} />
                </button>
              ))
          : [0, 1, 2, 3].map((one) => <i key={one} className="empty" />)}
      </div>
      <div className="streak" data-viral={viral > 0 || undefined}>
        <span aria-hidden>
          {Array.from({ length: VIRAL_AT }, (_, index) => (
            <i key={index} data-on={viral > 0 || index < streak || undefined} />
          ))}
        </span>
        {viral ? (
          <b>
            Viral! Visits ×{VIRAL_TIMES} for {viral}s
          </b>
        ) : (
          <small>{streak ? `${streak} in a row` : 'Ten in a row goes viral'}</small>
        )}
      </div>
    </Mod>
  )
}

// ————————————————————————————————————————————————— questions

const ChatWindow = ({ id }: { id: number }) => {
  const { act, game } = useRunner()
  const box = useRef<HTMLDivElement>(null)
  const chat = () => game.state.chat.list.find((one) => one.id === id)
  const question = useGame(({ state }) => state.chat.list.find((one) => one.id === id)?.question)
  const order = useGame(({ state }) => state.chat.list.find((one) => one.id === id)?.order)
  const said = useGame(({ state }) => state.chat.list.find((one) => one.id === id)?.said ?? -1)
  const pays = useGame((now) => short(now.chatPays()))
  useFrame(() => {
    const one = chat()
    if (one && one.said < 0)
      box.current?.style.setProperty(
        '--left',
        String(Math.min(1, one.left / (game.has('boxes5') ? 25.5 : 17)))
      )
  })
  if (question === undefined || !order) return null
  const { ask, right, wrong } = QUESTIONS[question]
  const answers = [right, ...wrong]
  return (
    <div ref={box} className="chat" data-chat={id} data-said={said < 0 ? undefined : said}>
      <header>
        <span>A visitor asks</span>
        <Worth>+{pays}</Worth>
      </header>
      <p className="ask">{ask}</p>
      {said < 0 ? (
        <div className="answers">
          {order.map((which) => (
            <button key={which} onClick={() => act((now) => now.answer(id, which))}>
              {answers[which]}
            </button>
          ))}
        </div>
      ) : (
        <>
          <p className="reply">{answers[said]}</p>
          <p className="ask">{(said ? HUFFS : THANKS)[id % 5]}</p>
        </>
      )}
      <i className="fuse" aria-hidden />
    </div>
  )
}

export const Chats = () => {
  const ids = useGame(({ state }) => state.chat.list.map(({ id }) => id).join())
  if (!ids) return null
  return (
    <div className="chats">
      {ids.split(',').map((id) => (
        <ChatWindow key={id} id={Number(id)} />
      ))}
    </div>
  )
}

// ————————————————————————————————————————————————— what is wrong

/** Broken things cost visits, so the number they cost is where the visits are. */
export const Damage = () => {
  const count = useGame(({ state }) => state.bugs.list.filter(({ feature }) => !feature).length)
  if (!count) return null
  return (
    <em className="damage" key={count}>
      −{Math.round((1 - BUG_COSTS ** count) * 100)}%,{' '}
      {count === 1 ? 'something’s' : `${count} things are`} broken
    </em>
  )
}

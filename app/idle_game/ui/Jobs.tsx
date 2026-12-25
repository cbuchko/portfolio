import { useRef, useState, type CSSProperties } from 'react'
import {
  FEED_FULL,
  GUESTBOOK_ROOM,
  LIFT_TIMES,
  SERVER_BUSY,
  SPIKE_TIMES,
  TOPICS,
} from '../game/engine'
import { money, short } from '../game/numbers'
import {
  BUTTONS,
  DRAFTS,
  KIND_NAMES,
  NICE_MESSAGES,
  SPAM_MESSAGES,
  TOPIC_NAMES,
  WORK,
} from '../game/words'
import { drawLoad, HISTORY } from '../fx/graph'
import { Mod, Sprite, topicSprite } from './parts'
import { useFrame, useGame, useRunner } from './runner'

const times = (value: number) => `×${value.toFixed(value < 10 ? 2 : 1).replace(/\.?0+$/, '')}`

// ————————————————————————————————————————————————— the guestbook

export const Guestbook = () => {
  const { act } = useRunner()
  const queue = useGame((game) => game.state.guestbook.queue)
  const regulars = useGame((game) => game.state.guestbook.regulars)
  const binned = useGame((game) => game.state.guestbook.binned)
  const john = useGame((game) => game.shows('john'))
  const [message] = queue
  const [from, text] = message
    ? (message.spam ? SPAM_MESSAGES : NICE_MESSAGES)[message.text]
    : ['', '']
  return (
    <Mod
      id="guestbook"
      title="Guestbook"
      tag={john ? 'minded by John Doe' : undefined}
      hint={regulars + binned < 2 && 'Keep the real ones. Bin the spam.'}
      alert={queue.length >= GUESTBOOK_ROOM - 1}
    >
      <div className="book">
        {message ? (
          <blockquote key={message.id} className="note">
            <cite>{from}</cite>
            <p>{text}</p>
          </blockquote>
        ) : (
          <p className="quiet">Nobody’s written anything. Give it a minute.</p>
        )}
      </div>
      <div className="row">
        <button
          className="btn yes"
          disabled={!message}
          onClick={() => act((game) => game.judge(message.id, true))}
        >
          Keep
        </button>
        <button
          className="btn no"
          disabled={!message}
          onClick={() => act((game) => game.judge(message.id, false))}
        >
          Bin
        </button>
        <span className="pile" aria-label={`${queue.length} waiting`}>
          {Array.from({ length: GUESTBOOK_ROOM }, (_, index) => (
            <i key={index} data-on={index < queue.length || undefined} />
          ))}
        </span>
      </div>
      <p className="tally">
        <b>{regulars}</b> regulars, visits {times(1 + regulars * 0.01)}
      </p>
    </Mod>
  )
}

// ————————————————————————————————————————————————— the blog

export const Blog = () => {
  const { act } = useRunner()
  const posts = useGame((game) => game.state.blog.posts)
  const options = useGame((game) => game.state.blog.options)
  const written = useGame((game) => game.state.blog.written)
  const text = useGame((game) => DRAFTS[game.state.blog.text].text)
  const typed = useGame((game) => Math.floor(game.state.blog.draft))
  const worth = useGame((game) => Math.round((game.rates.parts.blog ?? 1) * 100) / 100)
  const tk = useGame((game) => game.shows('tk'))
  // Tells React the posts have gone a bit staler.
  useGame((game) => game.state.blog.posts.map(({ fresh }) => Math.round(fresh * 30)).join())
  return (
    <Mod
      id="blog"
      title="Blog"
      tag={tk ? 'ghostwritten by TK' : undefined}
      hint={written < 1 && 'Mash any letters on your keyboard, or press the button.'}
      alert={options.length > 0 || (written > 0 && posts.length === 0)}
    >
      {options.length ? (
        <div className="headlines">
          <p>Pick a headline</p>
          {options.map(({ title, kind }, index) => (
            <button
              key={kind}
              className="btn headline"
              onClick={() => act((game) => game.chooseHeadline(index))}
            >
              <b>{title}</b>
              <small>{KIND_NAMES[kind]}</small>
            </button>
          ))}
        </div>
      ) : (
        <button
          className="draft"
          onClick={() => act((game) => game.type(9))}
          aria-label="Write some more of the post"
        >
          <span>
            {text.slice(0, typed)}
            <i className="caret" />
          </span>
          <em>{typed ? 'Keep mashing' : 'Mash to write'}</em>
        </button>
      )}
      <ol className="posts">
        {posts.map(({ id, title, fresh, kind }) => (
          <li key={id} style={{ '--fresh': fresh } as CSSProperties} data-kind={kind}>
            {title}
          </li>
        ))}
      </ol>
      <p className="tally">
        <b>{written}</b> {written === 1 ? 'post' : 'posts'}, visits {times(worth)}
      </p>
    </Mod>
  )
}

// ————————————————————————————————————————————————— testing the button

const Side = ({ id, side }: { id: number; side: 0 | 1 }) => {
  const { act, game } = useRunner()
  const button = useRef<HTMLButtonElement>(null)
  const test = () => game.state.tests.list.find((one) => one.id === id)
  const label = useGame(({ state }) => {
    const labels = state.tests.list.find((one) => one.id === id)?.labels
    return BUTTONS[labels?.[side] ?? 0]
  })
  const result = useGame(({ state }) => {
    const one = state.tests.list.find((other) => other.id === id)
    if (!one || one.picked < 0) return undefined
    if (one.better === side) return 'won'
    return one.picked === side ? 'wrong' : 'lost'
  })
  useFrame(() => {
    const now = test()
    if (now && button.current)
      button.current.style.setProperty('--share', game.showing(now, side).toFixed(3))
  })
  return (
    <button
      ref={button}
      className="side"
      data-result={result}
      aria-label={`Go with “${label}”`}
      onClick={() => act((now) => now.call(id, side))}
    >
      <i />
      <b>{label}</b>
      <span>{result === 'won' ? 'Better' : result ? 'Worse' : side ? 'B' : 'A'}</span>
    </button>
  )
}

export const Tests = () => {
  const ids = useGame(({ state }) => state.tests.list.map(({ id }) => id).join())
  const lift = useGame(({ state }) => Math.ceil(state.tests.lift))
  const called = useGame(({ state }) => state.tests.right + state.tests.wrong)
  const jane = useGame((now) => now.shows('jane'))
  const sure = useGame((now) =>
    now.state.tests.list.map((one) => Math.round(100 - now.early(one) * 50)).join()
  )
  const settled = useGame(
    (now) =>
      !now.has('jane') &&
      now.state.tests.list.some((one) => one.picked < 0 && now.early(one) < 0.35)
  )
  return (
    <Mod
      id="tests"
      title="Button tests"
      tag={jane ? 'called by Jane Doe' : undefined}
      hint={called < 2 && 'Pick the one people press more. Sooner pays more, later is safer.'}
      alert={settled}
    >
      {ids.split(',').map((id, index) => (
        <div key={index} className="test">
          <Side id={Number(id)} side={0} />
          <Side id={Number(id)} side={1} />
          <small>{sure.split(',')[index]}% sure</small>
        </div>
      ))}
      <p className="tally">
        {lift ? (
          <>
            The new button’s working. Visits {times(LIFT_TIMES)} for <b>{lift}s</b>
          </>
        ) : (
          <>Visits {times(LIFT_TIMES)} for a while when you’re right</>
        )}
      </p>
    </Mod>
  )
}

// ————————————————————————————————————————————————— the servers

const ServerTile = ({ id, index }: { id: number; index: number }) => {
  const { act, game } = useRunner()
  const canvas = useRef<HTMLCanvasElement>(null)
  const log = useRef({ next: 0, loads: [] as number[] })
  const state = useGame(({ state }) => {
    const server = state.servers.list.find((one) => one.id === id)
    if (!server) return 'fine'
    if (server.down) return server.restarting ? 'restarting' : 'down'
    return server.load > SERVER_BUSY ? 'busy' : 'fine'
  })
  const percent = useGame(({ state }) =>
    Math.round((state.servers.list.find((one) => one.id === id)?.load ?? 0) * 100)
  )
  useFrame((_, now) => {
    const me = log.current
    if (now < me.next || !canvas.current) return
    me.next = now + 110
    const server = game.state.servers.list.find((one) => one.id === id)
    if (!server) return
    me.loads.push(server.down ? 0 : Math.min(1, server.load + Math.random() * 0.035))
    if (me.loads.length > HISTORY) me.loads.shift()
    const style = getComputedStyle(canvas.current)
    drawLoad(canvas.current, me.loads, SERVER_BUSY, {
      ink: style.color,
      faint: style.borderColor,
      alarm: style.outlineColor,
    })
  })
  return (
    <button
      className="server"
      data-server={id}
      data-state={state}
      aria-label={`Restart server ${index + 1}, ${percent}% full`}
      onPointerDown={() => act((now) => now.restart(id))}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') act((now) => now.restart(id))
      }}
    >
      <canvas ref={canvas} aria-hidden />
      <b>web-{index + 1}</b>
      <span>
        {state === 'down' ? 'Down' : state === 'restarting' ? 'Restarting' : `${percent}%`}
      </span>
    </button>
  )
}

export const Servers = () => {
  const { act } = useRunner()
  const ids = useGame(({ state }) => state.servers.list.map(({ id }) => id).join())
  const up = useGame(({ state }) => state.servers.list.filter(({ down }) => !down).length)
  const trouble = useGame(({ state }) =>
    state.servers.list.some(({ load, down }) => !down && load > SERVER_BUSY)
  )
  const admin = useGame((now) => now.shows('admin'))
  const spike = useGame(({ state }) => Math.ceil(state.servers.spike))
  const cloud = useGame((now) => now.shows('cloud'))
  const scaled = useGame(({ state }) => Math.ceil(state.servers.scaled))
  const bill = useGame((now) => (now.shows('cloud') ? money(now.scaleCost()) : ''))
  const poor = useGame((now) => now.state.money < now.scaleCost())
  const crashed = useGame(({ state }) => state.servers.crashed)
  const [touched, setTouched] = useState(false)
  const count = ids ? ids.split(',').length : 0
  return (
    <Mod
      id="servers"
      title="Servers"
      tag={admin ? 'looked after by Admin' : undefined}
      hint={
        !touched && crashed < 2 && 'Restart one before it’s full. The others carry it meanwhile.'
      }
      alert={trouble}
    >
      <div
        className="servers"
        data-spike={spike > 0 || undefined}
        onPointerDown={() => setTouched(true)}
      >
        {ids &&
          ids.split(',').map((id, index) => <ServerTile key={id} id={Number(id)} index={index} />)}
      </div>
      {cloud && (
        <button
          className="btn scale"
          disabled={scaled > 0 || poor}
          onClick={() => act((now) => now.scaleUp())}
        >
          {scaled ? `Scaled up for ${scaled}s` : `Scale up for ${bill}`}
        </button>
      )}
      <p className="tally">
        {spike > 0 ? (
          <>
            <b>There’s a crowd!</b> Visits {times(SPIKE_TIMES)} for {spike}s
          </>
        ) : (
          <>
            <b>
              {up}/{count}
            </b>{' '}
            up, visits {times(1 + up * 0.25)}
          </>
        )}
      </p>
    </Mod>
  )
}

// ————————————————————————————————————————————————— the Feed

export const Feed = () => {
  const { act } = useRunner()
  const trend = useGame(({ state }) => state.feed.trend)
  const next = useGame((now) => (now.has('study') ? now.state.feed.next : null))
  const stock = useGame(({ state }) => state.stock)
  const hype = useGame(({ state }) => state.feed.hype)
  const hits = useGame(({ state }) => state.feed.hits)
  const posted = useGame(({ state }) => state.feed.posted)
  const patience = useGame(({ state }) => Math.round(state.feed.patience * 40) / 40)
  const phone = useGame((now) => now.shows('phone'))
  // Likes go on arriving for a while.
  const likes = useGame(({ state }) =>
    state.feed.posted
      .map(({ hit, at }) => {
        const age = state.playedFor - at
        return hit
          ? short(Math.floor(4 + 9 ** Math.min(6, 1 + age / 2.2)))
          : String(age > 3 ? 1 : 0)
      })
      .join()
  )
  return (
    <Mod
      id="feed"
      title="The Feed"
      tag={phone ? 'posted by 555-0100' : undefined}
      hint={hits < 2 && 'Post what’s trending. The rest of the site makes things to post.'}
      alert={!!trend && stock[trend] > 0}
    >
      <div className="trend" aria-live="polite" data-late={patience < 0.35 || undefined}>
        <span>Trending now</span>
        <b>{trend ? TOPIC_NAMES[trend] : '…'}</b>
        <i style={{ '--left': trend ? patience : 0 } as CSSProperties} />
        {next && <small>Next: {TOPIC_NAMES[next]}</small>}
      </div>
      <div className="topics">
        {TOPICS.map((one) => (
          <button
            key={one}
            className="topic"
            data-wanted={one === trend || undefined}
            disabled={!stock[one] || !trend}
            onClick={() => act((now) => now.post(one))}
            aria-label={`Post ${TOPIC_NAMES[one].toLowerCase()}. ${stock[one]} ready.`}
          >
            <Sprite name={topicSprite(one)} size={24} />
            <b>{stock[one]}</b>
          </button>
        ))}
      </div>
      <ol className="posted">
        {posted.map(({ id, topic, hit }, index) => (
          <li key={id} data-hit={hit || undefined}>
            <span>{TOPIC_NAMES[topic]}</span>
            <b>
              {likes.split(',')[index]} {likes.split(',')[index] === '1' ? 'like' : 'likes'}
            </b>
          </li>
        ))}
      </ol>
      <p className="tally hype">
        <span style={{ '--hype': hype / FEED_FULL } as CSSProperties} />
        {hype === FEED_FULL
          ? 'Everyone follows us'
          : hype
            ? 'People follow us'
            : 'Nobody follows us'}
        , visits {times(1 + hype * 0.12)}
      </p>
    </Mod>
  )
}

// ————————————————————————————————————————————————— the portfolio, such as it is

export const Work = () => {
  const shown = useGame((game) => WORK.filter((_, index) => game.shows(`work${index + 1}`)).length)
  const total = useGame((game) => short(game.state.clicks))
  return (
    <Mod id="work" title="My work" tag={shown > 2 ? `${shown} of several million` : undefined}>
      <ul className="works">
        {WORK.slice(0, shown)
          .reverse()
          .map(({ what, note }) => (
            <li key={what}>
              <i className="thumb" aria-hidden />
              <div>
                <b>{what}</b>
                <span>{note}</span>
              </div>
            </li>
          ))}
      </ul>
      <p className="tally">Refreshed by you {total} times</p>
    </Mod>
  )
}

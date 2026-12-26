import { useEffect, useState, type CSSProperties } from 'react'
import { sound } from '../fx/sound'
import { nextMilestone } from '../game/engine'
import { money, short } from '../game/numbers'
import * as ads from '../game/jobs/ads'
import * as bugs from '../game/jobs/bugs'
import * as friends from '../game/jobs/friends'
import * as shopping from '../game/jobs/shop'
import * as sponsors from '../game/jobs/sponsors'
import { joining } from '../game/jobs/world'
import { FRIEND_NAMES } from '../game/story'
import type { Price as At, Purse, Tab, Who } from '../game/types'
import { LOOKS, UPGRADE } from '../game/upgrades'
import { GOODS_NAMES } from '../game/words'
import { Icon } from './icons'
import { Friendly, Goods } from './parts'
import { useGame, useGameEvent, useRunner } from './runner'

/**
 * The list. It isn't part of the website, so nothing done to the website changes how it reads: same
 * places, same sizes, same type. All that ever happens to it is that the lights go down once.
 */

const priced = (purse: Purse, cost: number) => (purse === 'cash' ? money(cost) : short(cost))
const UNIT: Record<Purse, string> = {
  visits: 'visits',
  cash: 'cash',
  votes: 'votes',
  allies: 'people',
}

// ————————————————————————————————————————————————— what there is

const Figures = () => {
  const planet = useGame(({ state }) => state.stage === 'planet')
  const visits = useGame(({ state }) => short(state.visits))
  const allies = useGame(({ state }) => short(Math.floor(state.allies)))
  const second = useGame((game) => short(game.rates.perSecond))
  const click = useGame((game) =>
    short(planet ? game.allyClick() : game.rates.perClick * game.hotness())
  )
  const joins = useGame((game) => short(joining(game) * game.allyClick()))
  const rich = useGame((game) => (game.has('ads') && !planet ? money(game.state.money) : ''))
  const takes = useGame((game) => (game.has('giftshop') ? money(game.takes()) : ''))
  const votes = useGame((game) => (game.has('mayor') && !planet ? short(game.state.votes) : ''))
  if (planet)
    return (
      <dl className="figures">
        <div className="figure purse-main">
          <dt>people on our side</dt>
          <dd>{allies}</dd>
        </div>
        <div className="figure">
          <dt>every second</dt>
          <dd>+{joins}</dd>
        </div>
        <div className="figure">
          <dt>every click</dt>
          <dd>+{click}</dd>
        </div>
      </dl>
    )
  return (
    <dl className="figures">
      <div className="figure purse-main">
        <dt>visits to spend</dt>
        <dd>{visits}</dd>
      </div>
      <div className="figure">
        <dt>every second</dt>
        <dd>+{second}</dd>
      </div>
      <div className="figure">
        <dt>every click</dt>
        <dd>+{click}</dd>
      </div>
      {rich && (
        <div className="figure purse-cash">
          <dt>cash{takes && <span> +{takes}/s</span>}</dt>
          <dd>{rich}</dd>
        </div>
      )}
      {votes && (
        <div className="figure purse-votes">
          <dt>votes</dt>
          <dd>{votes}</dd>
        </div>
      )}
    </dl>
  )
}

/** How things are going right now. It has its own line, so nothing moves when it changes. */
const Going = () => {
  const warm = useGame((game) => game.has('warm') && game.state.stage !== 'planet')
  const heat = useGame(({ state }) => Math.round(state.heat * 40) / 40)
  const times = useGame((game) => game.hotness().toFixed(1))
  const frenzy = useGame(({ state }) => Math.ceil(state.frenzy))
  const broken = useGame(({ state }) => state.bugs.list.filter(({ lucky }) => !lucky).length)
  if (!warm) return null
  return (
    <div className="going">
      <p className="streak" style={{ '--part': heat } as CSSProperties}>
        <span>Streak</span>
        <i />
        <b>×{times}</b>
      </p>
      {frenzy > 0 ? (
        <p className="flag flag-good">
          Lucky! Visits ×{bugs.FRENZY_TIMES} for {frenzy}s
        </p>
      ) : broken > 0 ? (
        <p className="flag flag-bad">
          {broken} broken, visits −{Math.round((1 - bugs.COSTS_YOU ** broken) * 100)}%
        </p>
      ) : null}
    </div>
  )
}

// ————————————————————————————————————————————————— things to buy

type Amount = 1 | 10 | 'max'

/** How long something's on the list before it stops being pointed out. */
const NOTICED = 25

/** Marks something as new until it's been looked at. Anything never bought before stays marked. */
const useNew = (id: string) => {
  const { act } = useRunner()
  const fresh = useGame((game) => !game.state.noticed[id])
  useEffect(() => {
    if (!fresh || UPGRADE[id].grows) return
    const timer = setTimeout(() => act((game) => game.notice(id)), NOTICED * 1000)
    return () => clearTimeout(timer)
  }, [act, fresh, id])
  return {
    fresh: fresh || undefined,
    notice: () => {
      if (fresh && !UPGRADE[id].grows) act((game) => game.notice(id))
    },
  }
}

/** What it costs. It's filled in when there's enough, and fills up until there is. */
const Price = ({ purse, cost, part }: { purse: Purse; cost: number; part: number }) => (
  <span className="price-tag" data-purse={purse} style={{ '--part': part } as CSSProperties}>
    {priced(purse, cost)}
    <small>{UNIT[purse]}</small>
  </span>
)

const useCost = (id: string, many = 1) => {
  const one = UPGRADE[id]
  const cost = useGame((game) => game.cost(one, many))
  const part = useGame((game) =>
    Math.min(1, Math.round((game.purse(one) / game.cost(one, many)) * 50) / 50)
  )
  return { purse: one.purse, cost, part }
}

const Buy = ({ id, amount = 1 }: { id: string; amount?: Amount }) => {
  const { act } = useRunner()
  const one = UPGRADE[id]
  const many = useGame((game) => (!one.grows ? 1 : amount === 'max' ? game.most(one) : amount))
  const can = useGame((game) => game.canAfford(one, many))
  const owned = useGame((game) => game.count(id))
  const price = useCost(id, many)
  const { fresh, notice } = useNew(id)
  // The ones that bring people in say how many, and it's always the number you'd really get.
  const gain = useGame((game) => {
    if (id === 'well') return `+${money(game.cash() * 3 * many)} per second`
    return one.brings ? `+${short(game.gain(one, many).perSecond)} per second` : ''
  })
  return (
    <li>
      <button
        className="buy"
        data-can={can || undefined}
        data-again={one.grows ? '' : undefined}
        aria-disabled={!can}
        title={owned && one.brings ? `Doubles when you have ${nextMilestone(owned)}` : undefined}
        onPointerEnter={notice}
        onClick={() => act((game) => game.buy(id, many))}
      >
        {one.grows && <Icon id={id} />}
        <span className="what">
          <b>
            {one.title}
            {many > 1 && <em> ×{many}</em>}
            {fresh && !owned && <i className="new">New</i>}
          </b>
          <span>{gain || one.does}</span>
        </span>
        {owned > 0 && <span className="owned">{owned}</span>}
        <Price {...price} />
      </button>
    </li>
  )
}

/** The ones that ask which colours. */
const Choose = ({ id }: { id: string }) => {
  const { act } = useRunner()
  const one = UPGRADE[id]
  const can = useGame((game) => game.canAfford(one))
  const price = useCost(id)
  const { fresh, notice } = useNew(id)
  return (
    <li className="choose" data-can={can || undefined} onPointerEnter={notice}>
      <div className="choose-top">
        <span className="what">
          <b>
            {one.title}
            {fresh && <i className="new">New</i>}
          </b>
          <span>{one.does}</span>
        </span>
        <Price {...price} />
      </div>
      <div className="swatches">
        {LOOKS[one.picks!].map(({ name, does }, look) => (
          <button
            key={name}
            aria-disabled={!can}
            onClick={() => act((game) => game.buy(id, 1, look))}
            data-swatch={`${one.picks}-${look}`}
          >
            <i />
            <b>{name}</b>
            <small>{does}</small>
          </button>
        ))}
      </div>
    </li>
  )
}

const useOpen = (tab: Tab) => {
  const list = useGame((game) => {
    const { once, again } = game.open(tab)
    return `${once.map(({ id }) => id).join(' ')}|${again.map(({ id }) => id).join(' ')}`
  })
  const [once, again] = list.split('|').map((ids) => ids.split(' ').filter(Boolean))
  return { once, again }
}
const Once = ({ ids }: { ids: string[] }) =>
  ids.length > 0 && (
    <ul className="rows">
      {ids.map((id) =>
        UPGRADE[id].picks ? <Choose key={id} id={id} /> : <Buy key={id} id={id} />
      )}
    </ul>
  )

const SiteTab = ({ go }: { go: (tab: Tab) => void }) => {
  const { act } = useRunner()
  const worldly = useGame((game) => game.has('screen'))
  const { once, again } = useOpen('site')
  const ten = useGame((game) => game.has('ten'))
  const shops = useGame((game) => game.has('autobuy'))
  const auto = useGame(({ state }) => state.auto)
  const [amount, setAmount] = useState<Amount>(1)
  return (
    <>
      <Once ids={once} />
      {!once.length && worldly && (
        <button className="onward" onClick={() => go('world')}>
          The site’s finished. <b>What’s next is in World</b>
        </button>
      )}
      {again.length > 0 && (
        <>
          <div className="heading amounts">
            <h2>Buy more</h2>
            {shops && (
              <button
                className="switch"
                role="switch"
                aria-checked={auto}
                onClick={() =>
                  act(({ state }) => {
                    state.auto = !state.auto
                  })
                }
              >
                Buy for me <i />
              </button>
            )}
            {ten && (
              <span className="segments">
                {([1, 10, 'max'] as Amount[]).map((one) => (
                  <button key={one} aria-pressed={amount === one} onClick={() => setAmount(one)}>
                    {one === 'max' ? 'Max' : `×${one}`}
                  </button>
                ))}
              </span>
            )}
          </div>
          <ul className="rows">
            {again.map((id) => (
              <Buy key={id} id={id} amount={ten ? amount : 1} />
            ))}
          </ul>
        </>
      )}
      <Note />
    </>
  )
}

/** Somebody else's handwriting, at the bottom of the list. */
const Note = () => {
  const { act } = useRunner()
  const shown = useGame((game) => game.has('headlines'))
  const ready = useGame((game) => game.ready())
  if (!shown) return null
  return (
    <button
      className="note"
      data-ready={ready || undefined}
      onClick={() => act((game) => game.pressNote())}
    >
      Leave it blank
    </button>
  )
}

// ————————————————————————————————————————————————— the business

const ProductRow = ({ index }: { index: number }) => {
  const { act } = useRunner()
  const product = useGame(({ state }) => state.shop.products[index])
  const craze = useGame(({ state }) => state.shop.trend === index)
  const holds = useGame((game) => shopping.holds(game))
  const takes = useGame((game) =>
    money(shopping.selling(game, index, product) * shopping.price(game, index, product))
  )
  const refill = useGame((game) => shopping.stockCost(game, index, product))
  const better = shopping.levelCost(index, product.level)
  const can = useGame(({ state }) => state.money >= better)
  const [name] = GOODS_NAMES[index]
  const empty = product.stock <= 0
  const full = product.stock / holds
  return (
    <li className="product" data-empty={empty || undefined} data-craze={craze || undefined}>
      <Goods index={index} name="" />
      <div className="product-in">
        <p className="product-name">
          <b>{name}</b>
          <span>{empty ? 'Sold out' : craze ? `Craze! ${takes}/s` : `${takes}/s`}</span>
        </p>
        <div className="product-do">
          <span className="segments">
            {shopping.PRICES.map((one, at) => (
              <button
                key={one.name}
                aria-pressed={product.price === at}
                onClick={() => act((game) => shopping.setPrice(game, index, at as At))}
              >
                {one.name}
              </button>
            ))}
          </span>
          <button
            className="mini stock"
            data-urgent={full < 0.2 || undefined}
            aria-disabled={full > 0.97}
            style={{ '--part': full } as CSSProperties}
            onClick={() => act((game) => shopping.restock(game, index))}
          >
            Restock {refill < 1 ? 'free' : money(refill)}
          </button>
          <button
            className="mini"
            aria-disabled={!can}
            title={`Grade ${product.level}. The next sells for 30% more`}
            onClick={() => act((game) => shopping.buyLevel(game, index))}
          >
            Improve {money(better)}
          </button>
        </div>
      </div>
    </li>
  )
}

const NewProduct = () => {
  const { act } = useRunner()
  const next = useGame((game) => shopping.nextProduct(game))
  const cost = next < 0 ? 0 : shopping.levelCost(next, 0)
  const can = useGame(({ state }) => state.money >= cost)
  const part = useGame(({ state }) => Math.min(1, Math.round((state.money / cost) * 50) / 50))
  if (next < 0) return null
  const [name] = GOODS_NAMES[next]
  return (
    <li>
      <button
        className="buy"
        data-can={can || undefined}
        data-again=""
        aria-disabled={!can}
        onClick={() => act((game) => shopping.buyLevel(game, next))}
      >
        <Goods index={next} name="" />
        <span className="what">
          <b>Sell {name.toLowerCase()}</b>
        </span>
        <Price purse="cash" cost={cost} part={part} />
      </button>
    </li>
  )
}

/** What each part of the business is making, next to its name. */
const Makes = ({ group }: { group: string }) => {
  const makes = useGame((game) =>
    group === 'The shop'
      ? `${money(shopping.takes(game))} per second`
      : group === 'The phone'
        ? `${money(sponsors.retainer(game, game.state.sponsors.retainer))} per second`
        : group === 'Advertising'
          ? `${money(ads.pays(game))} per pop-up`
          : ''
  )
  return <span className="makes">{makes}</span>
}

const GROUPS = ['The shop', 'The phone', 'Advertising', 'The workshop']
const ShopTab = () => {
  const { once, again } = useOpen('shop')
  const open = useGame((game) => game.has('giftshop'))
  const products = useGame(({ state }) => Object.keys(state.shop.products).join(' '))
  return (
    <>
      {GROUPS.map((group) => {
        const mine = [...once, ...again].filter((id) => UPGRADE[id].group === group)
        const shop = group === 'The shop' && open
        if (!mine.length && !shop) return null
        return (
          <section key={group}>
            <div className="heading">
              <h2>{group}</h2>
              <Makes group={group} />
            </div>
            {shop && (
              <ul className="rows">
                {products.split(' ').map((id) => (
                  <ProductRow key={id} index={Number(id)} />
                ))}
                <NewProduct />
              </ul>
            )}
            <Once ids={mine} />
          </section>
        )
      })}
    </>
  )
}

// ————————————————————————————————————————————————— friends

const PLACES: Record<string, string> = {
  hero: 'the top of the page',
  photos: 'the photos',
  answers: 'the answers',
  blog: 'the blog',
  shop: 'the shop',
  sponsors: 'the sponsors',
  films: 'the films',
}
const IDLE: Record<Who, string> = {
  pigeon: 'Having a think',
  mole: 'Nothing’s broken. Listening for it',
  frog: 'Waiting for a pop-up',
  goose: 'Guarding the shelves',
  parrot: 'Waiting for the phone',
  cat: 'Waiting for the light',
  dog: 'Looking for the button',
}
/** What somebody's up to, in words. */
export const doing = (who: Who, target?: string) => {
  if (!target) return IDLE[who]
  switch (who) {
    case 'pigeon':
      return 'Pecking out a post'
    case 'mole':
      return `Mending ${PLACES[target.slice(5)] ?? 'something'}`
    case 'frog':
      return 'Eating a pop-up'
    case 'goose':
      return 'Stocking the shelves'
    case 'parrot':
      return 'Haggling on the phone'
    case 'cat':
      return 'Taking a photo'
    case 'dog':
      return 'Pressing the button'
  }
}

const FriendRow = ({ who }: { who: Who }) => {
  const { act } = useRunner()
  const level = useGame(({ state }) => state.friends[who]!.level)
  const asleep = useGame(({ state }) => state.friends[who]!.asleep)
  const treated = useGame(({ state }) => Math.ceil(state.friends[who]!.treat))
  const energy = useGame(({ state }) => Math.round(state.friends[who]!.energy * 30) / 30)
  const target = useGame(({ state }) => state.friends[who]!.work?.target)
  const cost = friends.levelCost(who, level)
  const can = useGame(({ state }) => state.money >= cost)
  const snack = useGame((game) => friends.treatCost(game))
  const canTreat = useGame(({ state }) => state.money >= snack)
  return (
    <li className="friend" data-asleep={asleep || undefined}>
      <Friendly who={who} sharp={56} />
      <div className="friend-in">
        <p className="friend-name">
          <b>{FRIEND_NAMES[who]}</b> <small>level {level}</small>
        </p>
        <p className="friend-doing">
          {asleep ? 'Fast asleep' : doing(who, target)}
          {treated > 0 && `, twice as fast for ${treated}s`}
        </p>
        <span
          className="energy"
          role="img"
          aria-label={`${Math.round(energy * 100)}% awake`}
          style={{ '--part': energy } as CSSProperties}
        />
        <div className="friend-do">
          {asleep ? (
            <button className="mini go" onClick={() => act((game) => friends.wake(game, who))}>
              Wake {FRIEND_NAMES[who]}
            </button>
          ) : (
            <button
              className="mini"
              aria-disabled={!canTreat}
              title="Wide awake, and twice as fast for a minute"
              onClick={() => act((game) => friends.treat(game, who))}
            >
              Treat {money(snack)}
            </button>
          )}
          <button
            className="mini"
            aria-disabled={!can}
            title="A quarter faster, for good"
            onClick={() => act((game) => friends.promote(game, who))}
          >
            Train {money(cost)}
          </button>
        </div>
      </div>
    </li>
  )
}

const FriendsTab = () => {
  const { once } = useOpen('friends')
  const here = useGame(({ state }) =>
    friends.EVERYBODY.filter((who) => state.friends[who]).join(' ')
  )
  const hires = once.filter((id) => id in FRIEND_NAMES)
  const things = once.filter((id) => !(id in FRIEND_NAMES))
  return (
    <>
      {here && (
        <ul className="rows">
          {here.split(' ').map((who) => (
            <FriendRow key={who} who={who as Who} />
          ))}
        </ul>
      )}
      {hires.length > 0 && (
        <>
          <div className="heading">
            <h2>Hire</h2>
          </div>
          <ul className="rows hires">
            {hires.map((id) => (
              <div key={id} className="hire">
                <Friendly who={id as Who} sharp={52} />
                <Buy id={id} />
              </div>
            ))}
          </ul>
        </>
      )}
      {things.length > 0 && (
        <>
          <div className="heading">
            <h2>Staff room</h2>
          </div>
          <Once ids={things} />
        </>
      )}
    </>
  )
}

// ————————————————————————————————————————————————— the world

const WorldTab = () => {
  const { once, again } = useOpen('world')
  const planet = useGame(({ state }) => state.stage === 'planet')
  const ready = useGame((game) => game.ready())
  const unrest = useGame((game) =>
    game.has('techco') && !planet ? Math.round(game.state.world.unrest * 50) / 50 : -1
  )
  return (
    <>
      {planet && (
        <p className="about">
          {ready
            ? 'That’s all of it put back. There’s only him left now.'
            : 'He’s got everything. Press the button to bring people over to our side, and use them to put things right.'}
        </p>
      )}
      {unrest >= 0 && (
        <p className="unrest" style={{ '--part': unrest } as CSSProperties}>
          <span>Unrest</span>
          <i />
          <b>visits −{Math.round(unrest * 45)}%</b>
        </p>
      )}
      <Once ids={once} />
      {again.length > 0 && (
        <>
          <div className="heading">
            <h2>Buy more</h2>
          </div>
          <Once ids={again} />
        </>
      )}
      {planet && <Note />}
    </>
  )
}

// ————————————————————————————————————————————————— all of it

const NAMES: Record<Tab, string> = {
  site: 'Site',
  shop: 'Business',
  friends: 'Friends',
  world: 'World',
}

const Badge = ({ tab }: { tab: Tab }) => {
  const count = useGame((game) => {
    const { once } = game.open(tab)
    let many = once.filter((one) => game.canAfford(one)).length
    if (tab === 'shop')
      many += Object.values(game.state.shop.products).filter(({ stock }) => stock <= 0).length
    if (tab === 'friends')
      many += Object.values(game.state.friends).filter(({ asleep }) => asleep).length
    return many
  })
  return count ? <i className="badge">{count}</i> : null
}

const Foot = () => {
  const { startOver } = useRunner()
  const musical = useGame((game) => game.has('music'))
  const [effects, setEffects] = useState(sound.effectsOn)
  const [music, setMusic] = useState(sound.musicOn)
  const [asking, setAsking] = useState(false)
  if (asking)
    return (
      <footer className="panel-foot">
        <span>Delete everything so far?</span>
        <button onClick={startOver}>Yes, delete it</button>
        <button onClick={() => setAsking(false)}>Keep it</button>
      </footer>
    )
  return (
    <footer className="panel-foot">
      <button
        aria-pressed={effects}
        onClick={() => {
          sound.setEffects(!effects)
          setEffects(!effects)
        }}
      >
        Sound {effects ? 'on' : 'off'}
      </button>
      {musical && (
        <button
          aria-pressed={music}
          onClick={() => {
            sound.setMusic(!music)
            setMusic(!music)
          }}
        >
          Music {music ? 'on' : 'off'}
        </button>
      )}
      <button onClick={() => setAsking(true)}>Start over</button>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a whole new page, so everything here stops */}
      <a href="/">Leave</a>
    </footer>
  )
}

export const Panel = () => {
  const list = useGame((game) => game.tabs().join(' '))
  const tabs = list.split(' ') as Tab[]
  const [picked, setTab] = useState<Tab>('site')
  const tab = tabs.includes(picked) ? picked : tabs[0]
  const [fresh, setFresh] = useState<Tab | null>(null)
  useGameEvent((event) => {
    if (event.type !== 'bought' || !event.first) return
    const opens = ({ ads: 'shop', help: 'friends', screen: 'world' } as const)[event.id as 'ads']
    if (opens) setFresh(opens)
  })
  useEffect(() => {
    if (!fresh) return
    const timer = setTimeout(() => setFresh(null), 9000)
    return () => clearTimeout(timer)
  }, [fresh])
  return (
    <aside className="panel" aria-label="The list">
      <header className="hud">
        <Figures />
        <Going />
      </header>
      {tabs.length > 1 && (
        <nav className="tabs" role="tablist">
          {tabs.map((one) => (
            <button
              key={one}
              role="tab"
              aria-selected={tab === one}
              data-fresh={(fresh === one && tab !== one) || undefined}
              onClick={() => setTab(one)}
            >
              {NAMES[one]}
              <Badge tab={one} />
            </button>
          ))}
        </nav>
      )}
      <div className="list" key={tab}>
        {tab === 'site' && <SiteTab go={setTab} />}
        {tab === 'shop' && <ShopTab />}
        {tab === 'friends' && <FriendsTab />}
        {tab === 'world' && <WorldTab />}
      </div>
      <Foot />
    </aside>
  )
}

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { sound } from '../fx/sound'
import { Thumb } from './Site'
import { lastMilestone, nextMilestone, type Game } from '../game/engine'
import { money, short } from '../game/numbers'
import * as ads from '../game/jobs/ads'
import * as boss from '../game/jobs/boss'
import * as bugs from '../game/jobs/bugs'
import * as farm from '../game/jobs/farm'
import * as friends from '../game/jobs/friends'
import * as shopping from '../game/jobs/shop'
import * as rivals from '../game/jobs/rivals'
import * as sponsors from '../game/jobs/sponsors'
import * as town from '../game/jobs/town'
import * as world from '../game/jobs/world'
import { finished } from '../game/save'
import { GAMES, PORTFOLIO_ORIGIN } from '../../game-sites'
import { KNOWS_ALL, nextPerks, PERKS, SOLO, TOP } from '../game/perks'
import { CAUSES, FRIEND_NAMES } from '../game/story'
import type { Lot, Purse, Tab, Who } from '../game/types'
import { isBig, LOOKS, UPGRADE } from '../game/upgrades'
import { GOODS_NAMES } from '../game/words'
import { Big, useLanding } from './Big'
import { nameOf } from '../game/jobs/farm'
import { Crop } from './Crop'
import { Icon } from './icons'
import { Friendly, Goods, Live } from './parts'
import { end, pages } from './late'
import { useGame, useRunner, usePhone } from './runner'

/**
 * The list. It isn't part of the website, so nothing done to the website changes how it reads: same
 * places, same sizes, same type. All that ever happens to it is that the lights go down once.
 */

const priced = (purse: Purse, cost: number) => (purse === 'cash' ? money(cost) : short(cost))
const UNIT: Record<Purse, string> = {
  visits: 'visits',
  cash: 'cash',
  votes: 'votes',
  mine: 'clicks',
  crops: '',
}

// ————————————————————————————————————————————————— what there is

/** On the way back there's no telling the halves of anything apart. */
const whole = (game: Game, value: number) => (game.visiting < 0 ? value : Math.floor(value))

const Figures = () => {
  const rich = useGame((game) => game.shows('ads'))
  const takes = useGame((game) => (game.shows('giftshop') ? money(game.then(game.takes())) : ''))
  const votes = useGame((game) => game.shows('mayor'))
  const wins = useGame((game) => {
    const some = game.shows('mayor') ? game.then(world.winning(game)) : 0
    return some ? short(some) : ''
  })
  return (
    <dl className="figures">
      <div className="figure purse-main">
        <dt>visits to spend</dt>
        <Live as="dd" read={(game) => short(whole(game, game.then(game.state.visits)))} />
      </div>
      <div className="figure">
        <dt>every second</dt>
        <Live as="dd" read={(game) => `+${short(game.then(game.rates.perSecond))}`} />
      </div>
      <div className="figure">
        <dt>every click</dt>
        <Live
          as="dd"
          read={(game) =>
            `+${short(whole(game, game.then(game.rates.perClick * game.hotness(), 1)))}`
          }
        />
      </div>
      {rich && (
        <div className="figure purse-cash">
          <dt>cash{takes && <span> +{takes}/s</span>}</dt>
          <Live as="dd" read={(game) => money(game.then(game.state.money))} />
        </div>
      )}
      {votes && (
        <div className="figure purse-votes">
          <dt>votes{wins && <span> +{wins}/s</span>}</dt>
          <Live as="dd" read={(game) => short(game.then(game.state.votes))} />
        </div>
      )}
    </dl>
  )
}

/** The same again, only it's theirs. He takes the visits first, and then they start from nothing. */
const Own = () => {
  // How much of what was there he hasn't got yet.
  const left = useGame(({ state: { planet } }) =>
    planet.phase === 'rising'
      ? Math.max(0, Math.min(1, 1 - (planet.time - boss.HELPS_HIMSELF) / boss.EMPTIES))
      : 0
  )
  const visits = useGame(({ state }) => short(state.visits * left ** 3))
  const mine = useGame(({ state }) => short(state.mine))
  const second = useGame((game) => short(boss.rates(game).perSecond * boss.swing(game)))
  const click = useGame((game) => short(boss.rates(game).perClick * boss.swing(game)))
  const taking = useGame(({ state }) => (state.planet.attack?.took ?? 0) > 0)
  const double = useGame((game) => boss.swing(game) > 1)
  return (
    <dl className="figures" data-taking={taking || left > 0 || undefined}>
      <div className="figure purse-main">
        <dt>{left > 0 ? 'visits to spend' : 'clicks to spend'}</dt>
        <dd>{left > 0 ? visits : mine}</dd>
      </div>
      {left === 0 && (
        <>
          <div className="figure" data-double={double || undefined}>
            <dt>every second</dt>
            <dd>+{second}</dd>
          </div>
          <div className="figure" data-double={double || undefined}>
            <dt>every click</dt>
            <dd>+{click}</dd>
          </div>
        </>
      )}
    </dl>
  )
}

/** What it's all been for. It's there from early on, and it doesn't say what it is. */
const Everything = () => {
  const { act } = useRunner()
  const one = UPGRADE.everything
  const seen = useGame((game) => game.seen(one))
  const named = useGame((game) => boss.named(game))
  const can = useGame((game) => game.canAfford(one))
  const price = useCost(one.id)
  if (!seen) return null
  return (
    <button
      className="buy everything"
      data-can={can || undefined}
      data-known={named || undefined}
      aria-disabled={!can}
      onClick={() => act((game) => game.buy(one.id))}
    >
      <span className="what">
        <b>{named ? one.title : '???'}</b>
      </span>
      <Price {...price} />
    </button>
  )
}

/** What there is to buy when it isn't for him. */
const MineTab = () => {
  const { once } = useOpen('mine')
  // There's nothing else worth having after the last one.
  const over = useGame(({ state }) => state.planet.phase === 'beaten')
  if (over) return null
  return (
    <>
      <Everything />
      <Once ids={once} />
      <More tab="mine" />
    </>
  )
}

/** How things are going right now. It has its own line, so nothing moves when it changes. */
const Going = () => {
  const warm = useGame((game) => game.has('warm'))
  const heat = useGame(({ state }) => Math.round(state.heat * 40) / 40)
  const times = useGame((game) => game.hotness().toFixed(1))
  const luck = useGame((game) => bugs.luck(game))
  const leaves = useGame((game) => bugs.leaves(game))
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
          Lucky! Visits ×{luck} for {frenzy}s
        </p>
      ) : broken > 0 ? (
        <p className="flag flag-bad">
          {broken} broken, visits −{Math.round((1 - leaves ** broken) * 100)}%
        </p>
      ) : null}
    </div>
  )
}

// ————————————————————————————————————————————————— things to buy

type Amount = 1 | 10 | 'max'

const perClick = (much: number) => `+${short(Math.max(1, much))} visits per click`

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

/** The same, for the ones who'd rather be fed. */
const Fed = ({ crop, many }: { crop: string; many: number }) => {
  const has = useGame(({ state }) => state.farm.barn[crop] ?? 0)
  return (
    <span
      className="price-tag fed"
      data-purse="crops"
      style={{ '--part': many ? Math.min(1, has / many) : 1 } as CSSProperties}
    >
      {many ? (
        <>
          <span>
            <Crop of={crop} />
            {Math.min(has, many)}/{many}
          </span>
          <small>{nameOf(crop).toLowerCase()}</small>
        </>
      ) : (
        'Free'
      )}
    </span>
  )
}

const useCost = (id: string, many = 1) => {
  const one = UPGRADE[id]
  const cost = useGame((game) => game.cost(one, many))
  const part = useGame((game) =>
    Math.min(1, Math.round((game.purse(one) / game.cost(one, many)) * 50) / 50)
  )
  return { purse: one.purse, cost, part }
}

/** How far it is to the next time they're all worth double. */
const Doubles = ({ owned }: { owned: number }) => {
  const next = nextMilestone(owned)
  const last = lastMilestone(owned)
  return (
    <span
      className="doubles"
      data-close={next - owned <= 3 || undefined}
      style={{ '--part': (owned - last) / (next - last) } as CSSProperties}
    >
      <i />
      <small>
        {next - owned} more to double {owned > 1 ? 'them all' : 'it'}
      </small>
    </span>
  )
}

const Buy = ({ id, amount = 1 }: { id: string; amount?: Amount }) => {
  const { act } = useRunner()
  const one = UPGRADE[id]
  const many = useGame((game) => (!one.grows ? 1 : amount === 'max' ? game.most(one) : amount))
  const can = useGame((game) => game.canAfford(one, many))
  const owned = useGame((game) => game.count(id))
  const price = useCost(id, many)
  // There's always another one, so they go by what they're called this time.
  const title = useGame((game) =>
    id === 'tax'
      ? `Tax ${town.nextTax(game)}`
      : id === 'holiday'
        ? town.nextHoliday(game).replace(/^./, (one) => one.toUpperCase())
        : one.title
  )
  const { fresh, notice } = useNew(id)
  // Whatever he's had, or whoever's running, there might be a few more thrown in.
  const extra = useGame((game) => game.besides(one, many))
  // The ones that bring people in say how many, and it's always the number you'd really get.
  const gain = useGame((game) => {
    if (id === 'well' || id === 'tax') return `+${money(game.makes(id, many))} per second`
    if (one.votes)
      return `+${short(game.votes(id, game.count(id) + many) - game.votes(id))} votes per second`
    if (one.brings || one.clicks)
      return `+${short(game.gain(one, many + game.besides(one, many)).perSecond)} per second`
    // These go up with everything else, so there's no one number that would stay true.
    if (one.clickShare) return perClick(game.gain(one, many).perClick)
    return ''
  })
  // These go by how many there are, so it says what that comes to.
  const comes = useGame((game) =>
    one.per ? Math.round((game.gain(one).perSecond / game.rates.perSecond) * 100) : 0
  )
  return (
    <li>
      <button
        className="buy"
        data-can={can || undefined}
        data-again={one.grows ? '' : undefined}
        aria-disabled={!can}
        onPointerEnter={notice}
        onClick={() => act((game) => game.buy(id, many))}
      >
        {one.grows && <Icon id={id} />}
        <span className="what">
          <b>
            {title}
            {many > 1 && <em> ×{many}</em>}
            {extra > 0 && <em className="extra">+{extra} free</em>}
            {fresh && !owned && <i className="new">New</i>}
          </b>
          <span>{gain || one.does}</span>
          {comes > 0 && <em className="comes">+{comes}% with what you’ve got</em>}
          {(id in CAUSES || one.upsets) && <small className="upsets">Causes unrest</small>}
        </span>
        {owned > 0 && <span className="owned">{owned}</span>}
        {one.food ? <Fed crop={one.food[0]} many={price.cost} /> : <Price {...price} />}
        {owned > 0 && (one.brings || one.votes || one.clicks) && <Doubles owned={owned} />}
      </button>
    </li>
  )
}

/** What goes on the ones that aren't a colour or a pattern. */
const SAYS: Record<number, string[]> = {
  8: ['♪', '♫', '♬'],
  9: ['▲', '●', '⚠'],
  11: ['Rr', 'RR', 'Rr'],
  13: ['♪', '♫', '♬'],
}

/** What one of them's worth right now, when it goes by how much is coming in. */
const PerClick = ({ share }: { share: number }) =>
  useGame((game) => perClick(game.clicksFrom(share)))

/** The ones that ask which. */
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
        {LOOKS[one.picks!].map(({ name, does, clickShare }, look) => (
          <button
            key={name}
            aria-disabled={!can}
            onClick={() => act((game) => game.buy(id, 1, look))}
            data-swatch={`${one.picks}-${look}`}
          >
            <i data-says={SAYS[one.picks!]?.[look]}>{SAYS[one.picks!]?.[look]}</i>
            <b>{name}</b>
            <small>{clickShare ? <PerClick share={clickShare} /> : does}</small>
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
        isBig(UPGRADE[id]) ? (
          <Big key={id} id={id} />
        ) : UPGRADE[id].picks ? (
          <Choose key={id} id={id} />
        ) : (
          <Buy key={id} id={id} />
        )
      )}
    </ul>
  )

/** The next one along. What it is comes out once there's nearly enough for it. */
const Next = ({ id }: { id: string }) => {
  const { act } = useRunner()
  const one = UPGRADE[id]
  const known = useGame((game) => game.known(one))
  const can = useGame((game) => game.canAfford(one))
  const gain = useGame((game) => short(game.gain(one).perSecond))
  const priced = useGame((game) => game.priced(one))
  const price = useCost(id)
  return (
    <li>
      <button
        className="buy next"
        data-again=""
        data-can={can || undefined}
        data-known={known || undefined}
        aria-disabled={!can}
        onClick={() => act((game) => game.buy(id))}
      >
        <Icon id={id} />
        <span className="what">
          <b>
            {known ? one.title : '???'}
            {can && <i className="new">New</i>}
          </b>
          <span>{known ? `+${gain} per second` : 'Something new to buy'}</span>
        </span>
        {priced && <Price {...price} />}
      </button>
    </li>
  )
}

/** Enough of them in the list that it's worth buying them by the handful. */
const HANDFUL = 5

const NONE: string[] = []
const More = ({
  tab,
  also = NONE,
  children,
}: {
  tab: Tab
  /** Anything else there's always another one of. */
  also?: string[]
  children?: ReactNode
}) => {
  const list = useGame((game) => {
    const { owned, next } = game.more(tab)
    return `${next?.id ?? ''}|${owned.map(({ id }) => id).join(' ')}`
  })
  const [next, rest] = list.split('|')
  const owned = rest.split(' ').filter(Boolean)
  const handfuls = useGame(({ state }) =>
    Object.values(state.owned).some((many) => many >= HANDFUL)
  )
  const shops = useGame((game) => game.has('autobuy')) && tab !== 'mine'
  const [amount, setAmount] = useState<Amount>(1)
  if (!next && !owned.length && !also.length && !children) return null
  return (
    <section className="more">
      <div className="heading amounts">
        <h2>Buy more</h2>
        {shops && <Switch of="auto" />}
        {handfuls && (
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
        {next && <Next key={next} id={next} />}
        {[...owned, ...also].map((id) => (
          <Buy key={id} id={id} amount={amount} />
        ))}
      </ul>
      {children}
    </section>
  )
}

const SiteTab = ({ go }: { go: (tab: Tab) => void }) => {
  const worldly = useGame((game) => game.has('screen'))
  const { once, again } = useOpen('site')
  // She's the only thing left between here and there.
  const table = useGame((game) => game.has('table') && !game.has('won'))
  return (
    <>
      <Once ids={once} />
      {!once.length && worldly && (
        <button className="onward" onClick={() => go('world')}>
          The site’s finished. <b>What’s next is in World</b>
        </button>
      )}
      {!once.length && table && (
        <button className="onward" onClick={() => go('rivals')}>
          That’s everything up. <b>Next is The Kitchen Table, in Rivals</b>
        </button>
      )}
      <More tab="site" also={again} />
    </>
  )
}

// ————————————————————————————————————————————————— the business

const ProductRow = ({ index }: { index: number }) => {
  const { act } = useRunner()
  const product = useGame(({ state }) => state.shop.products[index])
  const holds = useGame((game) => shopping.holds(game))
  // How much there is goes down all the time without anybody being told, so it has to be asked for.
  const full = useGame(
    ({ state }) => Math.ceil((state.shop.products[index].stock / holds) * 100) / 100
  )
  const takes = useGame((game) =>
    money(shopping.selling(game, product) * shopping.price(game, index, product))
  )
  const refill = useGame((game) => shopping.stockCost(game, index, product))
  const better = shopping.levelCost(index, product.level)
  const can = useGame(({ state }) => state.money >= better)
  const [name] = GOODS_NAMES[index]
  const empty = full <= 0
  return (
    <li className="product" data-empty={empty || undefined}>
      <Goods index={index} name="" />
      <div className="product-in">
        <p className="product-name">
          <b>{name}</b>
          <span>{empty ? 'Sold out' : `${takes}/s`}</span>
        </p>
        <div className="product-do">
          <button
            className="mini stock"
            data-urgent={full < shopping.LOW || undefined}
            aria-disabled={full > 0.97}
            style={{ '--part': full } as CSSProperties}
            onClick={() => act((game) => shopping.restock(game, index))}
          >
            Restock {refill < 1 ? 'free' : money(refill)}
          </button>
          <button
            className="mini"
            aria-disabled={!can}
            title={`Grade ${product.level}`}
            onClick={() => act((game) => shopping.buyLevel(game, index))}
          >
            Upgrade +{Math.round((shopping.GRADE - 1) * 100)}% <b>{money(better)}</b>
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
    group === 'The treasury'
      ? `${money(game.taxed())} per second`
      : group === 'The shop'
        ? `${money(shopping.takes(game))} per second`
        : group === 'The phone'
          ? `${money(sponsors.retainer(game, game.state.sponsors.retainer))} per second`
          : group === 'Advertising'
            ? `${money(ads.pays(game))} per pop-up`
            : ''
  )
  return <span className="makes">{makes}</span>
}

const LotRow = ({ lot }: { lot: Lot }) => {
  const { act } = useRunner()
  const can = useGame(({ state }) => state.votes >= lot.votes)
  const pays = useGame((game) => money(town.fetches(game, lot)))
  return (
    <li>
      <button
        className="buy lot"
        data-can={can || undefined}
        aria-disabled={!can}
        onClick={() => act((game) => town.sell(game, lot.id))}
      >
        <span className="what">
          <b>{town.nameOf(lot)}</b>
          <span className="lot-pays">+{pays}</span>
          {town.unsettles(lot) && <small className="upsets">Causes unrest</small>}
        </span>
        <Price purse="votes" cost={lot.votes} part={can ? 1 : 0} />
      </button>
    </li>
  )
}

/** What he's selling that was never his. */
const Lots = () => {
  const lots = useGame(({ state }) => state.town.lots)
  const open = useGame((game) => game.has('selloff'))
  if (!open) return null
  return (
    <>
      <h3 className="by">
        For sale <span>spend votes, get cash</span>
      </h3>
      <ul className="rows">
        {lots.map((lot) => (
          <LotRow key={lot.id} lot={lot} />
        ))}
      </ul>
      {lots.length < 3 && <p className="about">Somebody else will want something in a minute.</p>}
    </>
  )
}

/** Buys things while they're looking at something else, for as long as it's switched on. */
const Switch = ({ of: which }: { of: 'auto' | 'books' }) => {
  const { act } = useRunner()
  const on = useGame(({ state }) => state[which])
  return (
    <button
      className="switch"
      role="switch"
      aria-checked={on}
      onClick={() =>
        act(({ state }) => {
          state[which] = !on
        })
      }
    >
      Buy for me <i />
    </button>
  )
}

/** Each part of the business that's up and running, under everything that'd make it any better. */
const SHOP = 'The shop'
const GROUPS: [group: string, has: string][] = [
  ['The treasury', 'treasury'],
  ['The phone', 'phone'],
  ['Advertising', 'ads'],
  // It gets longer the whole way through, so nothing goes underneath it.
  [SHOP, 'giftshop'],
]
const ShopTab = () => {
  const { once, again } = useOpen('shop')
  const open = useGame((game) =>
    GROUPS.filter(([, has]) => game.has(has))
      .map(([group]) => group)
      .join('|')
  )
  const kept = useGame((game) => game.has('bookkeeper'))
  const products = useGame(({ state }) => Object.keys(state.shop.products).join(' '))
  return (
    <>
      <Once ids={once} />
      {open.split('|').map((group) => (
        <section key={group}>
          <div className="heading">
            <h2>{group}</h2>
            {group === SHOP && kept && <Switch of="books" />}
            <Makes group={group} />
          </div>
          <Once ids={again.filter((id) => UPGRADE[id].group === group)} />
          {group === 'The treasury' && <Lots />}
          {group === SHOP && (
            <ul className="rows">
              <NewProduct />
              {products
                .split(' ')
                .reverse()
                .map((id) => (
                  <ProductRow key={id} index={Number(id)} />
                ))}
            </ul>
          )}
        </section>
      ))}
    </>
  )
}

// ————————————————————————————————————————————————— the farm

const FarmTab = pages.part((all) => all.FarmTab)
const Growing = () => {
  const { once } = useOpen('farm')
  return (
    <FarmTab>
      {once.length > 0 && (
        <div className="heading">
          <h2>Better farming</h2>
        </div>
      )}
      <Once ids={once} />
    </FarmTab>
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
  farm: 'the farm',
  family: 'the other websites',
}
const IDLE: Record<Who, string> = {
  pigeon: 'Having a think',
  mole: 'Nothing’s broken. Listening for it',
  frog: 'Waiting for a pop-up',
  goose: 'Guarding the shelves',
  rabbit: 'Listening to the carrots',
  parrot: 'Waiting for the phone',
  cat: 'Waiting for the light',
  dog: 'Looking for the button',
  magpie: 'Watching for something gold',
  owl: 'Changing her batteries',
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
    case 'rabbit':
      return 'Seeing to the crops'
    case 'goose':
      return 'Stocking the shelves'
    case 'parrot':
      return 'Haggling on the phone'
    case 'cat':
      return 'Taking a photo'
    case 'dog':
      return 'Pressing the button'
    case 'magpie':
      return 'Grabbing a lucky one'
    case 'owl':
      return 'Showing people in'
  }
}

/** The way up to doing it all by themselves. */
const Climb = ({ level }: { level: number }) => (
  <span className="climb" role="img" aria-label={`Level ${level} of ${TOP}`}>
    {Array.from({ length: TOP }, (_, at) => (
      <i key={at} data-got={at < level || undefined} data-top={at + 1 === TOP || undefined} />
    ))}
  </span>
)

const FriendRow = ({ who }: { who: Who }) => {
  const { act } = useRunner()
  const friend = useGame(({ state }) => state.friends[who]!)
  const { level, asleep, perks = [], shared } = friend
  // These move by themselves without anybody being told, so they have to be asked for.
  const treated = useGame(({ state }) => Math.ceil(state.friends[who]!.treat))
  const energy = useGame(({ state }) => Math.round(state.friends[who]!.energy * 30) / 30)
  const target = useGame(({ state }) => state.friends[who]!.work?.target)
  const top = level >= TOP
  const alone = top && !shared
  const cost = friends.levelCost(who, level)
  const likes = friends.LIKES[who]
  const has = useGame((now) => friends.has(now, who))
  const can = has >= cost
  const canTreat = has > 0
  const owed = friends.owed(who, friend)
  const able = useGame((now) => friends.able(now, friend, who, level))
  const better = useGame((now) => friends.able(now, friend, who, level + 1))
  // What they'd be choosing from next, so it's plain what the money's for.
  const soon = owed.length || level >= KNOWS_ALL ? [] : nextPerks(who, perks)
  return (
    <li className="friend" data-asleep={asleep || undefined} data-top={alone || undefined}>
      <Friendly who={who} sharp={56} />
      <div className="friend-in">
        <p className="friend-name">
          <b>{FRIEND_NAMES[who]}</b> <small>{UPGRADE[who].does}</small>
        </p>
        <p className="friend-doing">
          {asleep
            ? 'Fast asleep'
            : alone
              ? SOLO[who].doing
              : `${doing(who, target)}${treated > 0 ? `, twice as fast for ${treated}s` : ''}`}
        </p>
        {!alone && (
          <span
            className="energy"
            role="img"
            aria-label={`${Math.round(energy * 100)}% awake`}
            style={{ '--part': energy } as CSSProperties}
          />
        )}
      </div>
      {owed.length > 0 && (
        <div className="learn">
          <p>Pick one for {FRIEND_NAMES[who]} to learn</p>
          {owed.map((id) => (
            <button key={id} onClick={() => act((now) => friends.teach(now, who, id))}>
              <b>{PERKS[id].title}</b>
              {PERKS[id].does}
            </button>
          ))}
        </div>
      )}
      <div className="train">
        <div className="train-top">
          <span>Level {level}</span>
          {!top && <Climb level={level} />}
        </div>
        <button
          className="train-buy"
          aria-disabled={!can}
          onClick={() => act((now) => friends.promote(now, who))}
        >
          <span>
            <b>Train to level {level + 1}</b>
            {level + 1 === TOP ? (
              SOLO[who].does
            ) : level >= KNOWS_ALL ? (
              SOLO[who].more
            ) : able !== better ? (
              <>
                {able} <em>→ {better}</em>
              </>
            ) : null}
            {soon.length > 0 && (
              <small>
                Then learns <b>{PERKS[soon[0]].title}</b>
                {soon[1] && (
                  <>
                    {' '}
                    or <b>{PERKS[soon[1]].title}</b>
                  </>
                )}
              </small>
            )}
          </span>
          <Fed crop={likes} many={cost} />
        </button>
        {level + 1 < TOP && (
          <p className="train-next">
            At level {TOP}: {SOLO[who].does}.
          </p>
        )}
        {perks.length > 0 && (
          <ul className="learned">
            {perks.map((id) => (
              <li key={id}>
                <b>{PERKS[id].title}</b> {PERKS[id].does}
              </li>
            ))}
          </ul>
        )}
        <div className="friend-do">
          {asleep ? (
            <button className="mini go" onClick={() => act((now) => friends.wake(now, who))}>
              Wake {FRIEND_NAMES[who]}
            </button>
          ) : (
            !alone && (
              <button
                className="mini"
                aria-disabled={!canTreat}
                onClick={() => act((now) => friends.treat(now, who))}
              >
                1 {nameOf(likes).toLowerCase()}: twice as fast for {friends.TREAT}s
              </button>
            )
          )}
          {top && friends.HANDED.includes(who) && (
            <button className="mini" onClick={() => act((now) => friends.share(now, who))}>
              {alone ? 'Let me help again' : 'Leave it all to them'}
            </button>
          )}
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

// ————————————————————————————————————————————————— everybody else

const RivalsTab = end.part((all) => all.RivalsTab)
const Powers = end.part((all) => all.Powers)

const Others = () => {
  const { once, again } = useOpen('rivals')
  return (
    <RivalsTab>
      {once.length + again.length > 0 && (
        <div className="heading">
          <h2>Better at this</h2>
        </div>
      )}
      <Once ids={once} />
      <Once ids={again} />
    </RivalsTab>
  )
}

// ————————————————————————————————————————————————— the world

/** One thing people are cross about, and the way to put it right. */
const Cause = ({ id }: { id: string }) => {
  const { act } = useRunner()
  const { about, listen } = CAUSES[id]
  const cost = useGame((game) => world.sorryCost(game, id))
  const part = useGame(({ state }) => Math.min(1, Math.round((state.money / cost) * 50) / 50))
  const off = useGame(
    (game) => Math.round(world.takesOff(game, game.state.world.causes[id] ?? 0) * 1000) / 10
  )
  const can = part >= 1
  return (
    <li>
      <button
        className="buy"
        data-can={can || undefined}
        aria-disabled={!can}
        onClick={() => can && act((game) => world.makeUp(game, id))}
      >
        <span className="what">
          <b>{listen}</b>
          <span>
            {about}: <em className="costing">visits −{off.toFixed(1)}%</em>
          </span>
        </span>
        <span className="price-tag" data-purse="cash" style={{ '--part': part } as CSSProperties}>
          {money(cost)}
        </span>
      </button>
    </li>
  )
}

/**
 * How cross everybody is. It's up at the top with everything else that matters, and it opens to say
 * what it's about and what can be done.
 */
const Unrest = () => {
  const [open, setOpen] = useState(false)
  const causes = useGame(({ state }) =>
    Object.keys(state.world.causes)
      .filter((id) => state.world.causes[id] > 0)
      .join()
  )
  const level = useGame(({ state }) => Math.round(state.world.unrest * 100) / 100)
  const off = useGame((game) => Math.round(game.state.world.unrest * world.UNREST_COSTS * 100))
  if (!causes) return null
  return (
    <section className="unrest" data-angry={level >= world.ANGRY || undefined}>
      <button className="unrest-top" aria-expanded={open} onClick={() => setOpen(!open)}>
        <b>Unrest</b>
        <span className="costing">visits −{off}%</span>
        <em>{open ? 'Close' : 'Put it right'}</em>
      </button>
      <p
        className="unrest-bar"
        style={{ '--part': level, '--angry': world.ANGRY } as CSSProperties}
        role="img"
        aria-label={`Unrest is at ${Math.round(level * 100)} out of 100`}
      >
        <i />
        <span>Protests start here</span>
      </p>
      {open && (
        <ul className="rows unrest-rows">
          {causes.split(',').map((id) => (
            <Cause key={id} id={id} />
          ))}
        </ul>
      )}
    </section>
  )
}

/** Where votes come from. It's the same three things the whole way through. */
const Votes = () => {
  const list = useGame((game) =>
    world.WINNERS.filter(([id]) => game.seen(UPGRADE[id]))
      .map(([id]) => id)
      .join()
  )
  const ids = list.split(',')
  const by = (purse: Purse) => ids.filter((id) => id && UPGRADE[id].purse === purse)
  if (!list) return null
  return (
    <section>
      <div className="heading">
        <h2>Win votes</h2>
      </div>
      <h3 className="by">
        Popularity <span>spend visits</span>
      </h3>
      <Once ids={by('visits')} />
      {by('cash').length > 0 && (
        <>
          <h3 className="by">
            Corruption <span>spend cash, faster but causes unrest</span>
          </h3>
          <Once ids={by('cash')} />
        </>
      )}
    </section>
  )
}

const WorldTab = ({ go }: { go: (tab: Tab) => void }) => {
  const { once, again: every } = useOpen('world')
  const again = every.filter((id) => !UPGRADE[id].votes && UPGRADE[id].purse !== 'votes')
  const laws = every.filter((id) => UPGRADE[id].purse === 'votes')
  const taxing = useGame((game) => game.has('treasury'))
  return (
    <>
      <Once ids={once} />
      {taxing && (
        <>
          <div className="heading">
            <h2>Spend votes</h2>
          </div>
          <Once ids={laws} />
          <button className="onward" onClick={() => go('shop')}>
            Votes also make cash. <b>The treasury is in Business</b>
          </button>
        </>
      )}
      <Votes />
      <More tab="world">
        <Once ids={again} />
      </More>
    </>
  )
}

// ————————————————————————————————————————————————— all of it

/** What each of them came with. */
const OPENED: Partial<Record<Tab, string>> = {
  shop: 'ads',
  farm: 'farm',
  friends: 'help',
  rivals: 'rivals',
  world: 'screen',
}
const TABS = Object.keys(OPENED) as Tab[]
const NAMES: Record<Tab, string> = {
  site: 'Site',
  shop: 'Business',
  farm: 'Farm',
  friends: 'Friends',
  rivals: 'Rivals',
  world: 'World',
  mine: 'Mine',
}

/** How many things on a tab have gone wrong, and aren't somebody else's to put right. */
const trouble = (game: Game, tab: Tab) => {
  const { state } = game
  if (tab === 'site')
    return friends.solo(game, 'mole') ? 0 : state.bugs.list.filter(({ lucky }) => !lucky).length
  if (tab === 'shop')
    return friends.solo(game, 'goose')
      ? 0
      : Object.values(state.shop.products).filter(
          ({ stock }) => stock < shopping.holds(game) * shopping.LOW
        ).length
  if (tab === 'farm') return farm.calls(game)
  if (tab === 'friends') return Object.values(state.friends).filter(({ asleep }) => asleep).length
  if (tab === 'world') return +!!state.world.protest
  return 0
}

const Badge = ({ tab }: { tab: Tab }) => {
  const count = useGame((game) => {
    const { once } = game.open(tab)
    const { next } = game.more(tab)
    let many = once.filter((one) => game.canAfford(one)).length
    if (next && game.canAfford(next)) many += 1
    // Only once they're all waiting, or it would never go away.
    if (tab === 'shop' && game.state.town.lots.length === 3)
      many += +game.state.town.lots.some(({ votes }) => game.state.votes >= votes)
    if (tab === 'rivals') many += +rivals.canOpen(game)
    if (tab === 'friends')
      many += Object.entries(game.state.friends).filter(
        ([who, one]) => friends.owed(who as Who, one).length
      ).length
    return many
  })
  const bad = useGame((game) => trouble(game, tab))
  const big = useGame((game) =>
    game.open(tab).once.some((one) => isBig(one) && game.canAfford(one))
  )
  if (bad)
    return (
      <i className="badge" data-bad title="Something needs you">
        {bad}
      </i>
    )
  return count ? (
    <i className="badge" data-big={big || undefined}>
      {count}
    </i>
  ) : null
}

const OWN_HOST = GAMES.find((game) => game.path === '/this-page-is-blank')!.host
/** On its own domain the portfolio is somewhere else, and has to be told how this ended. */
const wayOut = () => {
  if (location.hostname !== OWN_HOST) return '/'
  return `${PORTFOLIO_ORIGIN}/${finished() ? '?blank=intentionally' : ''}`
}

const Foot = () => {
  const { startOver } = useRunner()
  const musical = useGame((game) => game.shows('music'))
  // Nobody rings up, and so there's nobody's logo anywhere, until there's a phone.
  const logos = useGame((game) => game.shows('phone'))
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
      {/* A whole new page, so everything here stops. */}
      <a href={wayOut()}>Leave</a>
      {logos && (
        <a className="credit" href="https://www.logo.dev" target="_blank" rel="noopener">
          Logos provided by Logo.dev
        </a>
      )}
    </footer>
  )
}

/**
 * The list, and on a phone the button as well, along the bottom where a thumb already is. The list
 * can be put away there, because it takes up half the screen.
 */
const Shell = ({
  head,
  children,
  folded,
  fold,
  button = true,
}: {
  head: ReactNode
  children: ReactNode
  folded: boolean
  fold: (folded: boolean) => void
  button?: boolean
}) => {
  const phone = usePhone()
  const shut = phone && folded
  return (
    <aside className="panel" aria-label="The list" data-folded={shut || undefined}>
      {head}
      {!shut && children}
      {!phone && <Foot />}
      {phone && (
        <div className="reach">
          {button && <Thumb />}
          <button className="fold" aria-expanded={!shut} onClick={() => fold(!folded)}>
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d={shut ? 'M3 10.500 8 5.500l5 5' : 'M3 5.500l5 5 5-5'} />
            </svg>
            {shut ? 'Open list' : 'Hide list'}
          </button>
        </div>
      )}
    </aside>
  )
}
/** Sounds and starting over. There's no room for it on a phone, so it's at the end of the list. */
const End = () => (usePhone() ? <Foot /> : null)

export const Panel = () => {
  // It's on its way out by the ending, and it goes just as it was.
  const planet = useGame(({ state }) => state.stage === 'planet' || state.stage === 'ending')
  const list = useGame((game) => game.tabs().join(' '))
  const tabs = list.split(' ') as Tab[]
  const [picked, setTab] = useState<Tab>('site')
  const tab = tabs.includes(picked) ? picked : tabs[0]
  const [fresh, setFresh] = useState<Tab | null>(null)
  // It stays lit up until somebody's had a look.
  useLanding((id) => setFresh(TABS.find((one) => OPENED[one] === id) ?? null))
  const theirs = useGame((game) => game.state.stage === 'planet' && boss.theirs(game))
  const [folded, setFolded] = useState(false)
  const shell = { folded, fold: setFolded }
  if (planet)
    return (
      <Shell
        {...shell}
        button={theirs}
        head={
          <header className="hud">
            <Own />
            <Powers />
          </header>
        }
      >
        <div className="list">
          <MineTab />
          <End />
        </div>
      </Shell>
    )
  return (
    <Shell
      {...shell}
      head={
        <>
          <header className="hud">
            <Figures />
            <Going />
            <Unrest />
          </header>
          {tabs.length > 1 && (
            <nav className="tabs" role="tablist" data-many={tabs.length}>
              {tabs.map((one) => (
                <button
                  key={one}
                  role="tab"
                  aria-selected={tab === one}
                  data-opens={OPENED[one]}
                  data-fresh={(fresh === one && tab !== one) || undefined}
                  onClick={() => {
                    setTab(one)
                    if (one === fresh) setFresh(null)
                    setFolded(false)
                  }}
                >
                  {NAMES[one]}
                  <Badge tab={one} />
                </button>
              ))}
            </nav>
          )}
        </>
      }
    >
      <div className="list" key={tab}>
        {tab === 'site' && <SiteTab go={setTab} />}
        {tab === 'shop' && <ShopTab />}
        {tab === 'farm' && <Growing />}
        {tab === 'friends' && <FriendsTab />}
        {tab === 'rivals' && <Others />}
        {tab === 'world' && <WorldTab go={setTab} />}
        <End />
      </div>
    </Shell>
  )
}

import type { Game } from '../engine'
import { HINTS } from '../story'
import { GOODS_NAMES } from '../words'
import type { Product } from '../types'
import * as eating from './eating'
import * as friends from './friends'

/** Anything under this much of a full shelf is nearly gone. */
export const LOW = 0.15
const RATE = 0.25
/** What each grade does to what one sells for. */
export const GRADE = 1.5

export const holds = (game: Game) =>
  (game.has('boxes') ? 180 : 60) * (friends.perk(game, 'neck') ? 2 : 1)
/** Something that's nearly gone, or -1. */
export const lowest = (game: Game) => {
  const { products } = game.state.shop
  for (const id in products) if (products[id].stock < holds(game) * 0.25) return +id
  return -1
}
const customers = (game: Game) =>
  (game.has('shelf') ? 2 : 1) *
  (game.has('flagship') ? 4 : 1) *
  (friends.perk(game, 'orderly') ? 1.5 : 1) *
  (friends.perk(game, 'trends') ? 1.5 : 1) *
  (friends.perk(game, 'hiss') ? 2 : 1)

/** What one of them sells for, next to what money there is about. */
const worth = (game: Game, index: number, { level }: Product) =>
  0.8 *
  1.55 ** index *
  GRADE ** (level - 1) *
  (friends.perk(game, 'gun') ? 1.4 : 1) *
  game.pays('shop')
/** What one of them sells for. */
export const price = (game: Game, index: number, product: Product) =>
  game.cash() * worth(game, index, product)

/** How many of them go in a second. */
export const selling = (game: Game, { stock }: Product) => (stock > 0 ? RATE * customers(game) : 0)

/** What's on the shelves, how fast each goes, and what they come to. Only changes when they do. */
export type Shelves = { all: { id: number; sells: number; worth: number }[]; sum: number }
export const shelves = (game: Game): Shelves => {
  const { products } = game.state.shop
  const all = Object.keys(products).map((key) => {
    const id = +key
    return { id, sells: selling(game, products[id]), worth: worth(game, id, products[id]) }
  })
  const sum = all.reduce((sum, { sells, worth }) => sum + sells * worth, 0)
  return { all, sum: game.has('crown') ? 0 : sum }
}
export const takes = (game: Game) => game.shelves.sum * game.cash()

export const stockCost = (game: Game, index: number, product: Product) =>
  game.has('overseas')
    ? 0
    : (holds(game) - product.stock) *
      price(game, index, product) *
      0.22 *
      (friends.perk(game, 'bargain') ? 0.5 : 1)

/** The next thing to sell, or one more grade of something that's already on sale. */
export const levelCost = (index: number, level: number) =>
  22 * 3.6 ** index * (level ? 0.8 * 2 ** level : 1)

export const nextProduct = (game: Game) => {
  const many = Object.keys(game.state.shop.products).length
  return many < GOODS_NAMES.length ? many : -1
}

export const buyLevel = (game: Game, index: number) => {
  const { state } = game
  const before = state.shop.products[index]
  const cost = levelCost(index, before?.level ?? 0)
  if (!game.has('giftshop') || state.money < cost || (!before && nextProduct(game) !== index))
    return false
  game.spend(cost)
  const product = before
    ? { ...before, level: before.level + 1 }
    : { level: 1, stock: holds(game), sold: 0 }
  state.shop.products = { ...state.shop.products, [index]: product }
  game.work()
  game.emit({ type: 'bought', id: `product-${index}`, first: !before })
  return true
}

const change = (game: Game, index: number, by: Partial<Product>) => {
  const { shop } = game.state
  shop.products = { ...shop.products, [index]: { ...shop.products[index], ...by } }
}

export const restock = (game: Game, index: number) => {
  const { state } = game
  const product = state.shop.products[index]
  if (!product) return false
  const cost = stockCost(game, index, product)
  // Whatever can be afforded. An empty shelf nobody can fill would be the end of the shop.
  const part = cost > 0 ? Math.min(1, state.money / cost) : 1
  if (part <= 0.02) return false
  game.spend(cost * part)
  change(game, index, { stock: product.stock + (holds(game) - product.stock) * part })
  game.work()
  return true
}

/** Everything a bookkeeper does. Nothing's ever bought that'd leave us short for something else. */
export const keepBooks = (game: Game) => {
  const { money, shop } = game.state
  const low = lowest(game)
  if (low >= 0 && restock(game, low)) return
  const next = nextProduct(game)
  if (next >= 0 && levelCost(next, 0) < money * 0.3) return void buyLevel(game, next)
  const [best] = Object.entries(shop.products)
    .map(([id, { level }]) => ({ id: +id, cost: levelCost(+id, level) }))
    .sort((a, b) => a.cost - b.cost)
  if (best && best.cost < money * 0.15) buyLevel(game, best.id)
}

export const tick = (game: Game, dt: number) => {
  const { shop, stage } = game.state
  if (!game.has('giftshop') || (stage !== 'site' && stage !== 'world')) return
  if (!game.shelves.all.length) return
  // A stampede doesn't wait for the shelves. It's having whatever's behind them.
  const crowd = eating.stampede(game)
  if (crowd > 1) {
    const busy = Object.entries(shop.products).reduce(
      (sum, [id, one]) => sum + RATE * customers(game) * worth(game, +id, one),
      0
    )
    game.bank('', busy * game.cash() * (crowd - 1) * dt)
  }
  let out = false
  for (const { id, sells, worth } of game.shelves.all) {
    const product = shop.products[id]
    const { stock, sold: before } = product
    if (stock <= 0) continue
    const sold = Math.min(stock, sells * dt)
    const each = worth * game.cash()
    game.bank('', sold * each * game.brisk())
    // Nobody's told about this. It's only the time going by, and it happens every frame.
    product.stock = stock - sold
    product.sold = before + sold
    if (Math.floor(product.sold) > Math.floor(before)) {
      shop.sold += 1
      game.emit({ type: 'sold', product: id, amount: each })
    }
    if (product.stock <= 0) {
      out = true
      game.emit({ type: 'soldout', product: id })
      game.hint('soldout', HINTS.soldout)
    }
  }
  if (out) game.work()
}

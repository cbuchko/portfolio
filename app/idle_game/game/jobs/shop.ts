import type { Game } from '../engine'
import { HINTS } from '../story'
import { GOODS_NAMES } from '../words'
import type { Price, Product } from '../types'
import * as friends from './friends'
import { between, pick } from '../random'

/** Cheap, fair and cheeky: what each does to the price, and to how many people want one. */
export const PRICES = [
  { name: 'Cheap', price: 0.6, wants: 2 },
  { name: 'Fair', price: 1, wants: 1 },
  { name: 'Cheeky', price: 2.4, wants: 0.35 },
] as const
/** People will pay anything for whatever everybody else has. */
const CRAZE = { times: 4, cheeky: 0.9 }
const CRAZE_LASTS = 50
/** Anything under this much of a full shelf is nearly gone. */
export const LOW = 0.15
const RATE = 0.22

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
  (friends.perk(game, 'orderly') ? 1.5 : 1)

/** What one of them sells for, next to what money there is about. */
const worth = (game: Game, index: number, { level, price: at }: Product) =>
  0.8 *
  1.55 ** index *
  1.3 ** (level - 1) *
  PRICES[at].price *
  (game.has('window') ? 2 : 1) *
  (friends.perk(game, 'gun') ? 1.4 : 1) *
  game.pays('shop')
/** What one of them sells for. */
export const price = (game: Game, index: number, product: Product) =>
  game.cash() * worth(game, index, product)

/** How many of them go in a second. */
export const selling = (game: Game, index: number, { price: at, stock }: Product) => {
  if (stock <= 0) return 0
  const craze = game.state.shop.trend === index
  const wants = craze && at === 2 ? CRAZE.cheeky : PRICES[at].wants
  return RATE * customers(game) * wants * (craze ? CRAZE.times : 1)
}

/** What's on the shelves, how fast each goes, and what they come to. Only changes when they do. */
export type Shelves = { all: { id: number; sells: number; worth: number }[]; sum: number }
export const shelves = (game: Game): Shelves => {
  const { products } = game.state.shop
  const all = Object.keys(products).map((key) => {
    const id = +key
    return { id, sells: selling(game, id, products[id]), worth: worth(game, id, products[id]) }
  })
  const sum = all.reduce((sum, { sells, worth }) => sum + sells * worth, 0)
  return { all, sum: game.has('crown') ? 0 : sum }
}
export const takes = (game: Game) => game.shelves.sum * game.cash()

export const stockCost = (game: Game, index: number, product: Product) =>
  game.has('overseas')
    ? 0
    : (holds(game) - product.stock) *
      price(game, index, { ...product, price: 1 }) *
      0.22 *
      (friends.perk(game, 'bargain') ? 0.5 : 1)

/** The next thing to sell, or one more grade of something that's already on sale. */
export const levelCost = (index: number, level: number) =>
  22 * 3.6 ** index * (level ? 0.8 * 1.62 ** level : 1)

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
  state.money -= cost
  const product = before
    ? { ...before, level: before.level + 1 }
    : { level: 1, stock: holds(game), price: 1 as Price, sold: 0 }
  state.shop.products = { ...state.shop.products, [index]: product }
  game.work()
  game.emit({ type: 'bought', id: `product-${index}`, first: !before })
  return true
}

const change = (game: Game, index: number, by: Partial<Product>) => {
  const { shop } = game.state
  shop.products = { ...shop.products, [index]: { ...shop.products[index], ...by } }
}

export const setPrice = (game: Game, index: number, at: Price) => {
  change(game, index, { price: at })
  game.work()
}

export const restock = (game: Game, index: number) => {
  const { state } = game
  const product = state.shop.products[index]
  if (!product) return false
  const cost = stockCost(game, index, product)
  // Whatever can be afforded. An empty shelf nobody can fill would be the end of the shop.
  const part = cost > 0 ? Math.min(1, state.money / cost) : 1
  if (part <= 0.02) return false
  state.money -= cost * part
  change(game, index, { stock: product.stock + (holds(game) - product.stock) * part })
  game.work()
  return true
}

export const tick = (game: Game, dt: number) => {
  const { shop, stage } = game.state
  if (!game.has('giftshop') || (stage !== 'site' && stage !== 'world')) return
  if (!game.shelves.all.length) return
  shop.trendLeft -= dt
  if (shop.trendLeft <= 0) {
    const ids = Object.keys(shop.products).map(Number)
    const others = ids.filter((id) => id !== shop.trend)
    const always = friends.perk(game, 'hiss')
    shop.trend = (shop.trend < 0 || always) && others.length ? pick(others) : -1
    shop.trendLeft =
      CRAZE_LASTS * (shop.trend < 0 ? between(0.6, 1) : friends.perk(game, 'trends') ? 2 : 1)
    if (shop.trend >= 0) game.emit({ type: 'craze', product: shop.trend })
    game.work()
  }
  let out = false
  for (const { id, sells, worth } of game.shelves.all) {
    const product = shop.products[id]
    const { stock, sold: before } = product
    if (stock <= 0) continue
    const sold = Math.min(stock, sells * dt)
    const each = worth * game.cash()
    game.bank('', sold * each)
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

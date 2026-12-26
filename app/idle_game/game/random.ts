export const chance = (odds: number) => Math.random() < odds
export const between = (low: number, high: number) => low + Math.random() * (high - low)
export const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

const left = new Map<string, number[]>()
/** Goes through all of them in a random order before any comes up again. */
export const deal = (name: string, size: number) => {
  let hand = left.get(name)
  if (!hand?.length) {
    hand = Array.from({ length: size }, (_, index) => index)
    left.set(name, hand)
  }
  return hand.splice(Math.floor(Math.random() * hand.length), 1)[0]
}

let ids = 1
export const newId = () => ids++
export const idsFrom = (id: number) => void (ids = Math.max(ids, id + 1))

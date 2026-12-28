import {
  areaAt,
  AREAS,
  GATHERS,
  HALF_AREA,
  LEFT_AT,
  PLACED,
  STAGE,
  type Find,
} from '../../game/streets'
import type { Who } from '../../game/types'
import { apart, at, CITIES, dry, high, land, POND, rand, RINGS, smooth, SPOKES } from './land'
import type { Model } from './models'
import { CELL, LETTERS } from './prints'

/** What he's bought and hasn't had taken off him, and how many of each. */
export type Owned = Record<string, number>

export type Look = {
  owned: Owned
  /** How far his town has got, and then how far he's got with everybody else's. Both go from 0 to 1. */
  growth: number
  takeover: number
  /** How many people are standing about in front of the screen, from 0 to 1. */
  crowd: number
  /** How many bits of the town have been sold. */
  sold: number
  /** How far each neighbourhood's come round to him, from 0 to 3, and who's looking after it. */
  areas: number[]
  minders: (Who | null)[]
  /** Which of its places each thing went in. */
  placed: Record<string, number>
  /** What the people with the signs are cross about, and whether he's making a speech. */
  cross: string
  speaking: boolean
  found: { sort: Find; spot: number } | null
  /** How far gone he is, for how everybody's drawn. */
  sly: number
}

export type Thing = {
  model: Model
  x: number
  y: number
  z: number
  yaw?: number
  size?: number
  tall?: number
  roll?: number
  cell?: number
  /** Which colour its walls have been painted, if they have. */
  paint?: number
}
type Put = (key: string, thing: Thing) => void

const spot = (angle: number, far: number, lift = 0) => {
  const [x, z] = at(angle, far)
  return { x, z, y: land(x, z) + lift }
}

/**
 * Where each thing he buys goes, how much room it takes up, and how big it is. They're put where they
 * can be seen round the edges of the screen, the first ones nearest.
 */
const SITES: Record<
  string,
  { angle: number; far: number; room: number; size: number; model: Model }
> = {
  mayor: { angle: 122, far: 19.5, room: 5, size: 1.15, model: 'hall' },
  treasury: { angle: 96, far: 19.5, room: 4.4, size: 1.1, model: 'bank' },
  techco: { angle: 134, far: 31, room: 6, size: 1.2, model: 'campus' },
  overseas: { angle: -84, far: 31, room: 6, size: 1.05, model: 'factory' },
  lunch: { angle: 70, far: 20, room: 4, size: 1.05, model: 'lobster' },
  park: { angle: -113, far: 31.5, room: 8, size: 1.05, model: 'park' },
  president: { angle: 33, far: 20.5, room: 8, size: 0.95, model: 'palace' },
  papers: { angle: 112, far: 31, room: 4.5, size: 1.05, model: 'papers' },
  schoolbooks: { angle: -128, far: 19.5, room: 4.5, size: 1.05, model: 'school' },
  judges: { angle: 152, far: 31, room: 4.6, size: 1.1, model: 'court' },
  weather: { angle: -62, far: 32, room: 4, size: 1.1, model: 'weather' },
  election: { angle: 0, far: 31, room: 4, size: 2, model: 'padlock' },
}
const STATUES = [
  [-102, 18.5, 1.25],
  [58, 11.5, 0.75],
  [-58, 11.5, 0.75],
  [14, 26.5, 1],
  [-14, 26.5, 1],
  [144, 20, 1],
  [-150, 25.5, 1.1],
  [46, 31, 1.2],
  [-24, 43, 1.7],
  [24, 45, 1.7],
  [-2, 57, 2.4],
  [84, 26.5, 0.9],
] as const

/** Just off the road at the near end of each neighbourhood, turned to whoever's coming. */
const NAMED = AREAS.map(({ angle }) => {
  const way = angle ? angle - Math.sign(angle) * 14 : 21
  return { ...spot(way, 16.3), yaw: (-way / 180) * 0.35 }
})
/** Whose name that is. */
export const areaOf = ({ x, z }: { x: number; z: number }) =>
  NAMED.findIndex((one) => Math.hypot(one.x - x, one.z - z) < 1)
/** What the first of each of these is, when it's been put somewhere on purpose. */
const LANDMARKS: Record<string, { model: Model; size: number; room: number }> = {
  statue: { model: 'statue', size: 1.7, room: 3.4 },
  mast: { model: 'mast', size: 1.45, room: 2.6 },
  park: { model: 'park', size: 0.95, room: 7 },
  well: { model: 'derrick', size: 0.9, room: 3.2 },
}

type Lot = {
  angle: number
  far: number
  x: number
  z: number
  seed: number
  band: number
  site: string
  area: number
}
/** Every bit of ground with room for a building on it. The ones he wants have got people in as well. */
const LOTS: Lot[] = (() => {
  const lots: Lot[] = []
  const bands = [
    [17.3, 0],
    [21.9, 0],
    [28.4, 1],
    [33.6, 1],
    [40.6, 2],
    [46.4, 2],
  ]
  for (const [far, band] of bands) {
    const many = Math.floor((2 * Math.PI * far) / 3.5)
    for (let one = 0; one < many; one++) {
      const angle = (one / many) * 360 - 180
      if (Math.abs(angle) < 13) continue
      const street = apart(angle % (360 / SPOKES), 0)
      const gap = Math.min(street, 360 / SPOKES - street)
      if ((gap * Math.PI * far) / 180 < 1.9) continue
      const [x, z] = at(angle, far)
      if (!dry(x, z, 0.7) || land(x, z) > 3.5) continue
      const [px, pz] = at(POND.angle, POND.far)
      if (Math.hypot(x - px, z - pz) < POND.wide + 1.6) continue
      const near = (a: number, f: number, room: number) => {
        const [sx, sz] = at(a, f)
        return Math.hypot(x - sx, z - sz) < room
      }
      if (STATUES.some(([a, f, size]) => near(a, f, 1.6 + size))) continue
      const site = Object.keys(SITES).find((id) => {
        const { angle: a, far: f, room } = SITES[id]
        return near(a, f, room)
      })
      if (NAMED.some((name) => Math.hypot(x - name.x, z - name.z) < 2.6)) continue
      lots.push({
        angle,
        far,
        x,
        z,
        seed: one * 13 + Math.round(far * 7),
        band,
        site: site ?? '',
        area: areaAt(angle),
      })
    }
  }
  return lots
})()

const TREES = (() => {
  const trees: { x: number; z: number; seed: number }[] = []
  for (let seed = 0; seed < 1500 && trees.length < 430; seed++) {
    const angle = rand(seed * 3 + 1) * 360 - 180
    const far = 9 + rand(seed * 5 + 2) ** 0.8 * 78
    const [x, z] = at(angle, far)
    const up = land(x, z)
    if (!dry(x, z, 0.5) || up > 13) continue
    // In front of the screen they'd only be in the way.
    if (far < 26 && Math.abs(angle) < 32) continue
    if (RINGS.some((ring) => Math.abs(far - ring) < 1.2)) continue
    if (
      Math.hypot(x - at(POND.angle, POND.far)[0], z - at(POND.angle, POND.far)[1]) <
      POND.wide + 0.6
    )
      continue
    const crowded =
      LOTS.some((lot) => Math.hypot(lot.x - x, lot.z - z) < 1.6) ||
      NAMED.some((name) => Math.hypot(name.x - x, name.z - z) < 1.8)
    if (!crowded) trees.push({ x, z, seed })
  }
  return trees
})()

const HOUSES: Model[] = ['cottage', 'terrace', 'cabin']
/** What's on a bit of ground, for how far things have got. */
const buildingFor = ({ seed, band, angle }: Lot, growth: number): [Model, number] | null => {
  const luck = rand(seed)
  // Nothing tall goes up between him and anybody who's looking.
  const front = 1 - smooth(48, 84, Math.abs(angle))
  const keen = Math.min(growth * 1.5 - band * 0.16 - luck * 0.52, 0.41 + (1 - front))
  if (keen > 0.72) return ['glassy', 0.8 + rand(seed * 3) * 0.5]
  if (keen > 0.42) return [rand(seed * 5) > 0.5 ? 'office' : 'lowrise', 0.62 + rand(seed * 3) * 0.4]
  if (keen > 0.2) return ['flat', 0.85 + rand(seed * 3) * 0.3]
  // It wasn't a very big place.
  if (luck < 0.44 - band * 0.12 || keen > 0.02)
    return [HOUSES[Math.floor(rand(seed * 7) * 3)], 0.88 + rand(seed * 3) * 0.25]
  return null
}

/** Everything that stays where it's put. Each has a name, so it's known when it's new. */
export const standing = (look: Look, put: Put) => {
  const { owned, growth, takeover, sold, areas, placed } = look
  const has = (id: string) => owned[id] > 0
  const many = (id: string, most: number) => Math.min(most, owned[id] ?? 0)

  for (const id in SITES) {
    if (!has(id)) continue
    const { angle, far, size, model } = SITES[id]
    put(id, {
      model,
      ...spot(angle, far),
      size,
      yaw: (-angle / 180) * 0.35,
      cell:
        id === 'techco' || id === 'overseas' ? CELL.face : id === 'papers' ? CELL.news : CELL.flag,
    })
  }
  /** Room for whatever's been put somewhere. Anybody who lived there has moved. */
  const taken = Object.keys(placed)
    .filter(has)
    .map((id) => {
      const { angle, far } = PLACED[id].choices[placed[id]]
      return [...at(angle, far), LANDMARKS[id].room]
    })
  for (const lot of LOTS) {
    if (lot.site && has(lot.site)) continue
    if (taken.some(([x, z, room]) => Math.hypot(lot.x - x, lot.z - z) < room)) continue
    const what = buildingFor(lot, growth)
    if (!what) continue
    const [model, size] = what
    const name = `lot/${lot.angle.toFixed(1)}/${lot.far}`
    put(`${name}/${model}`, {
      model,
      ...spot(lot.angle, lot.far),
      size,
      tall: size * (0.85 + rand(lot.seed * 11) * 0.5),
      // Anything with him on the top of it faces the front. The rest face the road.
      yaw:
        model === 'glassy'
          ? (rand(lot.seed * 9) - 0.5) * 0.7
          : ((lot.angle + (rand(lot.seed * 9) > 0.5 ? 180 : 0)) * Math.PI) / 180,
      cell: CELL.photos + (lot.seed % CELL.many),
      paint: areas[lot.area] > 1 && rand(lot.seed * 21) < 0.78 ? 1 : 0,
    })
  }
  // Every neighbourhood's got its name up at the end of the road, and then whatever he's had put up.
  AREAS.forEach(({ angle }, area) => {
    if (!has('techco')) return
    put(`name/${area}`, {
      model: 'name',
      ...NAMED[area],
      size: 1.5,
      yaw: NAMED[area].yaw,
      cell: CELL.names + area,
    })
    if (areas[area] > 0)
      for (let one = 0; one < 14; one++) {
        const way = angle - HALF_AREA + 4 + ((one % 7) / 6) * (HALF_AREA * 2 - 8)
        // Nobody needs one of these in front of the screen.
        if (Math.abs(way) < 7) continue
        const far = one < 7 ? 15.5 : 26.3
        put(`pennant/${area}/${one}`, {
          model: 'pennant',
          ...spot(way, far),
          size: 1,
          yaw: (-way / 180) * 0.35,
          cell: CELL.flag,
        })
      }
    if (areas[area] > 2)
      for (let one = 0; one < 5; one++) {
        const way = angle - HALF_AREA + 9 + one * 13.5
        put(`portrait/${area}/${one}`, {
          model: 'portrait',
          ...spot(way, one % 2 ? 23.6 : 30.8),
          size: Math.abs(way) < 30 ? 0.8 : 1.1,
          yaw: (-way / 180) * 0.5,
          cell: CELL.face,
        })
      }
  })
  // The first of each of these went wherever they said, and there's no missing it.
  for (const id in placed) {
    if (!has(id)) continue
    const { angle, far } = PLACED[id].choices[placed[id]]
    const { model, size } = LANDMARKS[id]
    const there = spot(angle, far)
    put(`first/${id}`, {
      model: id === 'statue' && has('goldplate') ? 'golden' : model,
      ...there,
      y: Math.max(-0.55, there.y),
      size,
      yaw: (-angle / 180) * 0.6,
      cell: CELL.flag,
    })
  }
  if (look.speaking) {
    const { angle, far } = STAGE
    put('stage', { model: 'stage', ...spot(angle, far), size: 1.1, cell: CELL.flag })
  }
  // The board goes up outside, and then it's got SOLD across it.
  if (has('selloff'))
    LOTS.filter(({ seed, band }) => band < 2 && seed % 5 === 0)
      .slice(0, 26)
      .forEach(({ angle, far }, index) =>
        put(`sale/${index}/${index < sold}`, {
          model: 'sale',
          ...spot(angle + 3.4, far + 1.4),
          size: 1.15,
          cell: index < sold ? CELL.sold : CELL.sale,
        })
      )

  TREES.forEach(({ x, z, seed }, index) => {
    const gone = has('forest') ? rand(seed * 17) < 0.93 : rand(seed * 17) < growth * 0.42
    const y = land(x, z)
    const size = 0.75 + rand(seed * 9) * 0.7
    if (gone) {
      if (Math.hypot(x, z) > 20) put(`stump/${index}`, { model: 'stump', x, y, z, size: 1.1 })
    } else
      put(`tree/${index}`, {
        model: y > 2.4 || rand(seed * 13) > 0.62 ? 'pine' : 'oak',
        x,
        y,
        z,
        size,
        yaw: seed,
      })
  })

  // What was there before him.
  if (growth < 0.45) put('church', { model: 'church', ...spot(148, 20.5), yaw: -0.5 })
  if (growth < 0.6) put('bakery', { model: 'bakery', ...spot(-79, 18.2), yaw: 0.35 })
  if (!has('oil')) {
    put('mill', { model: 'mill', ...spot(-44, 35), yaw: 0.3 })
    put('farm', { model: 'farm', ...spot(-22, 38), yaw: 0.25 })
    for (let one = 0; one < 9; one++)
      put(`sheep/${one}`, {
        model: 'sheep',
        ...spot(-33 + rand(one) * 12, 31 + rand(one * 5) * 7),
        size: 1.4,
        yaw: one * 2,
      })
  }

  STATUES.slice(0, many('statue', STATUES.length)).forEach(([angle, far, size], index) =>
    put(`statue/${index}`, {
      model: has('goldplate') ? 'golden' : 'statue',
      ...spot(angle, far),
      size: size * (has('plinths') ? 1.45 : 1),
      yaw: (-angle / 180) * 0.6,
      cell: CELL.flag,
    })
  )
  for (let one = 0; one < many('tax', 14); one++)
    put(`coins/${one}`, {
      model: 'coins',
      ...spot(88 + (one % 7) * 2.7, 23.7 - Math.floor(one / 7) * 9.4),
      size: 0.75 + Math.min(0.6, (owned.tax ?? 0) * 0.02),
      yaw: one,
    })
  for (let one = 0; one < many('envelope', 10); one++)
    put(`envelopes/${one}`, {
      model: 'envelopes',
      ...spot(139 + (one % 5) * 5.4 - 11, 26.6 + Math.floor(one / 5) * 9.6),
      size: 0.72,
      yaw: (one % 3) * 0.3 - 0.9,
    })
  for (let one = 0; one < many('ballots', 10); one++)
    put(`ballots/${one}`, {
      model: 'ballots',
      ...spot(-88 + (one % 5) * 7.6, 15.9 + Math.floor(one / 5) * 7.4),
      size: 0.72,
      yaw: 0.3,
      cell: CELL.vote,
    })
  if (has('overseas'))
    for (let one = 0; one < 6; one++)
      put(`crates/${one}`, {
        model: 'crates',
        ...spot(50 + (one % 3) * 7.4, 27.2 + Math.floor(one / 3) * 2.8),
        size: 0.72,
        yaw: 0.8,
      })
  if (has('island'))
    put('island', { model: 'island', ...onSea(72, 45), size: 1.05, cell: CELL.face })
  if (has('oil')) {
    const [x, z] = at(POND.angle, POND.far)
    put('derrick/pond', { model: 'derrick', x, z, y: -0.6, size: 1.05 })
  }
  for (let one = 0; one < many('well', 16); one++)
    put(`jack/${one}`, { model: 'jack', ...wellAt(one), size: 1.15, yaw: 0.35 })
  for (let one = 0; one < Math.floor(many('well', 24) / 4); one++)
    put(`derrick/${one}`, {
      model: 'derrick',
      ...spot(-58 + one * 11, 40.5 + (one % 2) * 5),
      size: 0.85,
    })
  if (has('rename'))
    LETTERS.forEach((letter, index) => {
      const angle = -122 - index * 5.1
      put(`letter/${index}`, {
        model: 'letter',
        ...spot(angle, 52),
        size: 1.12,
        yaw: 0.45 - index * 0.03,
        cell: letter,
      })
    })
  for (let one = 0; one < many('mast', 12); one++) {
    const [angle, far] = [
      [-146, 34],
      [118, 45],
      [-92, 44],
      [160, 45],
      [-128, 45],
      [-70, 45],
      [40, 41],
      [-10, 49],
      [178, 57],
      [-50, 58],
      [20, 63],
      [140, 60],
    ][one]
    const mast = { ...spot(angle, far), size: 1.1, yaw: one }
    put(`mast/${one}`, { model: 'mast', ...mast })
    if (has('morebars')) put(`dishes/${one}`, { model: 'dishes', ...mast })
    if (has('horns')) put(`horns/${one}`, { model: 'horns', ...mast })
  }
  if (has('park') && owned.park > 1)
    for (let one = 1; one < many('park', 5); one++) {
      const [angle, far] = PARKS[one]
      put(`park/${one}`, { model: 'park', ...spot(angle, far), size: 1.05 })
    }
  if (has('compulsory'))
    for (let one = 0; one < SPOKES * 2; one++)
      put(`loud/${one}`, {
        model: 'loud',
        ...spot((one * 360) / (SPOKES * 2) + 7, one % 2 ? 13 : 26.4),
        size: 0.9,
        yaw: one,
      })
  if (has('president'))
    for (let one = 0; one < 14; one++)
      put(`hoarding/${one}`, {
        model: 'hoarding',
        ...spot(-165 + one * 25.4, one % 2 ? 38.4 : 23.8),
        size: 0.85,
        yaw: 0,
        cell: CELL.photos + ((one * 3) % CELL.many),
      })
  if (has('neighbours'))
    for (let one = 0; one < 12; one++)
      put(`parked/${one}`, {
        model: 'tank',
        ...spot(18 + (one % 6) * 3.4, 35 + Math.floor(one / 6) * 4.2),
        size: 0.85,
        yaw: 0.3,
        cell: CELL.flag,
      })

  // Everybody who's come to look at it. There isn't always a choice.
  const crowd = Math.round(look.crowd * 170)
  for (let one = 0; one < crowd; one++) {
    const angle = (rand(one * 3 + 4) - 0.5) * 118
    const far = 5.4 + rand(one * 7 + 1) * 6.6
    put(`crowd/${one}`, {
      model: (['green_coat', 'red_coat', 'blue_coat', 'cross'] as const)[
        has('compulsory') ? one % 3 : one % 4
      ],
      ...spot(angle, far),
      size: 1.05 + rand(one) * 0.25,
      yaw: Math.PI + (angle * Math.PI) / 180,
    })
  }

  // And then everywhere else.
  CITIES.forEach(({ x, z }, city) => {
    const taken = takeover * CITIES.length > (city * 7) % CITIES.length
    for (let one = 0; one < 11; one++) {
      const turn = one * 2.4 + city
      const wide = Math.sqrt(one) * 1.75
      const [a, b] = nudge(x, z, Math.cos(turn) * wide, Math.sin(turn) * wide)
      if (!dry(a, b)) continue
      const old: Model = one < 2 ? 'lowrise' : one < 5 ? 'flat' : HOUSES[one % 3]
      const model: Model = taken ? (one === 0 ? 'hoarding' : one < 6 ? 'glassy' : 'office') : old
      put(`city/${city}/${one}/${model}`, {
        model,
        x: a,
        z: b,
        y: land(a, b),
        size: taken && !one ? 1.9 : 0.62 + rand(one + city) * 0.3,
        yaw: taken && one < 6 ? (rand(one + city) - 0.5) * 0.6 : turn,
        cell: CELL.photos + ((city + one) % CELL.many),
      })
    }
  })
}

const onSea = (angle: number, far: number) => {
  const [x, z] = at(angle, far)
  return { x, z, y: -1.6 }
}
/** A bit of the way over from somewhere, which gets further round the nearer it is to the other side. */
const nudge = (x: number, z: number, along: number, out: number) => {
  const far = Math.hypot(x, z)
  const angle = (Math.atan2(x, z) * 180) / Math.PI
  const wide = Math.max(0.2, Math.sin(far / 60)) * 60
  return at(angle + ((along / wide) * 180) / Math.PI, far + out)
}
const wellAt = (one: number) =>
  spot(-52 + (one % 4) * 9.4 + (Math.floor(one / 4) % 2) * 4, 30 + Math.floor(one / 4) * 4.6)
const WELLS = Array.from({ length: 16 }, (_, one) => wellAt(one))

/** Smoke, flames and fireworks: where they are, what sort, and how big. */
export const SMOKE = 0
export const FLAME = 1
export const ROCKET = 2
export type Puff = { x: number; y: number; z: number; sort: number; size: number }
const PARKS = [
  [SITES.park.angle, SITES.park.far],
  [-8, 41],
  [-34, 56],
  [34, 57],
  [166, 45],
]

export const smoking = ({ owned, takeover }: Look, put: (puff: Puff) => void) => {
  const has = (id: string) => owned[id] > 0
  const lots = (many: number, puff: Puff) => {
    for (let one = 0; one < many; one++) put(puff)
  }
  if (has('overseas')) {
    const { angle, far, size } = SITES.overseas
    const { x, y, z } = spot(angle, far)
    for (const [side, up] of [
      [-2.4, 7.4],
      [-0.9, 6.4],
      [0.6, 8],
    ])
      lots(9, { x: x + side * size, y: y + up * size, z: z - 2.6 * size, sort: SMOKE, size: 1.3 })
  }
  if (has('oil')) {
    const [x, z] = at(POND.angle, POND.far)
    lots(12, { x, y: 8, z, sort: SMOKE, size: 1.2 })
    lots(6, { x, y: 8.4, z, sort: FLAME, size: 1 })
  }
  for (let one = 0; one < Math.min(16, owned.well ?? 0); one += 3) {
    const { x, y, z } = wellAt(one)
    lots(4, { x: x + 1, y: y + 1, z, sort: SMOKE, size: 0.7 })
  }
  for (let one = 0; one < Math.min(12, owned.holiday ?? 0); one++) {
    const [x, z] = at(-120 + one * 47, 17 + ((one * 11) % 22))
    lots(26, { x, y: 13 + (one % 3) * 3, z, sort: ROCKET, size: 1 })
  }
  if (has('nightshow'))
    for (let one = 0; one < Math.min(5, owned.park ?? 0); one++) {
      const [angle, far] = PARKS[one]
      const [x, z] = at(angle, far)
      lots(26, { x, y: 14 + one, z, sort: ROCKET, size: 1.3 })
      lots(26, { x: x + 4, y: 11 + one, z, sort: ROCKET, size: 1 })
    }
  if (has('neighbours'))
    CITIES.forEach(({ x, z }, city) => {
      if (takeover * CITIES.length <= (city * 7) % CITIES.length || city % 3) return
      const y = land(x, z)
      lots(5, { x, y: y + 0.6, z, sort: FLAME, size: 1.6 })
      lots(8, { x, y: y + 1.5, z, sort: SMOKE, size: 1.6 })
    })
}

const CARS = ['red', 'blue', 'cream', 'black'] as const
const MOST_CARS = 82
/** Which road each of them's on, how fast, and where it sets off from. */
const DRIVES = Array.from({ length: MOST_CARS }, (_, one) => {
  const ring = RINGS[one % RINGS.length]
  const way = one % 2 ? 1 : -1
  return { ring, way, speed: ((1.8 + rand(one) * 1.3) / ring) * way, from: rand(one * 3) * 6.28 }
})
// None of them straight in front, because that's where everybody's looking from.
const BALLOONS = [-64, 52, -118, 116, 74, -84, 98, -150, 150]
const BALLOONS_FAR = [20, 25, 25, 27, 38, 40, 34, 36, 40]
const TURN = Math.PI / 180
const [PONDX, PONDZ] = at(POND.angle, POND.far)

/** It's handed over a number at a time, because there are hundreds of these for every frame. */
export type Move = (
  model: Model,
  x: number,
  y: number,
  z: number,
  yaw?: number,
  size?: number,
  tall?: number,
  roll?: number,
  cell?: number
) => void

/** What it's about, whether they're still there, and when that was last any different. */
const march = { about: '', now: '', since: -9 }
/** How many turn up, and where each of them stands. */
const MARCHERS = Array.from({ length: 34 }, (_, one) => {
  const turn = one * 2.4
  const out = 0.4 + Math.sqrt(one) * 0.6
  return { x: Math.cos(turn) * out * 1.35, z: Math.sin(turn) * out, seed: one }
})
const FLIES = new Set<Model>(['balloon', 'cloud', 'drone', 'satellite', 'spacead', 'beam'])
/** Anything in the air gets smaller as it gets close, until it's gone, so it's never in anybody's face. */
export const clearOf = (put: Move, [x, y, z]: readonly number[], far: number): Move => {
  return (model, a, b, c, yaw, size = 1, tall = size, roll, cell) => {
    if (!FLIES.has(model)) return put(model, a, b, c, yaw, size, tall, roll, cell)
    const near = smooth(0.45, 0.8, Math.hypot(a - x, b - y, c - z) / far)
    if (near > 0.04) put(model, a, b, c, yaw, size * near, tall * near, roll, cell)
  }
}

/** Everything that's going somewhere. `t` is in seconds. */
export const moving = (look: Look, t: number, put: Move) => {
  const { owned, growth, takeover } = look
  const many = (id: string, most: number) => Math.min(most, owned[id] ?? 0)
  const has = (id: string) => owned[id] > 0

  const cars = Math.round(8 + growth * 74)
  const his = has('president')
  for (let one = 0; one < cars; one++) {
    const { ring, way, speed, from } = DRIVES[one]
    const turn = from + t * speed
    const far = ring + way * 0.42
    const y = high(turn / TURN, far)
    if (y < -1) continue
    const model = CARS[his && one % 3 === 0 ? 3 : one % 4]
    put(model, Math.sin(turn) * far, y + 0.06, Math.cos(turn) * far, turn + (way * Math.PI) / 2)
  }
  // They turn up a few at a time, and they go the same way.
  if (look.cross !== march.now) {
    if (look.cross) march.about = look.cross
    Object.assign(march, { now: look.cross, since: t })
  }
  const passed = t - march.since
  if (march.about && (look.cross || passed < 1.8)) {
    const { angle, far } = GATHERS[march.about]
    const [x, z] = at(angle, far)
    const y = high(angle, far)
    for (const { x: a, z: b, seed } of MARCHERS) {
      // They've all got a sign, and it goes up and down with whatever they're shouting.
      const hop = Math.abs(Math.sin(t * 4.2 + (seed % 5) * 0.32)) * 0.17
      const model = seed % 4 ? 'marcher' : 'red_coat'
      const late = seed * 0.024
      const here = look.cross
        ? smooth(late, late + 0.5, passed)
        : 1 - smooth(late, late + 0.6, passed)
      if (here < 0.02) continue
      const yaw = Math.sin(seed * 7) * 0.5 - angle * TURN * 0.35
      put(model, x + a, y + 0.05 + hop, z + b, yaw, 2 * here)
    }
  }
  if (look.found) {
    const { sort, spot: which } = look.found
    const { angle, far } = LEFT_AT[which]
    const [x, z] = at(angle, far)
    const y = high(angle, far)
    // It gives a bit of a jump every now and then, for anybody who's looking the right way.
    const beat = t % 2.6
    const hop = beat < 0.7 ? Math.sin((beat / 0.7) * Math.PI) : 0
    put(sort, x, y + hop * 0.5, z, -angle * TURN * 0.35 + Math.sin(beat * 18) * hop * 0.12, 1.5)
    put('glint', x, y + 3.1 + Math.sin(t * 2) * 0.18, z, t * 1.8, 1)
  }
  if (!has('oil')) {
    const [x, z] = at(-44, 35)
    put('sails', x + 0.32, high(-44, 35) + 3.7, z + 1.05, 0.3, 1, 1, t * 0.5)
    for (let one = 0; one < 7; one++) {
      const way = one * 0.9 + t * 0.1
      const wide = 1 + (one % 3) * 0.9
      put('duck', PONDX + Math.cos(way) * wide, -0.55, PONDZ + Math.sin(way) * wide, -way, 1.5)
    }
  }
  for (let one = 0; one < 5; one++) {
    const turn = (70 + Math.sin(t * 0.03 + one * 2) * 14) * TURN
    const far = 38 + one * 6
    const yaw = Math.cos(t * 0.03 + one * 2) > 0 ? 1.5 : -1.5
    const roll = Math.sin(t + one) * 0.05
    put('boat', Math.sin(turn) * far, -1.6, Math.cos(turn) * far, yaw, 1, 1, roll)
  }
  const ships = has('overseas') ? Math.round(3 + takeover * 8) : 0
  for (let one = 0; one < ships; one++) {
    const far = 36 + ((t * 0.012 + one / ships) % 1) * 38
    const turn = (64 + (one % 3) * 9) * TURN
    put('ship', Math.sin(turn) * far, -1.6, Math.cos(turn) * far, 0.8 + (one % 3) * 0.2, 0.85)
  }
  for (let one = 0; one < many('park', 5); one++) {
    const [angle, far] = PARKS[one]
    const [x, z] = at(angle, far)
    const y = high(angle, far)
    const size = 1.05
    const yaw = one ? 0 : (-angle / 180) * 0.35
    if (has('coaster')) put('coaster', x, y, z, yaw, size)
    put('wheel', x, y + 4.6 * size, z, yaw, size, size, t * 0.16 + one)
  }
  if (has('park') && look.placed.park !== undefined) {
    const { angle, far } = PLACED.park.choices[look.placed.park]
    const [x, z] = at(angle, far)
    const { size } = LANDMARKS.park
    if (has('coaster')) put('coaster', x, high(angle, far), z, 0, size)
    put('wheel', x, high(angle, far) + 4.6 * size, z, 0, size, size, t * 0.16)
  }
  for (let one = 0; one < many('well', 16); one++) {
    const { x, y, z } = WELLS[one]
    put('nod', x, y + 2.05, z, 0.35, 1.15, 1.15, Math.sin(t * 1.3 + one) * 0.24)
  }
  // They go where the wind takes them, which is never very far away.
  for (let one = 0; one < many('parade', 9); one++) {
    const angle = BALLOONS[one] + Math.sin(t * 0.05 + one) * 5
    const far = BALLOONS_FAR[one]
    const y = high(angle, far) + 5.5 + (one % 3) * 3 + Math.sin(t * 0.5 + one) * 0.6
    const [size, yaw] = [1.15 + (one % 3) * 0.2, Math.sin(t * 0.13 + one) * 0.35]
    const turn = angle * TURN
    put('balloon', Math.sin(turn) * far, y, Math.cos(turn) * far, yaw, size, size, 0, CELL.mask)
  }
  const marching = Math.min(90, ((owned.parade ?? 0) + (owned.rally ?? 0)) * 6)
  for (let one = 0; one < marching; one++) {
    const row = Math.floor(one / 4)
    const angle = -80 + ((t * 1.4 + row * 1.9) % 160)
    const far = 13.4 + (one % 4) * 0.42
    const y = high(angle, far) + Math.abs(Math.sin(t * 6 + row)) * 0.09
    const turn = angle * TURN
    const model = one % 9 ? 'red_coat' : 'cross'
    put(model, Math.sin(turn) * far, y, Math.cos(turn) * far, turn + Math.PI / 2, 1.25)
  }
  for (let one = 0; one < (has('drones') ? 16 : 0); one++) {
    const angle = one * 47 + t * (3 + (one % 4)) * (one % 2 ? 1 : -1)
    const far = 12 + (one % 6) * 5.2
    const y = high(angle, far) + 9 + (one % 5) * 1.6 + Math.sin(t * 2 + one) * 0.3
    const turn = angle * TURN
    put('drone', Math.sin(turn) * far, y, Math.cos(turn) * far, turn + 1.5, 0.95)
  }
  for (let one = 0; one < (has('neighbours') ? 14 : 0); one++) {
    const angle = 170 - ((t * 1.3 + one * 6.4) % 340)
    const far = RINGS[2]
    const y = high(angle, far)
    if (y <= -1) continue
    const turn = angle * TURN
    const [x, z] = [Math.sin(turn) * far, Math.cos(turn) * far]
    put('tank', x, y, z, turn - Math.PI / 2, 0.72, 0.72, 0, CELL.flag)
  }
  for (let one = 0; one < 11; one++) {
    const own = has('weather') && one < 6
    const turn = (own ? -62 + Math.cos(t * 0.2 + one) * 17 : one * 33 + t * 0.35) * TURN
    const far = own ? 32 + Math.sin(t * 0.2 + one) * 7 : 48 + ((one * 23) % 80)
    const y = (own ? 12.5 : 17) + (one % 3) * 1.6
    const size = own ? 1 : 1.5 + (one % 4) * 0.4
    put('cloud', Math.sin(turn) * far, y, Math.cos(turn) * far, 0, size)
  }
  const ads = has('spaceads')
  const beams = has('beams')
  for (let one = 0; one < Math.min(18, (owned.satellite ?? 0) * 2); one++) {
    const turn = (one * 40 + t * 2.2) * TURN
    const far = 40 + ((one * 29) % 90)
    const [x, z] = [Math.sin(turn) * far, Math.cos(turn) * far]
    const y = 27 + (one % 4) * 4
    // Once there's a picture on it, it keeps the picture the right way round.
    const yaw = ads ? Math.sin(t * 0.3 + one) * 0.5 : t * 0.2 + one
    put('satellite', x, y, z, yaw, 1.7)
    if (ads) put('spacead', x, y, z, yaw, 1.7, 1.7, 0, CELL.photos + (one % 14))
    if (beams && one % 2 === 0) put('beam', x, y, z, 0, 5, y, Math.sin(t * 0.5 + one) * 0.12)
  }
}

/** Everybody who's in town in person: who, where, which way they're going, and how far off the ground. */
export type Body = {
  who: Who | 'rummage'
  x: number
  y: number
  z: number
  tall: number
  flip: boolean
}
const HOPS: Partial<Record<Who, [rate: number, high: number]>> = {
  rabbit: [6.6, 0.5],
  magpie: [9, 0.7],
  owl: [5, 0.8],
  goose: [8, 0.1],
  mole: [9, 0.08],
}
/** `from` is which way the camera's looking, so that they face the way they're going on the screen. */
export const bodies = (look: Look, t: number, from: number): Body[] => {
  const list: Body[] = []
  if (look.speaking) {
    const { x, y, z } = spot(STAGE.angle, STAGE.far)
    const bob = Math.abs(Math.sin(t * 5.2)) * 0.1
    list.push({ who: 'rummage', x, y: y + 1.02 + bob, z: z - 0.1, tall: 3.4, flip: false })
  }
  look.minders.forEach((who, area) => {
    if (!who || !look.areas[area]) return
    // Up the road and back again, with a stop at each end to see who's about.
    const part = (t / 26 + area * 0.29) % 1
    const there = part < 0.5
    const going = smooth(0.06, 0.94, there ? part * 2 : 2 - part * 2)
    const walks = going > 0.002 && going < 0.998
    const angle = AREAS[area].angle + (going - 0.5) * 42
    const [rate, up] = HOPS[who] ?? [8, 0.2]
    const y = high(angle, 14) + (walks ? Math.abs(Math.sin(t * rate)) * up : 0)
    const turn = angle * TURN
    const right = Math.cos(turn - from) > 0 === there
    list.push({ who, x: Math.sin(turn) * 14, y, z: Math.cos(turn) * 14, tall: 2.9, flip: !right })
  })
  return list
}

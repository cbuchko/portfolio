/** Small pictures made of characters. One letter is one square, and a dot is nothing. */

const INK: Record<string, string> = {
  k: '#1b1b22',
  w: '#ffffff',
  g: '#8d8f9c',
  l: '#d6d8e0',
  r: '#e2382f',
  o: '#f08a24',
  y: '#ffd23e',
  Y: '#fff2a8',
  b: '#2f6fed',
  B: '#9cc4ff',
  n: '#7a4a22',
  c: '#d89a52',
  C: '#efc181',
  v: '#4f9d3a',
  V: '#9bd672',
  p: '#8a4fd0',
}

const GRIDS = {
  bug0: [
    '..k......k..',
    '...k....k...',
    '....kkkk....',
    '.k.kwkkwk.k.',
    '..kkkkkkkk..',
    '..rrrkkrrr..',
    'kkrkrkkrkrkk',
    '..rrrkkrrr..',
    '.krkrkkrkrk.',
    'k.rrrkkrrr.k',
    '...rrkkrr...',
    '....kkkk....',
  ],
  feature: [
    '..k......k..',
    '...k....k...',
    '....kkkk....',
    '.k.kwkkwk.k.',
    '..kyyyyyyk..',
    '..yYyyyyyy..',
    'kkYyyyyyyykk',
    '..yyyyyyyy..',
    '.kyyyyyyyok.',
    'k.yyyyyyoo.k',
    '...yyyyoo...',
    '....oooo....',
  ],
  message: [
    '............',
    'kkkkkkkkkkkk',
    'kwkwwwwwwkwk',
    'kwwkwwwwkwwk',
    'kwwwkwwkwwwk',
    'kwwwwkkwwwwk',
    'kwwwwwwwwwwk',
    'kwwwwwwrrwwk',
    'kwwwwwwrrwwk',
    'kkkkkkkkkkkk',
    '............',
    '............',
  ],
  post: [
    '.kkkkkkkk...',
    '.kwwwwwwkk..',
    '.kwbbbbwwwk.',
    '.kwwwwwwwwk.',
    '.kwggggggwk.',
    '.kwwwwwwwwk.',
    '.kwggggggwk.',
    '.kwwwwwwwwk.',
    '.kwggggwwwk.',
    '.kwwwwwwwwk.',
    '.kwwwwwwwwk.',
    '.kkkkkkkkkk.',
  ],
  chart: [
    'kkkkkkkkkkkk',
    'kwwwwwwwwwwk',
    'kwwwwwwwbbwk',
    'kwwwwwwwbbwk',
    'kwwwwwwwbbwk',
    'kwwwwbbwbbwk',
    'kwwwwbbwbbwk',
    'kwbbwbbwbbwk',
    'kwbbwbbwbbwk',
    'kwbbwbbwbbwk',
    'kwwwwwwwwwwk',
    'kkkkkkkkkkkk',
  ],
  server: [
    '.kkkkkkkkkk.',
    '.kllllllllk.',
    '.klggggvllk.',
    '.kllllllllk.',
    '.kkkkkkkkkk.',
    '.kllllllllk.',
    '.klggggvllk.',
    '.kllllllllk.',
    '.kkkkkkkkkk.',
    '.klggggollk.',
    '.kllllllllk.',
    '.kkkkkkkkkk.',
  ],
  ad: [
    '............',
    'kkkkkkkkkkkk',
    'krrrrrrrrkwk',
    'kkkkkkkkkkkk',
    'kyyyyyyyyyyk',
    'kyykkyyykkyk',
    'kyykyyyykyyk',
    'kyykkyyykkyk',
    'kyyyyyyyyyyk',
    'kyybbbbbbyyk',
    'kyyyyyyyyyyk',
    'kkkkkkkkkkkk',
  ],
  square: [
    '............',
    '............',
    '..bbbbbbbb..',
    '..bBBBBBBb..',
    '..bBBBBBBb..',
    '..bBBBBBBb..',
    '..bBBBBBBb..',
    '..bBBBBBBb..',
    '..bBBBBBBb..',
    '..bbbbbbbb..',
    '............',
    '............',
  ],
  circle: [
    '............',
    '....oooo....',
    '..ooyyyyoo..',
    '..oyyyyyyo..',
    '.oyyyyyyyyo.',
    '.oyyyyyyyyo.',
    '.oyyyyyyyyo.',
    '.oyyyyyyyyo.',
    '..oyyyyyyo..',
    '..ooyyyyoo..',
    '....oooo....',
    '............',
  ],
  john: [
    'llllllllllll',
    'llllggggllll',
    'lllgggggglll',
    'lllggggggmll',
    'lllggggggmll',
    'lllggggggmll',
    'llllggggllll',
    'lllllgglllll',
    'llgggggggmll',
    'lggggggggggl',
    'lggggggggggl',
    'lggggggggggl',
  ],
  cursor: [
    '.kk.........',
    '.kwk........',
    '.kwwk.......',
    '.kwwwk......',
    '.kwwwwk.....',
    '.kwwwwwk....',
    '.kwwwwwwk...',
    '.kwwwkkkkk..',
    '.kwkkwk.....',
    '.kk.kwwk....',
    '.....kwk....',
    '......kk....',
  ],
  star: [
    '.....y......',
    '.....y......',
    '....yYy.....',
    'yyyyYYYyyyy.',
    '.yYYYYYYYy..',
    '..yYYYYYy...',
    '..yYYYYYy...',
    '.yYYyyyYYy..',
    '.yYy...yYy..',
    '.yy.....yy..',
    '............',
    '............',
  ],
} as const

export type SpriteName = keyof typeof GRIDS

const made = new Map<string, HTMLCanvasElement>()
const links = new Map<string, string>()

/** The picture itself, one pixel to a square. */
export const spriteCanvas = (name: SpriteName) => {
  const kept = made.get(name)
  if (kept) return kept
  const grid = GRIDS[name]
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(...grid.map((row) => row.length))
  canvas.height = grid.length
  const pen = canvas.getContext('2d')!
  for (const [y, row] of grid.entries())
    for (const [x, letter] of [...row].entries()) {
      if (letter === '.') continue
      pen.fillStyle = INK[letter] ?? INK.l
      pen.fillRect(x, y, 1, 1)
    }
  made.set(name, canvas)
  return canvas
}

export const spriteLink = (name: SpriteName) => {
  let link = links.get(name)
  if (!link) {
    link = spriteCanvas(name).toDataURL()
    links.set(name, link)
  }
  return link
}

export const PORTFOLIO_ORIGIN = 'https://www.connorbuchko.com'

export type GameSite = {
  /** Route on the portfolio. Assets live under this path too. */
  path: string
  /** Set only when this game has its own domain. Otherwise it stays on the portfolio. */
  host?: string
  /** Its other pages. On its own domain they drop the portfolio's part of the path. */
  pages?: string[]
  /** Paths that must stay on that domain, such as an analytics proxy. */
  extraPaths?: string[]
}

/**
 * Games the portfolio hosts. Add a route here.
 * Set `host` only for a game that has its own domain.
 */
export const GAMES: GameSite[] = [
  { path: '/this-page-is-blank', host: 'thispageisblank.ca' },
  { path: '/group-chat-replay', host: 'groupchatreplay.com', pages: ['/open'] },
  {
    path: '/thirty-factor-authentication',
    host: 'thirtyfactorauthentication.com',
    extraPaths: ['/factor-relay', '/api/movies'],
  },
]

export const portfolioHostName = (header: string | null) => header?.split(':')[0]?.toLowerCase()

/** Only these hosts should send a dedicated game path to its public domain. */
export const PORTFOLIO_HOSTS = new Set(['connorbuchko.com', 'www.connorbuchko.com'])

export const gameForHost = (host: string | undefined) => GAMES.find((game) => game.host === host)

export const gameForWwwHost = (host: string | undefined) =>
  host?.startsWith('www.') ? gameForHost(host.slice(4)) : undefined

const withoutSlash = (pathname: string) => pathname.replace(/(.)\/$/, '$1')

/** For a page's portfolio path: whose it is, and where it lives on that game's own domain. */
export const gamePageAt = (pathname: string) => {
  const path = withoutSlash(pathname)
  for (const game of GAMES) {
    if (!game.host) continue
    if (path === game.path) return { game, onDomain: '/' }
    const page = game.pages?.find((page) => path === game.path + page)
    if (page) return { game, onDomain: page }
  }
}

/** For a path on a game's own domain: the portfolio path that serves it, if it is one of its pages. */
export const gamePagePath = (game: GameSite, pathname: string) => {
  const path = withoutSlash(pathname)
  if (path === '/') return game.path
  return game.pages?.includes(path) ? game.path + path : undefined
}

export const gameKeepsPath = (game: GameSite, pathname: string) => {
  if (pathname === game.path || pathname.startsWith(`${game.path}/`)) return true
  if (pathname.startsWith('/_next')) return true
  if (pathname === '/robots.txt' || pathname === '/sitemap.xml') return true
  return (
    game.extraPaths?.some((path) => pathname === path || pathname.startsWith(`${path}/`)) ?? false
  )
}

export const gameCanonicalUrl = (game: GameSite) =>
  game.host ? `https://${game.host}` : `${PORTFOLIO_ORIGIN}${game.path}`

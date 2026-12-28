import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import {
  PORTFOLIO_ORIGIN,
  gameForHost,
  gameForWwwHost,
  gameKeepsPath,
  gamePageAt,
  gamePagePath,
  PORTFOLIO_HOSTS,
  portfolioHostName,
} from './app/game-sites'

export function middleware(request: NextRequest) {
  const host = portfolioHostName(request.headers.get('host'))
  const { pathname } = request.nextUrl

  const wwwGame = gameForWwwHost(host)
  if (wwwGame) {
    return NextResponse.redirect(new URL(pathname + request.nextUrl.search, `https://${wwwGame.host}`), 308)
  }

  const page = gamePageAt(pathname)
  const game = gameForHost(host)

  // A game's page is only ever shown at its own domain's address for it.
  if (page && host && (PORTFOLIO_HOSTS.has(host) || page.game === game)) {
    const url = new URL(page.onDomain + request.nextUrl.search, `https://${page.game.host}`)
    return NextResponse.redirect(url, 308)
  }

  if (!game) return NextResponse.next()

  const served = gamePagePath(game, pathname)
  if (served) {
    const url = request.nextUrl.clone()
    url.pathname = served
    return NextResponse.rewrite(url)
  }

  if (gameKeepsPath(game, pathname)) return NextResponse.next()

  return NextResponse.redirect(new URL(pathname + request.nextUrl.search, PORTFOLIO_ORIGIN))
}

export const config = {
  // The image optimizer refetches public files with no Host header. If this
  // matcher runs on those paths, that internal response comes back empty and
  // next/image reports "received null".
  matcher: [
    '/((?!_next/static|_next/image|.*\\.(?:png|PNG|jpe?g|JPE?G|gif|webp|WEBP|avif|AVIF|ico|svg|mp3|mp4|wav|m4a|pdf|jfif|woff2|otf|ttf)$).*)',
  ],
}

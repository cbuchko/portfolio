import { Archivo, Bodoni_Moda, Finger_Paint, Stardos_Stencil } from 'next/font/google'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { GAMES, gameCanonicalUrl } from '../game-sites'

// It can be any width and any weight, which is how the letters get to move about later on.
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  display: 'swap',
  variable: '--clicker-type',
})

// For when the headlines are set like a film poster.
const bodoni = Bodoni_Moda({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  display: 'swap',
  // Nothing's set in it for the first half hour.
  preload: false,
  variable: '--clicker-display',
})

// The warning somebody painted on the page before we got here. Nothing else is ever set in it.
const stencil = Stardos_Stencil({
  subsets: ['latin'],
  weight: '700',
  display: 'block',
  variable: '--clicker-stencil',
})

// Rummage's own handwriting, which is what he uses until he finds out there are fonts.
const paw = Finger_Paint({
  subsets: ['latin'],
  weight: '400',
  display: 'block',
  variable: '--clicker-paw',
})

const TYPES = [archivo, bodoni, stencil, paw].map(({ variable }) => variable).join(' ')

const GAME = GAMES.find((game) => game.path === '/this-page-is-blank')!
const GAME_URL = gameCanonicalUrl(GAME)
const NAME = 'This Page Is Blank'
// The last part is what people search for.
const TITLE = `${NAME}: an idle clicker game`
const DESCRIPTION =
  'A free idle clicker game in your browser, where every upgrade builds the page you’re on.'
const PREVIEW = {
  url: '/this-page-is-blank/preview.png',
  width: 1200,
  height: 630,
  alt: 'A page that says “This page is … blank”, with one word scribbled out and a raccoon looking over the edge',
}

// The game itself runs in the browser, so its title has to come from here.
export const metadata: Metadata = {
  metadataBase: new URL(GAME_URL),
  alternates: { canonical: GAME_URL },
  title: TITLE,
  description: DESCRIPTION,
  icons: {
    icon: { url: '/this-page-is-blank/icon.png', type: 'image/png', sizes: '192x192' },
    apple: '/this-page-is-blank/apple-icon.png',
  },
  openGraph: {
    title: NAME,
    description: DESCRIPTION,
    url: GAME_URL,
    siteName: NAME,
    type: 'website',
    images: [PREVIEW],
  },
  twitter: {
    card: 'summary_large_image',
    title: NAME,
    description: DESCRIPTION,
    images: [PREVIEW],
  },
}

const gameJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'VideoGame',
  name: NAME,
  url: GAME_URL,
  description: DESCRIPTION,
  genre: ['Idle', 'Clicker'],
  gamePlatform: 'Web browser',
  playMode: 'SinglePlayer',
  inLanguage: 'en',
  image: `${GAME_URL}${PREVIEW.url}`,
}

export default function ThisPageIsBlankLayout({ children }: { children: ReactNode }) {
  return (
    <div className={TYPES} style={{ display: 'contents' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(gameJsonLd) }}
      />
      {children}
      {/* The game draws nothing without scripts, so this says what it is. */}
      <noscript>
        <h1>{NAME}</h1>
        <p>{DESCRIPTION} It needs JavaScript to play.</p>
      </noscript>
    </div>
  )
}

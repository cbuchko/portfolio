import type { Viewport } from 'next'
import { GAMES, gameCanonicalUrl } from '../game-sites'
import GroupChatReplay from './GroupChatReplay'

const GAME = GAMES.find((game) => game.path === '/group-chat-replay')!
const GAME_URL = gameCanonicalUrl(GAME)
const DESCRIPTION =
  'Replay your group chat: the funniest messages, the biggest days and who said what. Your chat never leaves your device.'

const PREVIEW = {
  url: '/group-chat-replay/preview.png',
  width: 1200,
  height: 630,
  alt: 'Group Chat Replay',
}

const appJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Group Chat Replay',
  url: GAME_URL,
  description: DESCRIPTION,
  applicationCategory: 'EntertainmentApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  inLanguage: 'en',
  image: `${GAME_URL}${PREVIEW.url}`,
}

export const metadata = {
  metadataBase: new URL(GAME_URL),
  alternates: { canonical: GAME_URL },
  // The last part is what people search for.
  title: 'Group Chat Replay: your iMessage group chat, wrapped',
  description: DESCRIPTION,
  icons: {
    icon: [
      { url: '/group-chat-replay/icon.svg', type: 'image/svg+xml' },
      { url: '/group-chat-replay/icon.png', type: 'image/png', sizes: '32x32' },
    ],
    apple: '/group-chat-replay/apple-icon.png',
  },
  openGraph: {
    title: 'Group Chat Replay',
    description: DESCRIPTION,
    url: GAME_URL,
    siteName: 'Group Chat Replay',
    type: 'website',
    images: [PREVIEW],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Group Chat Replay',
    description: DESCRIPTION,
    images: [PREVIEW],
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#0b0b0d',
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
}

export default function GroupChatReplayPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }} />
      <GroupChatReplay />
    </>
  )
}

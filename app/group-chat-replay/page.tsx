import type { Viewport } from 'next'
import { GAMES, PORTFOLIO_ORIGIN, gameCanonicalUrl } from '../game-sites'
import GroupChatReplay from './GroupChatReplay'

const GAME = GAMES.find((game) => game.path === '/group-chat-replay')!
const GAME_URL = gameCanonicalUrl(GAME)
const DESCRIPTION =
  'Replay your group chat: the funniest messages, the biggest days and who said what. Your chat never leaves your device.'

export const metadata = {
  metadataBase: new URL(PORTFOLIO_ORIGIN),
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
    images: [
      {
        url: '/group-chat-replay/preview.png',
        alt: 'Group Chat Replay',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'Group Chat Replay',
    description: DESCRIPTION,
    images: ['/group-chat-replay/preview.png'],
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#0b0b0d',
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
}

export default function GroupChatReplayPage() {
  return <GroupChatReplay />
}

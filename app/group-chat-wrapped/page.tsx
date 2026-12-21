import type { Viewport } from 'next'
import { GAMES, PORTFOLIO_ORIGIN, gameCanonicalUrl } from '../game-sites'
import GroupChatWrapped from './GroupChatWrapped'

const GAME = GAMES.find((game) => game.path === '/group-chat-wrapped')!
const GAME_URL = gameCanonicalUrl(GAME)
const DESCRIPTION =
  'Turn an iMessage group chat export into a local scrolling Wrapped. Your transcript never leaves your device.'

export const metadata = {
  metadataBase: new URL(PORTFOLIO_ORIGIN),
  alternates: { canonical: GAME_URL },
  title: 'Group Chat Wrapped',
  description: DESCRIPTION,
  icons: {
    icon: '/group-chat-wrapped/cover.png',
  },
  openGraph: {
    title: 'Group Chat Wrapped',
    description: DESCRIPTION,
    url: GAME_URL,
    siteName: 'Group Chat Wrapped',
    type: 'website',
    images: [
      {
        url: '/group-chat-wrapped/cover.png',
        alt: 'Group Chat Wrapped',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'Group Chat Wrapped',
    description: DESCRIPTION,
    images: ['/group-chat-wrapped/cover.png'],
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#0b0b0d',
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
}

export default function GroupChatWrappedPage() {
  return <GroupChatWrapped />
}

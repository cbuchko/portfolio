import type { ReactNode } from 'react'
import { pageMetadata } from '../utils/pageMetadata'

// The game itself runs in the browser, so its title has to come from here.
export const metadata = pageMetadata({
  title: 'Portfolio Clicker',
  description: 'An idle game where every upgrade builds the page you’re on.',
  path: '/idle_game',
})

export default function IdleGameLayout({ children }: { children: ReactNode }) {
  return children
}

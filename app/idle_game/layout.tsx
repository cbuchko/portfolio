import { Archivo } from 'next/font/google'
import type { ReactNode } from 'react'
import { pageMetadata } from '../utils/pageMetadata'

// It can be any width and any weight, which is how the letters get to move about later on.
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  display: 'swap',
  variable: '--clicker-type',
})

// The game itself runs in the browser, so its title has to come from here.
export const metadata = pageMetadata({
  title: 'Portfolio Clicker',
  description: 'An idle game where every upgrade builds the page you’re on.',
  path: '/idle_game',
})

export default function IdleGameLayout({ children }: { children: ReactNode }) {
  return (
    <div className={archivo.variable} style={{ display: 'contents' }}>
      {children}
    </div>
  )
}

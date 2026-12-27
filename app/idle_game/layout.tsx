import { Archivo, Bodoni_Moda } from 'next/font/google'
import type { ReactNode } from 'react'
import { pageMetadata } from '../utils/pageMetadata'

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

// The game itself runs in the browser, so its title has to come from here.
export const metadata = pageMetadata({
  title: 'This Page Is Blank',
  description: 'An idle game about helping a raccoon rebuild his long-lost website.',
  path: '/idle_game',
})

export default function IdleGameLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${archivo.variable} ${bodoni.variable}`} style={{ display: 'contents' }}>
      {children}
    </div>
  )
}

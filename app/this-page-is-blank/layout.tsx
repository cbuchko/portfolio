import { Archivo, Bodoni_Moda, Finger_Paint, Stardos_Stencil } from 'next/font/google'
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

// The game itself runs in the browser, so its title has to come from here.
export const metadata = pageMetadata({
  title: 'This Page Is Blank',
  description: 'An idle game where every upgrade builds the page you’re on.',
  path: '/this-page-is-blank',
  image: {
    url: '/this-page-is-blank/preview.png',
    alt: 'A page that says “This page is … blank”, with one word scribbled out and a raccoon looking over the edge',
  },
})

export default function ThisPageIsBlankLayout({ children }: { children: ReactNode }) {
  return (
    <div className={TYPES} style={{ display: 'contents' }}>
      {children}
    </div>
  )
}

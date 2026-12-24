import type { Metadata } from 'next'
import {
  Source_Sans_3,
  IBM_Plex_Mono,
  Poppins,
  Crimson_Pro,
  Playfair_Display,
  UnifrakturMaguntia,
} from 'next/font/google'
import localFont from 'next/font/local'
import './globals.css'

const sourceSansPro = Source_Sans_3({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

// Zodiac newspaper clipping. Not preloaded: only one level uses them.
const horoscopeNameplate = UnifrakturMaguntia({
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  preload: false,
  variable: '--horoscope-nameplate',
})

const horoscopeHeadline = Playfair_Display({
  subsets: ['latin'],
  weight: ['700', '900'],
  display: 'swap',
  preload: false,
  variable: '--horoscope-headline',
})

const horoscopeBody = Crimson_Pro({
  subsets: ['latin'],
  weight: ['400', '600'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: false,
  variable: '--horoscope-body',
})

// Post-It notes only. Not preloaded: the color font is large.
const liebeHeide = localFont({
  src: '../public/fonts/liebe-heide/liebeheide-color.woff2',
  variable: '--liebe-heide',
  weight: '400',
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: 'Connor Buchko',
  description: 'Games and web apps by Connor Buchko, a full stack developer in Toronto.',
  assets: `${poppins} ${ibmPlexMono}`,
  icons: {
    icon: '/main-favicon.ico',
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body
        className={`${sourceSansPro.className} ${liebeHeide.variable} ${horoscopeNameplate.variable} ${horoscopeHeadline.variable} ${horoscopeBody.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  )
}

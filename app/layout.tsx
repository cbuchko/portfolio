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
import Script from 'next/script'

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
  description: "Connor Buchko's Porfolio",
  assets: `${poppins} ${ibmPlexMono}`,
  icons: {
    icon: '/main-favicon.ico',
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
          crossOrigin=""
        />
      </head>
      <Script
        src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
        integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="
        crossOrigin=""
      />
      <body
        className={`${sourceSansPro.className} ${liebeHeide.variable} ${horoscopeNameplate.variable} ${horoscopeHeadline.variable} ${horoscopeBody.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  )
}

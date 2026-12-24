import type { Metadata } from 'next'
import { PORTFOLIO_ORIGIN } from '../game-sites'

type PageMetadata = {
  title: string
  description: string
  path: string
  /** Set for a blog post. */
  publishDate?: string
}

/** What search results and pasted links show for the portfolio's own pages. */
export const pageMetadata = ({ title, description, path, publishDate }: PageMetadata): Metadata => {
  const shared = { title, description, url: path, siteName: 'Connor Buchko' }
  const images = [
    {
      url: '/home/preview.png',
      width: 1200,
      height: 630,
      alt: 'Connor Buchko: games and web apps',
    },
  ]
  return {
    metadataBase: new URL(PORTFOLIO_ORIGIN),
    title,
    description,
    alternates: { canonical: path },
    openGraph: publishDate
      ? { ...shared, images, type: 'article', publishedTime: new Date(publishDate).toISOString() }
      : { ...shared, images, type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}

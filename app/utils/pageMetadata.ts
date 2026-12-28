import type { Metadata } from 'next'
import { PORTFOLIO_ORIGIN } from '../game-sites'

type PageMetadata = {
  title: string
  description: string
  path: string
  /** Set for a blog post. */
  publishDate?: string
  /** Its own picture for pasted links, 1200 by 630. Without one it gets the portfolio's. */
  image?: { url: string; alt: string }
}

const PORTFOLIO_IMAGE = { url: '/home/preview.png', alt: 'Connor Buchko: games and web apps' }

/** What search results and pasted links show for the portfolio's own pages. */
export const pageMetadata = ({
  title,
  description,
  path,
  publishDate,
  image = PORTFOLIO_IMAGE,
}: PageMetadata): Metadata => {
  const shared = { title, description, url: path, siteName: 'Connor Buchko' }
  const images = [{ ...image, width: 1200, height: 630 }]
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

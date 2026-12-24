import Link from 'next/link'
import { ReactNode } from 'react'
import styles from './site.module.css'

const PAGES = [
  { label: 'Home', href: '/' },
  { label: 'Blog', href: '/blog' },
]

const LINKS = [
  { label: 'Resume', href: '/connor_resume.pdf' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/connor-buchko-17932116a/' },
  { label: 'GitHub', href: 'https://github.com/cbuchko' },
]

type PageProps = {
  /** The purple line in the corner: the page's own heading, or the way back up from a post. */
  heading: ReactNode
  intro?: ReactNode
  /** Which of the two pages in the nav this is. A post is neither, but it belongs to the blog. */
  at?: 'Home' | 'Blog' | 'Post'
  children: ReactNode
}

/** Every page of the portfolio: white, with my name on it, and big panels of colour inside. */
export const Page = ({ heading, intro, at, children }: PageProps) => (
  <div className={styles.page}>
    <header className={styles.header}>
      <div className={styles.heading}>
        {heading}
        {intro && <p>{intro}</p>}
      </div>
      <nav className={styles.nav} aria-label="Main">
        {PAGES.map(({ label, href }) => (
          <Link
            key={label}
            href={href}
            aria-current={at === label ? 'page' : at === 'Post' && label === 'Blog'}
          >
            {label}
          </Link>
        ))}
        {LINKS.map(({ label, href }) => (
          <a key={label} href={href} target="_blank" rel="noreferrer">
            {label}
          </a>
        ))}
      </nav>
    </header>
    <main className={styles.main}>{children}</main>
  </div>
)

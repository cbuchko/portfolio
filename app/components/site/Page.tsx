import Link from 'next/link'
import { ReactNode } from 'react'
import styles from './site.module.css'

const LINKS = [
  { label: 'Resume', href: '/connor_resume.pdf' },
  { label: 'GitHub', href: 'https://github.com/cbuchko' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/connor-buchko-17932116a/' },
]

/** Every page of the portfolio: the same header, a big line, then whatever is on it. */
export const Page = ({
  title,
  intro,
  children,
}: {
  title: string
  intro: ReactNode
  children: ReactNode
}) => (
  <div className={styles.page}>
    <header className={styles.header}>
      <Link href="/" className={styles.name}>
        Connor Buchko
      </Link>
      <nav className={styles.nav}>
        <Link href="/blog">Blog</Link>
        {LINKS.map(({ label, href }) => (
          <a key={label} href={href} target="_blank" rel="noreferrer">
            {label}
          </a>
        ))}
      </nav>
    </header>
    <main>
      <div className={styles.top}>
        <h1>{title}</h1>
        <p>{intro}</p>
      </div>
      {children}
    </main>
  </div>
)

/** A heading in the first column, and everything about it in the other two. */
export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className={styles.section}>
    <h2>{title}</h2>
    <div>{children}</div>
  </section>
)

export const Rows = ({ children }: { children: ReactNode }) => (
  <ul className={styles.rows}>{children}</ul>
)

export const Row = ({
  href,
  title,
  line,
  aside,
}: {
  href: string
  title: string
  line: string
  aside?: ReactNode
}) => {
  const inside = (
    <>
      <span className={styles.rowTitle}>{title}</span>
      {aside && <span className={styles.aside}>{aside}</span>}
      <span className={styles.line}>{line}</span>
    </>
  )
  return (
    <li>
      {href.startsWith('/') ? (
        <Link href={href} prefetch={false}>
          {inside}
        </Link>
      ) : (
        <a href={href} target="_blank" rel="noreferrer">
          {inside}
        </a>
      )}
    </li>
  )
}

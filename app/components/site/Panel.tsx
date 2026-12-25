import Link from 'next/link'
import { ReactNode } from 'react'
import styles from './panel.module.css'

type PanelProps = {
  look: 'replay' | 'factor' | 'clicker' | 'blog'
  title: string
  line: ReactNode
  /** Where the whole panel goes. A post's own heading goes nowhere. */
  href?: string
  button?: ReactNode
  /** Stands above the title. */
  mascot?: ReactNode
  /** How much of the clicker's panel has been built. */
  stage?: number
  phoneNote?: string
  children: ReactNode
}

/** One big thing at a time: a title, a line, a way in, and art standing on the bottom edge. */
export const Panel = ({
  look,
  title,
  line,
  href,
  button,
  mascot,
  stage,
  phoneNote,
  children,
}: PanelProps) => {
  const className = `${styles.panel} ${styles[look]}`
  const Title = href ? 'h2' : 'h1'
  const inside = (
    <>
      {mascot}
      <Title>{title}</Title>
      <p>{line}</p>
      {button && <span className={styles.button}>{button}</span>}
      {phoneNote && <small>{phoneNote}</small>}
      {children}
    </>
  )
  // It comes with rules of its own about what it can talk to, which only a fresh page picks up.
  if (href?.startsWith('/group-chat-replay')) {
    return (
      <a className={className} href={href} data-stage={stage}>
        {inside}
      </a>
    )
  }
  return href ? (
    <Link className={className} href={href} data-stage={stage} prefetch={false}>
      {inside}
    </Link>
  ) : (
    <div className={className}>{inside}</div>
  )
}

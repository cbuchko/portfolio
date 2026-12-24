'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Mascot } from '../../group-chat-replay/ui/Mascot'
import styles from './projects.module.css'

const PROJECTS = [
  {
    id: 'replay',
    title: 'Group Chat Replay',
    line: 'Relive the best of your group chat.',
    href: '/group-chat-replay',
    art: <Mascot />,
  },
  {
    id: 'factor',
    title: 'Thirty Factor Authentication',
    line: 'Log in. It only takes thirty steps.',
    href: '/thirty-factor-authentication',
    art: <Image src="/home/lock.png" alt="" width={96} height={105} unoptimized preload />,
  },
  {
    id: 'clicker',
    title: 'Portfolio Clicker',
    line: 'Build a website, one click at a time.',
    href: '/idle_game',
    needsComputer: true,
    art: <Image src="/home/clicker-art.webp" alt="" width={635} height={580} preload />,
  },
]

export const Projects = () => (
  <ul className={styles.projects}>
    {PROJECTS.map(({ id, title, line, href, art, needsComputer }) => (
      <li key={id} className={styles[id]}>
        <Link href={href} prefetch={false}>
          <div className={styles.cover}>
            <div className={styles.art}>{art}</div>
          </div>
          <h2>{title}</h2>
          <p>{line}</p>
          {needsComputer && <p className={styles.phoneOnly}>Needs a computer.</p>}
        </Link>
      </li>
    ))}
  </ul>
)

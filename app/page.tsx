import Link from 'next/link'
import { Crowd } from './components/site/Crowd'
import { ClickerPanel } from './components/site/ClickerPanel'
import { LoginLock, LoginSteps } from './components/site/LoginSteps'
import { Page } from './components/site/Page'
import { Panel } from './components/site/Panel'
import { PostRow } from './components/site/PostRow'
import styles from './components/site/site.module.css'
import getPostSummaries from './utils/getPostSummaries'
import { pageMetadata } from './utils/pageMetadata'

export const metadata = pageMetadata({
  title: 'Connor Buchko',
  description: 'Games and web apps by Connor Buchko, a full stack developer in Toronto.',
  path: '/',
})

const RECENT_POSTS = 3

export default function Home() {
  const posts = getPostSummaries()

  return (
    <Page
      at="Home"
      heading={<h1>Hello! I’m Connor</h1>}
      intro="I’m a full stack developer, and these are some things I’ve made."
    >
      <Panel
        look="replay"
        title="Group Chat Replay"
        line="The best of your group chat, played back."
        href="/group-chat-replay"
        button="Replay your chat"
      >
        <Crowd />
      </Panel>
      <Panel
        look="factor"
        title="Thirty Factor Authentication"
        line="Prove that you’re someone else in thirty simple steps."
        href="/thirty-factor-authentication"
        button="Log in"
        mascot={<LoginLock />}
      >
        <LoginSteps />
      </Panel>
      <ClickerPanel />
      <div className={styles.about}>
        <section>
          <h2>I also write about TV</h2>
          <div>
            <ul>
              {posts.slice(0, RECENT_POSTS).map((post) => (
                <PostRow key={post.slug} post={post} />
              ))}
            </ul>
            <Link className={styles.more} href="/blog">
              Read all {posts.length} posts
            </Link>
          </div>
        </section>
        <section>
          <h2>The day job</h2>
          <p>
            I’m a Software Engineer at Ownright, since February 2026. Before that I spent three
            years at Hummingbird Drones on{' '}
            <a href="https://www.mapnova.com/" target="_blank" rel="noreferrer">
              Nova
            </a>
            , a web app for emergency responders that use drones. I took it from a proof of concept
            to a celebrated industry standard, and in January of 2025 we helped the LA County Fire
            Department fight the LA Palisades fires.
          </p>
        </section>
      </div>
    </Page>
  )
}

import Link from 'next/link'
import { Page, Row, Rows, Section } from './components/site/Page'
import { PostRow } from './components/site/PostRow'
import { Projects } from './components/site/Projects'
import styles from './components/site/site.module.css'
import getPostSummaries from './utils/getPostSummaries'

export default function Home() {
  const posts = getPostSummaries()
  return (
    <Page
      title="Hello! I’m Connor, a full stack developer"
      intro="Software Engineer at Ownright since February 2026."
    >
      <Projects />
      <Section title="Hummingbird Drones">
        <p>
          From September 2022 to August 2025, my sole focus was{' '}
          <a href="https://www.mapnova.com/" target="_blank" rel="noreferrer">
            Nova
          </a>
          , a web app for emergency responders that use drones. I took it from a proof of concept to
          a celebrated industry standard. In January of 2025, we helped the LA County Fire
          Department fight the LA Palisades fires.
        </p>
      </Section>
      <Section title="My Blog">
        <p>Since 2020, I’ve kept a blog as an outlet to dump my thoughts.</p>
        <Rows>
          {posts.slice(0, 3).map((post) => (
            <PostRow key={post.slug} post={post} />
          ))}
        </Rows>
        <Link className={styles.more} href="/blog">
          All {posts.length} posts
        </Link>
      </Section>
      <Section title="Unity games">
        <Rows>
          <Row
            href="https://cbuchko.itch.io/maze-game"
            title="Maze game"
            line="A procedural maze solving game."
          />
          <Row
            href="https://cbuchko.itch.io/drillgame"
            title="Mining game"
            line="My first published Unity project."
          />
        </Rows>
      </Section>
    </Page>
  )
}

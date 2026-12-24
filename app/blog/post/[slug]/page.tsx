import type { Metadata } from 'next'
import matter from 'gray-matter'
import Link from 'next/link'
import fs from 'fs'
import Markdown from 'markdown-to-jsx'
import { BlogArt } from '@/app/components/site/art'
import { Page } from '@/app/components/site/Page'
import { Panel } from '@/app/components/site/Panel'
import formatDate from '@/app/utils/formatDate'
import getPostMetadata from '@/app/utils/getPostMetadata'
import getPostSummaries from '@/app/utils/getPostSummaries'
import { pageMetadata } from '@/app/utils/pageMetadata'
import styles from '../../blog.module.css'
import './blog.css'

type Props = { params: Promise<{ slug: string }> }

const getPostContent = (slug: string) => matter(fs.readFileSync(`posts/${slug}.md`, 'utf8'))

// Anything that isn't a post is a 404.
export const dynamicParams = false

export const generateStaticParams = async () => {
  const posts = getPostMetadata('posts')
  return posts.map((post) => ({ slug: post.slug }))
}

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { slug } = await params
  const { title, publishDate } = getPostContent(slug).data
  const excerpt = getPostSummaries().find((post) => post.slug === slug)?.excerpt ?? ''
  return pageMetadata({
    title: `${title}, by Connor Buchko`,
    // Search results show about this much, so it ends on a whole word.
    description: `${excerpt
      .replace(/\s+/g, ' ')
      .slice(0, 155)
      .replace(/[\s,.;:]+\S*$/, '')}...`,
    path: `/blog/post/${slug}`,
    publishDate,
  })
}

export default async function Post({ params }: Props) {
  const { slug } = await params
  const post = getPostContent(slug)
  const posts = getPostMetadata('posts')
  const at = posts.findIndex((other) => other.slug === slug)
  const older = posts[at - 1]
  const newer = posts[at + 1]

  return (
    <Page at="Post" heading={<Link href="/blog">My Blog</Link>}>
      <Panel look="blog" title={post.data.title} line={formatDate(post.data.publishDate)}>
        <BlogArt about={post.data.category === 'survivor' ? 'survivor' : 'tv'} />
      </Panel>
      <article className="blog">
        <Markdown>{post.content}</Markdown>
      </article>
      <nav className={styles.around} aria-label="More posts">
        {older && (
          <Link href={`/blog/post/${older.slug}`}>
            <small>Previous post</small>
            {older.title}
          </Link>
        )}
        {newer && (
          <Link className={styles.newer} href={`/blog/post/${newer.slug}`}>
            <small>Next post</small>
            {newer.title}
          </Link>
        )}
      </nav>
    </Page>
  )
}

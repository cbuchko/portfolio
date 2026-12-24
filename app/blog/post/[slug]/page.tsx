import type { Metadata } from 'next'
import matter from 'gray-matter'
import Link from 'next/link'
import fs from 'fs'
import Markdown from 'markdown-to-jsx'
import { Page } from '@/app/components/site/Page'
import formatDate from '@/app/utils/formatDate'
import getPostMetadata from '@/app/utils/getPostMetadata'
import styles from '../../blog.module.css'
import './blog.css'

type Props = { params: Promise<{ slug: string }> }

const getPostContent = (slug: string) => matter(fs.readFileSync(`posts/${slug}.md`, 'utf8'))

export const generateStaticParams = async () => {
  const posts = getPostMetadata('posts')
  return posts.map((post) => ({ slug: post.slug }))
}

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { slug } = await params
  return { title: `${getPostContent(slug).data.title}, by Connor Buchko` }
}

export default async function Post({ params }: Props) {
  const { slug } = await params
  const post = getPostContent(slug)
  const posts = getPostMetadata('posts')
  const at = posts.findIndex((other) => other.slug === slug)
  const older = posts[at - 1]
  const newer = posts[at + 1]

  return (
    <Page title={post.data.title} intro={formatDate(post.data.publishDate)}>
      <div className={styles.post}>
        <Link className={styles.back} href="/blog">
          All posts
        </Link>
        <article className="blog">
          <Markdown>{post.content}</Markdown>
        </article>
        <nav className={styles.around} aria-label="More posts">
          {newer && (
            <Link href={`/blog/post/${newer.slug}`}>
              <small>Next post</small>
              {newer.title}
            </Link>
          )}
          {older && (
            <Link href={`/blog/post/${older.slug}`}>
              <small>Previous post</small>
              {older.title}
            </Link>
          )}
        </nav>
      </div>
    </Page>
  )
}

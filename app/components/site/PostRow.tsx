import Link from 'next/link'
import { formatDay } from '../../utils/formatDate'
import { PostIcon } from './art'
import styles from './postRow.module.css'

export type PostSummary = {
  slug: string
  title: string
  publishDate: string
  excerpt: string
  category: string
}

export const PostRow = ({ post }: { post: PostSummary }) => (
  <li>
    <Link className={styles.row} href={`/blog/post/${post.slug}`} prefetch={false}>
      <PostIcon category={post.category} />
      <div>
        <h3>{post.title}</h3>
        <p>{post.excerpt}</p>
      </div>
      <time dateTime={post.publishDate.slice(0, 10)}>{formatDay(post.publishDate)}</time>
    </Link>
  </li>
)

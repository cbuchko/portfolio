import { formatDay } from '../../utils/formatDate'
import { Row } from './Page'

export type PostSummary = {
  slug: string
  title: string
  publishDate: string
  excerpt: string
  category: string
}

export const PostRow = ({ post }: { post: PostSummary }) => (
  <Row
    href={`/blog/post/${post.slug}`}
    title={post.title}
    line={post.excerpt}
    aside={<time dateTime={post.publishDate.slice(0, 10)}>{formatDay(post.publishDate)}</time>}
  />
)

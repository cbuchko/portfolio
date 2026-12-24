import getPostMetadata from './getPostMetadata'

/** Newest first, with only what a list needs. The posts themselves are long. */
export default function getPostSummaries() {
  return getPostMetadata('posts')
    .reverse()
    .map(({ slug, title, publishDate, excerpt, category }) => ({
      slug,
      title,
      publishDate: new Date(publishDate).toISOString(),
      excerpt: excerpt.replace(/_/g, '').trim(),
      category,
    }))
}

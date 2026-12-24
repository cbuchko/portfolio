import { Page } from '../components/site/Page'
import getPostSummaries from '../utils/getPostSummaries'
import { pageMetadata } from '../utils/pageMetadata'
import { BlogContent } from './BlogContent'

export const metadata = pageMetadata({
  title: 'Connor Buchko’s blog',
  description: 'Television reviews, and a lot of Survivor.',
  path: '/blog',
})

export default function Blog() {
  return (
    <Page
      at="Blog"
      heading={<h1>My Blog</h1>}
      intro="Most of it’s television reviews, a lot of it’s Survivor related, but I love having this time capsule to look back on."
    >
      <BlogContent posts={getPostSummaries()} />
    </Page>
  )
}

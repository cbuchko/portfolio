import type { Metadata } from 'next'
import { Page } from '../components/site/Page'
import getPostSummaries from '../utils/getPostSummaries'
import { BlogContent } from './BlogContent'

export const metadata: Metadata = {
  title: 'Connor Buchko’s blog',
  description: 'Television reviews, and a lot of Survivor.',
}

export default function Blog() {
  return (
    <Page
      title="My Blog"
      intro="Most of it’s television reviews, a lot of it’s Survivor related, but I love having this time capsule to look back on."
    >
      <BlogContent posts={getPostSummaries()} />
    </Page>
  )
}

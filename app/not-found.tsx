import type { Metadata } from 'next'
import { BlogArt } from './components/site/art'
import { Page } from './components/site/Page'
import { Panel } from './components/site/Panel'

export const metadata: Metadata = { title: 'Nothing here' }

export default function NotFound() {
  return (
    <Page heading={<h1>404</h1>}>
      <Panel look="blog" title="Uh... there’s nothing here" line="Sorry!" href="/" button="Go home">
        <BlogArt about="tv" />
      </Panel>
    </Page>
  )
}

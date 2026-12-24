import GroupChatReplay from '../GroupChatReplay'
import { metadata as home, viewport as homeViewport } from '../page'

const TITLE = 'Your group chat has a replay'
const DESCRIPTION = 'Save the file from your chat, then open it here.'

// The link that goes to the chat with the file. Its title is what shows up under it there.
export const metadata = {
  ...home,
  alternates: { canonical: `${home.openGraph.url}/open` },
  robots: { index: false },
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    ...home.openGraph,
    title: TITLE,
    description: DESCRIPTION,
    url: `${home.openGraph.url}/open`,
  },
  twitter: { ...home.twitter, title: TITLE, description: DESCRIPTION },
}

export const viewport = homeViewport

export default function OpenReplayPage() {
  return <GroupChatReplay sent />
}
